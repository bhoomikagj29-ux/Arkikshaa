import React, { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  MapPin,
  MessageSquare,
  Repeat,
  Sprout,
  Trash2,
  X,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  formatMessageTime,
  type AppNotification,
  type Language,
} from '../types/arviksha';
import { FarmerAvatar } from './AgriculturalArt';

export type NotificationCategoryFilter =
  | 'all'
  | 'barter_requests'
  | 'community_responses'
  | 'new_messages'
  | 'exchange_updates';

export function matchesNotificationCategory(
  notif: AppNotification,
  category: NotificationCategoryFilter
): boolean {
  if (category === 'all') return true;
  if (category === 'barter_requests') {
    return notif.type === 'barter_request_received' || notif.type === 'barter_match_found';
  }
  if (category === 'community_responses') {
    return notif.type === 'community_post_response' || notif.type === 'product_request';
  }
  if (category === 'new_messages') {
    return notif.type === 'new_message';
  }
  if (category === 'exchange_updates') {
    return notif.type === 'barter_status_changed' || notif.type === 'exchange_completed';
  }
  return true;
}

interface NotificationCenterModalProps {
  open: boolean;
  notifications: AppNotification[];
  language: Language;
  onClose: () => void;
  onOpenNotification: (notif: AppNotification) => void;
  onMarkAsRead: (notificationId: string) => void;
  onMarkAllRead: () => void;
  onDeleteNotification: (notificationId: string) => void;
}

