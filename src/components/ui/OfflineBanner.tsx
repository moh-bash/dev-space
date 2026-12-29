import React, { useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/src/hooks/useOnlineStatus';
import { useAppStore } from '@/src/stores/appStore';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const lang = useAppStore((s) => s.preferences.language ?? 'en');
  const isAr = lang === 'ar';
  const [expanded, setExpanded] = useState(false);

  if (isOnline) return null;

  const label = isAr ? 'انقطع الاتصال بالإنترنت' : 'Offline — No internet';
  const detail = isAr
    ? 'تعمل مساحة العمل والملفات المحفوظة محلياً'
    : 'Local workspace & cached files remain active';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 start-4 z-50 flex items-center gap-2.5 sm:bottom-4 sm:start-4"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        onFocus={() => setExpanded(true)}
        onBlur={() => setExpanded(false)}
        aria-label={`${label}. ${detail}`}
        className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-[0_8px_24px_-4px_rgba(239,68,68,0.6)] ring-1 ring-white/25 cursor-pointer transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
      >
        <span
          aria-hidden="true"
          className="ds-offline-wave pointer-events-none absolute inset-0 rounded-full border border-red-400/75 bg-red-500/25"
        />
        <span
          aria-hidden="true"
          className="ds-offline-wave-delayed pointer-events-none absolute inset-0 rounded-full border border-red-400/55 bg-red-500/15"
        />
        <WifiOff className="relative z-10 h-4 w-4 stroke-[2.2]" />
      </button>

      {expanded && (
        <div className="ds-fade-in rounded-xl border border-red-500/35 bg-[var(--bg-surface)]/95 px-3 py-2 text-xs backdrop-blur-xl shadow-xl">
          <p className="font-semibold text-red-500 dark:text-red-400">{label}</p>
          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{detail}</p>
        </div>
      )}
    </div>
  );
};
