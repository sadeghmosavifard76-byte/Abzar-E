import React, { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, CheckCircle2, ImageUp, Keyboard, Send, AlertTriangle } from 'lucide-react';
import { toEnDigits, toFaDigits } from '../../utils/persian';
import { CopyButton, FieldLabel, InputBox, OutputBox, ToolCard } from '../ToolCard';

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string; format?: string }>>;
}

interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
}

interface BarcodeSessionEntry {
  id: string;
  code: string;
  format: string;
  source: 'دوربین' | 'تصویر' | 'دستی';
}

interface BarcodeToolProps {
  isFav: (id: string) => boolean;
  onToggleFav: (id: string) => void;
  onBack?: () => void;
  onSendToReceipt?: (code: string) => void;
}

function classifyCode(raw: string): string {
  const en = toEnDigits(raw).trim();
  if (/^https?:\/\//i.test(en)) return 'لینک / QR وب';
  if (/^\d{8}$/.test(en)) return 'بارکد EAN-8';
  if (/^\d{12}$/.test(en)) return 'بارکد UPC-A';
  if (/^\d{13}$/.test(en)) return 'بارکد EAN-13';
  if (/^\d{20,24}$/.test(en)) return 'احتمالاً کد رهگیری پستی';
  if (/^[A-Za-z0-9\-_]{6,32}$/.test(en)) return 'کد محصول / رهگیری';
  return 'کد متنی / QR';
}

export const BarcodeTool: React.FC<BarcodeToolProps> = ({
  isFav,
  onToggleFav,
  onBack,
  onSendToReceipt,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [scanning, setScanning] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [detectedCode, setDetectedCode] = useState('');
  const [detectedFormat, setDetectedFormat] = useState('');
  const [statusError, setStatusError] = useState('');
  const [sessionList, setSessionList] = useState<BarcodeSessionEntry[]>([]);

  const hasMedia =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const DetectorCtor =
    typeof window !== 'undefined'
      ? ((window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector ?? null)
      : null;

  const stopCamera = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (mountedRef.current) {
      setScanning(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopCamera();
    };
  }, []);

  const recordCode = (raw: string, format: string, source: 'دوربین' | 'تصویر' | 'دستی') => {
    const clean = toEnDigits(raw).trim();
    if (!clean) return;
    setDetectedCode(clean);
    setDetectedFormat(format || classifyCode(clean));
    setStatusError('');
    setSessionList((prev) => {
      if (prev[0]?.code === clean) return prev;
      return [
        { id: String(Date.now()), code: clean, format: format || classifyCode(clean), source },
        ...prev.slice(0, 9),
      ];
    });
  };

  const startCameraScan = async () => {
    setStatusError('');
    if (!hasMedia) {
      setStatusError(
        'مرورگر یا محیط فعلی دسترسی به دوربین را پشتیبانی نمی‌کند. می‌توانید تصویر بارکد را انتخاب کنید یا کد را دستی وارد نمایید.'
      );
      return;
    }
    if (!DetectorCtor) {
      setStatusError(
        'موتور اسکن خودکار (BarcodeDetector) در این مرورگر فعال نیست (معمولاً در کروم/اندروید و مرورگرهای جدید پشتیبانی می‌شود). از ورود دستی یا ابزار دیگر استفاده کنید.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      setScanning(true);

      // Wait briefly for video element attach
      timerRef.current = window.setTimeout(async () => {
        timerRef.current = null;
        const video = videoRef.current;
        if (!mountedRef.current || !streamRef.current || !video) return;
        video.srcObject = stream;
        await video.play().catch(() => {});

        const detector = new DetectorCtor();
        let lastCheck = 0;

        const tick = async (ts: number) => {
          if (!mountedRef.current || !streamRef.current) return;
          if (ts - lastCheck > 260 && video.readyState >= 2) {
            lastCheck = ts;
            try {
              const found = await detector.detect(video);
              if (!mountedRef.current || !streamRef.current) return;
              if (found && found.length > 0 && found[0].rawValue) {
                recordCode(
                  found[0].rawValue,
                  found[0].format || classifyCode(found[0].rawValue),
                  'دوربین'
                );
                stopCamera();
                return;
              }
            } catch {
              // continue scanning frame
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }, 60);
    } catch (err) {
      stopCamera();
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setStatusError(
          'اجازه دسترسی به دوربین داده نشد. برای اسکن، مجوز دوربین را در مرورگر فعال کنید یا کد را دستی بنویسید.'
        );
      } else {
        setStatusError(
          'امکان باز کردن دوربین در این دستگاه یا فریم وجود ندارد. از آپلود تصویر یا ورود دستی استفاده کنید.'
        );
      }
    }
  };

  const handleImageScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStatusError('');
    if (!DetectorCtor) {
      setStatusError(
        'تشخیص خودکار بارکد از تصویر (BarcodeDetector) در این مرورگر پشتیبانی نمی‌شود. لطفاً کد را در کادر دستی وارد کنید.'
      );
      return;
    }
    try {
      const bmp = await createImageBitmap(file);
      const detector = new DetectorCtor();
      const found = await detector.detect(bmp);
      bmp.close?.();
      if (found && found.length > 0 && found[0].rawValue) {
        recordCode(found[0].rawValue, found[0].format || classifyCode(found[0].rawValue), 'تصویر');
      } else {
        setStatusError('بارکد یا QR خوانایی در این تصویر پیدا نشد. تصویر واضح‌تر انتخاب کنید یا کد را دستی بنویسید.');
      }
    } catch {
      setStatusError('خطا در خواندن تصویر انتخاب‌شده.');
    }
  };

  const handleManualSubmit = () => {
    const clean = toEnDigits(manualCode).trim();
    if (!clean) {
      setStatusError('ابتدا کد بارکد یا شماره رهگیری را وارد کنید.');
      return;
    }
    if (clean.length < 3) {
      setStatusError('کد واردشده کوتاه‌تر از حد معتبر (حداقل ۳ کاراکتر) است.');
      return;
    }
    recordCode(clean, classifyCode(clean), 'دستی');
  };

  return (
    <ToolCard
      id="barcode"
      title="بارکدخوان و خوانش کد محصول/مرسوله"
      icon="📷"
      skin="cream"
      isFav={isFav('barcode')}
      onToggleFav={onToggleFav}
      onBack={onBack}
      showHero={false}
      onClear={() => {
        stopCamera();
        setManualCode('');
        setDetectedCode('');
        setDetectedFormat('');
        setStatusError('');
        setSessionList([]);
      }}
    >
      {/* Action buttons: Camera only on explicit user click */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {!scanning ? (
          <button
            type="button"
            onClick={startCameraScan}
            className="w-full min-h-[44px] px-4 rounded-xl gold-cta text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
          >
            <Camera className="w-4 h-4" />
            <span>شروع اسکن با دوربین</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopCamera}
            className="w-full min-h-[44px] px-4 rounded-xl bg-red-600 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
          >
            <CameraOff className="w-4 h-4" />
            <span>توقف دوربین</span>
          </button>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleImageScan}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-full min-h-[44px] px-4 rounded-xl leather-surface text-[#F9D896] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
        >
          <ImageUp className="w-4 h-4" />
          <span>خواندن بارکد از تصویر</span>
        </button>
      </div>

      {/* Live Video Preview when scanning */}
      {scanning && (
        <div className="relative rounded-2xl overflow-hidden border-2 border-[#D99F45] bg-black">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full max-h-64 object-cover"
          />
          <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 h-0.5 bg-[#ECC173] shadow-[0_0_12px_#ECC173] pointer-events-none" />
          <p className="text-[11px] text-center text-[#FAF2E6] bg-black/70 py-1.5">
            بارکد یا کد QR را مقابل کادر دوربین نگه دارید...
          </p>
        </div>
      )}

      {/* Manual Fallback Input */}
      <div className="p-3 rounded-2xl bg-[#F4EBDD] dark:bg-[#170F0A] border border-[#E1D0BA] dark:border-[#493223] space-y-2">
        <FieldLabel>ورود دستی بارکد یا کد رهگیری (راه جایگزین همیشگی)</FieldLabel>
        <div className="flex gap-2">
          <div className="flex-1">
            <InputBox
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleManualSubmit();
              }}
              placeholder="مثلاً ۶۲۶۰۱۲۳۴۵۶۷۸۹ یا کد رهگیری پست"
            />
          </div>
          <button
            type="button"
            onClick={handleManualSubmit}
            className="min-h-[44px] px-3.5 rounded-xl leather-surface text-[#F9D896] text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
          >
            <Keyboard className="w-4 h-4" />
            <span>ثبت کد</span>
          </button>
        </div>
      </div>

      {/* Clear Error / Capability Notice */}
      {statusError && (
        <div className="rounded-2xl p-3 border border-amber-300 dark:border-amber-700 bg-[#FCEAC6] dark:bg-[#2F2010] text-xs text-[#5B3510] dark:text-[#F0C87D] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="leading-relaxed">{statusError}</span>
        </div>
      )}

      {/* Result Output */}
      <OutputBox>
        {!detectedCode ? (
          <p className="text-xs text-[#856E58] dark:text-[#B9A48E]">
            هنوز کدی خوانده نشده است. با دکمه دوربین، انتخاب تصویر یا ورود دستی کد را ثبت کنید.
          </p>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span className="text-xs font-semibold text-[#7D6652] dark:text-[#B9A48E]">
                  کد خوانده‌شده ({detectedFormat}):
                </span>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded-lg bg-[#F2E6D5] dark:bg-[#2B1C13] text-[#5C3618] dark:text-[#E8BC70] font-semibold">
                {toFaDigits(detectedCode.length)} کاراکتر
              </span>
            </div>
            <div
              dir="ltr"
              className="p-2.5 rounded-xl bg-[#F4EBDD] dark:bg-[#1E130D] border border-[#DFCEB8] dark:border-[#493223] font-mono text-base font-bold text-center break-all select-all"
            >
              {detectedCode}
            </div>
          </div>
        )}
      </OutputBox>

      {detectedCode && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <CopyButton text={detectedCode} label="کپی کد خوانده‌شده" fullWidth />
          {onSendToReceipt && (
            <button
              type="button"
              onClick={() => onSendToReceipt(detectedCode)}
              className="w-full min-h-[44px] px-3.5 rounded-xl leather-surface text-[#F9D896] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              <span>درج در کد رهگیری رسید پستی</span>
            </button>
          )}
        </div>
      )}

      {/* Session-only temporary list (never persisted in CRM) */}
      {sessionList.length > 0 && (
        <div className="pt-2 border-t border-[#E6D8C5] dark:border-[#3E2A1D] space-y-1.5">
          <p className="text-[11px] font-bold text-[#7D6652] dark:text-[#B9A48E]">
            کدهای خوانده‌شده در همین نشست (بدون ذخیره دائمی):
          </p>
          <div className="space-y-1 max-h-36 overflow-y-auto">
            {sessionList.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#FFFDF9] dark:bg-[#140C08] border border-[#E1D0BA] dark:border-[#3E2A1D] text-xs"
              >
                <div className="min-w-0">
                  <code dir="ltr" className="font-mono font-bold block truncate">
                    {entry.code}
                  </code>
                  <span className="text-[10px] text-[#856E58]">
                    {entry.source} · {entry.format}
                  </span>
                </div>
                <CopyButton text={entry.code} label="کپی" className="!min-h-[30px] !px-2 !text-[11px]" />
              </div>
            ))}
          </div>
        </div>
      )}
    </ToolCard>
  );
};
