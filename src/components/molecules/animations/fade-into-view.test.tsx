import { act, render, screen } from '@testing-library/react';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import FadeIntoView from './fade-into-view';

type Observed = { callback: IntersectionObserverCallback; disconnect: () => void };

let observers: Observed[] = [];
let prefersReducedMotion = false;
let topOfElement = 2000;

const enterViewport = () =>
  act(() => {
    for (const { callback } of observers) {
      callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    }
  });

describe('FadeIntoView', () => {
  beforeEach(() => {
    observers = [];
    prefersReducedMotion = false;
    topOfElement = 2000;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          observers.push({ callback, disconnect: this.disconnect });
        }
        observe() {}
        disconnect = vi.fn();
      },
    );
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)' && prefersReducedMotion,
    }));
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ top: topOfElement, bottom: topOfElement + 100 }) as DOMRect,
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders its content visible before any script runs', () => {
    const html = renderToString(<FadeIntoView>Hello</FadeIntoView>);

    expect(html).toContain('Hello');
    expect(html).not.toContain('opacity');
  });

  it('leaves content that starts on screen alone', () => {
    topOfElement = 100;
    render(<FadeIntoView>Hero</FadeIntoView>);

    expect(screen.getByText('Hero')).not.toHaveStyle({ opacity: '0' });
    expect(observers).toHaveLength(0);
  });

  it('fades in content below the fold once it scrolls into view', () => {
    render(<FadeIntoView delay={150}>Below</FadeIntoView>);
    expect(screen.getByText('Below')).toHaveStyle({ opacity: '0' });

    enterViewport();

    const revealed = screen.getByText('Below');
    expect(revealed).toHaveStyle({ opacity: '1' });
    expect(revealed.style.transition).toContain('150ms');
  });

  it('shows content straight away for people who prefer reduced motion', () => {
    prefersReducedMotion = true;
    render(<FadeIntoView>Still</FadeIntoView>);

    expect(screen.getByText('Still')).not.toHaveStyle({ opacity: '0' });
    expect(observers).toHaveLength(0);
  });

  it('stops observing once revealed or unmounted', () => {
    const { unmount } = render(<FadeIntoView>Gone</FadeIntoView>);
    const [observer] = observers;

    unmount();

    expect(observer.disconnect).toHaveBeenCalled();
  });
});
