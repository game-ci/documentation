import React, { useEffect, useRef, useState } from 'react';
import Builds from '@site/src/components/docs/versions/builds/builds';
import DateTime from '@site/src/components/docs/versions/date-time';
import ImageJobAdminActions from '@site/src/components/docs/versions/image-job-admin-actions';
import ShowAndCopyChangeSetHashButton from '@site/src/components/docs/versions/show-and-copy-change-set-hash-button';
import Spinner from '@site/src/components/molecules/spinner';
import styles from './unity-version.module.scss';

interface Props {
  data: { [key: string]: any };
}

const UnityVersion = ({ data }: Props) => {
  const spanRef: React.MutableRefObject<HTMLSpanElement> = useRef();

  const {
    NO_ID_FIELD: id,
    status,
    // imageType,
    editorVersionInfo,
    repoVersionInfo,
    // meta,
    // addedDate,
    modifiedDate,
  } = data;

  const ciJobStatusToIconMap = {
    created: `${Math.random() < 0.5 ? '👷‍♀️' : '👷‍♂️'}`,
    scheduled: <Spinner type="dots" />,
    inProgress: <Spinner type="pulse" />,
    completed: '✅',
    failed: '😢',
    superseded: '⏩',
    deprecated: '⭕',
  };

  const [enabled, setEnabled] = useState(false);
  const animationTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => animationTimers.current.forEach(clearTimeout), []);
  // Builds are subscribed to once a row is first opened, not for every row in a list.
  const [hasOpened, setHasOpened] = useState(false);

  const setHeight = (height: (span: HTMLSpanElement) => string) => {
    const span = spanRef.current;
    if (span) span.style.height = height(span);
  };
  const later = (delayMs: number, step: () => void) => {
    animationTimers.current.push(setTimeout(step, delayMs));
  };

  const ToggleEnable = () => {
    if (enabled) {
      // Transitions don't work on auto, set height from auto to clientHeight (current height)
      setHeight((span) => `${span.clientHeight}px`);
    }

    // Wait for redraw
    later(0, () => setHeight((span) => `${enabled ? '0' : span.scrollHeight}px`));

    // allow expansion of elements
    if (!enabled) later(300, () => setHeight(() => 'auto'));

    setEnabled(!enabled);
    setHasOpened(true);
  };

  if (status === 'deprecated') return null;

  return (
    <div>
      <button className={styles.versionButton} type="button" onClick={ToggleEnable}>
        <span>
          <div style={{ display: 'inline-block', width: 30, paddingRight: 8 }}>
            {ciJobStatusToIconMap[status]}
          </div>
          <span>{id}</span>
          <ImageJobAdminActions ciJobId={id} status={status} />
          <ShowAndCopyChangeSetHashButton changeSet={editorVersionInfo.changeSet} />
          <span>
            <span style={{ opacity: 0.7 }}> - Last updated: </span>
            <DateTime utcSeconds={modifiedDate.seconds} />
          </span>
        </span>
      </button>
      <span
        ref={spanRef}
        className={`block transition-all duration-300 h-0 overflow-hidden ${styles.expandedContentRow}`}
      >
        {hasOpened && (
          <Builds
            ciJobId={id}
            repoVersionInfo={repoVersionInfo}
            editorVersionInfo={editorVersionInfo}
          />
        )}
      </span>
    </div>
  );
};

export default UnityVersion;
