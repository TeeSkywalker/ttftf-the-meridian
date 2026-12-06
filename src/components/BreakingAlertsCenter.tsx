import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellOff,
  BellRing,
  CheckCheck,
  Download,
  RefreshCw,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { TOPIC_DESKS } from '../data/articles';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type {
  BreakingAlertItem,
  NotificationPermissionState,
  TopicId,
} from '../types/news';
import { cleanArticleText } from '../utils/cleanText';

interface BreakingAlertToastProps {
  alert: BreakingAlertItem | null;
  onDismiss: () => void;
  onOpenArticle: (articleId: string) => void;
}

export function BreakingAlertToast({
  alert,
  onDismiss,
  onOpenArticle,
}: BreakingAlertToastProps) {
  useEffect(() => {
    if (!alert) return;
    const timerId = window.setTimeout(() => {
      onDismiss();
    }, 12000);
    return () => window.clearTimeout(timerId);
  }, [alert, onDismiss]);

  if (!alert) return null;

  const isBreaking = alert.alertKind === 'breaking';

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label={isBreaking ? 'Breaking news alert' : `${alert.topicLabel} alert`}
      className="fixed top-3 left-3 right-3 sm:left-auto sm:top-5 sm:right-5 sm:w-[400px] z-50 bg-white dark:bg-[#131924] border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-xl p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${
            isBreaking
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-[#2563EB] dark:text-[#60A5FA]'
          }`}
        >
          <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{isBreaking ? 'Breaking News' : `${alert.topicLabel} Alert`}</span>
          <span className="text-slate-400 dark:text-slate-500" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-600 dark:text-slate-300 font-semibold normal-case tracking-normal truncate max-w-[160px]">
            {alert.sourceName}
          </span>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification alert"
          className="p-1 -m-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onOpenArticle(alert.articleId)}
        className="mt-2 block w-full text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
      >
        <h3 className="text-sm font-bold text-slate-950 dark:text-white leading-snug line-clamp-2 group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors">
          {cleanArticleText(alert.headline)}
        </h3>
        <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="truncate">
            {alert.topicLabel} · {alert.detectedAt}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#2563EB] dark:text-[#60A5FA] shrink-0">
            <span>Read</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </span>
        </div>
      </button>
    </aside>
  );
}

interface BreakingAlertsModalProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: BreakingAlertItem[];
  inAppAlertsEnabled: boolean;
  onToggleInAppAlerts: () => void;
  browserAlertsEnabled: boolean;
  notificationPermission: NotificationPermissionState;
  onRequestBrowserNotifications: () => void;
  onToggleBrowserAlerts: () => void;
  includeBreakingAlerts: boolean;
  onToggleIncludeBreakingAlerts: () => void;
  followedAlertTopics: Exclude<TopicId, 'all'>[];
  onToggleFollowedTopic: (topic: Exclude<TopicId, 'all'>) => void;
  isCheckingNow: boolean;
  onCheckNow: () => void;
  onSendTestAlert: () => void;
  onOpenArticle: (articleId: string) => void;
  onMarkAllRead: () => void;
  onClearAlerts: () => void;
}

export function BreakingAlertsModal({
  isOpen,
  onClose,
  alerts,
  inAppAlertsEnabled,
  onToggleInAppAlerts,
  browserAlertsEnabled,
  notificationPermission,
  onRequestBrowserNotifications,
  onToggleBrowserAlerts,
  includeBreakingAlerts,
  onToggleIncludeBreakingAlerts,
  followedAlertTopics,
  onToggleFollowedTopic,
  isCheckingNow,
  onCheckNow,
  onSendTestAlert,
  onOpenArticle,
  onMarkAllRead,
  onClearAlerts,
}: BreakingAlertsModalProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showNotificationDisclosure, setShowNotificationDisclosure] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setShowNotificationDisclosure(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const unreadCount = alerts.filter((a) => !a.read).length;
  const selectableTopics = TOPIC_DESKS.filter(
    (d): d is { id: Exclude<TopicId, 'all'>; label: string; shortLabel: string } =>
      d.id !== 'all'
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="breaking-alerts-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] flex flex-col bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#2563EB] dark:text-[#60A5FA] font-semibold mb-1">
              Notification Bar &amp; Topic Alerts
            </p>
            <h2
              id="breaking-alerts-title"
              className="text-xl font-bold text-slate-950 dark:text-white"
            >
              News Notifications
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close news notifications"
            className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notification Delivery & Topic Controls */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-[#0B0F17] border-b border-slate-100 dark:border-slate-800 space-y-4">
          {/* Phone Notification Bar Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-950 dark:text-white flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                <span>Phone Notification Bar Alerts</span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {notificationPermission === 'unsupported'
                  ? isIOS && !isInstalled
                    ? 'On iPhone/iPad, tap Add to Home Screen first so alerts appear in your phone notification bar.'
                    : 'System notification bar is not supported in this embedded browser view.'
                  : notificationPermission === 'denied'
                    ? 'Blocked in browser settings. Enable Notifications for Onyx News in your phone browser settings.'
                    : notificationPermission === 'granted'
                      ? browserAlertsEnabled
                        ? 'Active — stories appear directly in your phone & device notification bar.'
                        : 'Permission granted — notification bar delivery is paused.'
                      : 'Send breaking news and your selected topics straight to your phone notification bar.'}
              </p>
            </div>

            {notificationPermission === 'granted' ? (
              <button
                type="button"
                onClick={onToggleBrowserAlerts}
                aria-pressed={browserAlertsEnabled}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-full border transition-colors cursor-pointer shrink-0 ${
                  browserAlertsEnabled
                    ? 'bg-[#2563EB] text-white border-[#2563EB] dark:bg-[#3B82F6] dark:border-[#3B82F6]'
                    : 'bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800'
                }`}
              >
                {browserAlertsEnabled ? (
                  <>
                    <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Phone Bar On</span>
                  </>
                ) : (
                  <>
                    <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Phone Bar Off</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={
                  notificationPermission === 'unsupported' ||
                  notificationPermission === 'denied'
                }
                onClick={() => setShowNotificationDisclosure(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] rounded-full transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
              >
                <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Enable Phone Alerts</span>
              </button>
            )}
          </div>

          {showNotificationDisclosure && notificationPermission !== 'granted' && (
            <div
              role="region"
              aria-label="Notification disclosure"
              className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 space-y-2.5"
            >
              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                Onyx News can send breaking-news alerts while the app is open. You can turn them off anytime in Settings.
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNotificationDisclosure(false)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-200 hover:border-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowNotificationDisclosure(false);
                    onRequestBrowserNotifications();
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {/* Install PWA prompt when helpful for phone notification bar */}
          {!isInstalled && (isInstallable || isIOS) && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 rounded-xl">
              <span className="text-xs text-slate-600 dark:text-slate-300">
                {isIOS
                  ? 'Install to iPhone Home Screen for lock-screen & notification bar alerts.'
                  : 'Install Onyx News app for reliable phone notification bar delivery.'}
              </span>
              {isInstallable ? (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-950 dark:bg-white dark:text-slate-950 rounded-full cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Install App</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowIOSGuide((prev) => !prev)}
                  className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer shrink-0"
                >
                  {showIOSGuide ? 'Hide steps' : 'How to install'}
                </button>
              )}
              {showIOSGuide && isIOS && (
                <p className="w-full text-xs text-slate-500 dark:text-slate-400 pt-1">
                  Tap <strong>Share</strong> in Safari, choose <strong>Add to Home Screen</strong>, then open Onyx News from your Home Screen and tap <strong>Enable Phone Alerts</strong>.
                </p>
              )}
            </div>
          )}

          {/* Alert Triggers: Breaking News + Topics of Interest */}
          <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Notify me about
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {(includeBreakingAlerts ? 1 : 0) + followedAlertTopics.length} active
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={onToggleIncludeBreakingAlerts}
                aria-pressed={includeBreakingAlerts}
                className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer ${
                  includeBreakingAlerts
                    ? 'bg-rose-600 text-white border-rose-600 dark:bg-rose-500 dark:border-rose-500'
                    : 'bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                Breaking News
              </button>

              {selectableTopics.map((desk) => {
                const selected = followedAlertTopics.includes(desk.id);
                return (
                  <button
                    key={desk.id}
                    type="button"
                    onClick={() => onToggleFollowedTopic(desk.id)}
                    aria-pressed={selected}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#2563EB] text-white border-[#2563EB] dark:bg-[#3B82F6] dark:border-[#3B82F6]'
                        : 'bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    {desk.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Bar: In-App Toggle + Test Notification + Check Now */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800/80">
            <button
              type="button"
              onClick={onToggleInAppAlerts}
              aria-pressed={inAppAlertsEnabled}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer ${
                inAppAlertsEnabled
                  ? 'bg-slate-950 text-white border-slate-950 dark:bg-white dark:text-slate-950 dark:border-white'
                  : 'bg-white dark:bg-[#131924] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
              }`}
            >
              <span>In-App Banners: {inAppAlertsEnabled ? 'On' : 'Off'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onSendTestAlert}
                className="px-3 py-1.5 text-xs font-semibold rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
              >
                Test Alert
              </button>

              <button
                type="button"
                onClick={onCheckNow}
                disabled={isCheckingNow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isCheckingNow ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isCheckingNow ? 'Checking…' : 'Check Now'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Recent Alerts Feed */}
        <div className="overflow-y-auto flex-1 px-6 py-3 divide-y divide-slate-100 dark:divide-slate-800">
          {alerts.length === 0 ? (
            <div className="py-10 text-center">
              <Bell className="w-6 h-6 text-slate-400 mx-auto mb-2" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
                No notifications yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                Enable Phone Alerts above and pick your favorite topics. New breaking dispatches and topic stories will appear in your notification bar.
              </p>
            </div>
          ) : (
            alerts.map((item) => (
              <div key={item.id} className="py-4 flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onOpenArticle(item.articleId);
                  }}
                  className="flex-1 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1">
                    {!item.read && (
                      <span
                        className={`font-bold uppercase tracking-wider ${
                          item.alertKind === 'breaking'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-[#2563EB] dark:text-[#60A5FA]'
                        }`}
                      >
                        {item.alertKind === 'breaking' ? 'Breaking' : 'Topic'}
                      </span>
                    )}
                    {!item.read && <span aria-hidden="true">·</span>}
                    <span className="font-semibold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
                      {item.topicLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.sourceName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{item.detectedAt}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-950 dark:text-white leading-snug group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors">
                    {cleanArticleText(item.headline)}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-1">
                    {cleanArticleText(item.summary)}
                  </p>
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-full hover:border-slate-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mark read</span>
            </button>
            <button
              type="button"
              onClick={onClearAlerts}
              disabled={alerts.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-full hover:border-slate-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] rounded-full transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
