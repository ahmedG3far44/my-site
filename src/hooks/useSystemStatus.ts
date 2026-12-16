'use client';

import { useEffect, useState } from 'react';

export interface SystemStatus {
  batteryLevel: number;
  isCharging: boolean;
  isOnline: boolean;
  dateStr: string;
  timeStr: string;
  timezone: string;
  utcOffset: string;
}

function getTimeSnapshot() {
  const now = new Date();
  const dateStr = now.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const timeStr = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const offsetMin = -now.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const absH = Math.floor(Math.abs(offsetMin) / 60);
  const absM = Math.abs(offsetMin) % 60;
  const utcOffset = `UTC${sign}${absH}${absM > 0 ? `:${String(absM).padStart(2, '0')}` : ''}`;

  return { dateStr, timeStr, timezone: tz, utcOffset };
}

export function useSystemStatus(): SystemStatus {
  const batteryLevel = 100;
  const isCharging = false;
  const [isOnline, setIsOnline] = useState(true);
  const [timeState, setTimeState] = useState(() => ({
    dateStr: '',
    timeStr: '',
    timezone: 'UTC',
    utcOffset: 'UTC+0',
  }));

  useEffect(() => {
    setIsOnline(navigator.onLine);
    setTimeState(getTimeSnapshot());

    const timer = window.setInterval(() => {
      setTimeState(getTimeSnapshot());
    }, 15000);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return {
    batteryLevel,
    isCharging,
    isOnline,
    ...timeState,
  };
}
