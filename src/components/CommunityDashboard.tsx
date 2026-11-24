import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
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
  Bell,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Eye,
  Factory,
  Home,
  Loader2,
  LogOut,
  MessageSquare,
  Search,
  Sprout,
  User,
  Users,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { TRANSLATIONS } from '../i18n/translations';
import {
  buildConversationDocument,
  buildConversationId,
  CROP_CONDITIONS,
  DISTRICTS_BY_STATE,
  findMatchingConversation,
  formatFirestoreDate,
  generateDocId,
  type AppNotification,
  type CommunityInquiry,
  type CommunityPost,
  type CommunityProfile,
  type Conversation,
  type CropListing,
  type Language,
} from '../types/arviksha';
import { CropVisual, FarmerAvatar } from './AgriculturalArt';
import { CommunityRegistrationForm } from './RegistrationForms';
import { ChatDrawer } from './ChatDrawer';
import { CommunityFeedSection } from './CommunityFeedSection';
import { LogoutConfirmModal } from './LogoutConfirmModal';

type CommunityTab = 'home' | 'browse' | 'feed' | 'inquiries' | 'connected' | 'profile';

interface CommunityDashboardProps {
  userId: string;
  userDisplayName: string;
  userEmail: string;
  profile: CommunityProfile | null;
  language: Language;
  onToggleLanguage: () => void;
  onBackToLanding: () => void;
  onProfileUpdated: () => void;
  onLogout: () => Promise<void>;
}

