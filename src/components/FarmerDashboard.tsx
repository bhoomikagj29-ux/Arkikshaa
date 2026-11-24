import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ArrowLeft,
  AtSign,
  Bell,
  Camera,
  CheckCheck,
  CheckCircle2,
  Eye,
  Factory,
  Handshake,
  Home,
  Loader2,
  LogOut,
  MapPin,
  MessageSquare,
  Mic,
  Pencil,
  Plus,
  Repeat,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Sprout,
  Trash2,
  TrendingUp,
  User,
  Users,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { TRANSLATIONS } from '../i18n/translations';
import {
  barterListingsMatch,
  buildConversationDocument,
  buildConversationId,
  COMMON_CROPS,
  compressImageToDataUrl,
  CROP_CONDITIONS,
  cropsMatch,
  estimateBarterRatio,
  findMatchingConversation,
  formatFirestoreDate,
  formatMessageTime,
  generateDocId,
  getTimestampMillis,
  type AccountType,
  type AppNotification,
  type BarterRequest,
  type CommunityInquiry,
  type CommunityPost,
  type CommunityResponse,
  type Conversation,
  type CropCondition,
  type CropListing,
  type CropUnit,
  type FarmerProfile,
  type Language,
  type MarketPriceRecord,
  type NotificationType,
} from '../types/arviksha';
import { CropVisual, FarmerAvatar } from './AgriculturalArt';
import { FarmerRegistrationForm } from './RegistrationForms';
import { MarketPricesView } from './MarketPricesView';
import { KrishiAssistantView } from './KrishiAssistantView';
import { ChatDrawer } from './ChatDrawer';
import { CommunityFeedSection } from './CommunityFeedSection';
import { LogoutConfirmModal } from './LogoutConfirmModal';
import { getUnreadCountForUser, MessagesPage } from './MessagesPage';
import { NotificationCenterModal } from './NotificationCenterModal';

type FarmerTab =
  | 'home'
  | 'barter'
  | 'community'
  | 'messages'
  | 'prices'
  | 'assistant'
  | 'profile';
type CommunitySubTab = 'feed' | 'industry';

interface FarmerDashboardProps {
  userId: string;
  userDisplayName: string;
  userEmail?: string;
  accountType?: AccountType;
  profile: FarmerProfile | null;
  language: Language;
  onToggleLanguage: () => void;
  onBackToLanding: () => void;
  onProfileUpdated: () => void;
  onLogout: () => Promise<void>;
}

