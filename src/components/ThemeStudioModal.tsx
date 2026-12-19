import React from 'react';
import { Check, Moon, Palette, Sparkles, Sun, X } from 'lucide-react';
import { THEME_PALETTES, ThemePaletteId } from '../data/themes';
import { Emblem3D, Tilt3D } from './Motion3D';

interface PaletteSelectorProps {
  theme: 'light' | 'dark';
  palette: ThemePaletteId;
  motion3d: boolean;
  onChangeTheme: (theme: 'light' | 'dark') => void;
  onChangePalette: (palette: ThemePaletteId) => void;
  onToggleMotion: (enabled: boolean) => void;
  compact?: boolean;
}

export const PaletteSwatchGrid: React.FC<{
  palette: ThemePaletteId;
  theme: 'light' | 'dark';
  motion3d: boolean;
  onSelect: (id: ThemePaletteId) => void;
  compact?: boolean;
}> = ({ palette, theme, motion3d, onSelect, compact = false }) => (
  <div className={`grid ${compact ? 'grid-cols-3 gap-2' : 'grid-cols-2 sm:grid-cols-3 gap-2.5'}`}>
    {THEME_PALETTES.map((p) => {
      const active = palette === p.id;
      const bgHex = theme === 'dark' ? p.darkBgHex : p.lightBgHex;
      return (
        <Tilt3D key={p.id} maxTilt={compact ? 5 : 9} disabled={!motion3d} glare={motion3d}>
          <button
            type="button"
            onClick={() => onSelect(p.id)}
            aria-pressed={active}
            className={`w-full text-right rounded-2xl border transition-all cursor-pointer ${
              compact ? 'p-2' : 'p-2.5'
            } ${
              active
                ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40 shadow-md'
                : 'border-[var(--surface-border)] hover:border-[var(--accent)]/60'
            }`}
            style={{ backgroundColor: bgHex }}
          >
            {/* Swatch Bar showing Leather + Metallic Accent */}
            <div className="relative h-8 rounded-xl overflow-hidden flex items-center justify-between px-2 mb-1.5 border border-black/15"
              style={{
                background: `linear-gradient(135deg, ${p.leatherHex} 0%, ${p.leatherHex} 66%, ${p.accentHex} 100%)`,
              }}
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-white/50 shadow-xs shrink-0"
                style={{ backgroundColor: p.accentHex }}
              />
              {active && (
                <span className="w-4 h-4 rounded-full bg-white/95 text-[#1A120B] flex items-center justify-center shadow-sm">
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
              )}
            </div>
            <div className="leading-tight">
              <strong
                className={`block ${compact ? 'text-[11px]' : 'text-xs'} font-extrabold`}
                style={{ color: theme === 'dark' ? '#F5F2EE' : '#1E1510' }}
              >
                {p.name}
              </strong>
              {!compact && (
                <span
                  className="text-[10px] opacity-75"
                  style={{ color: theme === 'dark' ? '#D6CFC7' : '#57463A' }}
                >
                  {p.mood}
                </span>
              )}
            </div>
          </button>
        </Tilt3D>
      );
    })}
  </div>
);

export const ThemeStudioControls: React.FC<PaletteSelectorProps> = ({
  theme,
  palette,
  motion3d,
  onChangeTheme,
  onChangePalette,
  onToggleMotion,
  compact = false,
}) => (
  <div className="space-y-3.5">
    {/* Day / Night toggle */}
    <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[var(--surface-alt)] border border-[var(--surface-border)]">
      <button
        type="button"
        onClick={() => onChangeTheme('light')}
        className={`min-h-[40px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
          theme === 'light'
            ? 'gold-cta'
            : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
        }`}
      >
        <Sun className="w-4 h-4" />
        <span>حالت روز</span>
      </button>
      <button
        type="button"
        onClick={() => onChangeTheme('dark')}
        className={`min-h-[40px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
          theme === 'dark'
            ? 'gold-cta'
            : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
        }`}
      >
        <Moon className="w-4 h-4" />
        <span>حالت شب</span>
      </button>
    </div>

    {/* 6 Luxury Color Palettes */}
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
        <Palette className="w-3.5 h-3.5 atelier-accent-text" />
        <span>رنگ و حس‌وحال صفحه</span>
      </div>
      <PaletteSwatchGrid
        palette={palette}
        theme={theme}
        motion3d={motion3d}
        onSelect={onChangePalette}
        compact={compact}
      />
    </div>

    {/* 3D & Motion Toggle */}
    <button
      type="button"
      onClick={() => onToggleMotion(!motion3d)}
      className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--surface-alt)] border border-[var(--surface-border)] flex items-center justify-between gap-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)]/60 transition-colors"
    >
      <span className="inline-flex items-center gap-2">
        <Sparkles className="w-4 h-4 atelier-accent-text" />
        <span>موشن گرافی و افکت سه‌بعدی</span>
      </span>
      <span
        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-colors ${
          motion3d
            ? 'gold-cta'
            : 'bg-black/10 dark:bg-white/10 text-[var(--ink-muted)]'
        }`}
      >
        {motion3d ? 'فعال' : 'ساده'}
      </span>
    </button>
  </div>
);

interface ThemeStudioModalProps extends PaletteSelectorProps {
  open: boolean;
  onClose: () => void;
}

export const ThemeStudioModal: React.FC<ThemeStudioModalProps> = ({
  open,
  onClose,
  ...props
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[3px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="motion-modal-in w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl overflow-hidden border border-[var(--surface-border)] shadow-2xl atelier-card"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Live 3D Leather Preview Header */}
        <div className="leather-surface leather-stitch relative px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Emblem3D size={44} title="Emperor Tools" />
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-[var(--leather-text)]">
                استودیوی تم و ظاهر
              </h3>
              <p className="text-[11px] text-[var(--leather-sub)] truncate">
                رنگ صفحه، روشنایی و افکت سه‌بعدی را به سلیقه خود تنظیم کنید
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن استودیوی تم"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-black/25 border border-white/10 text-[var(--accent-hi)] flex items-center justify-center hover:bg-black/40 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5">
          <ThemeStudioControls {...props} />
        </div>
      </div>
    </div>
  );
};
