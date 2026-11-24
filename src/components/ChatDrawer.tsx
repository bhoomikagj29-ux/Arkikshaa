import React, { useEffect, useRef, useState } from 'react';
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
  Check,
  CheckCheck,
  CheckCircle2,
  Eye,
  Loader2,
  MapPin,
  MessageSquare,
  Repeat,
  Send,
  Sprout,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { TRANSLATIONS } from '../i18n/translations';
import {
  formatMessageTime,
  generateDocId,
  getTimestampMillis,
  type BarterRequest,
  type ChatMessage,
  type CommunityPost,
  type Conversation,
  type Language,
} from '../types/arviksha';
import { FarmerAvatar } from './AgriculturalArt';

export interface ChatPanelProps {
  conversation: Conversation;
  currentUserId: string;
  currentUserName: string;
  currentUserAvatarUrl?: string;
  currentUserDistrict?: string;
  currentUserVillage?: string;
  linkedBarterRequest?: BarterRequest | null;
  linkedCommunityPost?: CommunityPost | null;
  language?: Language;
  onClose?: () => void;
  onViewBarterRequest?: (req: BarterRequest) => void;
  onAcceptBarter?: (req: BarterRequest) => Promise<void> | void;
  onRejectBarter?: (req: BarterRequest) => Promise<void> | void;
  onCompleteBarter?: (req: BarterRequest) => Promise<void> | void;
  onViewCommunityPost?: (post: CommunityPost) => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  conversation,
  currentUserId,
  currentUserName,
  currentUserAvatarUrl = '',
  currentUserDistrict = '',
  currentUserVillage = '',
  linkedBarterRequest = null,
  linkedCommunityPost = null,
  language = 'en',
  onClose,
  onViewBarterRequest,
  onAcceptBarter,
  onRejectBarter,
  onCompleteBarter,
  onViewCommunityPost,
}) => {
  const t = TRANSLATIONS[language];
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const markedMessageIdsRef = useRef<Set<string>>(new Set());

  const isPartyA = conversation.partyAId === currentUserId;
  const otherId = isPartyA ? conversation.partyBId : conversation.partyAId;
  const otherName = isPartyA ? conversation.partyBName : conversation.partyAName;
  const otherAvatarUrl = isPartyA
    ? conversation.partyBAvatarUrl ||
      (linkedBarterRequest
        ? linkedBarterRequest.farmerAId === otherId
          ? linkedBarterRequest.farmerAAvatarUrl
          : linkedBarterRequest.farmerBAvatarUrl
        : linkedCommunityPost?.farmerId === otherId
        ? linkedCommunityPost.farmerAvatarUrl
        : '')
    : conversation.partyAAvatarUrl ||
      (linkedBarterRequest
        ? linkedBarterRequest.farmerAId === otherId
          ? linkedBarterRequest.farmerAAvatarUrl
          : linkedBarterRequest.farmerBAvatarUrl
        : linkedCommunityPost?.farmerId === otherId
        ? linkedCommunityPost.farmerAvatarUrl
        : '');

  const otherDistrict =
    (isPartyA ? conversation.partyBDistrict : conversation.partyADistrict) ||
    (linkedBarterRequest
      ? linkedBarterRequest.farmerAId === otherId
        ? linkedBarterRequest.farmerADistrict
        : linkedBarterRequest.farmerBDistrict
      : linkedCommunityPost?.farmerId === otherId
      ? linkedCommunityPost.district
      : '');

  const otherVillage =
    (isPartyA ? conversation.partyBVillage : conversation.partyAVillage) ||
    (linkedBarterRequest
      ? linkedBarterRequest.farmerAId === otherId
        ? linkedBarterRequest.farmerAVillage
        : linkedBarterRequest.farmerBVillage
      : linkedCommunityPost?.farmerId === otherId
      ? linkedCommunityPost.village
      : '');

  useEffect(() => {
    markedMessageIdsRef.current.clear();
  }, [conversation.conversationId]);

  useEffect(() => {
    setLoading(true);
    const messagesPath = `conversations/${conversation.conversationId}/messages`;
    const q = query(
      collection(db, messagesPath),
      where('participantIds', 'array-contains', currentUserId)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ChatMessage);
        list.sort((a, b) => {
          const ta = getTimestampMillis(a.timestamp) || Date.now();
          const tb = getTimestampMillis(b.timestamp) || Date.now();
          return ta - tb;
        });
        setMessages(list);
        setLoading(false);

        // Mark incoming unread messages as read
        for (const msg of list) {
          if (
            msg.senderId !== currentUserId &&
            msg.readStatus !== true &&
            !markedMessageIdsRef.current.has(msg.messageId)
          ) {
            markedMessageIdsRef.current.add(msg.messageId);
            void updateDoc(doc(db, messagesPath, msg.messageId), {
              readStatus: true,
            }).catch(() => {});
          }
        }
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, messagesPath);
      }
    );

    return () => unsubscribe();
  }, [conversation.conversationId, currentUserId]);

  // Clear current user's unread count on the conversation document when viewing
  useEffect(() => {
    const myUnread = isPartyA
      ? conversation.unreadCountA ?? 0
      : conversation.unreadCountB ?? 0;
    if (myUnread > 0) {
      const unreadField = isPartyA ? 'unreadCountA' : 'unreadCountB';
      void updateDoc(doc(db, 'conversations', conversation.conversationId), {
        [unreadField]: 0,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
  }, [
    conversation.conversationId,
    conversation.unreadCountA,
    conversation.unreadCountB,
    isPartyA,
  ]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim().slice(0, 1000);
    if (!trimmed) return;

    setSending(true);
    setError(null);
    const messageId = generateDocId('msg');
    const msgPath = `conversations/${conversation.conversationId}/messages/${messageId}`;
    try {
      await setDoc(doc(db, msgPath), {
        messageId,
        senderId: currentUserId,
        senderName: currentUserName.slice(0, 120),
        receiverId: otherId,
        participantIds: conversation.participantIds,
        message: trimmed,
        readStatus: false,
        messageType: 'text',
        timestamp: serverTimestamp(),
      });

      const currentRecipientUnread = isPartyA
        ? conversation.unreadCountB ?? 0
        : conversation.unreadCountA ?? 0;

      const convUpdates: Record<string, unknown> = {
        lastMessage: trimmed.slice(0, 500),
        lastSenderId: currentUserId,
        updatedAt: serverTimestamp(),
        [isPartyA ? 'unreadCountA' : 'unreadCountB']: 0,
        [isPartyA ? 'unreadCountB' : 'unreadCountA']: currentRecipientUnread + 1,
      };
      if (isPartyA) {
        if (currentUserAvatarUrl) convUpdates.partyAAvatarUrl = currentUserAvatarUrl.slice(0, 150000);
        if (currentUserDistrict) convUpdates.partyADistrict = currentUserDistrict.slice(0, 60);
        if (currentUserVillage) convUpdates.partyAVillage = currentUserVillage.slice(0, 100);
      } else {
        if (currentUserAvatarUrl) convUpdates.partyBAvatarUrl = currentUserAvatarUrl.slice(0, 150000);
        if (currentUserDistrict) convUpdates.partyBDistrict = currentUserDistrict.slice(0, 60);
        if (currentUserVillage) convUpdates.partyBVillage = currentUserVillage.slice(0, 100);
      }

      await updateDoc(doc(db, 'conversations', conversation.conversationId), convUpdates);

      // Send real-time new_message notification to recipient
      const notifId = generateDocId('notif');
      await setDoc(doc(db, 'notifications', notifId), {
        notificationId: notifId,
        recipientId: otherId,
        senderId: currentUserId,
        senderName: currentUserName.slice(0, 120),
        senderAvatarUrl: (currentUserAvatarUrl || '').slice(0, 150000),
        senderDistrict: (currentUserDistrict || '').slice(0, 60),
        senderVillage: (currentUserVillage || '').slice(0, 100),
        type: 'new_message',
        title: `New message from ${currentUserName}`.slice(0, 140),
        message: trimmed.slice(0, 400),
        relatedTab: 'messages',
        relatedRefId: conversation.conversationId,
        relatedProduct: conversation.contextTitle.slice(0, 120),
        relatedRequestId: (
          conversation.relatedRequestId ||
          (conversation.contextType === 'barter' ? conversation.contextRefId : '')
        ).slice(0, 128),
        relatedPostId: (
          conversation.relatedPostId ||
          (conversation.contextType === 'community' ? conversation.contextRefId : '')
        ).slice(0, 128),
        conversationId: conversation.conversationId,
        isRead: false,
        createdAt: serverTimestamp(),
      }).catch(() => {});

      setText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const runBarterAction = async (fn?: (req: BarterRequest) => Promise<void> | void) => {
    if (!fn || !linkedBarterRequest) return;
    setActionBusy(true);
    try {
      await fn(linkedBarterRequest);
    } finally {
      setActionBusy(false);
    }
  };

  const statusColor = (status?: string) => {
    if (status === 'accepted') return 'bg-[#EAF3EC] text-[#1B6B3A] border-[#1B6B3A]/30';
    if (status === 'completed') return 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/40';
    if (status === 'rejected' || status === 'cancelled')
      return 'bg-red-50 text-red-700 border-red-200';
    return 'bg-[#E0F2FE] text-[#075985] border-[#0284C7]/30';
  };

  return (
    <div className="flex flex-col h-full bg-[#FBF8F1]">
      {/* Partner Header */}
      <div className="px-4 sm:px-5 py-3.5 bg-white border-b border-[#DCE4D7] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <FarmerAvatar
            name={otherName}
            avatarUrl={otherAvatarUrl}
            sizeClass="w-11 h-11"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display font-bold text-base text-[#14281D] truncate">
                {otherName}
              </h3>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wide ${
                  conversation.contextType === 'barter'
                    ? 'bg-[#EAF3EC] text-[#1B6B3A]'
                    : 'bg-[#FEF3C7] text-[#92400E]'
                }`}
              >
                {conversation.contextType === 'barter' ? 'Barter' : 'Community'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#4A5D50] truncate mt-0.5">
              {otherDistrict && (
                <span className="inline-flex items-center gap-1 font-medium text-[#1B6B3A]">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span>
                    {otherVillage ? `${otherVillage}, ` : ''}
                    {otherDistrict}
                  </span>
                </span>
              )}
              {otherDistrict && <span>·</span>}
              <span className="truncate">{conversation.contextTitle}</span>
            </div>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close conversation"
            className="p-2 rounded-xl hover:bg-[#F1F5EE] text-[#4A5D50] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Special Linked Request / Post Card */}
      {conversation.contextType === 'barter' && linkedBarterRequest && (
        <div className="px-4 py-3 bg-white border-b border-[#DCE4D7] shrink-0">
          <div className="rounded-xl border border-[#1B6B3A]/25 bg-[#EAF3EC]/55 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1B6B3A]">
                <Repeat className="w-3.5 h-3.5" />
                <span>Barter Exchange Request</span>
              </div>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg border capitalize ${statusColor(
                  linkedBarterRequest.status
                )}`}
              >
                {linkedBarterRequest.status}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="bg-white/90 rounded-lg p-2.5 border border-[#DCE4D7]">
                <p className="text-[11px] text-[#4A5D50] font-medium">
                  {linkedBarterRequest.farmerAName} ({linkedBarterRequest.farmerADistrict}) offers
                </p>
                <p className="font-bold text-[#14281D] mt-0.5">
                  {linkedBarterRequest.offeredQuantity} {linkedBarterRequest.cropOffered}
                </p>
                <p className="text-[11px] text-[#1B6B3A] mt-0.5">
                  Requests: {linkedBarterRequest.requestedQuantity} {linkedBarterRequest.cropRequested}
                </p>
              </div>
              <div className="bg-white/90 rounded-lg p-2.5 border border-[#DCE4D7]">
                <p className="text-[11px] text-[#4A5D50] font-medium">
                  {linkedBarterRequest.farmerBName} ({linkedBarterRequest.farmerBDistrict}) offers
                </p>
                <p className="font-bold text-[#14281D] mt-0.5">
                  {linkedBarterRequest.requestedQuantity} {linkedBarterRequest.cropRequested}
                </p>
                <p className="text-[11px] text-[#92400E] mt-0.5">
                  Requests: {linkedBarterRequest.offeredQuantity} {linkedBarterRequest.cropOffered}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onViewBarterRequest && (
                <button
                  type="button"
                  onClick={() => onViewBarterRequest(linkedBarterRequest)}
                  className="px-3 py-1.5 rounded-lg border border-[#DCE4D7] bg-white text-xs font-semibold text-[#14281D] hover:bg-[#F1F5EE] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#1B6B3A]" />
                  <span>{t.viewRequestBtn}</span>
                </button>
              )}

              {linkedBarterRequest.status === 'pending' &&
                linkedBarterRequest.farmerBId === currentUserId && (
                  <>
                    {onAcceptBarter && (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void runBarterAction(onAcceptBarter)}
                        className="px-3 py-1.5 rounded-lg bg-[#1B6B3A] text-white text-xs font-semibold hover:bg-[#14532D] cursor-pointer disabled:opacity-50"
                      >
                        {t.accept}
                      </button>
                    )}
                    {onRejectBarter && (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void runBarterAction(onRejectBarter)}
                        className="px-3 py-1.5 rounded-lg border border-red-200 bg-white text-red-700 text-xs font-semibold hover:bg-red-50 cursor-pointer disabled:opacity-50"
                      >
                        {t.reject}
                      </button>
                    )}
                  </>
                )}

              {linkedBarterRequest.status === 'accepted' && onCompleteBarter && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void runBarterAction(onCompleteBarter)}
                  className="px-3 py-1.5 rounded-lg bg-[#F59E0B] text-[#14281D] text-xs font-bold hover:bg-[#FBBF24] cursor-pointer disabled:opacity-50"
                >
                  {t.markCompleted}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {conversation.contextType === 'community' && linkedCommunityPost && (
        <div className="px-4 py-2.5 bg-white border-b border-[#DCE4D7] shrink-0">
          <div className="rounded-xl border border-[#F59E0B]/35 bg-[#FEF3C7]/45 px-3 py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Sprout className="w-4 h-4 text-[#92400E] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#14281D] truncate">
                  {linkedCommunityPost.productName} · {linkedCommunityPost.quantity}
                </p>
                <p className="text-[11px] text-[#4A5D50] truncate">
                  {linkedCommunityPost.district} · {linkedCommunityPost.farmerName}
                </p>
              </div>
            </div>
            {onViewCommunityPost && (
              <button
                type="button"
                onClick={() => onViewCommunityPost(linkedCommunityPost)}
                className="px-3 py-1.5 rounded-lg border border-[#DCE4D7] bg-white text-xs font-semibold text-[#14281D] hover:bg-[#FBF8F1] shrink-0 inline-flex items-center gap-1 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#1B6B3A]" />
                <span>View Post</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-sm text-[#4A5D50]">
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
            Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12 px-4">
            <MessageSquare className="w-8 h-8 text-[#4A5D50]/50 mx-auto mb-2" />
            <p className="text-sm text-[#4A5D50]">
              Discuss crop quality, quantities, pickup date, and transport below.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            if (m.messageType === 'system') {
              return (
                <div key={m.messageId} className="flex justify-center my-2">
                  <div className="max-w-[90%] px-4 py-2.5 rounded-xl bg-[#EAF3EC] border border-[#1B6B3A]/30 text-center space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B6B3A]">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Exchange Update</span>
                    </div>
                    <p className="text-xs text-[#14281D] leading-relaxed">{m.message}</p>
                    <p className="text-[10px] text-[#4A5D50]">{formatMessageTime(m.timestamp)}</p>
                  </div>
                </div>
              );
            }

            const isMine = m.senderId === currentUserId;
            return (
              <div
                key={m.messageId}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <span className="text-[11px] text-[#4A5D50] mb-1 px-1">
                  {isMine ? 'You' : m.senderName}
                </span>
                <div
                  className={`max-w-[82%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-2xs ${
                    isMine
                      ? 'bg-[#1B6B3A] text-white rounded-br-sm'
                      : 'bg-white border border-[#DCE4D7] text-[#14281D] rounded-bl-sm'
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{m.message}</p>
                  <div
                    className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                      isMine ? 'text-white/80' : 'text-[#4A5D50]'
                    }`}
                  >
                    <span>{formatMessageTime(m.timestamp)}</span>
                    {isMine &&
                      (m.readStatus ? (
                        <CheckCheck className="w-3.5 h-3.5 text-[#BBF7D0]" aria-label="Read" />
                      ) : (
                        <Check className="w-3.5 h-3.5 text-white/75" aria-label="Sent" />
                      ))}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div className="mx-4 mb-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => void handleSend(e)}
        className="p-3.5 sm:p-4 bg-white border-t border-[#DCE4D7] flex items-center gap-2.5 shrink-0"
      >
        <input
          type="text"
          maxLength={1000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a message about quantity, quality, or pickup..."
          className="flex-1 px-4 py-3 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A] focus:bg-white"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label="Send message"
          className="px-4 sm:px-5 py-3 rounded-xl bg-[#1B6B3A] text-white font-semibold text-sm hover:bg-[#14532D] disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer min-h-[46px]"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
};

interface ChatDrawerProps {
  conversation: Conversation | null;
  currentUserId: string;
  currentUserName: string;
  currentUserAvatarUrl?: string;
  currentUserDistrict?: string;
  currentUserVillage?: string;
  linkedBarterRequest?: BarterRequest | null;
  linkedCommunityPost?: CommunityPost | null;
  language?: Language;
  onClose: () => void;
  onViewBarterRequest?: (req: BarterRequest) => void;
  onAcceptBarter?: (req: BarterRequest) => Promise<void> | void;
  onRejectBarter?: (req: BarterRequest) => Promise<void> | void;
  onCompleteBarter?: (req: BarterRequest) => Promise<void> | void;
  onViewCommunityPost?: (post: CommunityPost) => void;
}

export const ChatDrawer: React.FC<ChatDrawerProps> = ({
  conversation,
  onClose,
  ...rest
}) => {
  if (!conversation) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex justify-end">
      <div className="w-full max-w-lg bg-[#FBF8F1] h-full border-l border-[#DCE4D7] shadow-2xl">
        <ChatPanel conversation={conversation} onClose={onClose} {...rest} />
      </div>
    </div>
  );
};
