import React, { useEffect, useRef } from 'react';

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

const ADSENSE_CLIENT_PATTERN = /^ca-pub-\d{10,}$/;

export function getAdSenseConfig() {
  const clientId = (import.meta.env.VITE_ADSENSE_CLIENT_ID as string | undefined)?.trim() || '';
  const defaultSlotId =
    (import.meta.env.VITE_ADSENSE_BANNER_SLOT as string | undefined)?.trim() || '';
  const isClientConfigured = ADSENSE_CLIENT_PATTERN.test(clientId);
  return { clientId, defaultSlotId, isClientConfigured };
}

export function ensureAdSenseScriptLoaded(clientId: string) {
  if (typeof document === 'undefined' || !ADSENSE_CLIENT_PATTERN.test(clientId)) return;

  if (!document.querySelector('meta[name="google-adsense-account"]')) {
    const meta = document.createElement('meta');
    meta.name = 'google-adsense-account';
    meta.content = clientId;
    document.head.appendChild(meta);
  }

  const expectedSrc = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
    clientId
  )}`;
  if (!document.querySelector('script[data-khatma-adsense="true"], script[src*="adsbygoogle.js"]')) {
    const script = document.createElement('script');
    script.async = true;
    script.src = expectedSrc;
    script.crossOrigin = 'anonymous';
    script.dataset.khatmaAdsense = 'true';
    document.head.appendChild(script);
  }
}

interface AdSenseBannerProps {
  slotId?: string;
  format?: 'auto' | 'horizontal' | 'rectangle';
  className?: string;
}

export const AdSenseBanner: React.FC<AdSenseBannerProps> = ({
  slotId,
  format = 'auto',
  className = '',
}) => {
  const pushedRef = useRef(false);
  const { clientId, defaultSlotId, isClientConfigured } = getAdSenseConfig();
  const activeSlot = (slotId || defaultSlotId).trim();

  useEffect(() => {
    if (!isClientConfigured) return;
    ensureAdSenseScriptLoaded(clientId);
  }, [clientId, isClientConfigured]);

  useEffect(() => {
    if (!isClientConfigured || !activeSlot || pushedRef.current) return;
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedRef.current = true;
    } catch {
      // Ignore duplicate push or blocked ad script errors
    }
  }, [isClientConfigured, activeSlot]);

  if (!isClientConfigured || !activeSlot) {
    return null;
  }

  return (
    <aside
      aria-label="إعلان"
      className={`rounded-2xl border border-[#EAE7DE] dark:border-[#24352D] bg-white/80 dark:bg-[#15201B]/80 p-2.5 overflow-hidden ${className}`}
    >
      <p className="text-[10px] text-black/45 dark:text-[#8CA096] mb-1 text-center">إعلان</p>
      <div className="min-h-[60px] flex items-center justify-center overflow-hidden">
        <ins
          className="adsbygoogle block w-full"
          style={{ display: 'block' }}
          data-ad-client={clientId}
          data-ad-slot={activeSlot}
          data-ad-format={format}
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
};
