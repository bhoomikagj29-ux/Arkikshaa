import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  MapPin,
  MessageSquare,
  Repeat,
  Search,
  Sprout,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  formatMessageTime,
  getTimestampMillis,
  type BarterRequest,
  type CommunityPost,
  type Conversation,
  type Language,
} from '../types/arviksha';
import { FarmerAvatar } from './AgriculturalArt';
import { ChatPanel } from './ChatDrawer';

export type MessageFilterType = 'all' | 'recent' | 'unread' | 'barter' | 'community';

interface MessagesPageProps {
  conversations: Conversation[];
  selectedConversationId: string | null;
  onSelectConversation: (conv: Conversation | null) => void;
  currentUserId: string;
  currentUserName: string;
  currentUserAvatarUrl?: string;
  currentUserDistrict?: string;
  currentUserVillage?: string;
  barterRequests: BarterRequest[];
  communityPosts: CommunityPost[];
  language: Language;
  onViewBarterRequest: (req: BarterRequest) => void;
  onAcceptBarter: (req: BarterRequest) => Promise<void>;
  onRejectBarter: (req: BarterRequest) => Promise<void>;
  onCompleteBarter: (req: BarterRequest) => Promise<void>;
  onViewCommunityPost: (post: CommunityPost) => void;
  onGoToCommunity: () => void;
}

export function getUnreadCountForUser(conv: Conversation, userId: string): number {
  return conv.partyAId === userId ? conv.unreadCountA ?? 0 : conv.unreadCountB ?? 0;
}

