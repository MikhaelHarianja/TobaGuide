import React, { useEffect, useRef, useState } from 'react';
import { Mountain } from 'lucide-react';

function supportsFineMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return finePointer && !reducedMotion;
}

/**
 * Desktop-only cursor glow + subtle mouse parallax backdrop for the Hero section.
 * Uses direct DOM transforms inside requestAnimationFrame so zero React re-renders occur.
 */
export function HeroInteractiveBackdrop({
  children,
  imageElement,
  className = '',
}: {
  children: React.ReactNode;
  imageElement: React.ReactNode;
  className?: string;
}) {
  const containerRef = useRef<HTMLElement>(null);
  const mediaLayerRef = useRef<HTMLDivElement>(null);
  const glowLayerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!supportsFineMotion()) return;
    const container = containerRef.current;
    const media = mediaLayerRef.current;
    const glow = glowLayerRef.current;
    if (!container || !media || !glow) return;

    let rafId = 0;
    let targetX = 0.5;
    let targetY = 0.45;
    let currentX = 0.5;
    let currentY = 0.45;
    let active = false;

    const animate = () => {
      currentX += (targetX - currentX) * 0.1;
      currentY += (targetY - currentY) * 0.1;

      const offsetX = (currentX - 0.5) * -16;
      const offsetY = (currentY - 0.5) * -12;
      media.style.transform = `translate3d(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0) scale(1.04)`;

      const glowPxX = `${(currentX * 100).toFixed(1)}%`;
      const glowPxY = `${(currentY * 100).toFixed(1)}%`;
      glow.style.background = `radial-gradient(560px circle at ${glowPxX} ${glowPxY}, rgba(185, 154, 98, 0.20), rgba(47, 119, 116, 0.12) 42%, transparent 72%)`;

      const settled = Math.abs(targetX - currentX) < 0.002 && Math.abs(targetY - currentY) < 0.002;
      if (active || !settled) {
        rafId = window.requestAnimationFrame(animate);
      } else {
        rafId = 0;
      }
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      targetY = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      active = true;
      glow.style.opacity = '1';
      if (!rafId) rafId = window.requestAnimationFrame(animate);
    };

    const handleLeave = () => {
      active = false;
      targetX = 0.5;
      targetY = 0.45;
      glow.style.opacity = '0.4';
      if (!rafId) rafId = window.requestAnimationFrame(animate);
    };

    container.addEventListener('pointermove', handleMove, { passive: true });
    container.addEventListener('pointerleave', handleLeave, { passive: true });

    return () => {
      container.removeEventListener('pointermove', handleMove);
      container.removeEventListener('pointerleave', handleLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section ref={containerRef} className={`relative bg-[#153B46] overflow-hidden ${className}`}>
      <div
        ref={mediaLayerRef}
        className="absolute inset-0 will-change-transform transition-transform duration-300 ease-out"
      >
        {imageElement}
      </div>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(21,59,70,0.50) 0%, rgba(21,59,70,0.72) 55%, rgba(21,59,70,0.95) 100%)',
        }}
      />
      <div
        ref={glowLayerRef}
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-0 transition-opacity duration-500"
      />
      <div className="relative z-10">{children}</div>
    </section>
  );
}

/**
 * Interactive cursor-tracked card surface with optional subtle hover lift.
 * Updates CSS custom properties directly on pointermove for 60fps sheen without React re-renders.
 */
export function CursorSpotlightCard({
  children,
  className = '',
  lift = true,
  as: Tag = 'div',
}: {
  children: React.ReactNode;
  className?: string;
  lift?: boolean;
  as?: 'div' | 'article' | 'section' | 'aside';
}) {
  const ref = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || !supportsFineMotion()) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty('--mx', `${x.toFixed(1)}%`);
    el.style.setProperty('--my', `${y.toFixed(1)}%`);
    el.style.setProperty('--spot-opacity', '1');
  };

  const handlePointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--spot-opacity', '0');
  };

  const Component = Tag as React.ElementType;
  return (
    <Component
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`cursor-spotlight ${lift ? 'card-lift' : ''} ${className}`}
    >
      {children}
    </Component>
  );
}

