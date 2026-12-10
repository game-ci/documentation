import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Window as HappyDomWindow } from 'happy-dom';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import Video from './video';

const title = 'How to build your Unity game with Game CI and Github';
const url = 'https://www.youtube-nocookie.com/embed/M2BZr02uai0';

/** Pages the player asked for; each gets a blank page, so no test reaches YouTube. */
let requestedPages: string[] = [];
const { settings } = (window as unknown as HappyDomWindow).happyDOM;

describe('Video', () => {
  beforeEach(() => {
    requestedPages = [];
    settings.enableIframePageLoading = true;
    settings.fetch.interceptor = {
      beforeAsyncRequest: async ({ request, window: frame }) => {
        requestedPages.push(request.url);
        return new frame.Response('<!doctype html>', { headers: { 'Content-Type': 'text/html' } });
      },
    };
  });

  afterEach(() => {
    settings.enableIframePageLoading = false;
    settings.fetch.interceptor = null;
  });

  it('shows the YouTube thumbnail and loads no player until asked to', () => {
    const { container } = render(<Video url={url} title={title} />);

    const play = screen.getByRole('button', { name: `Play video: ${title}` });
    expect(play.querySelector('img')).toHaveAttribute(
      'src',
      'https://i.ytimg.com/vi/M2BZr02uai0/hqdefault.jpg',
    );
    expect(container.querySelector('iframe')).toBeNull();
    expect(requestedPages).toEqual([]);
  });

  it('plays the video without cookies once asked to', async () => {
    render(<Video url={url} title={title} />);

    fireEvent.click(screen.getByRole('button', { name: `Play video: ${title}` }));

    const player = screen.getByTitle(title);
    expect(player.tagName).toBe('IFRAME');
    expect(player).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/M2BZr02uai0?autoplay=1',
    );
    expect(screen.queryByRole('button', { name: `Play video: ${title}` })).toBeNull();
    await waitFor(() =>
      expect(requestedPages).toEqual([
        'https://www.youtube-nocookie.com/embed/M2BZr02uai0?autoplay=1',
      ]),
    );
  });
});
