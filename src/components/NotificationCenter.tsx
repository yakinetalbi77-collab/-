import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  MessageSquare,
  PackageCheck,
  Plane,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { AppNotification, NotificationType, UserRole } from '../types/marketplace';

interface NotificationBellProps {
  notifications: AppNotification[];
  activeRole: UserRole;
  onSelectNotification: (notification: AppNotification) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
}

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'deal_stage':
      return <ShieldCheck className="w-4 h-4 text-[#114B55] shrink-0" />;
    case 'new_offer':
      return <PackageCheck className="w-4 h-4 text-[#8F6B30] shrink-0" />;
    case 'trip_booking':
      return <Plane className="w-4 h-4 text-[#114B55] shrink-0" />;
    case 'new_message':
      return <MessageSquare className="w-4 h-4 text-[#8F6B30] shrink-0" />;
  }
}

function getTypeLabel(type: NotificationType): string {
  switch (type) {
    case 'deal_stage':
      return 'تحديث مرحلة';
    case 'new_offer':
      return 'عرض جديد';
    case 'trip_booking':
      return 'حجز رحلة';
    case 'new_message':
      return 'رسالة جديدة';
  }
}

export function NotificationBell({
  notifications,
  activeRole,
  onSelectNotification,
  onMarkAllRead,
  onClearAll,
}: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<'relevant' | 'all' | 'unread'>('relevant');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const roleNotifications = notifications.filter(
    (n) => n.targetRole === 'both' || n.targetRole === activeRole,
  );
  const unreadRelevantCount = roleNotifications.filter((n) => !n.read).length;

  const visibleList =
    filterMode === 'relevant'
      ? roleNotifications
      : filterMode === 'unread'
        ? notifications.filter((n) => !n.read)
        : notifications;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="مركز الإشعارات"
        className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
          isOpen || unreadRelevantCount > 0
            ? 'bg-[#FAF5EB] text-[#114B55] border-[#C7A163]'
            : 'bg-[#FAF8F3] text-[#102A30] border-[#E6DFD1] hover:border-[#C7A163]'
        }`}
      >
        <Bell className="w-4 h-4 text-[#114B55] shrink-0" />
        <span>الإشعارات</span>
        {unreadRelevantCount > 0 && (
          <span className="font-mono tabular-nums font-bold text-[#8F6B30]">
            ({unreadRelevantCount})
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="region"
          aria-label="قائمة الإشعارات"
          className="absolute left-0 mt-2 w-[340px] sm:w-[400px] bg-white border border-[#E6DFD1] rounded-2xl shadow-xl z-50 overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 border-b border-[#E6DFD1] bg-[#FAF8F3] flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#102A30]">التنبيهات والإشعارات</h3>
              <p className="text-[11px] text-[#4A6066] mt-0.5">
                {activeRole === 'merchant'
                  ? 'تنبيهات التاجر لتحديثات الصفقات والعروض'
                  : 'تنبيهات المسافر للطلبات الجديدة ومراحل التسليم'}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {notifications.some((n) => !n.read) && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  title="تحديد الكل كمقروء"
                  className="p-1.5 text-[#114B55] hover:bg-[#EDE3D0] rounded-lg transition-colors"
                >
                  <CheckCheck className="w-4 h-4" />
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={onClearAll}
                  title="مسح الإشعارات"
                  className="p-1.5 text-[#4A6066] hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="px-4 py-2 border-b border-[#F0EAE0] flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setFilterMode('relevant')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                filterMode === 'relevant'
                  ? 'bg-[#114B55] text-white'
                  : 'text-[#4A6066] hover:bg-[#F5EFE3]'
              }`}
            >
              تنبيهات دوري ({roleNotifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('unread')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                filterMode === 'unread'
                  ? 'bg-[#114B55] text-white'
                  : 'text-[#4A6066] hover:bg-[#F5EFE3]'
              }`}
            >
              غير مقروء ({notifications.filter((n) => !n.read).length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                filterMode === 'all'
                  ? 'bg-[#114B55] text-white'
                  : 'text-[#4A6066] hover:bg-[#F5EFE3]'
              }`}
            >
              الكل ({notifications.length})
            </button>
          </div>

          {/* Notifications List */}
          <div className="max-h-96 overflow-y-auto divide-y divide-[#F0EAE0]">
            {visibleList.length === 0 ? (
              <div className="p-8 text-center space-y-1.5">
                <Bell className="w-6 h-6 text-[#C7A163] mx-auto" />
                <div className="text-sm font-semibold text-[#102A30]">
                  لا توجد إشعارات حالياً
                </div>
                <p className="text-xs text-[#4A6066]">
                  ستصلك التنبيهات فور تلقي عرض جديد أو تحديث مرحلة أي صفقة.
                </p>
              </div>
            ) : (
              visibleList.map((notif) => (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => {
                    onSelectNotification(notif);
                    setIsOpen(false);
                  }}
                  className={`w-full text-right p-4 transition-colors flex items-start gap-3 ${
                    notif.read
                      ? 'bg-white hover:bg-[#FAF8F3]'
                      : 'bg-[#FAF5EB]/70 hover:bg-[#FAF5EB]'
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-[#FAF8F3] border border-[#E6DFD1] flex items-center justify-center shrink-0 mt-0.5">
                    {getNotificationIcon(notif.type)}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#4A6066]">
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="font-semibold text-[#8F6B30]">
                          {getTypeLabel(notif.type)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {notif.targetRole === 'merchant'
                            ? 'للتاجر'
                            : notif.targetRole === 'traveler'
                              ? 'للمسافر'
                              : 'للجميع'}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums shrink-0">
                        {notif.createdAtLabel}
                      </span>
                    </div>

                    <div className="text-xs font-bold text-[#102A30] leading-snug">
                      {notif.title}
                    </div>
                    <p className="text-xs text-[#4A6066] leading-relaxed line-clamp-2">
                      {notif.message}
                    </p>
                  </div>

                  {!notif.read && (
                    <span
                      aria-label="غير مقروء"
                      className="w-2 h-2 rounded-full bg-[#C7A163] shrink-0 mt-2"
                    />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface NotificationToastStackProps {
  toasts: AppNotification[];
  onDismiss: (id: string) => void;
  onOpenDeal: (notification: AppNotification) => void;
}

export function NotificationToastStack({
  toasts,
  onDismiss,
  onOpenDeal,
}: NotificationToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 left-5 z-50 flex flex-col gap-3 w-[calc(100%-2.5rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto bg-white border border-[#C7A163] rounded-xl shadow-lg p-4 flex items-start gap-3"
        >
          <div className="w-9 h-9 rounded-lg bg-[#FAF5EB] border border-[#E6DFD1] flex items-center justify-center shrink-0">
            {getNotificationIcon(toast.type)}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#8F6B30]">
                {getTypeLabel(toast.type)} · {toast.createdAtLabel}
              </span>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="إغلاق التنبيه"
                className="p-0.5 text-[#4A6066] hover:text-[#102A30] rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-xs font-bold text-[#102A30] mt-0.5 leading-snug">
              {toast.title}
            </div>
            <p className="text-xs text-[#4A6066] mt-1 leading-relaxed line-clamp-2">
              {toast.message}
            </p>
            {toast.dealId && (
              <button
                type="button"
                onClick={() => onOpenDeal(toast)}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#114B55] hover:underline"
              >
                <span>عرض تفاصيل الصفقة</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
