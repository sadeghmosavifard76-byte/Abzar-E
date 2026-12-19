import React, { useEffect, useRef, useState } from 'react';
import emperorLogoMark from '../assets/emperor-logo-mark.png';

interface Tilt3DProps {
  children: React.ReactNode;
  className?: string;
  surfaceClassName?: string;
  maxTilt?: number;
  glare?: boolean;
  disabled?: boolean;
  style?: React.CSSProperties;
}

/**
 * Lightweight GPU-accelerated 3D perspective tilt wrapper with live specular glare.
 * Automatically disables when `disabled` is true or user prefers reduced motion.
 */
export const Tilt3D: React.FC<Tilt3DProps> = ({
  children,
  className = '',
  surfaceClassName = '',
  maxTilt = 7,
  glare = true,
  disabled = false,
  style,
}) => {
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [tilting, setTilting] = useState(false);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const canAnimate = () => {
    if (disabled) return false;
    if (typeof window === 'undefined') return false;
    if (document.documentElement.getAttribute('data-motion') === 'off') return false;
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canAnimate()) return;
    const el = surfaceRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    const rotY = (px - 0.5) * maxTilt * 2;
    const rotX = (0.5 - py) * maxTilt * 2;

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (!surfaceRef.current) return;
      surfaceRef.current.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(6px)`;
      surfaceRef.current.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
      surfaceRef.current.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
    });
    if (!tilting) setTilting(true);
  };

  const handlePointerLeave = () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    if (surfaceRef.current) {
      surfaceRef.current.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0px)';
    }
    setTilting(false);
  };

  return (
    <div
      className={`tilt3d-wrapper ${className}`}
      style={style}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
    >
      <div
        ref={surfaceRef}
        className={`tilt3d-surface ${tilting ? 'is-tilting' : ''} ${surfaceClassName}`}
      >
        {glare && !disabled && <div className="tilt3d-glare" aria-hidden="true" />}
        {children}
      </div>
    </div>
  );
};

/**
 * Multi-layered CSS 3D embossed Emperor Tools medallion with metallic Z-depth rim extrusion.
 */
export const Emblem3D: React.FC<{ size?: number; onClick?: () => void; title?: string }> = ({
  size = 46,
  onClick,
  title,
}) => {
  const rimOffsets = [-4, -3, -2, -1];

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title || 'Emperor Tools'}
      className="emblem3d-scene focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-2xl cursor-pointer"
      style={{ width: size, height: size }}
    >
      <div className="emblem3d-coin">
        {rimOffsets.map((z) => (
          <div
            key={z}
            className="emblem3d-layer emblem3d-rim"
            style={{ transform: `translateZ(${z}px)` }}
            aria-hidden="true"
          />
        ))}
        <div
          className="emblem3d-layer emblem3d-face"
          style={{ transform: 'translateZ(2px)' }}
        >
          <img
            src={emperorLogoMark}
            alt="Emperor Tools"
            className="w-full h-full object-cover select-none pointer-events-none"
            draggable={false}
          />
        </div>
      </div>
    </button>
  );
};
