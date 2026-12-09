import React from 'react';
import Layout from '@theme/Layout';
import BrowserOnly from '@docusaurus/BrowserOnly';
import Versions from '@site/src/components/docs/versions/versions';
import Section from '@site/src/components/pages/home/section/section';

export default function VersionsPage(): React.JSX.Element {
  return (
    <Layout
      title="Docker image versions"
      description="Every Unity editor version published as a GameCI Docker image, with the build status of each target platform, ready to use in your CI pipelines."
    >
      <main style={{ minHeight: '100vh' }}>
        <Section className="!min-h-screen !justify-start">
          <BrowserOnly fallback={<div>Loading...</div>}>{() => <Versions />}</BrowserOnly>
        </Section>
      </main>
    </Layout>
  );
}
