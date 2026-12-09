import React, { lazy, Suspense } from 'react';
import Layout from '@theme/Layout';
import BrowserOnly from '@docusaurus/BrowserOnly';
import Section from '@site/src/components/pages/home/section/section';
import styles from '@site/src/components/docs/versions/unity-version.module.scss';

const VersionsApp = lazy(() => import('@site/src/components/docs/versions/versions-app'));

const loading = <p>Fetching versions...</p>;

export default function VersionsPage(): React.JSX.Element {
  return (
    <Layout
      title="Docker image versions"
      description="Every Unity editor version published as a GameCI Docker image, with the build status of each target platform, ready to use in your CI pipelines."
    >
      <main style={{ minHeight: '100vh' }}>
        <Section className="!min-h-screen !justify-start">
          <div className={styles.versionsPanel}>
            <h1 id="supported-editor-versions">Supported Editor Versions</h1>
            <BrowserOnly fallback={loading}>
              {() => (
                <Suspense fallback={loading}>
                  <VersionsApp />
                </Suspense>
              )}
            </BrowserOnly>
          </div>
        </Section>
      </main>
    </Layout>
  );
}
