import React, { useState } from 'react';
import { Download, Share, X, Smartphone, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;
  if (!isInstallable && !isIOS) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await promptInstall();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`min-h-[40px] px-3.5 rounded-xl font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-transform active:scale-[0.98] ${
          compact
            ? 'text-xs bg-[#382316] border border-[#D49A45]/50 text-[#F9D896] hover:bg-[#492E1E]'
            : 'w-full text-xs sm:text-sm bg-[#2C1C12] border border-[#C9913F]/60 text-[#F9D896] hover:bg-[#3A2518]'
        } ${className}`}
      >
        <Download className="w-4 h-4 text-[#EAB967] shrink-0" />
        <span>{compact ? 'نصب اپ' : 'نصب روی گوشی / دسکتاپ (PWA)'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="leather-surface leather-stitch text-[#FAF2E6] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#4D3423] pb-3">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-[#EAB967]" />
                <h3 className="text-base font-bold text-[#F9D896]">نصب امپراطور چرم روی آیفون</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="بستن"
                className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-[#3A2519] flex items-center justify-center text-[#EAB967]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ol className="space-y-3 text-xs sm:text-sm text-[#DFCBB4] leading-relaxed">
              <li className="flex items-start gap-2.5">
                <Share className="w-4 h-4 text-[#EAB967] shrink-0 mt-0.5" />
                <span>در مرورگر Safari دکمه اشتراک‌گذاری (Share) پایین صفحه را لمس کنید.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <PlusSquare className="w-4 h-4 text-[#EAB967] shrink-0 mt-0.5" />
                <span>گزینه «Add to Home Screen» (افزودن به صفحه اصلی) را بزنید.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Download className="w-4 h-4 text-[#EAB967] shrink-0 mt-0.5" />
                <span>در بالا روی «Add» بزنید تا برنامه مانند اپ مستقل و آفلاین اجرا شود.</span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[44px] rounded-xl gold-cta text-sm font-bold"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}
    </>
  );
};
