import React, { useEffect, useRef, useState } from 'react';

function supportsFineMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return finePointer && !reducedMotion;
}

/**
 * Subtle desktop-only cursor glow + minimal background image mouse parallax.
 * Uses direct DOM transforms inside requestAnimationFrame to prevent React re-renders
 * and strictly disables itself on touchscreens and when prefers-reduced-motion is enabled.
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

      const offsetX = (currentX - 0.5) * -12; // max 6px shift
      const offsetY = (currentY - 0.5) * -10; // max 5px shift
      media.style.transform = `translate3d(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0) scale(1.03)`;

      const glowPxX = `${(currentX * 100).toFixed(1)}%`;
      const glowPxY = `${(currentY * 100).toFixed(1)}%`;
      glow.style.background = `radial-gradient(520px circle at ${glowPxX} ${glowPxY}, rgba(185, 154, 98, 0.16), rgba(47, 119, 116, 0.10) 42%, transparent 72%)`;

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
      glow.style.opacity = '0.45';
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
            'linear-gradient(180deg, rgba(21,59,70,0.52) 0%, rgba(21,59,70,0.72) 55%, rgba(21,59,70,0.94) 100%)',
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
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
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
