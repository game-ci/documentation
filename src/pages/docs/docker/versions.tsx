import React from 'react';
import Layout from '@theme/Layout';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import BrowserOnly from '@docusaurus/BrowserOnly';
import Versions from '@site/src/components/docs/versions/versions';
import Section from '@site/src/components/pages/home/section/section';

export default function VersionsPage(): React.JSX.Element {
  const { siteConfig } = useDocusaurusContext();
  return (
    <Layout
      title={`${siteConfig.title} - Docker images versions`}
      description="Docker images versions"
    >
      <main style={{ minHeight: '100vh' }}>
        <Section className="!min-h-screen !justify-start">
          <BrowserOnly fallback={<div>Loading...</div>}>{() => <Versions />}</BrowserOnly>
        </Section>
      </main>
    </Layout>
  );
}
