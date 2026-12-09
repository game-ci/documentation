import { render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';

import DockerImageLink from './docker-image-link';

describe('DockerImageLink', () => {
  it('names the image it opens on Docker Hub, with a decorative icon', () => {
    render(<DockerImageLink imageRepo="unityci" imageName="editor" imageTag="6000.0.1f1-base-3" />);

    const link = screen.getByRole('link', {
      name: 'Open unityci/editor:6000.0.1f1-base-3 on Docker Hub',
    });
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
