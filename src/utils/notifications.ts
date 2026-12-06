import type { BreakingAlertItem, NotificationPermissionState } from '../types/news';
import { cleanArticleText } from './cleanText';

let swRegistrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

export function getNotificationPermissionState(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function isServiceWorkerSupported(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator;
}

export async function registerNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!isServiceWorkerSupported()) {
    return null;
  }

  if (!swRegistrationPromise) {
    swRegistrationPromise = navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then(async (registration) => {
        try {
          await registration.update();
          await navigator.serviceWorker.ready;
        } catch {
          // Ignore ready/update race
        }
        return registration;
      })
      .catch(() => null);
  }

  return swRegistrationPromise;
}

export async function showSystemNotification(
  item: BreakingAlertItem,
  onFallbackClick?: (articleId: string) => void
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const labelPrefix =
    item.alertKind === 'breaking' ? 'Breaking News' : item.topicLabel;
  const title = `${labelPrefix} · ${item.sourceName}`;
  const cleanHeadline = cleanArticleText(item.headline);
  const options: NotificationOptions & {
    renotify?: boolean;
    vibrate?: number[];
  } = {
    body: cleanHeadline,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: item.articleId,
    renotify: true,
    vibrate: [120, 60, 120],
    data: {
      articleId: item.articleId,
      url: `/?article=${encodeURIComponent(item.articleId)}`,
    },
  };

  // ServiceWorkerRegistration.showNotification is required for Android Chrome & iOS Home Screen notification bar
  if (isServiceWorkerSupported()) {
    try {
      const existingReg = await navigator.serviceWorker.getRegistration('/');
      const reg = existingReg ?? (await registerNotificationServiceWorker());
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return true;
      }
    } catch {
      // Fall through to standard Notification constructor on desktop browsers
    }
  }

  try {
    const notification = new Notification(title, {
      body: cleanHeadline,
      icon: '/pwa-192x192.png',
      tag: item.articleId,
    });
    notification.onclick = () => {
      window.focus();
      onFallbackClick?.(item.articleId);
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}