export const CommunityDashboard: React.FC<CommunityDashboardProps> = ({
  userId,
  userDisplayName,
  userEmail,
  profile,
  language,
  onToggleLanguage,
  onBackToLanding,
  onProfileUpdated,
  onLogout,
}) => {
  const t = TRANSLATIONS[language];
  const [activeTab, setActiveTab] = useState<CommunityTab>('home');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [listings, setListings] = useState<CropListing[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [myInquiries, setMyInquiries] = useState<CommunityInquiry[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchCrop, setSearchCrop] = useState('');
  const [filterDistrict, setFilterDistrict] = useState('');
  const [filterCondition, setFilterCondition] = useState('');
  const [minQuantity, setMinQuantity] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [onlySaleListings, setOnlySaleListings] = useState(false);

  // Connect Modal
  const [selectedListing, setSelectedListing] = useState<CropListing | null>(null);
  const [reqQty, setReqQty] = useState('');
  const [offeredPrice, setOfferedPrice] = useState('');
  const [inqMessage, setInqMessage] = useState('');
  const [sendingInq, setSendingInq] = useState(false);

  // Request Detail & Chat Drawer
  const [inspectedInquiryId, setInspectedInquiryId] = useState<string | null>(null);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);

  const inspectedInquiry = useMemo(
    () => myInquiries.find((i) => i.inquiryId === inspectedInquiryId) || null,
    [myInquiries, inspectedInquiryId]
  );

  const liveActiveConversation = useMemo(() => {
    if (!activeConversation) return null;
    return (
      conversations.find((c) => c.conversationId === activeConversation.conversationId) ||
      activeConversation
    );
  }, [activeConversation, conversations]);

  useEffect(() => {
    if (!profile) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const qListings = query(collection(db, 'crop_listings'), where('status', '==', 'active'));
    const unsubListings = onSnapshot(
      qListings,
      (snap) => {
        setListings(snap.docs.map((d) => d.data() as CropListing));
        setLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'crop_listings')
    );

    const qPosts = query(collection(db, 'community_posts'), where('status', '==', 'available'));
    const unsubPosts = onSnapshot(
      qPosts,
      (snap) => setCommunityPosts(snap.docs.map((d) => d.data() as CommunityPost)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'community_posts')
    );

    const qInq = query(collection(db, 'community_inquiries'), where('companyId', '==', userId));
    const unsubInq = onSnapshot(
      qInq,
      (snap) => setMyInquiries(snap.docs.map((d) => d.data() as CommunityInquiry)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'community_inquiries')
    );

    const qConv = query(
      collection(db, 'conversations'),
      where('participantIds', 'array-contains', userId)
    );
    const unsubConv = onSnapshot(
      qConv,
      (snap) => setConversations(snap.docs.map((d) => d.data() as Conversation)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'conversations')
    );

    const qNotif = query(collection(db, 'notifications'), where('recipientId', '==', userId));
    const unsubNotif = onSnapshot(
      qNotif,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as AppNotification);
        list.sort((a, b) => {
          const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          return tb - ta;
        });
        setNotifications(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    return () => {
      unsubListings();
      unsubPosts();
      unsubInq();
      unsubConv();
      unsubNotif();
    };
  }, [profile, userId]);

  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      if (item.farmerId === userId) return false;
      if (onlySaleListings && item.listingType !== 'sale') return false;
      if (searchCrop.trim()) {
        const needle = searchCrop.trim().toLowerCase();
        const matchesCropOrLocation =
          item.cropName.toLowerCase().includes(needle) ||
          item.district.toLowerCase().includes(needle) ||
          item.locality.toLowerCase().includes(needle) ||
          item.state.toLowerCase().includes(needle) ||
          item.farmerName.toLowerCase().includes(needle);
        if (!matchesCropOrLocation) return false;
      }
      if (filterDistrict && item.district.toLowerCase() !== filterDistrict.toLowerCase()) {
        return false;
      }
      if (filterCondition && item.cropCondition !== filterCondition) {
        return false;
      }
      if (minQuantity && item.quantity < Number(minQuantity)) {
        return false;
      }
      if (maxPrice && item.expectedPrice > 0 && item.expectedPrice > Number(maxPrice)) {
        return false;
      }
      return true;
    });
  }, [
    listings,
    userId,
    onlySaleListings,
    searchCrop,
    filterDistrict,
    filterCondition,
    minQuantity,
    maxPrice,
  ]);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
      setShowLogoutConfirm(false);
    }
  };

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
        <CommunityRegistrationForm
          userId={userId}
          defaultName={userDisplayName}
          defaultEmail={userEmail}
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

  const allDistricts = Array.from(
    new Set(Object.values(DISTRICTS_BY_STATE).flat())
  ).sort();

  const openInquiryModal = (listing: CropListing) => {
    setSelectedListing(listing);
    setReqQty(`${listing.quantity} ${listing.unit}`);
    setOfferedPrice(listing.expectedPrice > 0 ? String(listing.expectedPrice) : '');
    setInqMessage(
      `Hello ${listing.farmerName}, we are interested in sourcing your ${listing.cropName} for our ${profile.industryType} operations.`
    );
  };

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListing) return;
    setSendingInq(true);
    setError(null);

    const inquiryId = generateDocId('inq');
    try {
      await setDoc(doc(db, 'community_inquiries', inquiryId), {
        inquiryId,
        companyId: userId,
        companyName: profile.companyName.slice(0, 120),
        industryType: profile.industryType.slice(0, 80),
        companyDistrict: profile.district.slice(0, 60),
        farmerId: selectedListing.farmerId,
        farmerName: selectedListing.farmerName.slice(0, 100),
        listingId: selectedListing.listingId,
        cropName: selectedListing.cropName.slice(0, 80),
        requiredQuantity: reqQty.trim().slice(0, 50),
        offeredPricePerUnit: Math.max(0, Number(offeredPrice) || 0),
        message: inqMessage.trim().slice(0, 500),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const notifId = generateDocId('notif');
      await setDoc(doc(db, 'notifications', notifId), {
        notificationId: notifId,
        recipientId: selectedListing.farmerId,
        senderId: userId,
        senderName: profile.companyName.slice(0, 120),
        senderAvatarUrl: '',
        senderDistrict: profile.district.slice(0, 60),
        senderVillage: '',
        type: 'product_request',
        title: `New Buyer Inquiry: ${selectedListing.cropName}`,
        message: `${profile.companyName} (${profile.district}) requested ${reqQty.trim()} of your ${selectedListing.cropName}.`,
        relatedTab: 'community',
        relatedRefId: inquiryId,
        relatedProduct: selectedListing.cropName.slice(0, 120),
        relatedRequestId: '',
        relatedPostId: '',
        conversationId: '',
        isRead: false,
        createdAt: serverTimestamp(),
      });

      setToast(`Purchase inquiry sent to ${selectedListing.farmerName}!`);
      setSelectedListing(null);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `community_inquiries/${inquiryId}`);
      } catch (wrapped) {
        setError(wrapped instanceof Error ? wrapped.message : 'Failed to send inquiry.');
      }
    } finally {
      setSendingInq(false);
    }
  };

  const markInquiryCompleted = async (inq: CommunityInquiry) => {
    try {
      await updateDoc(doc(db, 'community_inquiries', inq.inquiryId), {
        status: 'completed',
        updatedAt: serverTimestamp(),
      });
      const notifId = generateDocId('notif');
      await setDoc(doc(db, 'notifications', notifId), {
        notificationId: notifId,
        recipientId: inq.farmerId,
        senderId: userId,
        senderName: profile.companyName.slice(0, 120),
        senderAvatarUrl: '',
        senderDistrict: profile.district.slice(0, 60),
        senderVillage: '',
        type: 'exchange_completed',
        title: `Sale Completed with ${profile.companyName}`,
        message: `${profile.companyName} marked the purchase for ${inq.cropName} (${inq.requiredQuantity}) as completed.`,
        relatedTab: 'community',
        relatedRefId: inq.inquiryId,
        relatedProduct: inq.cropName.slice(0, 120),
        relatedRequestId: '',
        relatedPostId: '',
        conversationId: '',
        isRead: false,
        createdAt: serverTimestamp(),
      });
      setToast('Purchase request marked as completed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `community_inquiries/${inq.inquiryId}`);
    }
  };

  const openOrCreateChatWithFarmer = async (params: {
    otherId: string;
    otherName: string;
    otherAvatarUrl?: string;
    otherDistrict?: string;
    otherVillage?: string;
    contextType: 'community';
    contextRefId: string;
    relatedPostId?: string;
    contextTitle: string;
  }) => {
    if (!params.otherId || params.otherId === userId) return;

    const existing = findMatchingConversation(conversations, {
      currentUserId: userId,
      otherId: params.otherId,
      contextType: 'community',
      contextRefId: params.contextRefId,
      relatedPostId: params.relatedPostId,
    });
    if (existing) {
      setActiveConversation(existing);
      return;
    }

    const conversationId = buildConversationId(
      'community',
      params.relatedPostId || params.contextRefId,
      userId,
      params.otherId
    );
    const newConv = buildConversationDocument({
      conversationId,
      partyAId: userId,
      partyAName: profile.companyName,
      partyAAvatarUrl: '',
      partyADistrict: profile.district,
      partyAVillage: '',
      partyBId: params.otherId,
      partyBName: params.otherName,
      partyBAvatarUrl: params.otherAvatarUrl,
      partyBDistrict: params.otherDistrict,
      partyBVillage: params.otherVillage,
      contextType: 'community',
      contextRefId: params.contextRefId,
      relatedRequestId: '',
      relatedPostId: params.relatedPostId || '',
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
      setActiveConversation(newConv);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `conversations/${conversationId}`);
    }
  };

  const openOrCreateChat = async (inq: CommunityInquiry) => {
    await openOrCreateChatWithFarmer({
      otherId: inq.farmerId,
      otherName: inq.farmerName,
      contextType: 'community',
      contextRefId: inq.inquiryId,
      contextTitle: `${inq.cropName} (${inq.requiredQuantity})`,
    });
  };

  const markNotificationRead = async (notif: AppNotification) => {
    setShowNotifications(false);
    if (notif.type === 'new_message' || notif.conversationId) {
      const target = findMatchingConversation(conversations, {
        currentUserId: userId,
        otherId: notif.senderId,
        contextType: 'community',
        contextRefId: notif.relatedPostId || notif.relatedRefId,
        relatedPostId: notif.relatedPostId,
        conversationId: notif.conversationId || notif.relatedRefId,
      });
      if (target) {
        setActiveConversation(target);
      } else {
        setActiveTab('inquiries');
      }
    } else {
      const matchedInq = myInquiries.find((i) => i.inquiryId === notif.relatedRefId);
      setActiveTab('inquiries');
      if (matchedInq) {
        setInspectedInquiryId(matchedInq.inquiryId);
      }
    }
    if (!notif.isRead) {
      try {
        await updateDoc(doc(db, 'notifications', notif.notificationId), { isRead: true });
      } catch {
        // Ignore
      }
    }
  };

  const markAllNotificationsRead = async () => {
    for (const n of notifications.filter((x) => !x.isRead)) {
      try {
        await updateDoc(doc(db, 'notifications', n.notificationId), { isRead: true });
      } catch {
        // Ignore
      }
    }
  };

  const connectedInquiries = myInquiries.filter(
    (i) => i.status === 'accepted' || i.status === 'completed'
  );
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const navItems: Array<{ id: CommunityTab; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: t.navHome, icon: <Home className="w-4 h-4" /> },
    { id: 'browse', label: t.navBrowseCrops, icon: <Sprout className="w-4 h-4" /> },
    { id: 'feed', label: t.navCommunityFeed, icon: <Users className="w-4 h-4" /> },
    { id: 'inquiries', label: t.navMyInquiries, icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'connected', label: t.navConnectedFarmers, icon: <Factory className="w-4 h-4" /> },
    { id: 'profile', label: t.navProfile, icon: <User className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#FBF8F1] text-[#14281D] flex flex-col">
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

          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[#1B6B3A] text-white'
                    : 'text-[#4A5D50] hover:bg-[#F1F5EE] hover:text-[#14281D]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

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
              onClick={() => setShowLogoutConfirm(true)}
              aria-label={t.logoutBtn}
              title={t.logoutBtn}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 bg-red-50/70 text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.logoutBtn}</span>
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white border border-[#DCE4D7] rounded-2xl shadow-xl z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-[#DCE4D7] bg-[#EAF3EC]/60 flex items-center justify-between">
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
                    notifications.slice(0, 20).map((n) => (
                      <button
                        key={n.notificationId}
                        type="button"
                        onClick={() => void markNotificationRead(n)}
                        className={`w-full text-left p-3.5 hover:bg-[#FBF8F1] cursor-pointer ${
                          !n.isRead ? 'bg-[#FEF3C7]/45' : 'bg-white'
                        }`}
                      >
                        <p className="text-xs font-bold text-[#14281D]">{n.title}</p>
                        <p className="text-xs text-[#4A5D50] mt-1">{n.message}</p>
                        <p className="text-[10px] text-[#7C4A21] font-medium mt-1">
                          {formatFirestoreDate(n.createdAt)}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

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
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {toast && (
          <div className="mb-5 p-3.5 rounded-xl bg-[#EAF3EC] border border-[#1B6B3A]/25 text-sm text-[#14281D] flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1B6B3A]" />
              {toast}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-xs font-semibold text-[#4A5D50] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
            {error}
          </div>
        )}

        {/* HOME */}
        {activeTab === 'home' && (
          <div className="space-y-8">
            <div className="rounded-2xl bg-gradient-to-r from-[#1B6B3A] to-[#267B46] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
              <div>
                <p className="text-xs font-semibold text-[#FDE68A] mb-1">
                  {profile.companyName} · {profile.industryType} · {profile.district}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold">
                  {t.communityDashTitle}
                </h1>
                <p className="text-sm text-white/90 mt-1 max-w-xl">{t.communityDashSub}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('browse')}
                  className="px-5 py-3 rounded-xl bg-[#F59E0B] text-[#14281D] text-sm font-bold hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap"
                >
                  {t.navBrowseCrops}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('feed')}
                  className="px-5 py-3 rounded-xl bg-white/15 text-white text-sm font-semibold hover:bg-white/25 cursor-pointer whitespace-nowrap"
                >
                  {t.navCommunityFeed}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                type="button"
                onClick={() => setActiveTab('browse')}
                className="text-left p-5 rounded-2xl bg-white border border-[#DCE4D7] hover:border-[#1B6B3A] cursor-pointer"
              >
                <Sprout className="w-6 h-6 text-[#1B6B3A] mb-3" />
                <p className="font-display font-bold text-lg tabular-nums">
                  {filteredListings.length} Available Crops
                </p>
                <p className="text-xs text-[#4A5D50] mt-1">Active surplus from verified farmers</p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('feed')}
                className="text-left p-5 rounded-2xl bg-white border border-[#DCE4D7] hover:border-[#1B6B3A] cursor-pointer"
              >
                <Users className="w-6 h-6 text-[#7C4A21] mb-3" />
                <p className="font-display font-bold text-lg tabular-nums">
                  {communityPosts.length} District Posts
                </p>
                <p className="text-xs text-[#4A5D50] mt-1">Live farmer updates by district</p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('inquiries')}
                className="text-left p-5 rounded-2xl bg-white border border-[#DCE4D7] hover:border-[#1B6B3A] cursor-pointer"
              >
                <ClipboardList className="w-6 h-6 text-[#D98A16] mb-3" />
                <p className="font-display font-bold text-lg tabular-nums">
                  {myInquiries.length} Sent Inquiries
                </p>
                <p className="text-xs text-[#4A5D50] mt-1">Track pending and accepted quotes</p>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('connected')}
                className="text-left p-5 rounded-2xl bg-white border border-[#DCE4D7] hover:border-[#1B6B3A] cursor-pointer"
              >
                <Factory className="w-6 h-6 text-[#1B6B3A] mb-3" />
                <p className="font-display font-bold text-lg tabular-nums">
                  {connectedInquiries.length} Connected Farmers
                </p>
                <p className="text-xs text-[#4A5D50] mt-1">Coordinate pickup and bulk delivery</p>
              </button>
            </div>
          </div>
        )}

        {/* BROWSE AVAILABLE CROPS */}
        {activeTab === 'browse' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold">
                  {language === 'kn' ? 'ಲಭ್ಯವಿರುವ ಬೆಳೆಗಳನ್ನು ನೋಡಿ' : 'Browse Available Crops'}
                </h1>
                <p className="text-sm text-[#4A5D50] mt-1">{t.communityDashSub}</p>
              </div>
              <p className="text-xs font-semibold text-[#4A5D50] tabular-nums">
                {filteredListings.length}{' '}
                {filteredListings.length === 1 ? 'crop available' : 'crops available'}
              </p>
            </div>

            {/* Prominent Top Search Bar + Secondary Filters */}
            <div className="bg-white border border-[#DCE4D7] rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="relative">
                <Search className="w-5 h-5 text-[#1B6B3A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  aria-label="Search available crops by name or location"
                  value={searchCrop}
                  onChange={(e) => setSearchCrop(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full pl-12 pr-11 py-3.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-base text-[#14281D] placeholder:text-[#4A5D50]/75 focus:outline-none focus:border-[#1B6B3A] focus:bg-white transition-colors"
                />
                {searchCrop && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchCrop('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#4A5D50] hover:bg-[#F1F5EE] hover:text-[#14281D] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <select
                  value={filterDistrict}
                  onChange={(e) => setFilterDistrict(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                >
                  <option value="">All Districts</option>
                  {allDistricts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <select
                  value={filterCondition}
                  onChange={(e) => setFilterCondition(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                >
                  <option value="">All Conditions</option>
                  {CROP_CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2 lg:col-span-2">
                  <input
                    type="number"
                    min="0"
                    value={minQuantity}
                    onChange={(e) => setMinQuantity(e.target.value)}
                    placeholder="Min qty"
                    className="w-1/2 px-2.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                  />
                  <input
                    type="number"
                    min="0"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="Max ₹"
                    className="w-1/2 px-2.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#4A5D50] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlySaleListings}
                    onChange={(e) => setOnlySaleListings(e.target.checked)}
                    className="rounded border-[#DCE4D7] text-[#1B6B3A]"
                  />
                  <span>Show only Industry Sale listings (hide barter-only)</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setSearchCrop('');
                    setFilterDistrict('');
                    setFilterCondition('');
                    setMinQuantity('');
                    setMaxPrice('');
                    setOnlySaleListings(false);
                  }}
                  className="text-xs font-semibold text-[#1B6B3A] hover:underline cursor-pointer"
                >
                  {t.clearFilters}
                </button>
              </div>
            </div>

            {loading ? (
              <div className="p-10 text-center text-sm text-[#4A5D50]">
                <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
                {t.loading}
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="bg-white border border-[#DCE4D7] rounded-2xl p-10 text-center text-sm text-[#4A5D50]">
                {t.noListingsYet}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredListings.map((l) => (
                  <div
                    key={l.listingId}
                    className="bg-white border border-[#DCE4D7] rounded-2xl overflow-hidden flex flex-col shadow-xs"
                  >
                    <CropVisual cropName={l.cropName} imageUrl={l.imageUrl} />
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-center gap-2.5 mb-2">
                          <FarmerAvatar
                            name={l.farmerName}
                            avatarUrl={l.farmerAvatarUrl}
                            sizeClass="w-8 h-8"
                          />
                          <p className="text-xs text-[#4A5D50] truncate">
                            <strong className="text-[#14281D]">{l.farmerName}</strong> · {l.locality},{' '}
                            {l.district}
                          </p>
                        </div>
                        <p className="text-xs text-[#7C4A21] font-semibold">
                          {l.listingType === 'sale' ? 'Direct Industry Sale' : 'Surplus Crop'} ·{' '}
                          {l.cropCondition}
                        </p>
                        <h3 className="font-display font-bold text-lg text-[#14281D] mt-0.5">
                          {l.cropName} ·{' '}
                          <span className="tabular-nums">
                            {l.quantity} {l.unit}
                          </span>
                        </h3>
                        {l.expectedPrice > 0 && (
                          <p className="text-sm font-semibold text-[#1B6B3A] mt-2 tabular-nums">
                            Expected: ₹{l.expectedPrice.toLocaleString('en-IN')} / {l.unit}
                          </p>
                        )}
                        {l.availableDate && (
                          <p className="text-xs text-[#4A5D50] mt-1">
                            Available: {l.availableDate}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => openInquiryModal(l)}
                        className="w-full py-2.5 rounded-xl bg-[#1B6B3A] text-white text-sm font-semibold hover:bg-[#14532D] cursor-pointer"
                      >
                        {t.connectWithFarmer}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* DISTRICT-WISE COMMUNITY FEED */}
        {activeTab === 'feed' && (
          <CommunityFeedSection
            currentUserId={userId}
            currentUserName={profile.companyName}
            currentUserDistrict={profile.district}
            posts={communityPosts}
            existingConversations={conversations}
            loading={loading}
            language={language}
            onContactFarmer={(params) => void openOrCreateChatWithFarmer(params)}
            onNotifySuccess={(msg) => setToast(msg)}
          />
        )}

        {/* MY INQUIRIES */}
        {activeTab === 'inquiries' && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold">{t.navMyInquiries}</h1>
            {myInquiries.length === 0 ? (
              <div className="bg-white border border-[#DCE4D7] rounded-2xl p-8 text-center text-sm text-[#4A5D50]">
                You have not sent any purchase inquiries yet. Browse active crops to connect with
                farmers.
              </div>
            ) : (
              <div className="space-y-3">
                {myInquiries.map((inq) => (
                  <div
                    key={inq.inquiryId}
                    className="bg-white border border-[#DCE4D7] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#4A5D50]">
                        Farmer: {inq.farmerName} · Status:{' '}
                        <span className="text-[#14281D] capitalize">{inq.status}</span>
                      </p>
                      <h3 className="font-display font-bold text-base mt-0.5">
                        {inq.cropName} · {inq.requiredQuantity}
                      </h3>
                      {inq.offeredPricePerUnit > 0 && (
                        <p className="text-xs text-[#1B6B3A] tabular-nums">
                          Offered: ₹{inq.offeredPricePerUnit.toLocaleString('en-IN')} / unit
                        </p>
                      )}
                      {inq.message && (
                        <p className="text-sm text-[#4A5D50] mt-1">&ldquo;{inq.message}&rdquo;</p>
                      )}
                    </div>
                      <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
                        <button
                          type="button"
                          onClick={() => setInspectedInquiryId(inq.inquiryId)}
                          className="px-3.5 py-2 rounded-xl border border-[#DCE4D7] bg-white text-xs font-semibold text-[#14281D] hover:bg-[#F1F5EE] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#1B6B3A]" />
                          <span>{t.viewRequestBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void openOrCreateChat(inq)}
                          className="px-4 py-2 rounded-xl border border-[#1B6B3A]/30 bg-[#EAF3EC] text-[#1B6B3A] text-xs font-semibold hover:bg-[#DCECE0] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>{t.messageFarmerBtn}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        {/* CONNECTED FARMERS */}
        {activeTab === 'connected' && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold">{t.navConnectedFarmers}</h1>
            {connectedInquiries.length === 0 ? (
              <div className="bg-white border border-[#DCE4D7] rounded-2xl p-8 text-center text-sm text-[#4A5D50]">
                Farmers who accept your purchase inquiries will appear here for direct pickup and
                payment coordination.
              </div>
            ) : (
              <div className="space-y-3">
                {connectedInquiries.map((inq) => (
                  <div
                    key={inq.inquiryId}
                    className="bg-white border border-[#DCE4D7] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#1B6B3A] capitalize">
                        {inq.status}
                      </p>
                      <h3 className="font-display font-bold text-base">
                        {inq.farmerName} — {inq.cropName} ({inq.requiredQuantity})
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectedInquiryId(inq.inquiryId)}
                        className="px-3.5 py-2 rounded-xl border border-[#DCE4D7] bg-white text-xs font-semibold text-[#14281D] hover:bg-[#F1F5EE] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#1B6B3A]" />
                        <span>{t.viewRequestBtn}</span>
                      </button>
                      {inq.status === 'accepted' && (
                        <button
                          type="button"
                          onClick={() => void markInquiryCompleted(inq)}
                          className="px-4 py-2 rounded-xl bg-[#D98A16] text-white text-xs font-semibold cursor-pointer"
                        >
                          {t.markCompleted}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void openOrCreateChat(inq)}
                        className="px-4 py-2 rounded-xl bg-[#1B6B3A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{t.messageFarmerBtn}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PROFILE */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <CommunityRegistrationForm
              userId={userId}
              existingProfile={profile}
              language={language}
              onSaved={onProfileUpdated}
            />
            <div className="max-w-2xl mx-auto flex justify-end">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 text-red-700 text-sm font-semibold hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{t.logoutBtn}</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Connect with Farmer Purchase Inquiry Modal */}
      {selectedListing && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white border border-[#DCE4D7] rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#1B6B3A]">Purchase Inquiry</p>
                <h3 className="font-display text-xl font-bold">
                  Connect with {selectedListing.farmerName}
                </h3>
                <p className="text-xs text-[#4A5D50]">
                  {selectedListing.cropName} · {selectedListing.quantity} {selectedListing.unit} ·{' '}
                  {selectedListing.locality}, {selectedListing.district}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedListing(null)}
                className="p-2 rounded-xl hover:bg-[#F1F5EE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSendInquiry(e)} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Required Quantity *</label>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    value={reqQty}
                    onChange={(e) => setReqQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Offered Price (₹/{selectedListing.unit}, optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={offeredPrice}
                    onChange={(e) => setOfferedPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Message to Farmer</label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={inqMessage}
                  onChange={(e) => setInqMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedListing(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#DCE4D7] text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingInq}
                  className="px-5 py-2.5 rounded-xl bg-[#1B6B3A] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  {sendingInq && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{t.sendInquiry}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Purchase Inquiry Request Detail Modal */}
      {inspectedInquiry && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-white border border-[#DCE4D7] rounded-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <FarmerAvatar name={inspectedInquiry.farmerName} sizeClass="w-12 h-12" />
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1B6B3A]">
                    Purchase Inquiry Request
                  </p>
                  <h3 className="font-display text-xl font-bold text-[#14281D] truncate">
                    {inspectedInquiry.farmerName}
                  </h3>
                  <p className="text-xs text-[#4A5D50]">
                    {inspectedInquiry.cropName} · {inspectedInquiry.requiredQuantity}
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
                <p className="font-semibold text-[#1B6B3A]">Requested Produce</p>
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
                <p className="text-xs font-semibold text-[#4A5D50] mb-1">Inquiry Message</p>
                <p>&ldquo;{inspectedInquiry.message}&rdquo;</p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {inspectedInquiry.status === 'accepted' && (
                <button
                  type="button"
                  onClick={async () => {
                    await markInquiryCompleted(inspectedInquiry);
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
                  void openOrCreateChat(target);
                }}
                className="flex-1 px-4 py-2.5 rounded-xl border border-[#1B6B3A] bg-[#EAF3EC] text-[#1B6B3A] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#DCECE0] cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{t.messageFarmerBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ChatDrawer
        conversation={liveActiveConversation}
        currentUserId={userId}
        currentUserName={profile.companyName}
        currentUserDistrict={profile.district}
        linkedCommunityPost={
          liveActiveConversation?.contextType === 'community'
            ? communityPosts.find(
                (p) =>
                  p.postId ===
                  (liveActiveConversation.relatedPostId || liveActiveConversation.contextRefId)
              ) || null
            : null
        }
        language={language}
        onClose={() => setActiveConversation(null)}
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