export const MessagesPage: React.FC<MessagesPageProps> = ({
  conversations,
  selectedConversationId,
  onSelectConversation,
  currentUserId,
  currentUserName,
  currentUserAvatarUrl = '',
  currentUserDistrict = '',
  currentUserVillage = '',
  barterRequests,
  communityPosts,
  language,
  onViewBarterRequest,
  onAcceptBarter,
  onRejectBarter,
  onCompleteBarter,
  onViewCommunityPost,
  onGoToCommunity,
}) => {
  const t = TRANSLATIONS[language];
  const [filter, setFilter] = useState<MessageFilterType>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const sortedConversations = useMemo(() => {
    return [...conversations].sort((a, b) => {
      const ta = getTimestampMillis(a.updatedAt) || getTimestampMillis(a.createdAt);
      const tb = getTimestampMillis(b.updatedAt) || getTimestampMillis(b.createdAt);
      return tb - ta;
    });
  }, [conversations]);

  const counts = useMemo(() => {
    const now = Date.now();
    const recentCutoff = now - 7 * 24 * 60 * 60 * 1000;
    return {
      all: sortedConversations.length,
      recent: sortedConversations.filter((c) => {
        const ts = getTimestampMillis(c.updatedAt) || getTimestampMillis(c.createdAt);
        return ts === 0 || ts >= recentCutoff;
      }).length,
      unread: sortedConversations.filter((c) => getUnreadCountForUser(c, currentUserId) > 0)
        .length,
      barter: sortedConversations.filter((c) => c.contextType === 'barter').length,
      community: sortedConversations.filter((c) => c.contextType === 'community').length,
    };
  }, [sortedConversations, currentUserId]);

  const filteredConversations = useMemo(() => {
    const now = Date.now();
    const recentCutoff = now - 7 * 24 * 60 * 60 * 1000;
    const needle = searchTerm.trim().toLowerCase();

    return sortedConversations.filter((c) => {
      if (filter === 'recent') {
        const ts = getTimestampMillis(c.updatedAt) || getTimestampMillis(c.createdAt);
        if (ts > 0 && ts < recentCutoff) return false;
      } else if (filter === 'unread') {
        if (getUnreadCountForUser(c, currentUserId) <= 0) return false;
      } else if (filter === 'barter') {
        if (c.contextType !== 'barter') return false;
      } else if (filter === 'community') {
        if (c.contextType !== 'community') return false;
      }

      if (needle) {
        const isPartyA = c.partyAId === currentUserId;
        const otherName = isPartyA ? c.partyBName : c.partyAName;
        const otherDist = isPartyA ? c.partyBDistrict || '' : c.partyADistrict || '';
        const hay = `${otherName} ${otherDist} ${c.contextTitle} ${c.lastMessage}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }

      return true;
    });
  }, [sortedConversations, filter, searchTerm, currentUserId]);

  const selectedConversation = useMemo(() => {
    if (!selectedConversationId) return null;
    return (
      sortedConversations.find((c) => c.conversationId === selectedConversationId) || null
    );
  }, [sortedConversations, selectedConversationId]);

  const resolvePartnerMeta = (c: Conversation) => {
    const isPartyA = c.partyAId === currentUserId;
    const otherId = isPartyA ? c.partyBId : c.partyAId;
    const otherName = isPartyA ? c.partyBName : c.partyAName;

    const req =
      c.contextType === 'barter'
        ? barterRequests.find(
            (r) => r.requestId === (c.relatedRequestId || c.contextRefId)
          ) || null
        : null;
    const post =
      c.contextType === 'community'
        ? communityPosts.find((p) => p.postId === (c.relatedPostId || c.contextRefId)) || null
        : null;

    const avatarUrl =
      (isPartyA ? c.partyBAvatarUrl : c.partyAAvatarUrl) ||
      (req
        ? req.farmerAId === otherId
          ? req.farmerAAvatarUrl
          : req.farmerBAvatarUrl
        : post?.farmerId === otherId
        ? post.farmerAvatarUrl
        : '');

    const district =
      (isPartyA ? c.partyBDistrict : c.partyADistrict) ||
      (req
        ? req.farmerAId === otherId
          ? req.farmerADistrict
          : req.farmerBDistrict
        : post?.farmerId === otherId
        ? post.district
        : '');

    const village =
      (isPartyA ? c.partyBVillage : c.partyAVillage) ||
      (req
        ? req.farmerAId === otherId
          ? req.farmerAVillage
          : req.farmerBVillage
        : post?.farmerId === otherId
        ? post.village
        : '');

    return { otherName, avatarUrl, district, village, req, post };
  };

  const selectedMeta = selectedConversation ? resolvePartnerMeta(selectedConversation) : null;

  const filterButtons: Array<{ id: MessageFilterType; label: string; count: number }> = [
    { id: 'all', label: t.msgFilterAll, count: counts.all },
    { id: 'recent', label: t.msgFilterRecent, count: counts.recent },
    { id: 'unread', label: t.msgFilterUnread, count: counts.unread },
    { id: 'barter', label: t.msgFilterBarter, count: counts.barter },
    { id: 'community', label: t.msgFilterCommunity, count: counts.community },
  ];

  return (
    <div className="space-y-5">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14281D]">
            {t.messagesTitle}
          </h1>
          <p className="text-sm text-[#4A5D50] mt-1">{t.messagesSub}</p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#1B6B3A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by farmer, district, or crop..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DCE4D7] bg-white text-sm focus:outline-none focus:border-[#1B6B3A]"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {filterButtons.map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => setFilter(btn.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              filter === btn.id
                ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                : 'bg-white text-[#4A5D50] border-[#DCE4D7] hover:bg-[#EAF3EC] hover:text-[#14281D]'
            }`}
          >
            <span>{btn.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                filter === btn.id
                  ? 'bg-white/20 text-white'
                  : 'bg-[#F1F5EE] text-[#1B6B3A]'
              }`}
            >
              {btn.count}
            </span>
          </button>
        ))}
      </div>

      {/* Empty State when no conversations exist at all */}
      {conversations.length === 0 ? (
        <div className="bg-white border border-[#DCE4D7] rounded-2xl p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#EAF3EC] text-[#1B6B3A] flex items-center justify-center mx-auto">
            <MessageSquare className="w-7 h-7" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <p className="font-display font-bold text-lg text-[#14281D]">{t.messagesEmpty}</p>
            <p className="text-xs text-[#4A5D50]">
              Send a barter request or reply to a farmer&apos;s community post to start chatting
              privately.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToCommunity}
            className="px-5 py-2.5 rounded-xl bg-[#1B6B3A] text-white text-sm font-semibold hover:bg-[#14532D] cursor-pointer"
          >
            Explore District Community
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#DCE4D7] rounded-2xl overflow-hidden shadow-xs grid grid-cols-1 lg:grid-cols-12 min-h-[560px] lg:h-[640px]">
          {/* Left Pane: Conversation List */}
          <div
            className={`lg:col-span-5 border-r border-[#DCE4D7] flex flex-col overflow-hidden ${
              selectedConversation ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="px-4 py-3 border-b border-[#F1F5EE] bg-[#FBF8F1] flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#4A5D50]">
                Conversations ({filteredConversations.length})
              </span>
              {counts.unread > 0 && (
                <span className="text-xs font-bold text-[#D9483B]">
                  {counts.unread} unread
                </span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#F1F5EE]">
              {filteredConversations.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#4A5D50]">
                  No conversations match this filter.
                </div>
              ) : (
                filteredConversations.map((c) => {
                  const meta = resolvePartnerMeta(c);
                  const unread = getUnreadCountForUser(c, currentUserId);
                  const isSelected = selectedConversation?.conversationId === c.conversationId;
                  const timeLabel = formatMessageTime(c.updatedAt || c.createdAt);
                  return (
                    <button
                      key={c.conversationId}
                      type="button"
                      onClick={() => onSelectConversation(c)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer flex items-start gap-3 ${
                        isSelected
                          ? 'bg-[#EAF3EC]'
                          : unread > 0
                          ? 'bg-[#FEF3C7]/35 hover:bg-[#FBF8F1]'
                          : 'bg-white hover:bg-[#FBF8F1]'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <FarmerAvatar
                          name={meta.otherName}
                          avatarUrl={meta.avatarUrl}
                          sizeClass="w-12 h-12"
                        />
                        {unread > 0 && (
                          <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full bg-[#D9483B] text-white text-[10px] font-bold flex items-center justify-center">
                            {unread}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-display font-bold text-sm text-[#14281D] truncate">
                            {meta.otherName}
                          </p>
                          <span className="text-[11px] text-[#4A5D50] shrink-0">{timeLabel}</span>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          {meta.district && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1B6B3A]">
                              <MapPin className="w-3 h-3" />
                              <span>{meta.district}</span>
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              c.contextType === 'barter'
                                ? 'bg-[#EAF3EC] text-[#1B6B3A]'
                                : 'bg-[#FEF3C7] text-[#92400E]'
                            }`}
                          >
                            {c.contextType === 'barter' ? (
                              <Repeat className="w-2.5 h-2.5" />
                            ) : (
                              <Sprout className="w-2.5 h-2.5" />
                            )}
                            <span>
                              {c.contextType === 'barter' ? 'Barter Exchange' : 'Community Post'}
                            </span>
                          </span>
                        </div>

                        <p className="text-xs font-medium text-[#14281D] truncate">
                          {c.contextTitle}
                        </p>
                        <p
                          className={`text-xs truncate ${
                            unread > 0 ? 'font-bold text-[#14281D]' : 'text-[#4A5D50]'
                          }`}
                        >
                          {c.lastMessage || 'Open chat to start the conversation...'}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Pane: Active Private Chat */}
          <div
            className={`lg:col-span-7 flex flex-col overflow-hidden ${
              selectedConversation ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {selectedConversation && selectedMeta ? (
              <>
                <div className="lg:hidden px-3 py-2 border-b border-[#DCE4D7] bg-white">
                  <button
                    type="button"
                    onClick={() => onSelectConversation(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B6B3A] cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>All Conversations</span>
                  </button>
                </div>
                <div className="flex-1 overflow-hidden">
                  <ChatPanel
                    conversation={selectedConversation}
                    currentUserId={currentUserId}
                    currentUserName={currentUserName}
                    currentUserAvatarUrl={currentUserAvatarUrl}
                    currentUserDistrict={currentUserDistrict}
                    currentUserVillage={currentUserVillage}
                    linkedBarterRequest={selectedMeta.req}
                    linkedCommunityPost={selectedMeta.post}
                    language={language}
                    onViewBarterRequest={onViewBarterRequest}
                    onAcceptBarter={onAcceptBarter}
                    onRejectBarter={onRejectBarter}
                    onCompleteBarter={onCompleteBarter}
                    onViewCommunityPost={onViewCommunityPost}
                  />
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[#FBF8F1]">
                <div className="w-12 h-12 rounded-2xl bg-[#EAF3EC] text-[#1B6B3A] flex items-center justify-center mb-3">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <p className="font-display font-bold text-base text-[#14281D]">
                  Select a farmer conversation
                </p>
                <p className="text-xs text-[#4A5D50] max-w-xs mt-1">
                  Your messages are strictly private between you and the connected farmer or buyer.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
