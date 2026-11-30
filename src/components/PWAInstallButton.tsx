import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#D9B96E] hover:bg-[#cca958] text-[#123D30] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        <span>تثبيت التطبيق</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D9B96E] bg-[#FAF6EC] dark:bg-[#1C2A23] hover:bg-[#F3EBD6] dark:hover:bg-[#24362D] text-[#123D30] dark:text-[#E5C97B] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>تثبيت على آيفون</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#15201B] border border-[#E5E2D8] dark:border-[#24352D] p-5 shadow-xl space-y-3 text-right">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#123D30] dark:text-[#D9B96E]">تثبيت ختمة على الآيفون</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg hover:bg-[#F6F5F0] dark:hover:bg-white/10 text-[#5A6660] dark:text-[#9CB0A6] cursor-pointer"
                  aria-label="إغلاق"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-[#3F4A45] dark:text-[#CBD7D1] list-decimal list-inside">
                <li>اضغط على زر المشاركة (Share) أسفل متصفح Safari.</li>
                <li>اختر <strong>«إضافة إلى الشاشة الرئيسية»</strong> ليظهر كتطبيق مستقل.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-[#123D30] dark:bg-[#D9B96E] py-2.5 text-xs font-bold text-white dark:text-[#0E1512] hover:bg-[#0D3025] dark:hover:bg-[#cca958] cursor-pointer"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#B45309] px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>وضع عدم الاتصال — يتم استخدام النسخة المحفوظة</span>
    </div>
  );
};
