import { useEffect, useState } from 'react';

export interface CurrentDateTimeInfo {
  now: Date;
  fullDateLabel: string;
  compactDayDateLabel: string;
  shortDateLabel: string;
  timeLabel: string;
  currentYear: number;
}

export function formatCurrentDateTime(date: Date): CurrentDateTimeInfo {
  const fullDateLabel = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);

  const compactDayDateLabel = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date);

  const shortDateLabel = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);

  const timeLabel = new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);

  return {
    now: date,
    fullDateLabel,
    compactDayDateLabel,
    shortDateLabel,
    timeLabel,
    currentYear: date.getFullYear(),
  };
}

export function useCurrentDateTime(): CurrentDateTimeInfo {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const syncNow = () => setNow(new Date());

    // Tick every second so minute and midnight transitions appear immediately
    const intervalId = window.setInterval(syncNow, 1000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };

    window.addEventListener('focus', syncNow);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', syncNow);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return formatCurrentDateTime(now);
}
