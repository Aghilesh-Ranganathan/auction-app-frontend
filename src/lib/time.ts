import { useEffect, useState } from 'react';

// Countdowns use the server clock: every auction response carries `serverTime`, and we keep the offset.
let offsetMs = 0;

export function syncServerTime(serverTime: string | undefined) {
  const t = serverTime ? Date.parse(serverTime) : NaN;
  if (Number.isFinite(t)) offsetMs = t - Date.now();
}

export const serverNow = () => Date.now() + offsetMs;

/** Milliseconds until `iso` by the server clock, re-rendering every second. Never negative. */
export function useCountdown(iso: string | undefined | null) {
  const target = iso ? Date.parse(iso) : NaN;
  const [now, setNow] = useState(serverNow);
  const active = Number.isFinite(target);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return active ? Math.max(0, target - now) : 0;
}

export function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${m}m ${String(sec).padStart(2, '0')}s`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export function timeAgo(iso: string): string {
  const diff = Math.max(0, serverNow() - Date.parse(iso)) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}
