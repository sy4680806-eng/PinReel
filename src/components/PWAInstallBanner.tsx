import React, { useState } from 'react';
import { CheckCircle2, Download, MoreVertical, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

function InstallGuideModal({
  isIOS,
  isAndroid,
  onClose,
}: {
  isIOS: boolean;
  isAndroid: boolean;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="nearby-card w-full max-w-sm rounded-2xl p-5 shadow-2xl border border-white/20 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl nearby-gradient flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-headline text-base font-bold">Install Nearby App</h3>
              <p className="text-[11px] opacity-75">Add to your phone Home Screen</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install guide"
            className="w-9 h-9 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isIOS ? (
          <ol className="flex flex-col gap-2.5 text-xs leading-relaxed">
            <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
              <span className="w-5 h-5 rounded-full nearby-gradient text-[11px] font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <span>
                Open this page in <strong>Safari</strong> and tap the{' '}
                <strong className="inline-flex items-center gap-1">
                  Share <Share className="w-3.5 h-3.5 inline" />
                </strong>{' '}
                button at the bottom.
              </span>
            </li>
            <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
              <span className="w-5 h-5 rounded-full nearby-gradient text-[11px] font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <span>
                Scroll down and tap <strong>Add to Home Screen</strong>, then tap{' '}
                <strong>Add</strong>.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="flex flex-col gap-2.5 text-xs leading-relaxed">
            <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
              <span className="w-5 h-5 rounded-full nearby-gradient text-[11px] font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <span>
                Open in <strong>{isAndroid ? 'Chrome' : 'Chrome / Edge'}</strong> and tap the{' '}
                <strong className="inline-flex items-center gap-0.5">
                  Menu <MoreVertical className="w-3.5 h-3.5 inline" />
                </strong>{' '}
                icon in the top-right corner.
              </span>
            </li>
            <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
              <span className="w-5 h-5 rounded-full nearby-gradient text-[11px] font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <span>
                Tap <strong>Install app</strong> or <strong>Add to Home screen</strong> to download
                Nearby as a standalone phone app.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl nearby-gradient text-xs font-bold cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

export function PWAInstallButton({ variant = 'header' }: { variant?: 'header' | 'sidebar' }) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  if (variant === 'sidebar') {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          className="w-full py-2.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Install Phone App</span>
        </button>
        {showGuide && (
          <InstallGuideModal
            isIOS={isIOS}
            isAndroid={isAndroid}
            onClose={() => setShowGuide(false)}
          />
        )}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Install Nearby App"
        className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-xl nearby-gradient text-xs font-bold shadow-sm hover:opacity-95 transition cursor-pointer shrink-0"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Get App</span>
      </button>
      {showGuide && (
        <InstallGuideModal
          isIOS={isIOS}
          isAndroid={isAndroid}
          onClose={() => setShowGuide(false)}
        />
      )}
    </>
  );
}

export function PWAInstallSettingsCard() {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const handleInstall = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <section className="nearby-card rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl nearby-gradient flex items-center justify-center shrink-0">
            {isInstalled ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <Smartphone className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="font-headline text-sm font-bold truncate">
              {isInstalled ? 'Nearby App Installed' : 'Download Nearby Phone App'}
            </h3>
            <p className="text-[11px] opacity-75">
              {isInstalled
                ? 'Running in full-screen standalone app mode with offline support.'
                : 'Install on Android or iPhone Home Screen — opens without browser bar.'}
            </p>
          </div>
        </div>
        {!isInstalled && (
          <button
            type="button"
            onClick={handleInstall}
            className="px-3.5 py-2.5 min-h-[44px] rounded-xl nearby-gradient text-xs font-bold shrink-0 cursor-pointer flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Install</span>
          </button>
        )}
      </section>

      {showGuide && (
        <InstallGuideModal
          isIOS={isIOS}
          isAndroid={isAndroid}
          onClose={() => setShowGuide(false)}
        />
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-6 left-4 z-40 flex items-center gap-2 rounded-xl bg-amber-600 px-3 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Saved nearby shops available</span>
    </div>
  );
}
