import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/src/hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-[var(--radius-control)] border border-[var(--status-warning)]/40 bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--status-warning)] shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Offline Mode — Local workspace and cached API results active</span>
    </div>
  );
};
