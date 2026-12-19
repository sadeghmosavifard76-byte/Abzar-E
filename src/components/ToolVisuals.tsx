import React, { useState } from 'react';
import { Tilt3D } from './Motion3D';
import heroBgImg from '../assets/images/leather_hero_bg_1797391579813.jpg';
import walletCoinsImg from '../assets/images/hero_wallet_coins_1797391580097.jpg';
import jacketHeroImg from '../assets/images/hero_leather_jacket_1797391579091.jpg';
import shoeTileImg from '../assets/images/tile_leather_shoe_1797391579795.jpg';
import beltTileImg from '../assets/images/tile_leather_belt_1797391579635.jpg';
import glovesTileImg from '../assets/images/tile_leather_gloves_1797391580701.jpg';

export const LEATHER_ASSETS = {
  heroBg: heroBgImg,
  walletCoins: walletCoinsImg,
  jacketHero: jacketHeroImg,
  shoeTile: shoeTileImg,
  beltTile: beltTileImg,
  glovesTile: glovesTileImg,
} as const;

const PHOTO_BY_TOOL: Record<string, { src: string; alt: string }> = {
  price: { src: LEATHER_ASSETS.walletCoins, alt: 'کیف چرمی و سکه‌های طلا برای قیمت‌گذاری' },
  jacket: { src: LEATHER_ASSETS.jacketHero, alt: 'کت چرم طبیعی قهوه‌ای' },
  garment: { src: LEATHER_ASSETS.jacketHero, alt: 'اندازه‌گیری دقیق لباس چرمی' },
  shoe: { src: LEATHER_ASSETS.shoeTile, alt: 'کفش چرم طبیعی مردانه و زنانه' },
  shoe2: { src: LEATHER_ASSETS.shoeTile, alt: 'جدول سایز کامل کفش چرم' },
  belt: { src: LEATHER_ASSETS.beltTile, alt: 'کمربند چرم طبیعی با سگک برنجی' },
  glove: { src: LEATHER_ASSETS.glovesTile, alt: 'دستکش چرم طبیعی' },
};

export const ToolHeroBanner: React.FC<{ toolId: string; dark?: boolean }> = ({ toolId, dark }) => {
  const [imgErr, setImgErr] = useState(false);

  const heroMap: Record<string, { src: string; alt: string; label?: string }> = {
    price: { src: LEATHER_ASSETS.walletCoins, alt: 'قیمت‌گذاری با سود' },
    bnpl: { src: LEATHER_ASSETS.walletCoins, alt: 'قیمت‌گذاری اقساطی' },
    breakeven: { src: LEATHER_ASSETS.walletCoins, alt: 'نقطه سربه‌سر تخفیف' },
    order: { src: LEATHER_ASSETS.walletCoins, alt: 'محاسبه سود سفارش' },
    jacket: { src: LEATHER_ASSETS.jacketHero, alt: 'کت چرم طبیعی' },
    garment: { src: LEATHER_ASSETS.jacketHero, alt: 'اندازه‌گیری کت چرم' },
    shoe: { src: LEATHER_ASSETS.shoeTile, alt: 'سایز کفش چرم' },
    shoe2: { src: LEATHER_ASSETS.shoeTile, alt: 'جدول کامل سایز کفش' },
    belt: { src: LEATHER_ASSETS.beltTile, alt: 'سایز کمربند چرم' },
    glove: { src: LEATHER_ASSETS.glovesTile, alt: 'سایز دستکش چرم' },
  };

  const hero = heroMap[toolId];
  if (!hero || imgErr) return null;

  return (
    <Tilt3D maxTilt={4} className="w-full" glare>
      <div
        className={`relative w-full h-32 sm:h-36 overflow-hidden rounded-2xl border shadow-md ${
          dark ? 'border-[var(--leather-border)] bg-[var(--leather-lo)]' : 'border-[var(--surface-border)] bg-[var(--surface-alt)]'
        }`}
      >
        <img
          src={hero.src}
          alt={hero.alt}
          referrerPolicy="no-referrer"
          onError={() => setImgErr(true)}
          className="w-full h-full object-cover object-center transition-transform duration-500 ease-out hover:scale-105"
        />
        <div
          className="absolute inset-x-0 bottom-0 h-14 pointer-events-none"
          style={{
            background: dark
              ? 'linear-gradient(to top, var(--leather-mid) 0%, color-mix(in srgb, var(--leather-mid) 65%, transparent) 55%, transparent 100%)'
              : 'linear-gradient(to top, color-mix(in srgb, var(--surface) 92%, transparent) 0%, color-mix(in srgb, var(--surface) 30%, transparent) 60%, transparent 100%)',
          }}
        />
      </div>
    </Tilt3D>
  );
};