export const NotificationCenterModal: React.FC<NotificationCenterModalProps> = ({
  open,
  notifications,
  language,
  onClose,
  onOpenNotification,
  onMarkAsRead,
  onMarkAllRead,
  onDeleteNotification,
}) => {
  const t = TRANSLATIONS[language];
  const [category, setCategory] = useState<NotificationCategoryFilter>('all');

  const counts = useMemo(() => {
    return {
      all: notifications.length,
      barter_requests: notifications.filter((n) =>
        matchesNotificationCategory(n, 'barter_requests')
      ).length,
      community_responses: notifications.filter((n) =>
        matchesNotificationCategory(n, 'community_responses')
      ).length,
      new_messages: notifications.filter((n) =>
        matchesNotificationCategory(n, 'new_messages')
      ).length,
      exchange_updates: notifications.filter((n) =>
        matchesNotificationCategory(n, 'exchange_updates')
      ).length,
    };
  }, [notifications]);

  const filtered = useMemo(() => {
    return notifications.filter((n) => matchesNotificationCategory(n, category));
  }, [notifications, category]);

  if (!open) return null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const categories: Array<{ id: NotificationCategoryFilter; label: string; count: number }> = [
    { id: 'all', label: t.notifCatAll, count: counts.all },
    { id: 'barter_requests', label: t.notifCatBarter, count: counts.barter_requests },
    { id: 'community_responses', label: t.notifCatCommunity, count: counts.community_responses },
    { id: 'new_messages', label: t.notifCatMessages, count: counts.new_messages },
    { id: 'exchange_updates', label: t.notifCatUpdates, count: counts.exchange_updates },
  ];

  const getTypeBadge = (notif: AppNotification) => {
    if (notif.type === 'barter_request_received' || notif.type === 'barter_match_found') {
      return {
        label: 'Barter Request',
        cls: 'bg-[#EAF3EC] text-[#1B6B3A]',
        icon: <Repeat className="w-3 h-3" />,
      };
    }
    if (notif.type === 'community_post_response' || notif.type === 'product_request') {
      return {
        label: 'Community Response',
        cls: 'bg-[#FEF3C7] text-[#92400E]',
        icon: <Sprout className="w-3 h-3" />,
      };
    }
    if (notif.type === 'new_message') {
      return {
        label: 'New Message',
        cls: 'bg-[#E0F2FE] text-[#075985]',
        icon: <MessageSquare className="w-3 h-3" />,
      };
    }
    return {
      label: 'Exchange Update',
      cls: 'bg-[#F5EBE0] text-[#7C4A21]',
      icon: <CheckCheck className="w-3 h-3" />,
    };
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="max-w-3xl w-full bg-white border border-[#DCE4D7] rounded-2xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-[#EAF3EC]/70 border-b border-[#DCE4D7] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1B6B3A] text-white flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#14281D]">
                {t.notificationCenterTitle}
              </h2>
              <p className="text-xs text-[#4A5D50]">
                {unreadCount} unread · Click any notification to open the request or chat directly
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="px-3 py-2 rounded-xl bg-white border border-[#DCE4D7] text-xs font-semibold text-[#1B6B3A] hover:bg-[#FBF8F1] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{t.markAllRead}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Notification Center"
              className="p-2 rounded-xl hover:bg-white text-[#4A5D50] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="px-6 py-3 bg-[#FBF8F1] border-b border-[#DCE4D7] flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                category === cat.id
                  ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                  : 'bg-white text-[#4A5D50] border-[#DCE4D7] hover:bg-[#EAF3EC]'
              }`}
            >
              <span>{cat.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                  category === cat.id ? 'bg-white/20 text-white' : 'bg-[#F1F5EE] text-[#1B6B3A]'
                }`}
              >
                {cat.count}
              </span>
            </button>
          ))}
        </div>

        {/* Notification List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#F1F5EE]">
          {filtered.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Bell className="w-8 h-8 text-[#4A5D50]/40 mx-auto" />
              <p className="text-sm font-medium text-[#4A5D50]">{t.noNotifications}</p>
            </div>
          ) : (
            filtered.map((n) => {
              const badge = getTypeBadge(n);
              return (
                <div
                  key={n.notificationId}
                  className={`p-4 sm:px-6 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    !n.isRead ? 'bg-[#FEF3C7]/35' : 'bg-white hover:bg-[#FBF8F1]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenNotification(n)}
                    className="flex items-start gap-3.5 text-left flex-1 min-w-0 cursor-pointer group"
                  >
                    <div className="relative shrink-0">
                      <FarmerAvatar
                        name={n.senderName}
                        avatarUrl={n.senderAvatarUrl}
                        sizeClass="w-11 h-11"
                      />
                      {!n.isRead && (
                        <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#D9483B] border-2 border-white" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${badge.cls}`}
                        >
                          {badge.icon}
                          <span>{badge.label}</span>
                        </span>
                        {n.senderDistrict && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#4A5D50]">
                            <MapPin className="w-3 h-3 text-[#1B6B3A]" />
                            <span>
                              {n.senderVillage ? `${n.senderVillage}, ` : ''}
                              {n.senderDistrict}
                            </span>
                          </span>
                        )}
                        {n.relatedProduct && (
                          <span className="px-2 py-0.5 rounded-md bg-[#F1F5EE] text-[#14281D] text-[10px] font-semibold">
                            {n.relatedProduct}
                          </span>
                        )}
                      </div>

                      <p className="text-sm font-bold text-[#14281D] group-hover:text-[#1B6B3A] transition-colors">
                        {n.title}
                      </p>
                      <p className="text-xs text-[#4A5D50] leading-relaxed">{n.message}</p>
                      <p className="text-[11px] font-medium text-[#7C4A21]">
                        {formatMessageTime(n.createdAt)} · Click to open
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => onMarkAsRead(n.notificationId)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#DCE4D7] bg-white text-[11px] font-semibold text-[#1B6B3A] hover:bg-[#EAF3EC] inline-flex items-center gap-1 cursor-pointer"
                        title={t.markAsRead}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{t.markAsRead}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteNotification(n.notificationId)}
                      className="p-2 rounded-lg text-red-700 hover:bg-red-50 cursor-pointer"
                      title={t.deleteNotification}
                      aria-label={t.deleteNotification}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