export const FarmerDashboard: React.FC<FarmerDashboardProps> = ({
  userId,
  userDisplayName,
  userEmail = '',
  accountType = 'google',
  profile,
  language,
  onToggleLanguage,
  onBackToLanding,
  onProfileUpdated,
  onLogout,
}) => {
  const t = TRANSLATIONS[language];
  const [activeTab, setActiveTab] = useState<FarmerTab>('home');
  const [communitySubTab, setCommunitySubTab] = useState<CommunitySubTab>('feed');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Shared Firestore state
  const [activeMarketplaceListings, setActiveMarketplaceListings] = useState<CropListing[]>([]);
  const [myListings, setMyListings] = useState<CropListing[]>([]);
  const [activeCommunityPosts, setActiveCommunityPosts] = useState<CommunityPost[]>([]);
  const [myCommunityPosts, setMyCommunityPosts] = useState<CommunityPost[]>([]);
  const [barterRequests, setBarterRequests] = useState<BarterRequest[]>([]);
  const [communityResponses, setCommunityResponses] = useState<CommunityResponse[]>([]);
  const [incomingInquiries, setIncomingInquiries] = useState<CommunityInquiry[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [referencePrices, setReferencePrices] = useState<MarketPriceRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  // Notifications drawer/popover & Notification Center modal
  const [showNotifications, setShowNotifications] = useState(false);
  const [showNotificationCenter, setShowNotificationCenter] = useState(false);
  const notifiedMatchKeysRef = useRef<Set<string>>(new Set());
  const reconciledCompletedIdsRef = useRef<Set<string>>(new Set());

  // Detail Modals for clickable notifications & requests
  const [inspectedBarterRequestId, setInspectedBarterRequestId] = useState<string | null>(null);
  const [inspectedInquiryId, setInspectedInquiryId] = useState<string | null>(null);
  const [inspectedCommunityDetail, setInspectedCommunityDetail] = useState<{
    post: CommunityPost | null;
    response: CommunityResponse | null;
    fallbackNotif?: AppNotification;
  } | null>(null);
  const [communityReplyText, setCommunityReplyText] = useState('');
  const [replyingCommunity, setReplyingCommunity] = useState(false);

  // Add / Edit Listing Form (used for both Barter and Industry Sale)
  const [showAddBarterForm, setShowAddBarterForm] = useState(false);
  const [showAddSaleForm, setShowAddSaleForm] = useState(false);
  const [editingListingId, setEditingListingId] = useState<string | null>(null);
  const [cropName, setCropName] = useState('Tomato');
  const [quantity, setQuantity] = useState('100');
  const [unit, setUnit] = useState<CropUnit>('kg');
  const [cropCondition, setCropCondition] = useState<CropCondition>('Fresh Harvest');
  const [requiredCrop, setRequiredCrop] = useState('Rice (Paddy)');
  const [requiredQuantity, setRequiredQuantity] = useState('50 kg');
  const [cashPreference, setCashPreference] = useState('');
  const [expectedPrice, setExpectedPrice] = useState('1600');
  const [availableDate, setAvailableDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingListing, setSavingListing] = useState(false);
  const [formMsg, setFormMsg] = useState<string | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);

  // Search filter for Barter Partners
  const [partnerSearch, setPartnerSearch] = useState('');

  // Connect with Barter Partner Modal
  const [selectedPartnerListing, setSelectedPartnerListing] = useState<CropListing | null>(null);
  const [selectedOfferListingId, setSelectedOfferListingId] = useState('');
  const [proposedOfferCrop, setProposedOfferCrop] = useState('');
  const [proposedOfferQty, setProposedOfferQty] = useState('100 kg');
  const [proposedRequestQty, setProposedRequestQty] = useState('');
  const [proposedMessage, setProposedMessage] = useState('');
  const [aiRatioAdvice, setAiRatioAdvice] = useState<{
    indicativeRatio?: string;
    fairnessNote?: string;
  } | null>(null);
  const [loadingAdvice, setLoadingAdvice] = useState(false);
  const [sendingRequest, setSendingRequest] = useState(false);

  // Chat Drawer & Messages Page selection
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [selectedMessageConvId, setSelectedMessageConvId] = useState<string | null>(null);

  // Fetch baseline market reference prices for Smart Barter ratio suggestions
  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/market-prices');
        if (res.ok) {
          const data = (await res.json()) as { records?: MarketPriceRecord[] };
          setReferencePrices(data.records || []);
        }
      } catch {
        // Optional helper
      }
    })();
  }, []);

  // Firestore real-time listeners (only when profile exists)
  useEffect(() => {
    if (!profile) {
      setDataLoading(false);
      return;
    }

    setDataLoading(true);

    const qActive = query(collection(db, 'crop_listings'), where('status', '==', 'active'));
    const unsubActive = onSnapshot(
      qActive,
      (snap) => {
        setActiveMarketplaceListings(snap.docs.map((d) => d.data() as CropListing));
        setDataLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'crop_listings')
    );

    const qMine = query(collection(db, 'crop_listings'), where('farmerId', '==', userId));
    const unsubMine = onSnapshot(
      qMine,
      (snap) => setMyListings(snap.docs.map((d) => d.data() as CropListing)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'crop_listings')
    );

    const qPosts = query(collection(db, 'community_posts'), where('status', '==', 'available'));
    const unsubPosts = onSnapshot(
      qPosts,
      (snap) => setActiveCommunityPosts(snap.docs.map((d) => d.data() as CommunityPost)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'community_posts')
    );

    const qMyPosts = query(collection(db, 'community_posts'), where('farmerId', '==', userId));
    const unsubMyPosts = onSnapshot(
      qMyPosts,
      (snap) => setMyCommunityPosts(snap.docs.map((d) => d.data() as CommunityPost)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'community_posts')
    );

    const qBarterSent = query(collection(db, 'barter_requests'), where('farmerAId', '==', userId));
    const qBarterRecv = query(collection(db, 'barter_requests'), where('farmerBId', '==', userId));

    let sentList: BarterRequest[] = [];
    let recvList: BarterRequest[] = [];
    const syncBarter = () => {
      const merged = new Map<string, BarterRequest>();
      [...sentList, ...recvList].forEach((r) => merged.set(r.requestId, r));
      const sorted = Array.from(merged.values()).sort((a, b) => {
        const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
        const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
        return tb - ta;
      });
      setBarterRequests(sorted);
    };

    const unsubSent = onSnapshot(
      qBarterSent,
      (snap) => {
        sentList = snap.docs.map((d) => d.data() as BarterRequest);
        syncBarter();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'barter_requests')
    );

    const unsubRecv = onSnapshot(
      qBarterRecv,
      (snap) => {
        recvList = snap.docs.map((d) => d.data() as BarterRequest);
        syncBarter();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'barter_requests')
    );

    const qRespRecv = query(
      collection(db, 'community_responses'),
      where('postOwnerId', '==', userId)
    );
    const qRespSent = query(
      collection(db, 'community_responses'),
      where('responderId', '==', userId)
    );

    let respRecvList: CommunityResponse[] = [];
    let respSentList: CommunityResponse[] = [];
    const syncResponses = () => {
      const merged = new Map<string, CommunityResponse>();
      [...respRecvList, ...respSentList].forEach((r) => merged.set(r.responseId, r));
      const sorted = Array.from(merged.values()).sort(
        (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
      );
      setCommunityResponses(sorted);
    };

    const unsubRespRecv = onSnapshot(
      qRespRecv,
      (snap) => {
        respRecvList = snap.docs.map((d) => d.data() as CommunityResponse);
        syncResponses();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'community_responses')
    );

    const unsubRespSent = onSnapshot(
      qRespSent,
      (snap) => {
        respSentList = snap.docs.map((d) => d.data() as CommunityResponse);
        syncResponses();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'community_responses')
    );

    const qInq = query(collection(db, 'community_inquiries'), where('farmerId', '==', userId));
    const unsubInq = onSnapshot(
      qInq,
      (snap) => setIncomingInquiries(snap.docs.map((d) => d.data() as CommunityInquiry)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'community_inquiries')
    );

    const qConv = query(
      collection(db, 'conversations'),
      where('participantIds', 'array-contains', userId)
    );
    const unsubConv = onSnapshot(
      qConv,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Conversation);
        list.sort((a, b) => {
          const ta = getTimestampMillis(a.updatedAt) || getTimestampMillis(a.createdAt);
          const tb = getTimestampMillis(b.updatedAt) || getTimestampMillis(b.createdAt);
          return tb - ta;
        });
        setConversations(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'conversations')
    );

    const qNotif = query(collection(db, 'notifications'), where('recipientId', '==', userId));
    const unsubNotif = onSnapshot(
      qNotif,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as AppNotification);
        list.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
        setNotifications(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    return () => {
      unsubActive();
      unsubMine();
      unsubPosts();
      unsubMyPosts();
      unsubSent();
      unsubRecv();
      unsubRespRecv();
      unsubRespSent();
      unsubInq();
      unsubConv();
      unsubNotif();
    };
  }, [profile, userId]);

  // Other farmers' active barter listings
  const otherBarterListings = useMemo(() => {
    return activeMarketplaceListings.filter(
      (l) => l.listingType === 'barter' && l.farmerId !== userId
    );
  }, [activeMarketplaceListings, userId]);

  // Smart Barter Matching: My active barter listings <-> Other farmer's active barter listings
  const smartMatches = useMemo(() => {
    const myBarter = myListings.filter((l) => l.listingType === 'barter' && l.status === 'active');
    const matches: Array<{ mine: CropListing; theirs: CropListing }> = [];
    for (const mine of myBarter) {
      for (const theirs of otherBarterListings) {
        if (barterListingsMatch(mine, theirs)) {
          matches.push({ mine, theirs });
        }
      }
    }
    return matches;
  }, [myListings, otherBarterListings]);

  // Auto-generate account-linked notification when a new smart barter match is found
  useEffect(() => {
    if (!profile || smartMatches.length === 0) return;

    for (const { mine, theirs } of smartMatches) {
      const pairKey = `${mine.listingId}_${theirs.listingId}`;
      if (notifiedMatchKeysRef.current.has(pairKey)) continue;
      const alreadyNotified = notifications.some(
        (n) =>
          n.type === 'barter_match_found' &&
          (n.relatedRefId === theirs.listingId || n.relatedRefId === mine.listingId)
      );
      if (alreadyNotified) {
        notifiedMatchKeysRef.current.add(pairKey);
        continue;
      }

      notifiedMatchKeysRef.current.add(pairKey);
      const notifId = generateDocId('notif');
      void setDoc(doc(db, 'notifications', notifId), {
        notificationId: notifId,
        recipientId: userId,
        senderId: userId,
        senderName: profile.name.slice(0, 120),
        type: 'barter_match_found' as NotificationType,
        title: 'Great! A barter match has been found.',
        message: `${theirs.farmerName} (${theirs.district}) has ${theirs.quantity} ${theirs.unit} ${theirs.cropName} and needs ${theirs.requiredCrop}.`,
        relatedTab: 'barter',
        relatedRefId: theirs.listingId,
        isRead: false,
        createdAt: serverTimestamp(),
      }).catch(() => {
        // Non-blocking notification helper
      });
    }
  }, [profile, smartMatches, notifications, userId]);

  // Step 10 Auto-Reconciliation: When a barter request is marked 'completed' by either farmer,
  // ensure our own linked crop listing and community post automatically transition to completed/exchanged.
  useEffect(() => {
    if (!profile) return;
    const completedReqs = barterRequests.filter((r) => r.status === 'completed');
    for (const req of completedReqs) {
      if (reconciledCompletedIdsRef.current.has(req.requestId)) continue;

      const myInvolvedListingIds = [req.targetListingId, req.offeredListingId].filter(Boolean);
      const ownActiveToClose = myListings.filter(
        (l) => l.status === 'active' && myInvolvedListingIds.includes(l.listingId)
      );
      const ownPostsToClose = myCommunityPosts.filter(
        (p) => p.status === 'available' && myInvolvedListingIds.includes(p.linkedListingId)
      );

      if (ownActiveToClose.length === 0 && ownPostsToClose.length === 0) {
        reconciledCompletedIdsRef.current.add(req.requestId);
        continue;
      }

      reconciledCompletedIdsRef.current.add(req.requestId);
      for (const l of ownActiveToClose) {
        void updateDoc(doc(db, 'crop_listings', l.listingId), {
          farmerName: profile.name.slice(0, 100),
          farmerAvatarUrl: (profile.avatarUrl || '').slice(0, 150000),
          cropName: l.cropName,
          quantity: l.quantity,
          unit: l.unit,
          imageUrl: l.imageUrl || '',
          cropCondition: l.cropCondition,
          requiredCrop: l.requiredCrop || '',
          requiredQuantity: l.requiredQuantity || '',
          cashPreference: l.cashPreference || '',
          expectedPrice: l.expectedPrice || 0,
          availableDate: l.availableDate || '',
          notes: l.notes || '',
          status: 'completed',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      for (const p of ownPostsToClose) {
        void updateDoc(doc(db, 'community_posts', p.postId), {
          farmerName: profile.name.slice(0, 100),
          farmerAvatarUrl: (profile.avatarUrl || '').slice(0, 150000),
          district: profile.district.slice(0, 60),
          village: profile.village.slice(0, 100),
          postCategory: p.postCategory,
          productName: p.productName,
          quantity: p.quantity,
          expectedPrice: p.expectedPrice,
          barterPreference: p.barterPreference,
          productImageUrl: p.productImageUrl,
          description: p.description,
          status: 'exchanged',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    }
  }, [profile, barterRequests, myListings, myCommunityPosts]);

  const filteredPartners = useMemo(() => {
    const q = partnerSearch.trim().toLowerCase();
    if (!q) return otherBarterListings;
    return otherBarterListings.filter(
      (l) =>
        l.cropName.toLowerCase().includes(q) ||
        l.requiredCrop.toLowerCase().includes(q) ||
        l.district.toLowerCase().includes(q) ||
        l.locality.toLowerCase().includes(q) ||
        l.farmerName.toLowerCase().includes(q)
    );
  }, [otherBarterListings, partnerSearch]);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
      setShowLogoutConfirm(false);
    }
  };

  // If farmer is not registered yet, render FarmerRegistrationForm immediately
  if (!profile) {
    return (
      <div className="min-h-screen bg-[#FBF8F1] py-8 px-5 space-y-4">
        <div className="max-w-2xl mx-auto flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onToggleLanguage}
            className="px-3 py-1.5 rounded-xl border border-[#DCE4D7] bg-white text-xs font-semibold cursor-pointer"
          >
            {language === 'en' ? 'ಕನ್ನಡ' : 'English'}
          </button>
          <button
            type="button"
            onClick={() => setShowLogoutConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-red-200 bg-white text-red-700 text-xs font-semibold hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.logoutBtn}</span>
          </button>
        </div>
        <FarmerRegistrationForm
          userId={userId}
          defaultName={userDisplayName}
          defaultEmail={userEmail}
          accountType={accountType}
          language={language}
          onSaved={onProfileUpdated}
          onBack={onBackToLanding}
        />
        <LogoutConfirmModal
          open={showLogoutConfirm}
          language={language}
          loading={loggingOut}
          onCancel={() => setShowLogoutConfirm(false)}
          onConfirm={() => void handleConfirmLogout()}
        />
      </div>
    );
  }

  const sendNotification = async (params: {
    recipientId: string;
    type: NotificationType;
    title: string;
    message: string;
    relatedTab: 'barter' | 'community' | 'messages' | 'profile';
    relatedRefId: string;
    relatedProduct?: string;
    relatedRequestId?: string;
    relatedPostId?: string;
    conversationId?: string;
  }) => {
    const notificationId = generateDocId('notif');
    try {
      await setDoc(doc(db, 'notifications', notificationId), {
        notificationId,
        recipientId: params.recipientId,
        senderId: userId,
        senderName: profile.name.slice(0, 120),
        senderAvatarUrl: (profile.avatarUrl || '').slice(0, 150000),
        senderDistrict: (profile.district || '').slice(0, 60),
        senderVillage: (profile.village || '').slice(0, 100),
        type: params.type,
        title: params.title.slice(0, 140),
        message: params.message.slice(0, 400),
        relatedTab: params.relatedTab,
        relatedRefId: params.relatedRefId.slice(0, 128),
        relatedProduct: (params.relatedProduct || '').slice(0, 120),
        relatedRequestId: (params.relatedRequestId || '').slice(0, 128),
        relatedPostId: (params.relatedPostId || '').slice(0, 128),
        conversationId: (params.conversationId || '').slice(0, 128),
        isRead: false,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Do not break primary action if notification write is throttled
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setFormErr(null);
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageUrl(compressed);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handlePublishListing = async (listingType: 'barter' | 'sale', e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);
    setFormMsg(null);

    const qtyNum = Number(quantity);
    const priceNum = Number(expectedPrice) || 0;
    if (!cropName.trim() || isNaN(qtyNum) || qtyNum <= 0) {
      setFormErr('Please enter a valid crop name and positive quantity.');
      return;
    }
    if (listingType === 'barter' && !requiredCrop.trim()) {
      setFormErr('Please specify which crop you would like in exchange.');
      return;
    }

    setSavingListing(true);
    const listingId = editingListingId || generateDocId('crop');
    const linkedPostId = `post_${listingId}`.slice(0, 64);
    const cleanCrop = cropName.trim().slice(0, 80);
    const cleanReqCrop = listingType === 'barter' ? requiredCrop.trim().slice(0, 80) : '';
    const cleanReqQty = listingType === 'barter' ? requiredQuantity.trim().slice(0, 50) : '';
    const cleanAvatar = (profile.avatarUrl || '').slice(0, 150000);

    try {
      if (editingListingId) {
        await updateDoc(doc(db, 'crop_listings', editingListingId), {
          farmerName: profile.name.slice(0, 100),
          farmerAvatarUrl: cleanAvatar,
          cropName: cleanCrop,
          quantity: qtyNum,
          unit,
          imageUrl: imageUrl.slice(0, 250000),
          cropCondition,
          requiredCrop: cleanReqCrop,
          requiredQuantity: cleanReqQty,
          cashPreference: listingType === 'barter' ? cashPreference.trim().slice(0, 120) : '',
          expectedPrice: listingType === 'sale' ? Math.max(0, priceNum) : 0,
          availableDate: availableDate.slice(0, 30),
          notes: notes.trim().slice(0, 300),
          status: 'active',
          updatedAt: serverTimestamp(),
        });

        const existingLinkedPost = myCommunityPosts.find(
          (p) => p.linkedListingId === editingListingId
        );
        if (existingLinkedPost && existingLinkedPost.status !== 'exchanged') {
          await updateDoc(doc(db, 'community_posts', existingLinkedPost.postId), {
            farmerName: profile.name.slice(0, 100),
            farmerAvatarUrl: cleanAvatar,
            district: profile.district.slice(0, 60),
            village: profile.village.slice(0, 100),
            postCategory: listingType === 'barter' ? 'barter_request' : 'product_available',
            productName: cleanCrop,
            quantity: `${qtyNum} ${unit}`.slice(0, 50),
            expectedPrice: listingType === 'sale' ? Math.max(0, priceNum) : 0,
            barterPreference:
              listingType === 'barter'
                ? `${cleanReqQty ? cleanReqQty + ' ' : ''}${cleanReqCrop}`.slice(0, 120)
                : '',
            productImageUrl: imageUrl.slice(0, 200000),
            description: (
              notes.trim() ||
              (listingType === 'barter'
                ? `Looking to exchange ${qtyNum} ${unit} ${cleanCrop} for ${cleanReqQty || ''} ${cleanReqCrop}.`
                : `Available surplus ${cleanCrop} (${cropCondition}) from ${profile.district}.`)
            ).slice(0, 400),
            status: 'available',
            updatedAt: serverTimestamp(),
          });
        }
        setFormMsg('Listing and Community Feed post updated!');
      } else {
        await setDoc(doc(db, 'crop_listings', listingId), {
          listingId,
          farmerId: userId,
          farmerName: profile.name.slice(0, 100),
          farmerAvatarUrl: cleanAvatar,
          state: profile.state.slice(0, 60),
          district: profile.district.slice(0, 60),
          locality: profile.village.slice(0, 100),
          cropName: cleanCrop,
          quantity: qtyNum,
          unit,
          imageUrl: imageUrl.slice(0, 250000),
          cropCondition,
          listingType,
          requiredCrop: cleanReqCrop,
          requiredQuantity: cleanReqQty,
          cashPreference: listingType === 'barter' ? cashPreference.trim().slice(0, 120) : '',
          expectedPrice: listingType === 'sale' ? Math.max(0, priceNum) : 0,
          availableDate: availableDate.slice(0, 30),
          notes: notes.trim().slice(0, 300),
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // Automatically mirror into District-Wise Community Feed
        await setDoc(doc(db, 'community_posts', linkedPostId), {
          postId: linkedPostId,
          farmerId: userId,
          farmerName: profile.name.slice(0, 100),
          farmerAvatarUrl: cleanAvatar,
          state: profile.state.slice(0, 60),
          district: profile.district.slice(0, 60),
          village: profile.village.slice(0, 100),
          postCategory: listingType === 'barter' ? 'barter_request' : 'product_available',
          productName: cleanCrop,
          quantity: `${qtyNum} ${unit}`.slice(0, 50),
          expectedPrice: listingType === 'sale' ? Math.max(0, priceNum) : 0,
          barterPreference:
            listingType === 'barter'
              ? `${cleanReqQty ? cleanReqQty + ' ' : ''}${cleanReqCrop}`.slice(0, 120)
              : '',
          productImageUrl: imageUrl.slice(0, 200000),
          description: (
            notes.trim() ||
            (listingType === 'barter'
              ? `Looking to exchange ${qtyNum} ${unit} ${cleanCrop} for ${cleanReqQty || ''} ${cleanReqCrop}.`
              : `${qtyNum} ${unit} of ${cleanCrop} (${cropCondition}) available in ${profile.district}.`)
          ).slice(0, 400),
          linkedListingId: listingId,
          status: 'available',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // If barter, check if any other farmer already matches and notify them
        if (listingType === 'barter') {
          const newMine: CropListing = {
            listingId,
            farmerId: userId,
            farmerName: profile.name,
            state: profile.state,
            district: profile.district,
            locality: profile.village,
            cropName: cleanCrop,
            quantity: qtyNum,
            unit,
            imageUrl,
            cropCondition,
            listingType: 'barter',
            requiredCrop: cleanReqCrop,
            requiredQuantity: cleanReqQty,
            cashPreference,
            expectedPrice: 0,
            availableDate,
            notes,
            status: 'active',
          };
          const matchedPartners = otherBarterListings.filter((theirs) =>
            barterListingsMatch(newMine, theirs)
          );
          for (const partner of matchedPartners.slice(0, 5)) {
            await sendNotification({
              recipientId: partner.farmerId,
              type: 'barter_match_found',
              title: 'Great! A barter match has been found.',
              message: `${profile.name} (${profile.district}) listed ${qtyNum} ${unit} ${cleanCrop} and wants ${cleanReqCrop}.`,
              relatedTab: 'barter',
              relatedRefId: listingId,
            });
          }
          setFormMsg(
            matchedPartners.length > 0
              ? `Surplus crop published & shared to Community Feed! ${t.barterMatchBanner}`
              : 'Surplus crop published for Barter Exchange & synced to Community Feed!'
          );
        } else {
          setFormMsg('Surplus crop published & automatically shared to District Community Feed!');
        }
      }

      setEditingListingId(null);
      setImageUrl('');
      setNotes('');
      setCashPreference('');
      setShowAddBarterForm(false);
      setShowAddSaleForm(false);
    } catch (err) {
      try {
        handleFirestoreError(
          err,
          editingListingId ? OperationType.UPDATE : OperationType.CREATE,
          `crop_listings/${listingId}`
        );
      } catch (wrapped) {
        setFormErr(wrapped instanceof Error ? wrapped.message : 'Failed to publish listing.');
      }
    } finally {
      setSavingListing(false);
    }
  };

  const startEditListing = (l: CropListing) => {
    setEditingListingId(l.listingId);
    setCropName(l.cropName);
    setQuantity(String(l.quantity));
    setUnit(l.unit);
    setCropCondition(l.cropCondition);
    setRequiredCrop(l.requiredCrop || 'Rice (Paddy)');
    setRequiredQuantity(l.requiredQuantity || '50 kg');
    setCashPreference(l.cashPreference || '');
    setExpectedPrice(String(l.expectedPrice || 0));
    setAvailableDate(l.availableDate || new Date().toISOString().slice(0, 10));
    setNotes(l.notes || '');
    setImageUrl(l.imageUrl || '');
    if (l.listingType === 'barter') {
      setShowAddBarterForm(true);
      setShowAddSaleForm(false);
    } else {
      setShowAddSaleForm(true);
      setShowAddBarterForm(false);
    }
  };

  const handleDeleteListing = async (listingId: string) => {
    try {
      await deleteDoc(doc(db, 'crop_listings', listingId));
      const linkedPosts = myCommunityPosts.filter((p) => p.linkedListingId === listingId);
      for (const p of linkedPosts) {
        await deleteDoc(doc(db, 'community_posts', p.postId));
      }
      setFormMsg('Listing removed from Barter and Community Feed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `crop_listings/${listingId}`);
    }
  };

  const findActiveRequestForListing = (listingId: string) => {
    return barterRequests.find(
      (r) =>
        (r.targetListingId === listingId || r.offeredListingId === listingId) &&
        (r.status === 'pending' || r.status === 'accepted')
    );
  };

  const openBarterConnectModal = (partnerListing: CropListing, myMatchListing?: CropListing) => {
    const existingActive = findActiveRequestForListing(partnerListing.listingId);
    if (existingActive) {
      setFormMsg(
        `You already have an active (${existingActive.status}) exchange request for ${partnerListing.cropName} with ${partnerListing.farmerName}. Check Requests below.`
      );
      return;
    }

    const fallbackMyBarter = myListings.find(
      (l) =>
        l.listingType === 'barter' &&
        l.status === 'active' &&
        cropsMatch(l.cropName, partnerListing.requiredCrop)
    );
    const chosenMine = myMatchListing || fallbackMyBarter;

    setSelectedPartnerListing(partnerListing);
    setSelectedOfferListingId(chosenMine?.listingId || '');
    setProposedOfferCrop(
      chosenMine?.cropName || partnerListing.requiredCrop || profile.mainCrops[0] || 'Tomato'
    );
    setProposedOfferQty(
      chosenMine
        ? `${chosenMine.quantity} ${chosenMine.unit}`
        : partnerListing.requiredQuantity || '100 kg'
    );
    setProposedRequestQty(`${partnerListing.quantity} ${partnerListing.unit}`);
    setProposedMessage(
      `Namaskara ${partnerListing.farmerName}, I have ${
        chosenMine ? `${chosenMine.quantity} ${chosenMine.unit} ${chosenMine.cropName}` : partnerListing.requiredCrop
      } and would like to exchange with your ${partnerListing.quantity} ${partnerListing.unit} ${
        partnerListing.cropName
      }.`
    );
    setAiRatioAdvice(null);
  };

  const fetchAiRatioAdvice = async () => {
    if (!selectedPartnerListing) return;
    setLoadingAdvice(true);
    try {
      const pA = referencePrices.find((p) => cropsMatch(p.cropName, proposedOfferCrop))?.modalPrice;
      const pB = referencePrices.find((p) =>
        cropsMatch(p.cropName, selectedPartnerListing.cropName)
      )?.modalPrice;
      const res = await fetch('/api/barter-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cropOffered: proposedOfferCrop,
          cropRequested: selectedPartnerListing.cropName,
          priceOfferedPerQuintal: pA,
          priceRequestedPerQuintal: pB,
          language,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          indicativeRatio?: string;
          fairnessNote?: string;
        };
        setAiRatioAdvice(data);
      }
    } finally {
      setLoadingAdvice(false);
    }
  };

  const handleSendBarterRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartnerListing) return;

    const existingActive = findActiveRequestForListing(selectedPartnerListing.listingId);
    if (existingActive) {
      setFormErr('An active exchange request already exists for this listing.');
      setSelectedPartnerListing(null);
      return;
    }

    setSendingRequest(true);
    const requestId = generateDocId('barter');
    const ratioNote = estimateBarterRatio(
      proposedOfferCrop,
      selectedPartnerListing.cropName,
      referencePrices
    );

    try {
      await setDoc(doc(db, 'barter_requests', requestId), {
        requestId,
        farmerAId: userId,
        farmerAName: profile.name.slice(0, 100),
        farmerADistrict: profile.district.slice(0, 60),
        farmerAAvatarUrl: (profile.avatarUrl || '').slice(0, 150000),
        farmerAVillage: profile.village.slice(0, 100),
        farmerBId: selectedPartnerListing.farmerId,
        farmerBName: selectedPartnerListing.farmerName.slice(0, 100),
        farmerBDistrict: selectedPartnerListing.district.slice(0, 60),
        farmerBAvatarUrl: (selectedPartnerListing.farmerAvatarUrl || '').slice(0, 150000),
        farmerBVillage: selectedPartnerListing.locality.slice(0, 100),
        targetListingId: selectedPartnerListing.listingId,
        offeredListingId: selectedOfferListingId.slice(0, 128),
        cropOffered: proposedOfferCrop.trim().slice(0, 80),
        offeredQuantity: proposedOfferQty.trim().slice(0, 50),
        cropRequested: selectedPartnerListing.cropName.slice(0, 80),
        requestedQuantity: proposedRequestQty.trim().slice(0, 50),
        suggestedRatioNote: ratioNote.slice(0, 250),
        message: proposedMessage.trim().slice(0, 500),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await sendNotification({
        recipientId: selectedPartnerListing.farmerId,
        type: 'barter_request_received',
        title: `${profile.name} from ${profile.district} sent a barter exchange request`,
        message: `${profile.name} (${profile.district}) offered ${proposedOfferQty} ${proposedOfferCrop} for your ${proposedRequestQty} ${selectedPartnerListing.cropName}.`,
        relatedTab: 'barter',
        relatedRefId: requestId,
        relatedProduct: `${proposedOfferCrop} ↔ ${selectedPartnerListing.cropName}`,
        relatedRequestId: requestId,
      });

      setFormMsg(
        `Exchange request sent to ${selectedPartnerListing.farmerName}! They have been notified in real time.`
      );
      setSelectedPartnerListing(null);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `barter_requests/${requestId}`);
      } catch (wrapped) {
        setFormErr(wrapped instanceof Error ? wrapped.message : 'Failed to send request.');
      }
    } finally {
      setSendingRequest(false);
    }
  };

  const ensureBarterConversationWithSystemMsg = async (
    req: BarterRequest,
    systemText: string
  ): Promise<string> => {
    const partnerId = req.farmerAId === userId ? req.farmerBId : req.farmerAId;
    const partnerName = req.farmerAId === userId ? req.farmerBName : req.farmerAName;
    const partnerAvatar =
      req.farmerAId === userId ? req.farmerBAvatarUrl || '' : req.farmerAAvatarUrl || '';
    const partnerDistrict =
      req.farmerAId === userId ? req.farmerBDistrict : req.farmerADistrict;
    const partnerVillage =
      req.farmerAId === userId ? req.farmerBVillage || '' : req.farmerAVillage || '';

    const existing = findMatchingConversation(conversations, {
      currentUserId: userId,
      otherId: partnerId,
      contextType: 'barter',
      contextRefId: req.requestId,
      relatedRequestId: req.requestId,
    });

    const convId =
      existing?.conversationId ||
      buildConversationId('barter', req.requestId, userId, partnerId);
    const messageId = generateDocId('msg');
    const participants = existing?.participantIds || [userId, partnerId];

    if (existing) {
      const isPartyA = existing.partyAId === userId;
      const partnerUnread = isPartyA
        ? existing.unreadCountB ?? 0
        : existing.unreadCountA ?? 0;
      await updateDoc(doc(db, 'conversations', convId), {
        lastMessage: systemText.slice(0, 500),
        lastSenderId: userId,
        [isPartyA ? 'unreadCountB' : 'unreadCountA']: partnerUnread + 1,
        updatedAt: serverTimestamp(),
      });
    } else {
      const newConv = buildConversationDocument({
        conversationId: convId,
        partyAId: userId,
        partyAName: profile.name,
        partyAAvatarUrl: profile.avatarUrl,
        partyADistrict: profile.district,
        partyAVillage: profile.village,
        partyBId: partnerId,
        partyBName: partnerName,
        partyBAvatarUrl: partnerAvatar,
        partyBDistrict: partnerDistrict,
        partyBVillage: partnerVillage,
        contextType: 'barter',
        contextRefId: req.requestId,
        relatedRequestId: req.requestId,
        relatedPostId: '',
        contextTitle: `${req.cropOffered} ↔ ${req.cropRequested}`,
        lastMessage: systemText,
        lastSenderId: userId,
        unreadCountA: 0,
        unreadCountB: 1,
      });
      await setDoc(doc(db, 'conversations', convId), {
        ...newConv,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await setDoc(doc(db, `conversations/${convId}/messages/${messageId}`), {
      messageId,
      senderId: userId,
      senderName: profile.name.slice(0, 120),
      receiverId: partnerId,
      participantIds: participants,
      message: systemText.slice(0, 1000),
      readStatus: false,
      messageType: 'system',
      timestamp: serverTimestamp(),
    });

    return convId;
  };

  const updateBarterStatus = async (
    req: BarterRequest,
    newStatus: 'accepted' | 'rejected' | 'completed' | 'cancelled'
  ) => {
    try {
      await updateDoc(doc(db, 'barter_requests', req.requestId), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });

      const partnerId = req.farmerAId === userId ? req.farmerBId : req.farmerAId;

      if (newStatus === 'completed') {
        // Mark our own involved listing(s) and linked community post(s) as completed/exchanged
        const involvedIds = [req.targetListingId, req.offeredListingId].filter(Boolean);
        for (const l of myListings) {
          if (l.status === 'active' && involvedIds.includes(l.listingId)) {
            await updateDoc(doc(db, 'crop_listings', l.listingId), {
              farmerName: profile.name.slice(0, 100),
              farmerAvatarUrl: (profile.avatarUrl || '').slice(0, 150000),
              cropName: l.cropName,
              quantity: l.quantity,
              unit: l.unit,
              imageUrl: l.imageUrl || '',
              cropCondition: l.cropCondition,
              requiredCrop: l.requiredCrop || '',
              requiredQuantity: l.requiredQuantity || '',
              cashPreference: l.cashPreference || '',
              expectedPrice: l.expectedPrice || 0,
              availableDate: l.availableDate || '',
              notes: l.notes || '',
              status: 'completed',
              updatedAt: serverTimestamp(),
            });
          }
        }
        for (const p of myCommunityPosts) {
          if (p.status === 'available' && involvedIds.includes(p.linkedListingId)) {
            await updateDoc(doc(db, 'community_posts', p.postId), {
              farmerName: profile.name.slice(0, 100),
              farmerAvatarUrl: (profile.avatarUrl || '').slice(0, 150000),
              district: profile.district.slice(0, 60),
              village: profile.village.slice(0, 100),
              postCategory: p.postCategory,
              productName: p.productName,
              quantity: p.quantity,
              expectedPrice: p.expectedPrice,
              barterPreference: p.barterPreference,
              productImageUrl: p.productImageUrl,
              description: p.description,
              status: 'exchanged',
              updatedAt: serverTimestamp(),
            });
          }
        }
        const convId = await ensureBarterConversationWithSystemMsg(
          req,
          `Exchange Completed! ${profile.name} (${profile.district}) marked the barter exchange (${req.offeredQuantity} ${req.cropOffered} ↔ ${req.requestedQuantity} ${req.cropRequested}) as completed.`
        );
        await sendNotification({
          recipientId: partnerId,
          type: 'exchange_completed',
          title: `Barter Exchange Completed!`,
          message: `${profile.name} marked the exchange (${req.offeredQuantity} ${req.cropOffered} ↔ ${req.requestedQuantity} ${req.cropRequested}) as completed.`,
          relatedTab: 'barter',
          relatedRefId: req.requestId,
          relatedProduct: `${req.cropOffered} ↔ ${req.cropRequested}`,
          relatedRequestId: req.requestId,
          conversationId: convId,
        });
        setFormMsg(
          'Barter exchange marked as completed! Both listings will update as exchanged and leave active availability.'
        );
      } else if (newStatus === 'accepted') {
        const convId = await ensureBarterConversationWithSystemMsg(
          req,
          `Exchange Accepted! ${profile.name} (${profile.district}) accepted the barter exchange (${req.offeredQuantity} ${req.cropOffered} ↔ ${req.requestedQuantity} ${req.cropRequested}). Use this private chat to coordinate harvest quality, pickup location, and completion.`
        );
        await sendNotification({
          recipientId: partnerId,
          type: 'barter_status_changed',
          title: `Barter Request Accepted by ${profile.name}!`,
          message: `${profile.name} (${profile.district}) accepted ${req.offeredQuantity} ${req.cropOffered} ↔ ${req.requestedQuantity} ${req.cropRequested}. Open chat to coordinate pickup!`,
          relatedTab: 'barter',
          relatedRefId: req.requestId,
          relatedProduct: `${req.cropOffered} ↔ ${req.cropRequested}`,
          relatedRequestId: req.requestId,
          conversationId: convId,
        });
        setFormMsg(
          'Barter request accepted! An exchange confirmation message was sent to your private chat.'
        );
      } else {
        const statusTitle =
          newStatus === 'rejected'
            ? `Barter Request Declined by ${profile.name}`
            : `Barter Request Cancelled by ${profile.name}`;
        await sendNotification({
          recipientId: partnerId,
          type: 'barter_status_changed',
          title: statusTitle,
          message: `${req.offeredQuantity} ${req.cropOffered} ↔ ${req.requestedQuantity} ${req.cropRequested} is now ${newStatus}.`,
          relatedTab: 'barter',
          relatedRefId: req.requestId,
          relatedProduct: `${req.cropOffered} ↔ ${req.cropRequested}`,
          relatedRequestId: req.requestId,
        });
        setFormMsg(`Barter request marked as ${newStatus}.`);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `barter_requests/${req.requestId}`);
    }
  };

  const updateInquiryStatus = async (
    inq: CommunityInquiry,
    newStatus: 'accepted' | 'rejected' | 'completed'
  ) => {
    try {
      await updateDoc(doc(db, 'community_inquiries', inq.inquiryId), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
      await sendNotification({
        recipientId: inq.companyId,
        type: newStatus === 'completed' ? 'exchange_completed' : 'barter_status_changed',
        title: `Inquiry ${newStatus} by ${profile.name}`,
        message: `${profile.name} updated your inquiry for ${inq.cropName} (${inq.requiredQuantity}) to ${newStatus}.`,
        relatedTab: 'community',
        relatedRefId: inq.inquiryId,
        relatedProduct: inq.cropName,
      });
      setFormMsg(`Purchase inquiry marked as ${newStatus}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `community_inquiries/${inq.inquiryId}`);
    }
  };

  const openOrCreateConversation = async (params: {
    otherId: string;
    otherName: string;
    otherAvatarUrl?: string;
    otherDistrict?: string;
    otherVillage?: string;
    contextType: 'barter' | 'community';
    contextRefId: string;
    relatedRequestId?: string;
    relatedPostId?: string;
    contextTitle: string;
    preferMessagesTab?: boolean;
  }) => {
    if (!params.otherId || params.otherId === userId) return;

    const existing = findMatchingConversation(conversations, {
      currentUserId: userId,
      otherId: params.otherId,
      contextType: params.contextType,
      contextRefId: params.contextRefId,
      relatedRequestId: params.relatedRequestId,
      relatedPostId: params.relatedPostId,
    });
    if (existing) {
      setSelectedMessageConvId(existing.conversationId);
      if (params.preferMessagesTab) {
        setActiveTab('messages');
        setActiveConversation(null);
      } else {
        setActiveConversation(existing);
      }
      return;
    }

    const primaryRef =
      params.contextType === 'barter'
        ? params.relatedRequestId || params.contextRefId
        : params.relatedPostId || params.contextRefId;
    const conversationId = buildConversationId(
      params.contextType,
      primaryRef,
      userId,
      params.otherId
    );
    const newConv = buildConversationDocument({
      conversationId,
      partyAId: userId,
      partyAName: profile.name,
      partyAAvatarUrl: profile.avatarUrl,
      partyADistrict: profile.district,
      partyAVillage: profile.village,
      partyBId: params.otherId,
      partyBName: params.otherName,
      partyBAvatarUrl: params.otherAvatarUrl,
      partyBDistrict: params.otherDistrict,
      partyBVillage: params.otherVillage,
      contextType: params.contextType,
      contextRefId: params.contextRefId,
      relatedRequestId:
        params.relatedRequestId ||
        (params.contextType === 'barter' ? params.contextRefId : ''),
      relatedPostId:
        params.relatedPostId ||
        (params.contextType === 'community' && params.contextRefId.startsWith('post_')
          ? params.contextRefId
          : ''),
      contextTitle: params.contextTitle,
      lastMessage: '',
      lastSenderId: '',
      unreadCountA: 0,
      unreadCountB: 0,
    });

    try {
      await setDoc(doc(db, 'conversations', conversationId), {
        ...newConv,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSelectedMessageConvId(conversationId);
      if (params.preferMessagesTab) {
        setActiveTab('messages');
        setActiveConversation(null);
      } else {
        setActiveConversation(newConv);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `conversations/${conversationId}`);
    }
  };

  const markSingleNotificationRead = async (notificationId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
    } catch {
      // Ignore non-critical read toggle errors
    }
  };

  const deleteNotificationById = async (notificationId: string) => {
    try {
      await deleteDoc(doc(db, 'notifications', notificationId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `notifications/${notificationId}`);
    }
  };

  const handleNotificationClick = async (notif: AppNotification) => {
    setShowNotifications(false);
    setShowNotificationCenter(false);
    if (!notif.isRead) {
      void markSingleNotificationRead(notif.notificationId);
    }

    // 1. New message -> open the exact private conversation in Messages
    if (notif.type === 'new_message' || notif.relatedTab === 'messages') {
      const targetConv = findMatchingConversation(conversations, {
        currentUserId: userId,
        otherId: notif.senderId,
        contextType: notif.relatedRequestId ? 'barter' : 'community',
        contextRefId:
          notif.relatedRequestId || notif.relatedPostId || notif.relatedRefId,
        relatedRequestId: notif.relatedRequestId,
        relatedPostId: notif.relatedPostId,
        conversationId: notif.conversationId || notif.relatedRefId,
      });
      if (targetConv) {
        setActiveTab('messages');
        setSelectedMessageConvId(targetConv.conversationId);
        return;
      }
      await openOrCreateConversation({
        otherId: notif.senderId,
        otherName: notif.senderName,
        otherAvatarUrl: notif.senderAvatarUrl,
        otherDistrict: notif.senderDistrict,
        otherVillage: notif.senderVillage,
        contextType: notif.relatedRequestId ? 'barter' : 'community',
        contextRefId:
          notif.relatedRequestId || notif.relatedPostId || notif.relatedRefId,
        relatedRequestId: notif.relatedRequestId,
        relatedPostId: notif.relatedPostId,
        contextTitle: notif.relatedProduct || notif.title,
        preferMessagesTab: true,
      });
      return;
    }

    // 2. Barter request / update -> open Barter tab & exact Barter Request Detail Modal
    if (
      notif.type === 'barter_request_received' ||
      notif.type === 'barter_status_changed' ||
      notif.type === 'exchange_completed'
    ) {
      const reqId = notif.relatedRequestId || notif.relatedRefId;
      const matchedReq = barterRequests.find((r) => r.requestId === reqId);
      setActiveTab('barter');
      if (matchedReq) {
        setInspectedBarterRequestId(matchedReq.requestId);
        return;
      }
    }

    if (notif.type === 'barter_match_found') {
      setActiveTab('barter');
      const matchedListing = otherBarterListings.find(
        (l) => l.listingId === notif.relatedRefId
      );
      if (matchedListing) {
        openBarterConnectModal(matchedListing);
      }
      return;
    }

    // 3. Community post response / product request -> open Community Post & Response Modal (or Inquiry Modal)
    if (notif.type === 'community_post_response' || notif.type === 'product_request') {
      const matchedResp =
        communityResponses.find((r) => r.responseId === notif.relatedRefId) || null;
      const targetPostId = notif.relatedPostId || matchedResp?.postId || notif.relatedRefId;
      const allPosts = [...activeCommunityPosts, ...myCommunityPosts];
      const matchedPost = allPosts.find((p) => p.postId === targetPostId) || null;

      if (matchedResp || matchedPost) {
        setActiveTab('community');
        setCommunitySubTab('feed');
        setCommunityReplyText('');
        setInspectedCommunityDetail({
          post: matchedPost,
          response: matchedResp,
          fallbackNotif: notif,
        });
        return;
      }

      const matchedInq = incomingInquiries.find((i) => i.inquiryId === notif.relatedRefId);
      setActiveTab('community');
      setCommunitySubTab(matchedInq ? 'industry' : 'feed');
      if (matchedInq) {
        setInspectedInquiryId(matchedInq.inquiryId);
      }
      return;
    }

    setActiveTab(notif.relatedTab === 'community' ? 'community' : notif.relatedTab);
    if (notif.relatedTab === 'community') {
      setCommunitySubTab('feed');
    }
  };

  const handleSendCommunityResponseReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectedCommunityDetail) return;
    const reply = communityReplyText.trim().slice(0, 500);
    if (!reply) return;

    const { response, post, fallbackNotif } = inspectedCommunityDetail;
    const isResponderSelf = Boolean(response && response.responderId === userId);
    const targetFarmerId = isResponderSelf
      ? response?.postOwnerId || post?.farmerId
      : response?.responderId || fallbackNotif?.senderId || post?.farmerId;
    const targetFarmerName = isResponderSelf
      ? response?.postOwnerName || post?.farmerName || 'Farmer'
      : response?.responderName || fallbackNotif?.senderName || post?.farmerName || 'Farmer';
    const targetDistrict = isResponderSelf
      ? response?.postOwnerDistrict || post?.district || ''
      : response?.responderDistrict || fallbackNotif?.senderDistrict || post?.district || '';
    const targetVillage = isResponderSelf
      ? post?.village || ''
      : response?.responderVillage || fallbackNotif?.senderVillage || post?.village || '';
    const targetAvatar = isResponderSelf
      ? post?.farmerAvatarUrl || ''
      : response?.responderAvatarUrl || fallbackNotif?.senderAvatarUrl || post?.farmerAvatarUrl || '';
    const productTitle =
      post?.productName || response?.postProductName || fallbackNotif?.relatedProduct || 'Community Post';
    const targetPostId =
      post?.postId || response?.postId || fallbackNotif?.relatedPostId || '';
    const targetRefId =
      targetPostId || response?.responseId || fallbackNotif?.relatedRefId || targetFarmerId || '';

    if (!targetFarmerId || targetFarmerId === userId) return;

    setReplyingCommunity(true);
    try {
      const explicitConvId = response?.conversationId || fallbackNotif?.conversationId || '';
      const existingConv = findMatchingConversation(conversations, {
        currentUserId: userId,
        otherId: targetFarmerId,
        contextType: 'community',
        contextRefId: targetRefId,
        relatedPostId: targetPostId,
        conversationId: explicitConvId,
      });

      let convId =
        existingConv?.conversationId ||
        explicitConvId ||
        buildConversationId('community', targetPostId || targetRefId, userId, targetFarmerId);

      const messageId = generateDocId('msg');
      if (existingConv) {
        convId = existingConv.conversationId;
        const isPartyA = existingConv.partyAId === userId;
        const partnerUnread = isPartyA
          ? existingConv.unreadCountB ?? 0
          : existingConv.unreadCountA ?? 0;
        await updateDoc(doc(db, 'conversations', convId), {
          lastMessage: reply.slice(0, 500),
          lastSenderId: userId,
          [isPartyA ? 'unreadCountA' : 'unreadCountB']: 0,
          [isPartyA ? 'unreadCountB' : 'unreadCountA']: partnerUnread + 1,
          updatedAt: serverTimestamp(),
        });
      } else {
        const newConv = buildConversationDocument({
          conversationId: convId,
          partyAId: userId,
          partyAName: profile.name,
          partyAAvatarUrl: profile.avatarUrl,
          partyADistrict: profile.district,
          partyAVillage: profile.village,
          partyBId: targetFarmerId,
          partyBName: targetFarmerName,
          partyBAvatarUrl: targetAvatar,
          partyBDistrict: targetDistrict,
          partyBVillage: targetVillage,
          contextType: 'community',
          contextRefId: targetRefId || convId,
          relatedRequestId: '',
          relatedPostId: targetPostId,
          contextTitle: `${productTitle} (${profile.district})`,
          lastMessage: reply,
          lastSenderId: userId,
          unreadCountA: 0,
          unreadCountB: 1,
        });
        await setDoc(doc(db, 'conversations', convId), {
          ...newConv,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await setDoc(doc(db, `conversations/${convId}/messages/${messageId}`), {
        messageId,
        senderId: userId,
        senderName: profile.name.slice(0, 120),
        receiverId: targetFarmerId,
        participantIds: existingConv?.participantIds || [userId, targetFarmerId],
        message: reply.slice(0, 1000),
        readStatus: false,
        messageType: 'text',
        timestamp: serverTimestamp(),
      });

      if (response && response.postOwnerId === userId) {
        await updateDoc(doc(db, 'community_responses', response.responseId), {
          status: 'replied',
          replyNote: reply,
          conversationId: convId,
          updatedAt: serverTimestamp(),
        });
      }

      await sendNotification({
        recipientId: targetFarmerId,
        type: 'new_message',
        title: `${profile.name} replied about ${productTitle}`,
        message: reply.slice(0, 400),
        relatedTab: 'messages',
        relatedRefId: convId,
        relatedProduct: productTitle,
        relatedPostId: post?.postId || response?.postId || '',
        conversationId: convId,
      });

      setCommunityReplyText('');
      setFormMsg(`Reply sent to ${targetFarmerName}! You can continue in private chat anytime.`);
      setInspectedCommunityDetail(null);
      setSelectedMessageConvId(convId);
      setActiveTab('messages');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'community_responses');
    } finally {
      setReplyingCommunity(false);
    }
  };

  const markAllNotificationsRead = async () => {
    const unread = notifications.filter((n) => !n.isRead);
    for (const n of unread) {
      try {
        await updateDoc(doc(db, 'notifications', n.notificationId), { isRead: true });
      } catch {
        // Continue
      }
    }
  };

  const totalUnreadMessages = useMemo(() => {
    return conversations.reduce((sum, c) => sum + getUnreadCountForUser(c, userId), 0);
  }, [conversations, userId]);

  const navItems: Array<{
    id: FarmerTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'home', label: t.navHome, icon: <Home className="w-4 h-4" /> },
    { id: 'barter', label: t.navBarter, icon: <Repeat className="w-4 h-4" /> },
    { id: 'community', label: t.navCommunity, icon: <Users className="w-4 h-4" /> },
    {
      id: 'messages',
      label: t.navMessages,
      icon: <MessageSquare className="w-4 h-4" />,
      badge: totalUnreadMessages,
    },
    { id: 'prices', label: t.navPrices, icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'assistant', label: t.navAssistant, icon: <Mic className="w-4 h-4" /> },
    { id: 'profile', label: t.navProfile, icon: <User className="w-4 h-4" /> },
  ];

  const myActiveListings = myListings.filter((l) => l.status === 'active');
  const myBarterListings = myListings.filter((l) => l.listingType === 'barter');
  const mySaleListings = myListings.filter((l) => l.listingType === 'sale');
  const completedExchanges = barterRequests.filter((r) => r.status === 'completed');
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const inspectedBarterRequest = useMemo(() => {
    if (!inspectedBarterRequestId) return null;
    return barterRequests.find((r) => r.requestId === inspectedBarterRequestId) || null;
  }, [barterRequests, inspectedBarterRequestId]);
  const inspectedInquiry = useMemo(() => {
    if (!inspectedInquiryId) return null;
    return incomingInquiries.find((i) => i.inquiryId === inspectedInquiryId) || null;
  }, [incomingInquiries, inspectedInquiryId]);
  const liveActiveConversation = useMemo(() => {
    if (!activeConversation) return null;
    return (
      conversations.find((c) => c.conversationId === activeConversation.conversationId) ||
      activeConversation
    );
  }, [activeConversation, conversations]);
  const pendingBarterCount = barterRequests.filter(
    (r) => r.farmerBId === userId && r.status === 'pending'
  ).length;
  const pendingInqCount = incomingInquiries.filter((i) => i.status === 'pending').length;

  return (
    <div className="min-h-screen bg-[#FBF8F1] text-[#14281D] flex flex-col">
      {/* Top Header */}
      <header className="border-b border-[#DCE4D7] bg-white sticky top-0 z-30 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBackToLanding}
              className="p-2 rounded-xl hover:bg-[#F1F5EE] text-[#4A5D50] cursor-pointer"
              title={t.backToHome}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="font-display font-bold text-lg text-[#1B6B3A] whitespace-nowrap shrink-0">
              {t.brand}
            </span>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[#1B6B3A] text-white'
                    : 'text-[#4A5D50] hover:bg-[#F1F5EE] hover:text-[#14281D]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
                      activeTab === item.id
                        ? 'bg-[#F59E0B] text-[#14281D]'
                        : 'bg-[#D9483B] text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>

          {/* Right Action Controls: Notifications + Language + Avatar */}
          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => setShowNotifications((v) => !v)}
              aria-label="Notifications"
              className="relative p-2 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] hover:bg-[#EAF3EC] text-[#14281D] cursor-pointer"
            >
              <Bell className="w-4 h-4 text-[#1B6B3A]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D9483B] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              className="px-3 py-1.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {language === 'en' ? 'ಕನ್ನಡ' : 'English'}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="hidden sm:flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border border-[#DCE4D7] bg-[#FBF8F1] hover:bg-[#EAF3EC] cursor-pointer"
              title={profile.name}
            >
              <FarmerAvatar name={profile.name} avatarUrl={profile.avatarUrl} sizeClass="w-7 h-7" />
              <span className="text-xs font-semibold max-w-[90px] truncate">{profile.name}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              aria-label={t.logoutBtn}
              title={t.logoutBtn}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 bg-red-50/70 text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.logoutBtn}</span>
            </button>

            {/* Notifications Dropdown Panel */}
            {showNotifications && (
              <div className="absolute right-0 top-12 w-80 sm:w-[400px] bg-white border border-[#DCE4D7] rounded-2xl shadow-xl z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-[#DCE4D7] bg-[#EAF3EC]/60 flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-sm text-[#14281D]">
                    {t.notificationsTitle} ({unreadCount} unread)
                  </span>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void markAllNotificationsRead()}
                        className="text-xs font-semibold text-[#1B6B3A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>{t.markAllRead}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      className="p-1 rounded-lg hover:bg-white cursor-pointer"
                    >
                      <X className="w-4 h-4 text-[#4A5D50]" />
                    </button>
                  </div>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-[#F1F5EE]">
                  {notifications.length === 0 ? (
                    <p className="p-6 text-center text-xs text-[#4A5D50]">{t.noNotifications}</p>
                  ) : (
                    notifications.slice(0, 15).map((n) => (
                      <div
                        key={n.notificationId}
                        className={`p-3.5 transition-colors flex items-start gap-2.5 ${
                          !n.isRead ? 'bg-[#FEF3C7]/45' : 'bg-white hover:bg-[#FBF8F1]'
                        }`}
                      >
                        <FarmerAvatar
                          name={n.senderName}
                          avatarUrl={n.senderAvatarUrl}
                          sizeClass="w-9 h-9"
                        />
                        <button
                          type="button"
                          onClick={() => void handleNotificationClick(n)}
                          className="flex-1 text-left min-w-0 cursor-pointer"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-[#14281D] leading-snug">
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <span className="w-2 h-2 rounded-full bg-[#1B6B3A] shrink-0 mt-1" />
                            )}
                          </div>
                          <p className="text-xs text-[#4A5D50] mt-1 line-clamp-2 leading-relaxed">
                            {n.message}
                          </p>
                          <p className="text-[10px] text-[#7C4A21] font-medium mt-1">
                            {formatMessageTime(n.createdAt)}
                            {n.senderDistrict ? ` · ${n.senderDistrict}` : ''} · Click to open
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteNotificationById(n.notificationId)}
                          aria-label={t.deleteNotification}
                          className="p-1.5 rounded-lg text-red-700/70 hover:text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
                <div className="px-4 py-2.5 border-t border-[#DCE4D7] bg-[#FBF8F1] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setShowNotifications(false);
                      setShowNotificationCenter(true);
                    }}
                    className="w-full py-2 rounded-xl bg-[#1B6B3A] text-white text-xs font-semibold hover:bg-[#14532D] cursor-pointer"
                  >
                    Open Notification Center ({notifications.length})
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile / Tablet Navigation Bar */}
        <div className="lg:hidden border-t border-[#DCE4D7] bg-[#FBF8F1] px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === item.id
                  ? 'bg-[#1B6B3A] text-white'
                  : 'bg-white border border-[#DCE4D7] text-[#4A5D50]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="px-1.5 py-0.5 rounded-full bg-[#D9483B] text-white text-[10px] font-bold">
                  {item.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {formMsg && (
          <div className="mb-5 p-3.5 rounded-xl bg-[#EAF3EC] border border-[#1B6B3A]/25 text-sm text-[#14281D] flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1B6B3A] shrink-0" />
              {formMsg}
            </span>
            <button
              type="button"
              onClick={() => setFormMsg(null)}
              className="text-xs font-semibold text-[#4A5D50] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {formErr && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center justify-between gap-3">
            <span>{formErr}</span>
            <button
              type="button"
              onClick={() => setFormErr(null)}
              className="text-xs font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: HOME */}
        {activeTab === 'home' && (
          <div className="space-y-7">
            {/* Farmer Welcome Card */}
            <div className="rounded-2xl bg-gradient-to-r from-[#1B6B3A] via-[#227743] to-[#2B824B] text-white p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-sm">
              <div className="flex items-center gap-4">
                <FarmerAvatar
                  name={profile.name}
                  avatarUrl={profile.avatarUrl}
                  sizeClass="w-16 h-16"
                />
                <div>
                  <p className="text-xs font-semibold text-[#FDE68A] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>
                      {profile.village}, {profile.district} · {profile.state}
                    </span>
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold mt-0.5">
                    {language === 'kn' ? `ನಮಸ್ಕಾರ, ${profile.name}` : `Namaskara, ${profile.name}`}
                  </h1>
                  <p className="text-sm text-white/90 mt-1">{t.farmerDashSub}</p>
                </div>
              </div>
              <div className="flex flex-wrap sm:flex-col items-start sm:items-end gap-2 text-xs">
                <span className="px-3 py-1.5 rounded-xl bg-white/15 font-semibold tabular-nums">
                  {myActiveListings.length} Active Listings
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-[#F59E0B] text-[#14281D] font-bold tabular-nums">
                  {pendingBarterCount + pendingInqCount} Pending Requests
                </span>
              </div>
            </div>

            {smartMatches.length > 0 && (
              <div className="bg-[#FEF3C7] border-2 border-[#F59E0B] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F59E0B] text-[#14281D] flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-display font-bold text-base text-[#14281D]">
                      {t.barterMatchBanner} ({smartMatches.length})
                    </p>
                    <p className="text-sm text-[#78350F] mt-0.5">
                      {smartMatches[0].theirs.farmerName} ({smartMatches[0].theirs.district}) has{' '}
                      <strong>
                        {smartMatches[0].theirs.quantity} {smartMatches[0].theirs.unit}{' '}
                        {smartMatches[0].theirs.cropName}
                      </strong>{' '}
                      and needs <strong>{smartMatches[0].theirs.requiredCrop}</strong>.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('barter')}
                  className="px-4 py-2.5 rounded-xl bg-[#1B6B3A] text-white text-sm font-semibold whitespace-nowrap cursor-pointer hover:bg-[#14532D]"
                >
                  Open Barter Match
                </button>
              </div>
            )}

            {/* Four Large Feature Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <button
                type="button"
                onClick={() => setActiveTab('barter')}
                className="text-left p-6 sm:p-7 rounded-2xl bg-white border-2 border-[#DCE4D7] hover:border-[#1B6B3A] transition-all cursor-pointer flex flex-col justify-between min-h-[176px] shadow-xs"
              >
                <div className="w-12 h-12 rounded-xl bg-[#EAF3EC] text-[#1B6B3A] flex items-center justify-center mb-4">
                  <Repeat className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#14281D] mb-1">
                    {t.featBarterTitle}
                  </h2>
                  <p className="text-sm text-[#4A5D50] leading-relaxed">{t.featBarterDesc}</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('community');
                  setCommunitySubTab('feed');
                }}
                className="text-left p-6 sm:p-7 rounded-2xl bg-white border-2 border-[#DCE4D7] hover:border-[#F59E0B] transition-all cursor-pointer flex flex-col justify-between min-h-[176px] shadow-xs"
              >
                <div className="w-12 h-12 rounded-xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center mb-4">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#14281D] mb-1">
                    {t.featIndustryTitle}
                  </h2>
                  <p className="text-sm text-[#4A5D50] leading-relaxed">{t.featIndustryDesc}</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('prices')}
                className="text-left p-6 sm:p-7 rounded-2xl bg-white border-2 border-[#DCE4D7] hover:border-[#1B6B3A] transition-all cursor-pointer flex flex-col justify-between min-h-[176px] shadow-xs"
              >
                <div className="w-12 h-12 rounded-xl bg-[#EAF3EC] text-[#1B6B3A] flex items-center justify-center mb-4">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#14281D] mb-1">
                    {t.featPricesTitle}
                  </h2>
                  <p className="text-sm text-[#4A5D50] leading-relaxed">{t.featPricesDesc}</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('assistant')}
                className="text-left p-6 sm:p-7 rounded-2xl bg-white border-2 border-[#DCE4D7] hover:border-[#7C4A21] transition-all cursor-pointer flex flex-col justify-between min-h-[176px] shadow-xs"
              >
                <div className="w-12 h-12 rounded-xl bg-[#F5EBE0] text-[#7C4A21] flex items-center justify-center mb-4">
                  <Mic className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#14281D] mb-1">
                    {t.featAiTitle}
                  </h2>
                  <p className="text-sm text-[#4A5D50] leading-relaxed">{t.featAiDesc}</p>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: TWO-FARMER BARTER EXCHANGE */}
        {activeTab === 'barter' && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14281D]">
                  {t.featBarterTitle}
                </h1>
                <p className="text-sm text-[#4A5D50] mt-1">{t.featBarterDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingListingId(null);
                  setShowAddBarterForm((v) => !v);
                }}
                className="px-5 py-3 rounded-xl bg-[#1B6B3A] text-white text-sm font-semibold hover:bg-[#14532D] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>{t.addSurplusCrop}</span>
              </button>
            </div>

            {/* A. Add My Surplus Crop Form */}
            {showAddBarterForm && (
              <form
                onSubmit={(e) => void handlePublishListing('barter', e)}
                className="bg-white border-2 border-[#1B6B3A]/25 rounded-2xl p-6 space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold">
                    {editingListingId ? 'Edit Surplus Listing' : t.addSurplusCrop}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddBarterForm(false);
                      setEditingListingId(null);
                    }}
                    className="text-sm text-[#4A5D50] cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.cropName} *</label>
                    <input
                      type="text"
                      list="common-crops-list"
                      required
                      maxLength={80}
                      value={cropName}
                      onChange={(e) => setCropName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.quantity} *</label>
                    <input
                      type="number"
                      required
                      min="0.5"
                      step="any"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.unit} *</label>
                    <select
                      value={unit}
                      onChange={(e) => setUnit(e.target.value as CropUnit)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                    >
                      <option value="kg">kg</option>
                      <option value="quintal">quintal (100 kg)</option>
                      <option value="ton">ton</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.requiredCrop} *</label>
                    <input
                      type="text"
                      list="common-crops-list"
                      required
                      maxLength={80}
                      value={requiredCrop}
                      onChange={(e) => setRequiredCrop(e.target.value)}
                      placeholder="e.g., Rice (Paddy)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      {t.requiredQuantity}
                    </label>
                    <input
                      type="text"
                      maxLength={50}
                      value={requiredQuantity}
                      onChange={(e) => setRequiredQuantity(e.target.value)}
                      placeholder="e.g., 50 kg"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.cropCondition} *</label>
                    <select
                      value={cropCondition}
                      onChange={(e) => setCropCondition(e.target.value as CropCondition)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                    >
                      {CROP_CONDITIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.cashPreference}</label>
                    <input
                      type="text"
                      maxLength={120}
                      value={cashPreference}
                      onChange={(e) => setCashPreference(e.target.value)}
                      placeholder="e.g., Pure crop swap or small cash balance"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.cropPhoto}</label>
                    <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-[#DCE4D7] bg-[#FBF8F1] text-xs font-medium cursor-pointer hover:bg-[#F1F5EE]">
                      <Camera className="w-4 h-4 text-[#1B6B3A]" />
                      <span>
                        {uploadingImg
                          ? 'Compressing photo...'
                          : imageUrl
                          ? 'Photo attached (click to change)'
                          : 'Upload crop photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handlePhotoUpload(e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">{t.notes}</label>
                    <input
                      type="text"
                      maxLength={300}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Harvested fresh, ready at farm gate"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingListing || uploadingImg}
                  className="px-6 py-3 rounded-xl bg-[#1B6B3A] text-white text-sm font-semibold hover:bg-[#14532D] inline-flex items-center gap-2 cursor-pointer"
                >
                  {savingListing && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{t.submitListing}</span>
                </button>
              </form>
            )}

            {/* C. Smart Barter Matching */}
            {smartMatches.length > 0 && (
              <section className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#FEF3C7] border border-[#F59E0B] flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-[#B45309] shrink-0" />
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#14281D]">
                    {t.barterMatchBanner}
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {smartMatches.map(({ mine, theirs }) => {
                    const existingReq = findActiveRequestForListing(theirs.listingId);
                    return (
                      <div
                        key={`${mine.listingId}_${theirs.listingId}`}
                        className="bg-white border-2 border-[#1B6B3A]/40 rounded-2xl p-5 space-y-4 shadow-xs"
                      >
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div className="p-3.5 rounded-xl bg-[#EAF3EC] border border-[#1B6B3A]/20">
                            <div className="flex items-center gap-2 mb-1.5">
                              <FarmerAvatar
                                name={profile.name}
                                avatarUrl={profile.avatarUrl}
                                sizeClass="w-7 h-7"
                              />
                              <p className="text-xs font-semibold text-[#1B6B3A] truncate">
                                You ({mine.district})
                              </p>
                            </div>
                            <p className="font-bold text-[#14281D]">
                              Has: {mine.quantity} {mine.unit} {mine.cropName}
                            </p>
                            <p className="text-xs text-[#4A5D50] mt-1">
                              Wants: {mine.requiredQuantity ? `${mine.requiredQuantity} ` : ''}
                              {mine.requiredCrop}
                            </p>
                          </div>

                          <div className="p-3.5 rounded-xl bg-[#FEF3C7]/75 border border-[#F59E0B]/30">
                            <div className="flex items-center gap-2 mb-1.5">
                              <FarmerAvatar
                                name={theirs.farmerName}
                                avatarUrl={theirs.farmerAvatarUrl}
                                sizeClass="w-7 h-7"
                              />
                              <p className="text-xs font-semibold text-[#92400E] truncate">
                                {theirs.farmerName} ({theirs.district})
                              </p>
                            </div>
                            <p className="font-bold text-[#14281D]">
                              Has: {theirs.quantity} {theirs.unit} {theirs.cropName}
                            </p>
                            <p className="text-xs text-[#78350F] mt-1">
                              Wants: {theirs.requiredQuantity ? `${theirs.requiredQuantity} ` : ''}
                              {theirs.requiredCrop}
                            </p>
                          </div>
                        </div>

                        <p className="text-xs text-[#4A5D50]">
                          {estimateBarterRatio(mine.cropName, theirs.cropName, referencePrices)}
                        </p>

                        {existingReq ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F1F5EE] text-xs font-semibold text-[#1B6B3A]">
                            <span>Request Status: {existingReq.status.toUpperCase()}</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setInspectedBarterRequestId(existingReq.requestId)}
                                className="px-2.5 py-1.5 rounded-lg border border-[#DCE4D7] bg-white text-[#14281D] cursor-pointer"
                              >
                                {t.viewRequestBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void openOrCreateConversation({
                                    otherId: theirs.farmerId,
                                    otherName: theirs.farmerName,
                                    otherAvatarUrl: theirs.farmerAvatarUrl,
                                    otherDistrict: theirs.district,
                                    otherVillage: theirs.locality,
                                    contextType: 'barter',
                                    contextRefId: existingReq.requestId,
                                    relatedRequestId: existingReq.requestId,
                                    contextTitle: `${mine.cropName} ↔ ${theirs.cropName}`,
                                  })
                                }
                                className="px-3 py-1.5 rounded-lg bg-[#1B6B3A] text-white cursor-pointer"
                              >
                                {t.messageFarmerBtn}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openBarterConnectModal(theirs, mine)}
                            className="w-full py-2.5 rounded-xl bg-[#1B6B3A] text-white text-sm font-semibold hover:bg-[#14532D] inline-flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Handshake className="w-4 h-4" />
                            <span>{t.sendRequest}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* D. Barter Requests & Farmer-to-Farmer Exchange Workflow */}
            <section className="space-y-4">
              <h2 className="font-display text-xl font-bold text-[#14281D]">{t.requestsInbox}</h2>
              {barterRequests.length === 0 ? (
                <div className="bg-white border border-[#DCE4D7] rounded-2xl p-6 text-sm text-[#4A5D50]">
                  No exchange requests sent or received yet. Add your surplus crop or send a request
                  to a partner below.
                </div>
              ) : (
                <div className="space-y-3">
                  {barterRequests.map((req) => {
                    const isIncoming = req.farmerBId === userId;
                    const partnerName = isIncoming ? req.farmerAName : req.farmerBName;
                    const partnerId = isIncoming ? req.farmerAId : req.farmerBId;
                    const partnerAvatar = isIncoming
                      ? req.farmerAAvatarUrl
                      : req.farmerBAvatarUrl;
                    const partnerDistrict = isIncoming
                      ? req.farmerADistrict
                      : req.farmerBDistrict;
                    const partnerVillage = isIncoming ? req.farmerAVillage : req.farmerBVillage;
                    const statusBadge =
                      req.status === 'accepted'
                        ? 'bg-[#EAF3EC] text-[#1B6B3A] border-[#1B6B3A]/30'
                        : req.status === 'completed'
                        ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/40'
                        : req.status === 'rejected' || req.status === 'cancelled'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : 'bg-[#E0F2FE] text-[#075985] border-[#0284C7]/30';

                    return (
                      <div
                        key={req.requestId}
                        className="bg-white border border-[#DCE4D7] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs"
                      >
                        <div className="flex items-start gap-3.5">
                          <FarmerAvatar
                            name={partnerName}
                            avatarUrl={partnerAvatar}
                            sizeClass="w-11 h-11"
                          />
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-semibold text-[#4A5D50]">
                                {isIncoming ? 'Incoming Request' : 'Sent Request'}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-lg border font-bold capitalize ${statusBadge}`}
                              >
                                {req.status}
                              </span>
                            </div>
                            <h3 className="font-display font-bold text-base text-[#14281D]">
                              {req.offeredQuantity} {req.cropOffered} ↔ {req.requestedQuantity}{' '}
                              {req.cropRequested}
                            </h3>
                            <p className="text-xs text-[#4A5D50]">
                              Partner: <strong>{partnerName}</strong> (
                              {partnerVillage ? `${partnerVillage}, ` : ''}
                              {partnerDistrict})
                            </p>
                            {req.status === 'accepted' && (
                              <p className="text-xs font-semibold text-[#1B6B3A] bg-[#EAF3EC] px-3 py-1.5 rounded-lg inline-block">
                                Exchange Accepted! Use Message to coordinate pickup/delivery, then mark
                                Exchange Completed.
                              </p>
                            )}
                            {req.suggestedRatioNote && (
                              <p className="text-xs text-[#1B6B3A]">{req.suggestedRatioNote}</p>
                            )}
                            {req.message && (
                              <p className="text-sm text-[#14281D] pt-1">&ldquo;{req.message}&rdquo;</p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setInspectedBarterRequestId(req.requestId)}
                            className="px-3.5 py-2 rounded-xl border border-[#DCE4D7] bg-white text-xs font-semibold text-[#14281D] hover:bg-[#F1F5EE] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#1B6B3A]" />
                            <span>{t.viewRequestBtn}</span>
                          </button>
                          {isIncoming && req.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => void updateBarterStatus(req, 'accepted')}
                                className="px-4 py-2 rounded-xl bg-[#1B6B3A] text-white text-xs font-semibold hover:bg-[#14532D] cursor-pointer"
                              >
                                {t.accept}
                              </button>
                              <button
                                type="button"
                                onClick={() => void updateBarterStatus(req, 'rejected')}
                                className="px-4 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 cursor-pointer"
                              >
                                {t.reject}
                              </button>
                            </>
                          )}
                          {!isIncoming && req.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => void updateBarterStatus(req, 'cancelled')}
                              className="px-4 py-2 rounded-xl border border-[#DCE4D7] text-[#7C4A21] text-xs font-semibold hover:bg-[#F5EBE0] cursor-pointer"
                            >
                              {t.cancel}
                            </button>
                          )}
                          {req.status === 'accepted' && (
                            <button
                              type="button"
                              onClick={() => void updateBarterStatus(req, 'completed')}
                              className="px-4 py-2 rounded-xl bg-[#F59E0B] text-[#14281D] text-xs font-bold hover:bg-[#FBBF24] cursor-pointer"
                            >
                              {t.markCompleted}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              void openOrCreateConversation({
                                otherId: partnerId,
                                otherName: partnerName,
                                otherAvatarUrl: partnerAvatar,
                                otherDistrict: partnerDistrict,
                                otherVillage: partnerVillage,
                                contextType: 'barter',
                                contextRefId: req.requestId,
                                relatedRequestId: req.requestId,
                                contextTitle: `${req.cropOffered} ↔ ${req.cropRequested}`,
                              })
                            }
                            className="px-4 py-2 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#EAF3EC]"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-[#1B6B3A]" />
                            <span>{t.messageFarmerBtn}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* B. Find Exchange Partners */}
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold">{t.findExchangePartners}</h2>
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-[#4A5D50] absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={partnerSearch}
                    onChange={(e) => setPartnerSearch(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#DCE4D7] bg-white text-sm"
                  />
                </div>
              </div>

              {dataLoading ? (
                <div className="p-8 text-center text-sm text-[#4A5D50]">
                  <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
                  {t.loading}
                </div>
              ) : filteredPartners.length === 0 ? (
                <div className="bg-white border border-[#DCE4D7] rounded-2xl p-8 text-center text-sm text-[#4A5D50]">
                  No other farmers have active barter listings matching right now. Once another
                  farmer lists surplus crops for exchange, they will appear here automatically.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredPartners.map((listing) => {
                    const existingActive = findActiveRequestForListing(listing.listingId);
                    return (
                      <div
                        key={listing.listingId}
                        className="bg-white border border-[#DCE4D7] rounded-2xl overflow-hidden flex flex-col shadow-xs"
                      >
                        <CropVisual cropName={listing.cropName} imageUrl={listing.imageUrl} />
                        <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                          <div>
                            <div className="flex items-center gap-2.5 mb-2">
                              <FarmerAvatar
                                name={listing.farmerName}
                                avatarUrl={listing.farmerAvatarUrl}
                                sizeClass="w-8 h-8"
                              />
                              <p className="text-xs text-[#4A5D50] truncate">
                                <strong className="text-[#14281D]">{listing.farmerName}</strong> ·{' '}
                                {listing.locality}, {listing.district}
                              </p>
                            </div>
                            <h3 className="font-display font-bold text-lg text-[#14281D]">
                              {listing.cropName} ·{' '}
                              <span className="tabular-nums">
                                {listing.quantity} {listing.unit}
                              </span>
                            </h3>
                            <p className="text-xs text-[#4A5D50] mt-1">
                              Condition: {listing.cropCondition}
                            </p>
                            <p className="text-sm font-semibold text-[#1B6B3A] mt-2">
                              Needs in return:{' '}
                              {listing.requiredQuantity ? `${listing.requiredQuantity} ` : ''}
                              {listing.requiredCrop}
                            </p>
                          </div>

                          {existingActive ? (
                            <div className="space-y-2">
                              <div className="w-full py-2 px-3 rounded-xl bg-[#F1F5EE] text-[#1B6B3A] text-xs font-bold text-center capitalize">
                                Exchange Request: {existingActive.status}
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setInspectedBarterRequestId(existingActive.requestId)
                                  }
                                  className="flex-1 py-2 px-3 rounded-xl border border-[#DCE4D7] bg-white text-xs font-semibold text-[#14281D] hover:bg-[#F1F5EE] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#1B6B3A]" />
                                  <span>{t.viewRequestBtn}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void openOrCreateConversation({
                                      otherId: listing.farmerId,
                                      otherName: listing.farmerName,
                                      otherAvatarUrl: listing.farmerAvatarUrl,
                                      otherDistrict: listing.district,
                                      otherVillage: listing.locality,
                                      contextType: 'barter',
                                      contextRefId: existingActive.requestId,
                                      relatedRequestId: existingActive.requestId,
                                      contextTitle: `${existingActive.cropOffered} ↔ ${existingActive.cropRequested}`,
                                    })
                                  }
                                  className="flex-1 py-2 px-3 rounded-xl bg-[#1B6B3A] text-white text-xs font-semibold hover:bg-[#14532D] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  <span>{t.messageFarmerBtn}</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openBarterConnectModal(listing)}
                              className="w-full py-2.5 rounded-xl bg-[#1B6B3A] text-white text-sm font-semibold hover:bg-[#14532D] cursor-pointer"
                            >
                              {t.connectWithFarmer}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* My Barter Listings */}
            {myBarterListings.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold">{t.myListings} (Barter)</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {myBarterListings.map((l) => (
                    <div
                      key={l.listingId}
                      className="bg-white border border-[#DCE4D7] rounded-2xl p-4 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-sm">
                            {l.cropName} · {l.quantity} {l.unit}
                          </p>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md capitalize ${
                              l.status === 'completed'
                                ? 'bg-[#FEF3C7] text-[#92400E]'
                                : 'bg-[#EAF3EC] text-[#1B6B3A]'
                            }`}
                          >
                            {l.status === 'completed' ? 'Exchanged' : l.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#4A5D50] mt-0.5">
                          Needs: {l.requiredQuantity ? `${l.requiredQuantity} ` : ''}
                          {l.requiredCrop}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        {l.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => startEditListing(l)}
                            className="p-2 rounded-xl text-[#1B6B3A] hover:bg-[#F1F5EE] cursor-pointer"
                            title="Edit listing"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteListing(l.listingId)}
                          className="p-2 rounded-xl text-red-700 hover:bg-red-50 cursor-pointer"
                          title="Remove listing"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* TAB 3: DISTRICT COMMUNITY FEED & INDUSTRY SALES */}
        {activeTab === 'community' && (
          <div className="space-y-6">
            {/* Segmented Control */}
            <div className="inline-flex p-1.5 rounded-2xl bg-white border border-[#DCE4D7] gap-1">
              <button
                type="button"
                onClick={() => setCommunitySubTab('feed')}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  communitySubTab === 'feed'
                    ? 'bg-[#1B6B3A] text-white'
                    : 'text-[#4A5D50] hover:text-[#14281D]'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>{t.navCommunityFeed}</span>
              </button>
              <button
                type="button"
                onClick={() => setCommunitySubTab('industry')}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  communitySubTab === 'industry'
                    ? 'bg-[#D98A16] text-white'
                    : 'text-[#4A5D50] hover:text-[#14281D]'
                }`}
              >
                <Factory className="w-4 h-4" />
                <span>
                  {t.sellSurplusTitle} ({incomingInquiries.length})
                </span>
              </button>
            </div>

            {communitySubTab === 'feed' ? (
              <div className="space-y-8">
                {communityResponses.length > 0 && (
                  <section className="bg-white border border-[#DCE4D7] rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-lg font-bold text-[#14281D]">
                        Community Post Inquiries & Responses ({communityResponses.length})
                      </h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {communityResponses.map((resp) => {
                        const isMinePost = resp.postOwnerId === userId;
                        const partnerName = isMinePost ? resp.responderName : resp.postOwnerName;
                        const partnerAvatar = isMinePost ? resp.responderAvatarUrl : '';
                        const partnerDistrict = isMinePost
                          ? resp.responderDistrict
                          : resp.postOwnerDistrict;
                        const linkedPost =
                          [...activeCommunityPosts, ...myCommunityPosts].find(
                            (p) => p.postId === resp.postId
                          ) || null;
                        return (
                          <div
                            key={resp.responseId}
                            className="p-4 rounded-xl bg-[#FBF8F1] border border-[#DCE4D7] flex flex-col justify-between gap-3"
                          >
                            <div className="flex items-start gap-3">
                              <FarmerAvatar
                                name={partnerName}
                                avatarUrl={partnerAvatar}
                                sizeClass="w-10 h-10"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="font-bold text-sm text-[#14281D] truncate">
                                    {resp.postProductName} ({resp.offeredQuantity})
                                  </p>
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#EAF3EC] text-[#1B6B3A] capitalize">
                                    {resp.status}
                                  </span>
                                </div>
                                <p className="text-xs text-[#4A5D50]">
                                  {isMinePost ? 'From' : 'To'}: <strong>{partnerName}</strong> (
                                  {partnerDistrict})
                                </p>
                                <p className="text-xs text-[#14281D] mt-1 line-clamp-2">
                                  &ldquo;{resp.message}&rdquo;
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setCommunityReplyText('');
                                  setInspectedCommunityDetail({
                                    post: linkedPost,
                                    response: resp,
                                  });
                                }}
                                className="px-3 py-1.5 rounded-lg border border-[#DCE4D7] bg-white text-xs font-semibold text-[#14281D] hover:bg-[#F1F5EE] cursor-pointer"
                              >
                                {isMinePost ? `${t.replyBtn} / Details` : 'View Details'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void openOrCreateConversation({
                                    otherId: isMinePost ? resp.responderId : resp.postOwnerId,
                                    otherName: partnerName,
                                    otherAvatarUrl: partnerAvatar,
                                    otherDistrict: partnerDistrict,
                                    otherVillage: isMinePost ? resp.responderVillage : '',
                                    contextType: 'community',
                                    contextRefId: resp.postId,
                                    relatedPostId: resp.postId,
                                    contextTitle: `${resp.postProductName} (${partnerDistrict})`,
                                  })
                                }
                                className="px-3 py-1.5 rounded-lg bg-[#1B6B3A] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>{t.messageFarmerBtn}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                <CommunityFeedSection
                  currentUserId={userId}
                  currentUserName={profile.name}
                  currentUserDistrict={profile.district}
                  currentUserVillage={profile.village}
                  currentUserAvatarUrl={profile.avatarUrl}
                  farmerProfile={profile}
                  posts={activeCommunityPosts}
                  existingConversations={conversations}
                  loading={dataLoading}
                  language={language}
                  onContactFarmer={(params) => void openOrCreateConversation(params)}
                  onGoToBarterWithPost={(linkedListingId) => {
                    setActiveTab('barter');
                    const target = otherBarterListings.find((l) => l.listingId === linkedListingId);
                    if (target) openBarterConnectModal(target);
                  }}
                  onNotifySuccess={(msg) => setFormMsg(msg)}
                />
              </div>
            ) : (
              <div className="space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold">
                      {t.sellSurplusTitle}
                    </h1>
                    <p className="text-sm text-[#4A5D50] mt-1">
                      List crops directly for food processing companies — automatically shared with
                      the District Community Feed too.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingListingId(null);
                      setShowAddSaleForm((v) => !v);
                    }}
                    className="px-5 py-3 rounded-xl bg-[#D98A16] text-white text-sm font-semibold hover:bg-[#B8730E] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    <span>List Surplus for Buyers</span>
                  </button>
                </div>

                {showAddSaleForm && (
                  <form
                    onSubmit={(e) => void handlePublishListing('sale', e)}
                    className="bg-white border border-[#DCE4D7] rounded-2xl p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-lg font-bold">
                        {editingListingId ? 'Edit Industry Sale Listing' : t.sellSurplusTitle}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddSaleForm(false);
                          setEditingListingId(null);
                        }}
                        className="text-sm text-[#4A5D50] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold mb-1">{t.cropName} *</label>
                        <input
                          type="text"
                          list="common-crops-list"
                          required
                          maxLength={80}
                          value={cropName}
                          onChange={(e) => setCropName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">{t.quantity} *</label>
                        <input
                          type="number"
                          required
                          min="1"
                          step="any"
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">{t.unit} *</label>
                        <select
                          value={unit}
                          onChange={(e) => setUnit(e.target.value as CropUnit)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                        >
                          <option value="kg">kg</option>
                          <option value="quintal">quintal</option>
                          <option value="ton">ton</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          {t.expectedPrice}
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={expectedPrice}
                          onChange={(e) => setExpectedPrice(e.target.value)}
                          placeholder="Optional"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          {t.cropCondition} *
                        </label>
                        <select
                          value={cropCondition}
                          onChange={(e) => setCropCondition(e.target.value as CropCondition)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                        >
                          {CROP_CONDITIONS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          {t.availableDate} *
                        </label>
                        <input
                          type="date"
                          required
                          value={availableDate}
                          onChange={(e) => setAvailableDate(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                      <div>
                        <label className="block text-xs font-semibold mb-1">{t.cropPhoto}</label>
                        <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-[#DCE4D7] bg-[#FBF8F1] text-xs font-medium cursor-pointer hover:bg-[#F1F5EE]">
                          <Camera className="w-4 h-4 text-[#D98A16]" />
                          <span>
                            {uploadingImg
                              ? 'Compressing photo...'
                              : imageUrl
                              ? 'Photo attached (click to change)'
                              : 'Upload crop photo'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => void handlePhotoUpload(e)}
                            className="hidden"
                          />
                        </label>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">{t.notes}</label>
                        <input
                          type="text"
                          maxLength={300}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Ideal for pulp, sauce, dehydration, or bulk supply"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={savingListing || uploadingImg}
                      className="px-6 py-3 rounded-xl bg-[#D98A16] text-white text-sm font-semibold hover:bg-[#B8730E] inline-flex items-center gap-2 cursor-pointer"
                    >
                      {savingListing && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{t.submitListing}</span>
                    </button>
                  </form>
                )}

                {/* Incoming Company Purchase Requests */}
                <section className="space-y-4">
                  <h2 className="font-display text-xl font-bold">
                    Interested Companies & Inquiries
                  </h2>
                  {incomingInquiries.length === 0 ? (
                    <div className="bg-white border border-[#DCE4D7] rounded-2xl p-6 text-sm text-[#4A5D50]">
                      No company purchase inquiries received yet. Once you publish a crop listing,
                      food processing companies and buyers can discover it and contact you here.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {incomingInquiries.map((inq) => (
                        <div
                          key={inq.inquiryId}
                          className="bg-white border border-[#DCE4D7] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-[#4A5D50]">
                              {inq.industryType} · {inq.companyDistrict} · Status:{' '}
                              <span className="text-[#14281D] capitalize">{inq.status}</span>
                            </p>
                            <h3 className="font-display font-bold text-base">
                              {inq.companyName} wants {inq.requiredQuantity} of {inq.cropName}
                            </h3>
                            {inq.offeredPricePerUnit > 0 && (
                              <p className="text-xs font-semibold text-[#1B6B3A] tabular-nums">
                                Offered price: ₹{inq.offeredPricePerUnit.toLocaleString('en-IN')} /
                                unit
                              </p>
                            )}
                            {inq.message && (
                              <p className="text-sm text-[#14281D] pt-1">
                                &ldquo;{inq.message}&rdquo;
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setInspectedInquiryId(inq.inquiryId)}
                              className="px-3.5 py-2 rounded-xl border border-[#DCE4D7] bg-white text-xs font-semibold text-[#14281D] hover:bg-[#F1F5EE] inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#1B6B3A]" />
                              <span>{t.viewRequestBtn}</span>
                            </button>
                            {inq.status === 'pending' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void updateInquiryStatus(inq, 'accepted')}
                                  className="px-4 py-2 rounded-xl bg-[#1B6B3A] text-white text-xs font-semibold cursor-pointer"
                                >
                                  {t.accept}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void updateInquiryStatus(inq, 'rejected')}
                                  className="px-4 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-semibold cursor-pointer"
                                >
                                  {t.reject}
                                </button>
                              </>
                            )}
                            {inq.status === 'accepted' && (
                              <button
                                type="button"
                                onClick={() => void updateInquiryStatus(inq, 'completed')}
                                className="px-4 py-2 rounded-xl bg-[#D98A16] text-white text-xs font-semibold cursor-pointer"
                              >
                                {t.markCompleted}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                void openOrCreateConversation({
                                  otherId: inq.companyId,
                                  otherName: inq.companyName,
                                  contextType: 'community',
                                  contextRefId: inq.inquiryId,
                                  contextTitle: `${inq.cropName} (${inq.requiredQuantity})`,
                                })
                              }
                              className="px-4 py-2 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#EAF3EC]"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-[#1B6B3A]" />
                              <span>{t.openChat}</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* My Sale Listings */}
                <section className="space-y-4">
                  <h2 className="font-display text-xl font-bold">
                    {t.myListings} (Industry Sale)
                  </h2>
                  {mySaleListings.length === 0 ? (
                    <div className="bg-white border border-[#DCE4D7] rounded-2xl p-6 text-sm text-[#4A5D50]">
                      You have not listed any crops for industry buyers yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {mySaleListings.map((l) => (
                        <div
                          key={l.listingId}
                          className="bg-white border border-[#DCE4D7] rounded-2xl overflow-hidden flex flex-col"
                        >
                          <CropVisual cropName={l.cropName} imageUrl={l.imageUrl} />
                          <div className="p-4 flex items-start justify-between gap-3">
                            <div>
                              <p className="font-display font-bold text-base">
                                {l.cropName} · {l.quantity} {l.unit}
                              </p>
                              <p className="text-xs text-[#4A5D50] mt-0.5">
                                {l.cropCondition} · Available {l.availableDate}
                              </p>
                              {l.expectedPrice > 0 && (
                                <p className="text-xs font-semibold text-[#1B6B3A] mt-1 tabular-nums">
                                  Expected: ₹{l.expectedPrice.toLocaleString('en-IN')} / {l.unit}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEditListing(l)}
                                className="p-2 rounded-xl text-[#1B6B3A] hover:bg-[#F1F5EE] cursor-pointer"
                                title="Edit listing"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteListing(l.listingId)}
                                className="p-2 rounded-xl text-red-700 hover:bg-red-50 cursor-pointer"
                                title="Remove listing"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}
          </div>
        )}

        {/* TAB 3B: DEDICATED FARMER MESSAGES */}
        {activeTab === 'messages' && (
          <MessagesPage
            conversations={conversations}
            selectedConversationId={selectedMessageConvId}
            onSelectConversation={(conv) =>
              setSelectedMessageConvId(conv ? conv.conversationId : null)
            }
            currentUserId={userId}
            currentUserName={profile.name}
            currentUserAvatarUrl={profile.avatarUrl}
            currentUserDistrict={profile.district}
            currentUserVillage={profile.village}
            barterRequests={barterRequests}
            communityPosts={[...activeCommunityPosts, ...myCommunityPosts]}
            language={language}
            onViewBarterRequest={(req) => setInspectedBarterRequestId(req.requestId)}
            onAcceptBarter={(req) => updateBarterStatus(req, 'accepted')}
            onRejectBarter={(req) => updateBarterStatus(req, 'rejected')}
            onCompleteBarter={(req) => updateBarterStatus(req, 'completed')}
            onViewCommunityPost={(post) => {
              setCommunityReplyText('');
              const selectedConv = conversations.find(
                (c) => c.conversationId === selectedMessageConvId
              );
              const partnerId = selectedConv
                ? selectedConv.partyAId === userId
                  ? selectedConv.partyBId
                  : selectedConv.partyAId
                : '';
              const linkedResp =
                communityResponses.find(
                  (r) =>
                    r.postId === post.postId &&
                    (!partnerId ||
                      r.responderId === partnerId ||
                      r.postOwnerId === partnerId)
                ) ||
                communityResponses.find((r) => r.postId === post.postId) ||
                null;
              setInspectedCommunityDetail({ post, response: linkedResp });
            }}
            onGoToCommunity={() => {
              setActiveTab('community');
              setCommunitySubTab('feed');
            }}
          />
        )}

        {/* TAB 4: MARKET PRICES */}
        {activeTab === 'prices' && <MarketPricesView language={language} />}

        {/* TAB 5: AI KRISHI ASSISTANT */}
        {activeTab === 'assistant' && (
          <KrishiAssistantView
            language={language}
            farmerProfile={profile}
            activeListings={activeMarketplaceListings}
          />
        )}

        {/* TAB 6: IMPROVED FARMER PROFILE */}
        {activeTab === 'profile' && (
          <div className="space-y-8">
            {/* Farmer Summary Card */}
            <div className="max-w-4xl mx-auto bg-white border border-[#DCE4D7] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F1F5EE] pb-5">
                <div className="flex items-center gap-4">
                  <FarmerAvatar
                    name={profile.name}
                    avatarUrl={profile.avatarUrl}
                    sizeClass="w-20 h-20"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="font-display text-2xl font-bold text-[#14281D]">
                        {profile.name}
                      </h1>
                      {profile.farmerUserId && (
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#F1F5EE] border border-[#DCE4D7] text-xs font-semibold text-[#1B6B3A] inline-flex items-center gap-1">
                          <AtSign className="w-3 h-3" />
                          <span>{profile.farmerUserId}</span>
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#4A5D50] flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-4 h-4 text-[#1B6B3A]" />
                      <span>
                        {profile.address ? `${profile.address}, ` : ''}
                        {profile.village}, {profile.district}, {profile.state}
                      </span>
                    </p>
                    {profile.email && (
                      <p className="text-xs text-[#4A5D50] mt-0.5">{profile.email}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className="px-3 py-1 rounded-lg bg-[#EAF3EC] text-[#1B6B3A] text-xs font-semibold">
                        {profile.farmingType || 'Mixed Cropping'}
                      </span>
                      <span className="px-3 py-1 rounded-lg bg-[#FBF8F1] border border-[#DCE4D7] text-[#14281D] text-xs font-semibold">
                        {profile.accountType === 'userid' ? 'User ID Account' : 'Google Account'}
                      </span>
                      <span className="px-3 py-1 rounded-lg bg-[#FEF3C7] text-[#92400E] text-xs font-semibold inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {profile.sharePhoneWithConnections
                          ? 'Phone visible to accepted partners'
                          : 'Phone private (In-app chat)'}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 text-red-700 text-sm font-semibold hover:bg-red-50 cursor-pointer self-start"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t.logoutBtn}</span>
                </button>
              </div>

              {/* Main Crops Grown */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#4A5D50] mb-2">
                  Products Grown
                </p>
                <div className="flex flex-wrap gap-2">
                  {profile.mainCrops.map((crop) => (
                    <span
                      key={crop}
                      className="px-3 py-1.5 rounded-xl bg-[#FBF8F1] border border-[#DCE4D7] text-xs font-semibold text-[#14281D] inline-flex items-center gap-1.5"
                    >
                      <Sprout className="w-3.5 h-3.5 text-[#1B6B3A]" />
                      <span>{crop}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Activity Overview */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-[#EAF3EC]/70 border border-[#1B6B3A]/20">
                  <p className="text-xs font-semibold text-[#1B6B3A]">Products Available for Exchange</p>
                  <p className="font-display text-2xl font-bold text-[#14281D] mt-1 tabular-nums">
                    {myBarterListings.filter((l) => l.status === 'active').length}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#FEF3C7]/70 border border-[#F59E0B]/30">
                  <p className="text-xs font-semibold text-[#92400E]">Community Posts</p>
                  <p className="font-display text-2xl font-bold text-[#14281D] mt-1 tabular-nums">
                    {myCommunityPosts.length}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F5EBE0] border border-[#B47B44]/30">
                  <p className="text-xs font-semibold text-[#7C4A21]">Completed Exchanges</p>
                  <p className="font-display text-2xl font-bold text-[#14281D] mt-1 tabular-nums">
                    {completedExchanges.length}
                  </p>
                </div>
              </div>

              {/* Completed Exchanges History */}
              {completedExchanges.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#4A5D50]">
                    Recent Completed Exchanges
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {completedExchanges.map((ex) => (
                      <div
                        key={ex.requestId}
                        className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#DCE4D7] text-xs"
                      >
                        <p className="font-bold text-[#14281D]">
                          {ex.offeredQuantity} {ex.cropOffered} ↔ {ex.requestedQuantity}{' '}
                          {ex.cropRequested}
                        </p>
                        <p className="text-[#4A5D50] mt-0.5">
                          With {ex.farmerAId === userId ? ex.farmerBName : ex.farmerAName}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <FarmerRegistrationForm
              userId={userId}
              defaultEmail={userEmail}
              accountType={accountType}
              existingProfile={profile}
              language={language}
              onSaved={onProfileUpdated}
            />
          </div>
        )}
      </main>

      <datalist id="common-crops-list">
        {COMMON_CROPS.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>

      {/* Barter Connect Modal */}
      {selectedPartnerListing && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white border border-[#DCE4D7] rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#1B6B3A]">Barter Exchange Proposal</p>
                <h3 className="font-display text-xl font-bold">
                  Connect with {selectedPartnerListing.farmerName}
                </h3>
                <p className="text-xs text-[#4A5D50]">
                  {selectedPartnerListing.locality}, {selectedPartnerListing.district} · Offering{' '}
                  {selectedPartnerListing.quantity} {selectedPartnerListing.unit}{' '}
                  {selectedPartnerListing.cropName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPartnerListing(null)}
                className="p-2 rounded-xl hover:bg-[#F1F5EE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F1F5EE] text-xs text-[#14281D] space-y-2">
              <p>{estimateBarterRatio(proposedOfferCrop, selectedPartnerListing.cropName, referencePrices)}</p>
              <button
                type="button"
                onClick={() => void fetchAiRatioAdvice()}
                disabled={loadingAdvice}
                className="inline-flex items-center gap-1.5 font-semibold text-[#1B6B3A] hover:underline cursor-pointer"
              >
                {loadingAdvice ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>Get AI Fair Exchange Guidance</span>
              </button>
              {aiRatioAdvice && (
                <div className="pt-1 border-t border-[#DCE4D7] text-[#14281D] space-y-1">
                  {aiRatioAdvice.indicativeRatio && (
                    <p className="font-semibold">{aiRatioAdvice.indicativeRatio}</p>
                  )}
                  {aiRatioAdvice.fairnessNote && <p>{aiRatioAdvice.fairnessNote}</p>}
                </div>
              )}
            </div>

            <form onSubmit={(e) => void handleSendBarterRequest(e)} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Crop You Offer *</label>
                  <input
                    type="text"
                    required
                    value={proposedOfferCrop}
                    onChange={(e) => setProposedOfferCrop(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Quantity You Offer *</label>
                  <input
                    type="text"
                    required
                    value={proposedOfferQty}
                    onChange={(e) => setProposedOfferQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Quantity of {selectedPartnerListing.cropName} Requested *
                </label>
                <input
                  type="text"
                  required
                  value={proposedRequestQty}
                  onChange={(e) => setProposedRequestQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Message to Farmer</label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={proposedMessage}
                  onChange={(e) => setProposedMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedPartnerListing(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#DCE4D7] text-sm font-medium cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={sendingRequest}
                  className="px-5 py-2.5 rounded-xl bg-[#1B6B3A] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  {sendingRequest && <Loader2 className="w-4 h-4 animate-spin" />}
                  <Handshake className="w-4 h-4" />
                  <span>{t.sendRequest}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Barter Request Detail Modal (Opened via Notification, Request Card, or Chat Card) */}
      {inspectedBarterRequest && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white border border-[#DCE4D7] rounded-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl">
            {(() => {
              const req = inspectedBarterRequest;
              const isIncoming = req.farmerBId === userId;
              const partnerId = isIncoming ? req.farmerAId : req.farmerBId;
              const partnerName = isIncoming ? req.farmerAName : req.farmerBName;
              const partnerAvatar = isIncoming ? req.farmerAAvatarUrl : req.farmerBAvatarUrl;
              const partnerDistrict = isIncoming ? req.farmerADistrict : req.farmerBDistrict;
              const partnerVillage = isIncoming ? req.farmerAVillage : req.farmerBVillage;

              return (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <FarmerAvatar
                        name={partnerName}
                        avatarUrl={partnerAvatar}
                        sizeClass="w-12 h-12"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#1B6B3A]">
                          {isIncoming ? 'Incoming Barter Request' : 'Sent Barter Request'}
                        </p>
                        <h3 className="font-display text-xl font-bold text-[#14281D] truncate">
                          {partnerName}
                        </h3>
                        <p className="text-xs text-[#4A5D50] flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#1B6B3A]" />
                          <span>
                            {partnerVillage ? `${partnerVillage}, ` : ''}
                            {partnerDistrict}
                          </span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectedBarterRequestId(null)}
                      className="p-2 rounded-xl hover:bg-[#F1F5EE] cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="p-3.5 rounded-xl bg-[#EAF3EC] border border-[#1B6B3A]/20">
                      <p className="text-xs font-semibold text-[#1B6B3A]">
                        {req.farmerAName} Offers
                      </p>
                      <p className="font-display font-bold text-base text-[#14281D] mt-1">
                        {req.offeredQuantity} {req.cropOffered}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#FEF3C7]/70 border border-[#F59E0B]/30">
                      <p className="text-xs font-semibold text-[#92400E]">
                        Wants in Exchange ({req.farmerBName})
                      </p>
                      <p className="font-display font-bold text-base text-[#14281D] mt-1">
                        {req.requestedQuantity} {req.cropRequested}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#DCE4D7]">
                    <span className="font-semibold text-[#4A5D50]">Current Exchange Status</span>
                    <span className="font-bold uppercase text-[#1B6B3A]">{req.status}</span>
                  </div>

                  {req.suggestedRatioNote && (
                    <p className="text-xs text-[#1B6B3A] bg-[#F1F5EE] p-3 rounded-xl">
                      {req.suggestedRatioNote}
                    </p>
                  )}

                  {req.message && (
                    <div className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#DCE4D7] text-sm text-[#14281D]">
                      <p className="text-xs font-semibold text-[#4A5D50] mb-1">Farmer Message</p>
                      <p>&ldquo;{req.message}&rdquo;</p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {isIncoming && req.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateBarterStatus(req, 'accepted');
                            setInspectedBarterRequestId(null);
                            await openOrCreateConversation({
                              otherId: partnerId,
                              otherName: partnerName,
                              otherAvatarUrl: partnerAvatar,
                              otherDistrict: partnerDistrict,
                              otherVillage: partnerVillage,
                              contextType: 'barter',
                              contextRefId: req.requestId,
                              relatedRequestId: req.requestId,
                              contextTitle: `${req.cropOffered} ↔ ${req.cropRequested}`,
                            });
                          }}
                          className="px-4 py-2.5 rounded-xl bg-[#1B6B3A] text-white text-xs font-semibold hover:bg-[#14532D] cursor-pointer"
                        >
                          {t.accept}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateBarterStatus(req, 'rejected');
                            setInspectedBarterRequestId(null);
                          }}
                          className="px-4 py-2.5 rounded-xl border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 cursor-pointer"
                        >
                          {t.reject}
                        </button>
                      </>
                    )}

                    {req.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await updateBarterStatus(req, 'completed');
                          setInspectedBarterRequestId(null);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-[#F59E0B] text-[#14281D] text-xs font-bold hover:bg-[#FBBF24] cursor-pointer"
                      >
                        {t.markCompleted}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setInspectedBarterRequestId(null);
                        void openOrCreateConversation({
                          otherId: partnerId,
                          otherName: partnerName,
                          otherAvatarUrl: partnerAvatar,
                          otherDistrict: partnerDistrict,
                          otherVillage: partnerVillage,
                          contextType: 'barter',
                          contextRefId: req.requestId,
                          relatedRequestId: req.requestId,
                          contextTitle: `${req.cropOffered} ↔ ${req.cropRequested}`,
                        });
                      }}
                      className="flex-1 px-4 py-2.5 rounded-xl border border-[#1B6B3A] bg-[#EAF3EC] text-[#1B6B3A] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#DCECE0] cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>{t.messageFarmerBtn}</span>
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Community Post & Response Detail Modal (Opened via Notification or Feed) */}
      {inspectedCommunityDetail && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white border border-[#DCE4D7] rounded-2xl overflow-hidden max-h-[90vh] flex flex-col shadow-2xl">
            {inspectedCommunityDetail.post && (
              <CropVisual
                cropName={inspectedCommunityDetail.post.productName}
                imageUrl={inspectedCommunityDetail.post.productImageUrl}
                className="w-full h-40 shrink-0"
              />
            )}
            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#92400E]">
                    Community Post Response
                  </p>
                  <h3 className="font-display text-xl font-bold text-[#14281D] mt-0.5">
                    {inspectedCommunityDetail.post?.productName ||
                      inspectedCommunityDetail.response?.postProductName ||
                      inspectedCommunityDetail.fallbackNotif?.relatedProduct ||
                      'Community Inquiry'}
                  </h3>
                  {inspectedCommunityDetail.post && (
                    <p className="text-xs text-[#4A5D50] mt-0.5">
                      {inspectedCommunityDetail.post.quantity} ·{' '}
                      {inspectedCommunityDetail.post.district},{' '}
                      {inspectedCommunityDetail.post.village}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedCommunityDetail(null)}
                  className="p-2 rounded-xl hover:bg-[#F1F5EE] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Partner Identity & Inquiry Message */}
              {(() => {
                const resp = inspectedCommunityDetail.response;
                const fallback = inspectedCommunityDetail.fallbackNotif;
                const isResponderSelf = Boolean(resp && resp.responderId === userId);
                const senderName = isResponderSelf
                  ? resp?.postOwnerName || inspectedCommunityDetail.post?.farmerName || 'Farmer'
                  : resp?.responderName || fallback?.senderName || inspectedCommunityDetail.post?.farmerName || 'Farmer';
                const senderAvatar = isResponderSelf
                  ? inspectedCommunityDetail.post?.farmerAvatarUrl || ''
                  : resp?.responderAvatarUrl ||
                    fallback?.senderAvatarUrl ||
                    inspectedCommunityDetail.post?.farmerAvatarUrl ||
                    '';
                const senderDistrict = isResponderSelf
                  ? resp?.postOwnerDistrict || inspectedCommunityDetail.post?.district || ''
                  : resp?.responderDistrict ||
                    fallback?.senderDistrict ||
                    inspectedCommunityDetail.post?.district ||
                    '';
                const senderVillage = isResponderSelf
                  ? inspectedCommunityDetail.post?.village || ''
                  : resp?.responderVillage ||
                    fallback?.senderVillage ||
                    inspectedCommunityDetail.post?.village ||
                    '';
                const senderId = isResponderSelf
                  ? resp?.postOwnerId || inspectedCommunityDetail.post?.farmerId || ''
                  : resp?.responderId ||
                    fallback?.senderId ||
                    inspectedCommunityDetail.post?.farmerId ||
                    '';
                const inquiryMessage = resp?.message || fallback?.message || '';
                const productLabel =
                  inspectedCommunityDetail.post?.productName ||
                  resp?.postProductName ||
                  fallback?.relatedProduct ||
                  'Community Post';

                return (
                  <>
                    <div className="p-4 rounded-xl bg-[#FBF8F1] border border-[#DCE4D7] space-y-2.5">
                      <div className="flex items-center gap-3">
                        <FarmerAvatar
                          name={senderName}
                          avatarUrl={senderAvatar}
                          sizeClass="w-11 h-11"
                        />
                        <div>
                          <p className="font-display font-bold text-sm text-[#14281D]">
                            {senderName}
                          </p>
                          <p className="text-xs text-[#4A5D50] flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#1B6B3A]" />
                            <span>
                              {senderVillage ? `${senderVillage}, ` : ''}
                              {senderDistrict}
                            </span>
                          </p>
                        </div>
                      </div>
                      {resp?.offeredQuantity && (
                        <p className="text-xs font-semibold text-[#1B6B3A]">
                          Requested / Offered Quantity: {resp.offeredQuantity}
                        </p>
                      )}
                      {inquiryMessage && (
                        <p className="text-sm text-[#14281D] bg-white p-3 rounded-lg border border-[#DCE4D7]">
                          &ldquo;{inquiryMessage}&rdquo;
                        </p>
                      )}
                      {resp?.replyNote && (
                        <p className="text-xs text-[#1B6B3A] bg-[#EAF3EC] p-2.5 rounded-lg">
                          Previous Reply: {resp.replyNote}
                        </p>
                      )}
                    </div>

                    {senderId && senderId !== userId && (
                      <form
                        onSubmit={(e) => void handleSendCommunityResponseReply(e)}
                        className="space-y-3"
                      >
                        <div>
                          <label className="block text-xs font-semibold text-[#14281D] mb-1">
                            Quick {t.replyBtn} to {senderName}
                          </label>
                          <textarea
                            rows={2}
                            maxLength={500}
                            value={communityReplyText}
                            onChange={(e) => setCommunityReplyText(e.target.value)}
                            placeholder={`Write a reply to ${senderName} about price, quality, or pickup...`}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="submit"
                            disabled={replyingCommunity || !communityReplyText.trim()}
                            className="px-4 py-2.5 rounded-xl bg-[#1B6B3A] text-white text-xs font-semibold hover:bg-[#14532D] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {replyingCommunity ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Send className="w-4 h-4" />
                            )}
                            <span>{t.replyBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setInspectedCommunityDetail(null);
                              void openOrCreateConversation({
                                otherId: senderId,
                                otherName: senderName,
                                otherAvatarUrl: senderAvatar,
                                otherDistrict: senderDistrict,
                                otherVillage: senderVillage,
                                contextType: 'community',
                                contextRefId:
                                  inspectedCommunityDetail.post?.postId ||
                                  resp?.postId ||
                                  fallback?.relatedPostId ||
                                  senderId,
                                relatedPostId:
                                  inspectedCommunityDetail.post?.postId ||
                                  resp?.postId ||
                                  fallback?.relatedPostId ||
                                  '',
                                contextTitle: `${productLabel} (${senderDistrict || profile.district})`,
                                preferMessagesTab: true,
                              });
                            }}
                            className="flex-1 px-4 py-2.5 rounded-xl border border-[#1B6B3A] bg-[#EAF3EC] text-[#1B6B3A] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#DCECE0] cursor-pointer"
                          >
                            <MessageSquare className="w-4 h-4" />
                            <span>{t.messageFarmerBtn}</span>
                          </button>
                        </div>
                      </form>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Industry Purchase Inquiry Detail Modal */}
      {inspectedInquiry && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white border border-[#DCE4D7] rounded-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center shrink-0">
                  <Factory className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#92400E]">
                    Industry Purchase Inquiry
                  </p>
                  <h3 className="font-display text-xl font-bold text-[#14281D] truncate">
                    {inspectedInquiry.companyName}
                  </h3>
                  <p className="text-xs text-[#4A5D50]">
                    {inspectedInquiry.industryType} · {inspectedInquiry.companyDistrict}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectedInquiryId(null)}
                className="p-2 rounded-xl hover:bg-[#F1F5EE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#EAF3EC] border border-[#1B6B3A]/20">
                <p className="font-semibold text-[#1B6B3A]">Produce Requested</p>
                <p className="font-display font-bold text-base text-[#14281D] mt-1">
                  {inspectedInquiry.requiredQuantity} {inspectedInquiry.cropName}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FEF3C7]/70 border border-[#F59E0B]/30">
                <p className="font-semibold text-[#92400E]">Status & Offered Price</p>
                <p className="font-display font-bold text-base text-[#14281D] mt-1 capitalize">
                  {inspectedInquiry.status}
                  {inspectedInquiry.offeredPricePerUnit > 0
                    ? ` · ₹${inspectedInquiry.offeredPricePerUnit.toLocaleString('en-IN')}/unit`
                    : ''}
                </p>
              </div>
            </div>

            {inspectedInquiry.message && (
              <div className="p-3.5 rounded-xl bg-[#FBF8F1] border border-[#DCE4D7] text-sm text-[#14281D]">
                <p className="text-xs font-semibold text-[#4A5D50] mb-1">Buyer Message</p>
                <p>&ldquo;{inspectedInquiry.message}&rdquo;</p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {inspectedInquiry.status === 'pending' && (
                <>
                  <button
                    type="button"
                    onClick={async () => {
                      await updateInquiryStatus(inspectedInquiry, 'accepted');
                      setInspectedInquiryId(null);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-[#1B6B3A] text-white text-xs font-semibold hover:bg-[#14532D] cursor-pointer"
                  >
                    {t.accept}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await updateInquiryStatus(inspectedInquiry, 'rejected');
                      setInspectedInquiryId(null);
                    }}
                    className="px-4 py-2.5 rounded-xl border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 cursor-pointer"
                  >
                    {t.reject}
                  </button>
                </>
              )}
              {inspectedInquiry.status === 'accepted' && (
                <button
                  type="button"
                  onClick={async () => {
                    await updateInquiryStatus(inspectedInquiry, 'completed');
                    setInspectedInquiryId(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#D98A16] text-white text-xs font-semibold cursor-pointer"
                >
                  {t.markCompleted}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const target = inspectedInquiry;
                  setInspectedInquiryId(null);
                  void openOrCreateConversation({
                    otherId: target.companyId,
                    otherName: target.companyName,
                    otherDistrict: target.companyDistrict,
                    contextType: 'community',
                    contextRefId: target.inquiryId,
                    contextTitle: `${target.cropName} (${target.requiredQuantity})`,
                  });
                }}
                className="flex-1 px-4 py-2.5 rounded-xl border border-[#1B6B3A] bg-[#EAF3EC] text-[#1B6B3A] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#DCECE0] cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{t.openChat}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Categorized Notification Center Modal */}
      <NotificationCenterModal
        open={showNotificationCenter}
        notifications={notifications}
        language={language}
        onClose={() => setShowNotificationCenter(false)}
        onOpenNotification={(n) => void handleNotificationClick(n)}
        onMarkAsRead={(id) => void markSingleNotificationRead(id)}
        onMarkAllRead={() => void markAllNotificationsRead()}
        onDeleteNotification={(id) => void deleteNotificationById(id)}
      />

      {/* Real-Time Chat Drawer */}
      <ChatDrawer
        conversation={liveActiveConversation}
        currentUserId={userId}
        currentUserName={profile.name}
        currentUserAvatarUrl={profile.avatarUrl}
        currentUserDistrict={profile.district}
        currentUserVillage={profile.village}
        linkedBarterRequest={
          liveActiveConversation?.contextType === 'barter'
            ? barterRequests.find(
                (r) =>
                  r.requestId ===
                  (liveActiveConversation.relatedRequestId ||
                    liveActiveConversation.contextRefId)
              ) || null
            : null
        }
        linkedCommunityPost={
          liveActiveConversation?.contextType === 'community'
            ? [...activeCommunityPosts, ...myCommunityPosts].find(
                (p) =>
                  p.postId ===
                  (liveActiveConversation.relatedPostId || liveActiveConversation.contextRefId)
              ) || null
            : null
        }
        language={language}
        onClose={() => setActiveConversation(null)}
        onViewBarterRequest={(req) => {
          setActiveConversation(null);
          setInspectedBarterRequestId(req.requestId);
        }}
        onAcceptBarter={(req) => updateBarterStatus(req, 'accepted')}
        onRejectBarter={(req) => updateBarterStatus(req, 'rejected')}
        onCompleteBarter={(req) => updateBarterStatus(req, 'completed')}
        onViewCommunityPost={(post) => {
          const currentConv = liveActiveConversation;
          const partnerId = currentConv
            ? currentConv.partyAId === userId
              ? currentConv.partyBId
              : currentConv.partyAId
            : '';
          setActiveConversation(null);
          setCommunityReplyText('');
          const linkedResp =
            communityResponses.find(
              (r) =>
                r.postId === post.postId &&
                (!partnerId ||
                  r.responderId === partnerId ||
                  r.postOwnerId === partnerId)
            ) ||
            communityResponses.find((r) => r.postId === post.postId) ||
            null;
          setInspectedCommunityDetail({ post, response: linkedResp });
        }}
      />

      <LogoutConfirmModal
        open={showLogoutConfirm}
        language={language}
        loading={loggingOut}
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={() => void handleConfirmLogout()}
      />
    </div>
  );
};