/**
 * Gentle mouse-responsive parallax container for hero/detail showcase photography.
 */
export function ParallaxFrame({
  children,
  className = '',
  strength = 10,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!supportsFineMotion()) return;
    const frame = frameRef.current;
    const inner = innerRef.current;
    if (!frame || !inner) return;

    let rafId = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;

    const tick = () => {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      inner.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0) scale(1.035)`;
      if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = frame.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      tx = -nx * strength;
      ty = -ny * strength;
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    const onLeave = () => {
      tx = 0;
      ty = 0;
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    frame.addEventListener('pointermove', onMove, { passive: true });
    frame.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      frame.removeEventListener('pointermove', onMove);
      frame.removeEventListener('pointerleave', onLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [strength]);

  return (
    <div ref={frameRef} className={`relative overflow-hidden ${className}`}>
      <div ref={innerRef} className="w-full h-full will-change-transform transition-transform duration-200 ease-out">
        {children}
      </div>
    </div>
  );
}

/**
 * Keyed page/tab transition container using compositor-only transform + opacity.
 */
export function PageTransitionShell({
  transitionKey,
  children,
  className = '',
}: {
  transitionKey: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div key={transitionKey} className={`page-enter ${className}`}>
      {children}
    </div>
  );
}

/**
 * Lightweight IntersectionObserver reveal wrapper (compositor-only opacity + small Y translate).
 */
export function ScrollReveal({
  children,
  className = '',
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -20px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-visible={visible ? 'true' : 'false'}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`reveal-block ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Subtle geometric Batak Gorga / Ulos border ornament inspired by traditional Lake Toba carvings.
 */
export function GorgaDivider({
  tone = 'warm',
  className = '',
}: {
  tone?: 'warm' | 'dark';
  className?: string;
}) {
  const stroke = tone === 'dark' ? '#B99A62' : '#B96D52';
  const track = tone === 'dark' ? 'rgba(231, 221, 204, 0.18)' : 'rgba(21, 59, 70, 0.12)';
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <div className="h-px flex-1" style={{ backgroundColor: track }} />
      <svg
        width="64"
        height="12"
        viewBox="0 0 64 12"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 opacity-75"
      >
        <path
          d="M2 6L8 2L14 6L8 10L2 6ZM20 6L26 2L32 6L26 10L20 6ZM38 6L44 2L50 6L44 10L38 6ZM56 6L62 2"
          stroke={stroke}
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="6" r="1.5" fill={stroke} />
      </svg>
      <div className="h-px flex-1" style={{ backgroundColor: track }} />
    </div>
  );
}

/**
 * Shared accessible modal overlay with backdrop click & Escape key close.
 */
export function EditorialModal({
  open,
  onClose,
  labelledBy,
  maxWidthClass = 'max-w-md',
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#153B46]/60 backdrop-blur-[3px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`w-full ${maxWidthClass} modal-panel-enter my-auto`}>{children}</div>
    </div>
  );
}

/**
 * Shared editorial empty state card with Lake Toba ornament and clear recovery CTA.
 */
export function EmptyStateCard({
  title,
  description,
  icon,
  actionLabel,
  onAction,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-8 sm:p-10 text-center space-y-3">
      <div className="mx-auto w-11 h-11 rounded-2xl bg-[#F6F3EC] border border-[#E2D9C8] flex items-center justify-center text-[#2F7774]">
        {icon ?? <Mountain className="w-5 h-5" />}
      </div>
      <div className="max-w-md mx-auto space-y-1.5">
        <p className="font-editorial text-lg font-semibold text-[#153B46]">{title}</p>
        {description && <p className="text-sm text-[#526063] leading-relaxed">{description}</p>}
      </div>
      {actionLabel && onAction && (
        <div className="pt-2">
          <button
            type="button"
            onClick={onAction}
            className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.99] rounded-xl cursor-pointer transition-all"
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}
