import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';

import Video from './video';

const title = 'How to build your Unity game with Game CI and Github';
const url = 'https://www.youtube-nocookie.com/embed/M2BZr02uai0';

describe('Video', () => {
  it('shows the YouTube thumbnail and loads no player until asked to', () => {
    const { container } = render(<Video url={url} title={title} />);

    const play = screen.getByRole('button', { name: `Play video: ${title}` });
    expect(play.querySelector('img')).toHaveAttribute(
      'src',
      'https://i.ytimg.com/vi/M2BZr02uai0/hqdefault.jpg',
    );
    expect(container.querySelector('iframe')).toBeNull();
  });

  it('plays the video without cookies once asked to', () => {
    render(<Video url={url} title={title} />);

    fireEvent.click(screen.getByRole('button', { name: `Play video: ${title}` }));

    const player = screen.getByTitle(title);
    expect(player.tagName).toBe('IFRAME');
    expect(player).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/M2BZr02uai0?autoplay=1',
    );
    expect(screen.queryByRole('button', { name: `Play video: ${title}` })).toBeNull();
  });
});
