import React, { useState } from 'react';
import styles from './video.module.css';

interface Props {
  url: string;
  title: string;
}

const youTubeVideoId = (url: string) =>
  url.match(/(?:embed\/|watch\?v=|youtu\.be\/)([\w-]{11})/)?.[1];

/**
 * A YouTube video that shows only its thumbnail until it is played, so pages load no player
 * scripts, iframes or cookies for readers who never press play.
 */
const Video = ({ url, title }: Props) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const videoId = youTubeVideoId(url);
  if (!videoId) throw new Error(`Video needs a YouTube url, got "${url}"`);

  if (isPlaying) {
    return (
      <iframe
        className={styles.frame}
        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1`}
        title={title}
        allow="autoplay; encrypted-media; picture-in-picture"
        // YouTube's player only starts with allow-same-origin. The rule guards against a frame lifting
        // its own sandbox, which needs the frame to share our origin; youtube-nocookie.com does not.
        // oxlint-disable-next-line react/iframe-missing-sandbox
        sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
        allowFullScreen
      />
    );
  }

  return (
    <button
      type="button"
      className={styles.frame}
      aria-label={`Play video: ${title}`}
      onClick={() => setIsPlaying(true)}
    >
      <img
        className={styles.thumbnail}
        src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
        alt=""
        loading="lazy"
      />
      <span className={styles.playIcon} aria-hidden />
    </button>
  );
};

export default Video;