export const ToolTileVisual: React.FC<{ toolId: string }> = ({ toolId }) => {
  const [imgErr, setImgErr] = useState(false);
  const photo = PHOTO_BY_TOOL[toolId];

  if (photo && !imgErr) {
    return (
      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-[#FBF7F0] border border-[var(--surface-border)] shadow-xs flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:-translate-y-0.5">
        <img
          src={photo.src}
          alt={photo.alt}
          referrerPolicy="no-referrer"
          onError={() => setImgErr(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-gradient-to-b from-[#FFFDF9] to-[var(--surface-alt)] border border-[var(--surface-border)] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:-translate-y-0.5">
      <ToolSvgIcon id={toolId} className="w-9 h-9" />
    </div>
  );
};

export const ToolSvgIcon: React.FC<{ id: string; className?: string }> = ({
  id,
  className = 'w-8 h-8',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const coinGradId = `goldCoin-${uid}`;

  switch (id) {
    case 'disc':
    case 'breakeven':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <circle cx="20" cy="20" r="15" fill={`url(#${coinGradId})`} stroke="#9B631A" strokeWidth="1.5" />
          <circle cx="20" cy="20" r="11.5" stroke="#FFF1C9" strokeOpacity="0.6" strokeWidth="1" />
          <path d="M14.5 25.5L25.5 14.5" stroke="#4D2B0D" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="15.5" cy="15.5" r="2.2" fill="#4D2B0D" />
          <circle cx="24.5" cy="24.5" r="2.2" fill="#4D2B0D" />
          <defs>
            <linearGradient id={coinGradId} x1="8" y1="6" x2="32" y2="34" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F5CE7E" />
              <stop offset="1" stopColor="#BA7722" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'ship':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <rect x="6" y="13" width="18" height="14" rx="2.5" fill="#4A2D1A" stroke="#C98D3B" strokeWidth="1.4" />
          <path d="M24 17H30.5L34 21.5V27H24V17Z" fill="#7C4B28" stroke="#C98D3B" strokeWidth="1.4" />
          <circle cx="13" cy="29" r="3" fill="#D99E44" stroke="#2D1A0E" strokeWidth="1.4" />
          <circle cx="29" cy="29" r="3" fill="#D99E44" stroke="#2D1A0E" strokeWidth="1.4" />
          <path d="M9 17L15 21L21 17" stroke="#F0C674" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'bag':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path d="M14 14V11.5C14 9.6 15.6 8 17.5 8H22.5C24.4 8 26 9.6 26 11.5V14" stroke="#5A3318" strokeWidth="2.2" />
          <rect x="7" y="14" width="26" height="18" rx="3.5" fill="#5A3318" stroke="#C78A36" strokeWidth="1.4" />
          <path d="M7 20H33" stroke="#E2AB56" strokeWidth="1.3" />
          <rect x="17" y="18" width="6" height="4" rx="1" fill="#F1C773" />
        </svg>
      );

    case 'footguide':
    case 'garment':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <rect x="7" y="14" width="26" height="12" rx="3" fill="#E6B25E" stroke="#7A4919" strokeWidth="1.4" />
          <path d="M12 14V19M16 14V17.5M20 14V19M24 14V17.5M28 14V19" stroke="#3D220E" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'pants':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path d="M12 8H28L30 32H22.5L20 19L17.5 32H10L12 8Z" fill="#4C2B17" stroke="#C88B3A" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 12H28" stroke="#E9B864" strokeWidth="1.4" />
        </svg>
      );

    case 'care':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <rect x="9" y="18" width="22" height="12" rx="4" fill="#63381D" stroke="#D59842" strokeWidth="1.4" />
          <path d="M12 18L15 11H25L28 18" fill="#E5B261" stroke="#784617" strokeWidth="1.3" />
          <path d="M27 9L28.5 11.5L31 12.5L28.5 13.5L27 16L25.5 13.5L23 12.5L25.5 11.5L27 9Z" fill="#F2C873" />
        </svg>
      );

    case 'leathertype':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path d="M11 10C15 12 25 12 29 10L32 16C29 19 29 22 32 26L28 31C23 29 17 29 12 31L8 26C11 22 11 19 8 16L11 10Z" fill="#7D4926" stroke="#D99E46" strokeWidth="1.5" />
          <path d="M16 18C18 16 22 16 24 18" stroke="#F4CB7D" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'pdf':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path d="M11 8H24L30 14V32H11V8Z" fill="#462816" stroke="#D69943" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M24 8V14H30" fill="#D69943" />
          <path d="M15 20H25M15 25H22" stroke="#F6D184" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'bnpl':
    case 'deposit':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <rect x="6" y="11" width="28" height="18" rx="3.5" fill="#3B2112" stroke="#E0A54D" strokeWidth="1.5" />
          <rect x="6" y="16" width="28" height="4" fill="#D89B42" />
          <rect x="10" y="23" width="8" height="3" rx="1" fill="#F6D286" />
        </svg>
      );

    case 'eta':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="10" width="24" height="22" rx="3" fill="#4E2D19" stroke="#D89B42" strokeWidth="1.5" />
          <path d="M8 16H32" stroke="#E4AC55" strokeWidth="1.5" />
          <path d="M14 7V12M26 7V12" stroke="#9C6520" strokeWidth="2" strokeLinecap="round" />
          <path d="M15 23L19 27L26 20" stroke="#F4CD7F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'weight':
    case 'leather':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path d="M8 14L20 8L32 14V26L20 32L8 26V14Z" fill="#5D371E" stroke="#DDA148" strokeWidth="1.4" />
          <path d="M8 14L20 20L32 14M20 20V32" stroke="#F1C472" strokeWidth="1.4" />
        </svg>
      );

    case 'messages':
    case 'fitchat':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path
            d="M8 11C8 9.3 9.3 8 11 8H29C30.7 8 32 9.3 32 11V24C32 25.7 30.7 27 29 27H17L10 32V27H11C9.3 27 8 25.7 8 24V11Z"
            fill="#4B2B17"
            stroke="#E0A54D"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M13 15H27M13 20H22" stroke="#F6D286" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'barcode':
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <path d="M8 13V9H13M27 9H32V13M32 27V31H27M13 31H8V27" stroke="#C6832C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 14V26M16 14V26M19 14V26M23 14V26M27 14V26" stroke="#3D220E" strokeWidth="2" strokeLinecap="round" />
          <path d="M10 20H30" stroke="#D99F45" strokeWidth="1.5" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="9" width="24" height="22" rx="4" fill="#462816" stroke="#DDA047" strokeWidth="1.5" />
          <rect x="12" y="13" width="16" height="5" rx="1.5" fill="#E8B663" />
          <circle cx="14" cy="23" r="1.6" fill="#F2CA7A" />
          <circle cx="20" cy="23" r="1.6" fill="#F2CA7A" />
          <circle cx="26" cy="23" r="1.6" fill="#F2CA7A" />
          <circle cx="14" cy="27" r="1.6" fill="#F2CA7A" />
          <circle cx="20" cy="27" r="1.6" fill="#F2CA7A" />
          <circle cx="26" cy="27" r="1.6" fill="#F2CA7A" />
        </svg>
      );
  }
};
