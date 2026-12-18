import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '@/src/hooks/usePWAInstall';
import { Button, Modal } from './Primitives';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <Button
        variant="secondary"
        size="sm"
        onClick={() => void install()}
        title="Install DevSpace as a desktop or mobile app"
      >
        <Download className="h-3.5 w-3.5" />
        {!compact && <span>Install App</span>}
      </Button>
    );
  }

  if (isIOS) {
    return (
      <>
        <Button variant="secondary" size="sm" onClick={() => setShowIOSGuide(true)}>
          <Download className="h-3.5 w-3.5" />
          {!compact && <span>Install</span>}
        </Button>
        <Modal
          open={showIOSGuide}
          onOpenChange={setShowIOSGuide}
          title="Install DevSpace on iPhone / iPad"
          description="Add DevSpace to your home screen for full-screen standalone access."
          maxWidth="max-w-sm"
        >
          <ol className="space-y-2 text-sm text-[var(--text-secondary)] list-decimal pl-4">
            <li>Tap the Share icon in the Safari toolbar.</li>
            <li>Scroll down and choose Add to Home Screen.</li>
            <li>Confirm by tapping Add.</li>
          </ol>
          <div className="mt-4 flex justify-end">
            <Button variant="primary" size="sm" onClick={() => setShowIOSGuide(false)}>
              Done
            </Button>
          </div>
        </Modal>
      </>
    );
  }

  return null;
};
