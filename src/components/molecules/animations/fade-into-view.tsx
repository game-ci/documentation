import React, { useEffect, useRef, useState } from 'react';

interface FadeIntoViewProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

type Reveal = 'shown' | 'waiting' | 'revealed';

const fadeDurationMs = 800;
const revealMargin = '0px 0px -100px 0px';

const startsBelowTheFold = (element: HTMLElement) =>
  element.getBoundingClientRect().top >= window.innerHeight;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Fades content in as it scrolls into view. Content is visible in the server-rendered page, so it
 * never waits on JavaScript; only content that starts below the fold is hidden, and only until it
 * comes into view.
 */
const FadeIntoView = ({ children, className, delay = 0 }: FadeIntoViewProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [reveal, setReveal] = useState<Reveal>('shown');

  useEffect(() => {
    const element = ref.current;
    if (!element || prefersReducedMotion() || !startsBelowTheFold(element)) return undefined;

    setReveal('waiting');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setReveal('revealed');
        observer.disconnect();
      },
      { rootMargin: revealMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const style: React.CSSProperties | undefined = {
    shown: undefined,
    waiting: { opacity: 0 },
    revealed: { opacity: 1, transition: `opacity ${fadeDurationMs}ms ease-out ${delay}ms` },
  }[reveal];

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  );
};

export default FadeIntoView;
