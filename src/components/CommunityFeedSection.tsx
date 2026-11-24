import React, { useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Calendar,
  Camera,
  CheckCircle2,
  Eye,
  Loader2,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sprout,
  Tractor,
  Trash2,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { TRANSLATIONS } from '../i18n/translations';
import {
  buildConversationDocument,
  buildConversationId,
  COMMON_CROPS,
  compressImageToDataUrl,
  DISTRICTS_BY_STATE,
  findMatchingConversation,
  formatFirestoreDate,
  generateDocId,
  type CommunityPost,
  type Conversation,
  type FarmerProfile,
  type Language,
  type PostCategory,
} from '../types/arviksha';
import { CropVisual, FarmerAvatar } from './AgriculturalArt';

interface CommunityFeedSectionProps {
  currentUserId: string;
  currentUserName: string;
  currentUserDistrict: string;
  currentUserVillage?: string;
  currentUserAvatarUrl?: string;
  farmerProfile?: FarmerProfile | null;
  posts: CommunityPost[];
  existingConversations?: Conversation[];
  loading: boolean;
  language: Language;
  onContactFarmer: (params: {
    otherId: string;
    otherName: string;
    otherAvatarUrl?: string;
    otherDistrict?: string;
    otherVillage?: string;
    contextType: 'community';
    contextRefId: string;
    relatedPostId?: string;
    contextTitle: string;
  }) => void;
  onGoToBarterWithPost?: (linkedListingId: string) => void;
  onNotifySuccess?: (msg: string) => void;
}

const CATEGORY_META: Record<
  PostCategory,
  { badgeBg: string; badgeText: string; border: string; en: string; kn: string }
> = {
  product_available: {
    badgeBg: 'bg-[#EAF3EC]',
    badgeText: 'text-[#1B6B3A]',
    border: 'border-[#1B6B3A]/25',
    en: 'Product Available',
    kn: 'ಲಭ್ಯವಿರುವ ಬೆಳೆ',
  },
  product_required: {
    badgeBg: 'bg-[#FEF3C7]',
    badgeText: 'text-[#92400E]',
    border: 'border-[#F59E0B]/40',
    en: 'Product Required',
    kn: 'ಬೇಕಾದ ವಸ್ತು',
  },
  barter_request: {
    badgeBg: 'bg-[#E0F2FE]',
    badgeText: 'text-[#075985]',
    border: 'border-[#0284C7]/30',
    en: 'Barter Request',
    kn: 'ವಿನಿಮಯ ವಿನಂತಿ',
  },
  machinery: {
    badgeBg: 'bg-[#F3E8FF]',
    badgeText: 'text-[#6B21A8]',
    border: 'border-[#9333EA]/25',
    en: 'Agri Machinery',
    kn: 'ಕೃಷಿ ಯಂತ್ರೋಪಕರಣ',
  },
  seeds_fertilizers: {
    badgeBg: 'bg-[#F5EBE0]',
    badgeText: 'text-[#7C4A21]',
    border: 'border-[#B47B44]/35',
    en: 'Seeds & Fertilizers',
    kn: 'ಬೀಜ ಮತ್ತು ಗೊಬ್ಬರ',
  },
};

export const CommunityFeedSection: React.FC<CommunityFeedSectionProps> = ({
  currentUserId,
  currentUserName,
  currentUserDistrict,
  currentUserVillage = '',
  currentUserAvatarUrl = '',
  farmerProfile,
  posts,
  existingConversations = [],
  loading,
  language,
  onContactFarmer,
  onGoToBarterWithPost,
  onNotifySuccess,
}) => {
  const t = TRANSLATIONS[language];

  // Filters
  const [districtMode, setDistrictMode] = useState<'all' | 'mine' | 'specific'>('all');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | PostCategory>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Create Post Form (only for registered farmers)
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [postCategory, setPostCategory] = useState<PostCategory>('product_available');
  const [productName, setProductName] = useState('');
  const [quantity, setQuantity] = useState('50 kg');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [barterPreference, setBarterPreference] = useState('');
  const [description, setDescription] = useState('');
  const [productImageUrl, setProductImageUrl] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingPost, setSavingPost] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  // View Details Modal
  const [detailPost, setDetailPost] = useState<CommunityPost | null>(null);

  // Send Request Modal
  const [requestPost, setRequestPost] = useState<CommunityPost | null>(null);
  const [requestQty, setRequestQty] = useState('');
  const [requestMsg, setRequestMsg] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);

  const allDistricts = useMemo(() => {
    const fromConfig = Object.values(DISTRICTS_BY_STATE).flat();
    const fromPosts = posts.map((p) => p.district).filter(Boolean);
    return Array.from(new Set([...fromConfig, ...fromPosts])).sort();
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const active = posts.filter((p) => p.status === 'available');
    const filtered = active.filter((p) => {
      if (districtMode === 'mine' && currentUserDistrict) {
        if (p.district.toLowerCase() !== currentUserDistrict.toLowerCase()) return false;
      } else if (districtMode === 'specific' && selectedDistrict) {
        if (p.district.toLowerCase() !== selectedDistrict.toLowerCase()) return false;
      }
      if (selectedCategory !== 'all' && p.postCategory !== selectedCategory) {
        return false;
      }
      if (searchTerm.trim()) {
        const needle = searchTerm.trim().toLowerCase();
        const hay = `${p.productName} ${p.farmerName} ${p.district} ${p.village} ${p.description} ${p.barterPreference}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
      const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
      return tb - ta;
    });
  }, [posts, districtMode, currentUserDistrict, selectedDistrict, selectedCategory, searchTerm]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setFormErr(null);
    try {
      const compressed = await compressImageToDataUrl(file);
      setProductImageUrl(compressed);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Could not process photo.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!farmerProfile) return;
    setFormErr(null);

    if (!productName.trim() || !quantity.trim()) {
      setFormErr('Please enter product/item name and quantity.');
      return;
    }

    setSavingPost(true);
    const postId = generateDocId('post');
    try {
      await setDoc(doc(db, 'community_posts', postId), {
        postId,
        farmerId: currentUserId,
        farmerName: farmerProfile.name.slice(0, 100),
        farmerAvatarUrl: (farmerProfile.avatarUrl || '').slice(0, 150000),
        state: farmerProfile.state.slice(0, 60),
        district: farmerProfile.district.slice(0, 60),
        village: farmerProfile.village.slice(0, 100),
        postCategory,
        productName: productName.trim().slice(0, 100),
        quantity: quantity.trim().slice(0, 50),
        expectedPrice: Math.max(0, Number(expectedPrice) || 0),
        barterPreference: barterPreference.trim().slice(0, 120),
        productImageUrl: productImageUrl.slice(0, 200000),
        description: description.trim().slice(0, 400),
        linkedListingId: '',
        status: 'available',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setProductName('');
      setQuantity('50 kg');
      setExpectedPrice('');
      setBarterPreference('');
      setDescription('');
      setProductImageUrl('');
      setShowCreateForm(false);
      onNotifySuccess?.(
        language === 'kn'
          ? 'ನಿಮ್ಮ ಪೋಸ್ಟ್ ಜಿಲ್ಲಾ ಸಮುದಾಯದಲ್ಲಿ ಪ್ರಕಟವಾಗಿದೆ!'
          : 'Your post is now live in the District Community Feed!'
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `community_posts/${postId}`);
      } catch (wrapped) {
        setFormErr(wrapped instanceof Error ? wrapped.message : 'Failed to publish post.');
      }
    } finally {
      setSavingPost(false);
    }
  };

  const handleClosePost = async (post: CommunityPost) => {
    try {
      await updateDoc(doc(db, 'community_posts', post.postId), {
        farmerName: (farmerProfile?.name || post.farmerName).slice(0, 100),
        farmerAvatarUrl: (farmerProfile?.avatarUrl || post.farmerAvatarUrl || '').slice(0, 150000),
        district: (farmerProfile?.district || post.district).slice(0, 60),
        village: (farmerProfile?.village || post.village).slice(0, 100),
        postCategory: post.postCategory,
        productName: post.productName,
        quantity: post.quantity,
        expectedPrice: post.expectedPrice,
        barterPreference: post.barterPreference,
        productImageUrl: post.productImageUrl,
        description: post.description,
        status: 'closed',
        updatedAt: serverTimestamp(),
      });
      onNotifySuccess?.('Post closed and removed from active community feed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `community_posts/${post.postId}`);
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await deleteDoc(doc(db, 'community_posts', postId));
      onNotifySuccess?.('Community post deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `community_posts/${postId}`);
    }
  };

  const openSendRequestModal = (post: CommunityPost) => {
    setRequestPost(post);
    setRequestQty(post.quantity);
    setRequestMsg(
      `Namaskara ${post.farmerName}, I saw your ${post.district} community post for ${post.productName} (${post.quantity}) and would like to connect.`
    );
  };

  const handleSendCommunityRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestPost) return;
    const trimmedMsg = requestMsg.trim();
    if (!trimmedMsg) return;
    setSendingRequest(true);
    try {
      const responseId = generateDocId('cresp');
      const notifId = generateDocId('notif');
      const isProductAvail = requestPost.postCategory === 'product_available';
      const senderDistrict = (farmerProfile?.district || currentUserDistrict || 'Karnataka').slice(
        0,
        60
      );
      const senderVillage = (farmerProfile?.village || currentUserVillage || '').slice(0, 100);
      const senderAvatar = (farmerProfile?.avatarUrl || currentUserAvatarUrl || '').slice(0, 150000);
      const finalQty = (requestQty.trim() || requestPost.quantity).slice(0, 50);
      const reqSummary = `${currentUserName} (${senderDistrict}) responded for ${finalQty} of "${requestPost.productName}": ${trimmedMsg}`;

      // Reuse an existing conversation strictly linked to this specific post & partner,
      // or create a deterministic conversation unique to (postId, currentUserId, farmerId)
      const matchedConv = findMatchingConversation(existingConversations, {
        currentUserId,
        otherId: requestPost.farmerId,
        contextType: 'community',
        contextRefId: requestPost.postId,
        relatedPostId: requestPost.postId,
      });

      const conversationId =
        matchedConv?.conversationId ||
        buildConversationId('community', requestPost.postId, currentUserId, requestPost.farmerId);
      const messageId = generateDocId('msg');
      const participants = matchedConv?.participantIds || [currentUserId, requestPost.farmerId];
      const msgBody = `${trimmedMsg} (Qty: ${finalQty})`.slice(0, 1000);

      if (matchedConv) {
        const isPartyA = matchedConv.partyAId === currentUserId;
        const recipientUnread = isPartyA
          ? matchedConv.unreadCountB ?? 0
          : matchedConv.unreadCountA ?? 0;
        await updateDoc(doc(db, 'conversations', conversationId), {
          lastMessage: msgBody.slice(0, 500),
          lastSenderId: currentUserId,
          [isPartyA ? 'unreadCountA' : 'unreadCountB']: 0,
          [isPartyA ? 'unreadCountB' : 'unreadCountA']: recipientUnread + 1,
          updatedAt: serverTimestamp(),
        });
      } else {
        const newConvDoc = buildConversationDocument({
          conversationId,
          partyAId: currentUserId,
          partyAName: currentUserName,
          partyAAvatarUrl: senderAvatar,
          partyADistrict: senderDistrict,
          partyAVillage: senderVillage,
          partyBId: requestPost.farmerId,
          partyBName: requestPost.farmerName,
          partyBAvatarUrl: requestPost.farmerAvatarUrl,
          partyBDistrict: requestPost.district,
          partyBVillage: requestPost.village,
          contextType: 'community',
          contextRefId: requestPost.postId,
          relatedRequestId: '',
          relatedPostId: requestPost.postId,
          contextTitle: `${requestPost.productName} (${requestPost.district})`,
          lastMessage: msgBody,
          lastSenderId: currentUserId,
          unreadCountA: 0,
          unreadCountB: 1,
        });
        await setDoc(doc(db, 'conversations', conversationId), {
          ...newConvDoc,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await setDoc(doc(db, `conversations/${conversationId}/messages/${messageId}`), {
        messageId,
        senderId: currentUserId,
        senderName: currentUserName.slice(0, 120),
        receiverId: requestPost.farmerId,
        participantIds: participants,
        message: msgBody,
        readStatus: false,
        messageType: 'text',
        timestamp: serverTimestamp(),
      });

      await setDoc(doc(db, 'community_responses', responseId), {
        responseId,
        postId: requestPost.postId,
        postOwnerId: requestPost.farmerId,
        postOwnerName: requestPost.farmerName.slice(0, 120),
        postOwnerDistrict: requestPost.district.slice(0, 60),
        postProductName: requestPost.productName.slice(0, 100),
        responderId: currentUserId,
        responderName: currentUserName.slice(0, 120),
        responderAvatarUrl: senderAvatar,
        responderDistrict: senderDistrict,
        responderVillage: senderVillage,
        offeredQuantity: finalQty,
        message: trimmedMsg.slice(0, 500),
        conversationId,
        status: 'pending',
        replyNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'notifications', notifId), {
        notificationId: notifId,
        recipientId: requestPost.farmerId,
        senderId: currentUserId,
        senderName: currentUserName.slice(0, 120),
        senderAvatarUrl: senderAvatar,
        senderDistrict: senderDistrict,
        senderVillage: senderVillage,
        type: isProductAvail ? 'product_request' : 'community_post_response',
        title: `${currentUserName} from ${senderDistrict} is interested in your ${requestPost.productName} post`.slice(
          0,
          140
        ),
        message: reqSummary.slice(0, 400),
        relatedTab: 'community',
        relatedRefId: responseId,
        relatedProduct: requestPost.productName.slice(0, 120),
        relatedRequestId: '',
        relatedPostId: requestPost.postId,
        conversationId,
        isRead: false,
        createdAt: serverTimestamp(),
      });

      onNotifySuccess?.(
        `Request sent to ${requestPost.farmerName}! They received a live notification and private chat thread.`
      );
      setRequestPost(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'community_responses');
    } finally {
      setSendingRequest(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#1B6B3A] to-[#267B46] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#FDE68A]">
            <Sprout className="w-3.5 h-3.5" />
            <span>
              {currentUserDistrict ? `${currentUserDistrict} & All Districts` : 'Karnataka & India'}
            </span>
          </span>
          <h2 className="font-display text-2xl font-bold mt-1">{t.communityFeedTitle}</h2>
          <p className="text-sm text-white/90 mt-1 max-w-2xl">{t.communityFeedSub}</p>
        </div>
        {farmerProfile && (
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="px-5 py-3 rounded-xl bg-[#F59E0B] text-[#14281D] font-bold text-sm hover:bg-[#FBBF24] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{t.createCommunityPost}</span>
          </button>
        )}
      </div>

      {/* Create Community Post Form */}
      {farmerProfile && showCreateForm && (
        <form
          onSubmit={(e) => void handleCreatePost(e)}
          className="bg-white border-2 border-[#1B6B3A]/30 rounded-2xl p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[#14281D]">
              {t.createCommunityPost} ({farmerProfile.district})
            </h3>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-sm text-[#4A5D50] hover:text-[#14281D] cursor-pointer"
            >
              {t.cancel}
            </button>
          </div>

          {formErr && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              {formErr}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#14281D] mb-1">
                Post Category *
              </label>
              <select
                value={postCategory}
                onChange={(e) => setPostCategory(e.target.value as PostCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
              >
                <option value="product_available">{t.catProductAvailable}</option>
                <option value="product_required">{t.catProductRequired}</option>
                <option value="barter_request">{t.catBarterRequest}</option>
                <option value="machinery">{t.catMachinery}</option>
                <option value="seeds_fertilizers">{t.catSeedsFertilizers}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#14281D] mb-1">
                Product / Crop / Item Name *
              </label>
              <input
                type="text"
                required
                list="community-crops-list"
                maxLength={100}
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g., Tomatoes, Organic Compost, Coffee Seeds"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#14281D] mb-1">
                Quantity / Availability *
              </label>
              <input
                type="text"
                required
                maxLength={50}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g., 50 kg or 2 days rent"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#14281D] mb-1">
                Expected Price (₹, optional)
              </label>
              <input
                type="number"
                min="0"
                value={expectedPrice}
                onChange={(e) => setExpectedPrice(e.target.value)}
                placeholder="Leave empty if negotiable"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#14281D] mb-1">
                Exchange / Barter Preference (optional)
              </label>
              <input
                type="text"
                maxLength={120}
                value={barterPreference}
                onChange={(e) => setBarterPreference(e.target.value)}
                placeholder="e.g., Open to 50 kg Rice"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#14281D] mb-1">
                Product Photograph (optional)
              </label>
              <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-[#DCE4D7] bg-[#FBF8F1] text-xs font-medium cursor-pointer hover:bg-[#EAF3EC]">
                <Camera className="w-4 h-4 text-[#1B6B3A]" />
                <span>
                  {uploadingImg
                    ? 'Compressing...'
                    : productImageUrl
                    ? 'Photo attached (click to change)'
                    : 'Upload photo'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleImageUpload(e)}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#14281D] mb-1">
              Details / Description
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Freshly harvested from Hassan farm, available for pickup or local delivery."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingPost || uploadingImg}
            className="px-6 py-3 rounded-xl bg-[#1B6B3A] text-white text-sm font-semibold hover:bg-[#14532D] inline-flex items-center gap-2 cursor-pointer"
          >
            {savingPost && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Publish to District Feed</span>
          </button>
        </form>
      )}

      {/* District-Wise Filter Bar & Search */}
      <div className="bg-white border border-[#DCE4D7] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#1B6B3A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDistrictMode('all');
                setSelectedDistrict('');
              }}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                districtMode === 'all'
                  ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                  : 'bg-[#FBF8F1] text-[#14281D] border-[#DCE4D7] hover:bg-[#EAF3EC]'
              }`}
            >
              {t.allDistricts}
            </button>
            {currentUserDistrict && (
              <button
                type="button"
                onClick={() => {
                  setDistrictMode('mine');
                  setSelectedDistrict(currentUserDistrict);
                }}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                  districtMode === 'mine'
                    ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                    : 'bg-[#FBF8F1] text-[#14281D] border-[#DCE4D7] hover:bg-[#EAF3EC]'
                }`}
              >
                {t.myDistrict} ({currentUserDistrict})
              </button>
            )}
            <select
              aria-label="Filter by specific district"
              value={districtMode === 'specific' ? selectedDistrict : ''}
              onChange={(e) => {
                if (e.target.value) {
                  setDistrictMode('specific');
                  setSelectedDistrict(e.target.value);
                } else {
                  setDistrictMode('all');
                  setSelectedDistrict('');
                }
              }}
              className="px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-xs font-semibold text-[#14281D]"
            >
              <option value="">Choose District...</option>
              {allDistricts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: t.catAll },
              { id: 'product_available', label: t.catProductAvailable },
              { id: 'product_required', label: t.catProductRequired },
              { id: 'barter_request', label: t.catBarterRequest },
              { id: 'machinery', label: t.catMachinery },
              { id: 'seeds_fertilizers', label: t.catSeedsFertilizers },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#7C4A21] text-white border-[#7C4A21]'
                  : 'bg-[#FBF8F1] text-[#4A5D50] border-[#DCE4D7] hover:bg-[#F5EBE0] hover:text-[#14281D]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feed Cards */}
      {loading ? (
        <div className="p-10 text-center text-sm text-[#4A5D50]">
          <Loader2 className="w-5 h-5 animate-spin inline mr-2 text-[#1B6B3A]" />
          {t.loading}
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="bg-white border border-[#DCE4D7] rounded-2xl p-10 text-center space-y-2">
          <Tractor className="w-8 h-8 text-[#1B6B3A] mx-auto" />
          <p className="text-sm font-semibold text-[#14281D]">
            No active community posts match these filters yet.
          </p>
          <p className="text-xs text-[#4A5D50]">
            Try switching to All Districts or share your first crop update above!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPosts.map((post) => {
            const meta = CATEGORY_META[post.postCategory] || CATEGORY_META.product_available;
            const isOwner = post.farmerId === currentUserId;
            return (
              <article
                key={post.postId}
                className={`bg-white border ${meta.border} rounded-2xl overflow-hidden flex flex-col shadow-sm hover:shadow-md transition-shadow`}
              >
                {/* Top Farmer Identity Header */}
                <div className="p-4 flex items-center justify-between gap-3 border-b border-[#F1F5EE]">
                  <div className="flex items-center gap-3 min-w-0">
                    <FarmerAvatar
                      name={post.farmerName}
                      avatarUrl={post.farmerAvatarUrl}
                      sizeClass="w-10 h-10"
                    />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-[#14281D] truncate">
                        {post.farmerName}
                      </p>
                      <p className="text-xs text-[#4A5D50] flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-[#1B6B3A] shrink-0" />
                        <span>
                          {post.district} · {post.village}
                        </span>
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#EAF3EC] text-[#1B6B3A] shrink-0">
                    {post.status === 'available' ? 'Available' : post.status}
                  </span>
                </div>

                {/* Product Photo / Illustration */}
                <CropVisual
                  cropName={post.productName}
                  imageUrl={post.productImageUrl}
                  className="w-full h-40"
                />

                {/* Post Details */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-lg ${meta.badgeBg} ${meta.badgeText}`}
                      >
                        {language === 'kn' ? meta.kn : meta.en}
                      </span>
                      <span className="text-[11px] text-[#4A5D50] flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>{formatFirestoreDate(post.createdAt)}</span>
                      </span>
                    </div>

                    <h3 className="font-display font-bold text-lg text-[#14281D]">
                      {post.productName}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      <span className="font-semibold text-[#14281D]">
                        Qty: <span className="text-[#1B6B3A]">{post.quantity}</span>
                      </span>
                      {post.expectedPrice > 0 && (
                        <span className="font-semibold text-[#92400E] tabular-nums">
                          Expected: ₹{post.expectedPrice.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>

                    {post.barterPreference && (
                      <p className="text-xs font-medium text-[#075985] bg-[#E0F2FE]/60 px-2.5 py-1.5 rounded-lg">
                        Exchange preference: {post.barterPreference}
                      </p>
                    )}

                    {post.description && (
                      <p className="text-xs text-[#4A5D50] line-clamp-2 leading-relaxed">
                        {post.description}
                      </p>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="pt-2 border-t border-[#F1F5EE] flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailPost(post)}
                      className="px-3 py-2 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-xs font-semibold text-[#14281D] hover:bg-[#F1F5EE] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t.viewDetails}</span>
                    </button>

                    {!isOwner ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onContactFarmer({
                              otherId: post.farmerId,
                              otherName: post.farmerName,
                              otherAvatarUrl: post.farmerAvatarUrl,
                              otherDistrict: post.district,
                              otherVillage: post.village,
                              contextType: 'community',
                              contextRefId: post.postId,
                              relatedPostId: post.postId,
                              contextTitle: `${post.productName} (${post.district})`,
                            })
                          }
                          className="px-3 py-2 rounded-xl border border-[#1B6B3A]/30 bg-[#EAF3EC] text-xs font-semibold text-[#1B6B3A] hover:bg-[#DCECE0] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>{t.messageFarmerBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openSendRequestModal(post)}
                          className="flex-1 px-3 py-2 rounded-xl bg-[#1B6B3A] text-white text-xs font-semibold hover:bg-[#14532D] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{t.sendRequest}</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleClosePost(post)}
                          className="px-3 py-2 rounded-xl border border-[#DCE4D7] text-xs font-semibold text-[#7C4A21] hover:bg-[#FEF3C7]/60 cursor-pointer"
                        >
                          Mark Unavailable
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePost(post.postId)}
                          className="p-2 rounded-xl text-red-700 hover:bg-red-50 cursor-pointer"
                          title="Delete post"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <datalist id="community-crops-list">
        {COMMON_CROPS.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>

      {/* View Details Modal */}
      {detailPost && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white border border-[#DCE4D7] rounded-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <CropVisual
              cropName={detailPost.productName}
              imageUrl={detailPost.productImageUrl}
              className="w-full h-48 shrink-0"
            />
            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <FarmerAvatar
                    name={detailPost.farmerName}
                    avatarUrl={detailPost.farmerAvatarUrl}
                    sizeClass="w-12 h-12"
                  />
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#14281D]">
                      {detailPost.productName}
                    </h3>
                    <p className="text-xs text-[#4A5D50]">
                      Posted by {detailPost.farmerName} · {detailPost.village}, {detailPost.district},{' '}
                      {detailPost.state}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailPost(null)}
                  className="p-2 rounded-xl hover:bg-[#F1F5EE] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#FBF8F1] border border-[#DCE4D7]">
                  <p className="text-[#4A5D50]">Quantity</p>
                  <p className="font-bold text-sm text-[#14281D] mt-0.5">{detailPost.quantity}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#FBF8F1] border border-[#DCE4D7]">
                  <p className="text-[#4A5D50]">Posted On</p>
                  <p className="font-bold text-sm text-[#14281D] mt-0.5">
                    {formatFirestoreDate(detailPost.createdAt)}
                  </p>
                </div>
                {detailPost.expectedPrice > 0 && (
                  <div className="p-3 rounded-xl bg-[#FEF3C7]/60 border border-[#F59E0B]/30">
                    <p className="text-[#78350F]">Expected Price</p>
                    <p className="font-bold text-sm text-[#14281D] mt-0.5 tabular-nums">
                      ₹{detailPost.expectedPrice.toLocaleString('en-IN')}
                    </p>
                  </div>
                )}
                {detailPost.barterPreference && (
                  <div className="p-3 rounded-xl bg-[#E0F2FE]/60 border border-[#0284C7]/25">
                    <p className="text-[#075985]">Barter Preference</p>
                    <p className="font-bold text-sm text-[#14281D] mt-0.5">
                      {detailPost.barterPreference}
                    </p>
                  </div>
                )}
              </div>

              {detailPost.description && (
                <p className="text-sm text-[#14281D] leading-relaxed bg-[#FBF8F1] p-3.5 rounded-xl border border-[#DCE4D7]">
                  {detailPost.description}
                </p>
              )}

              {detailPost.farmerId !== currentUserId && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {detailPost.linkedListingId &&
                    detailPost.postCategory === 'barter_request' &&
                    onGoToBarterWithPost && (
                      <button
                        type="button"
                        onClick={() => {
                          const linked = detailPost.linkedListingId;
                          setDetailPost(null);
                          onGoToBarterWithPost(linked);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-[#F59E0B] text-[#14281D] text-xs font-bold cursor-pointer"
                      >
                        Open in Barter Exchange
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailPost;
                      setDetailPost(null);
                      onContactFarmer({
                        otherId: target.farmerId,
                        otherName: target.farmerName,
                        otherAvatarUrl: target.farmerAvatarUrl,
                        otherDistrict: target.district,
                        otherVillage: target.village,
                        contextType: 'community',
                        contextRefId: target.postId,
                        relatedPostId: target.postId,
                        contextTitle: `${target.productName} (${target.district})`,
                      });
                    }}
                    className="px-4 py-2.5 rounded-xl border border-[#1B6B3A]/30 bg-[#EAF3EC] text-[#1B6B3A] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>{t.messageFarmerBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailPost;
                      setDetailPost(null);
                      openSendRequestModal(target);
                    }}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-[#1B6B3A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{t.sendRequest}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Send Community Post Request Modal */}
      {requestPost && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-[#DCE4D7] rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#1B6B3A]">Community Request</p>
                <h3 className="font-display text-lg font-bold text-[#14281D]">
                  Send Request to {requestPost.farmerName}
                </h3>
                <p className="text-xs text-[#4A5D50]">
                  {requestPost.productName} · {requestPost.district}, {requestPost.village}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequestPost(null)}
                className="p-2 rounded-xl hover:bg-[#F1F5EE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSendCommunityRequest(e)} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Requested / Offered Quantity *
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={requestQty}
                  onChange={(e) => setRequestQty(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Message to Farmer *</label>
                <textarea
                  rows={3}
                  required
                  maxLength={350}
                  value={requestMsg}
                  onChange={(e) => setRequestMsg(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRequestPost(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#DCE4D7] text-sm font-medium cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={sendingRequest}
                  className="px-5 py-2.5 rounded-xl bg-[#1B6B3A] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  {sendingRequest ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>{t.sendRequest}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
