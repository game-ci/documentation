import React from 'react';
import Layout from '@theme/Layout';
import HeroSection from '@site/src/components/pages/home/section/hero-section';
import TrustedBySection from '@site/src/components/pages/home/section/trusted-by-section';
import FeaturesGridSection from '@site/src/components/pages/home/section/features-grid-section';
import HowItWorksSection from '@site/src/components/pages/home/section/how-it-works-section';
import CodeSnippetSection from '@site/src/components/pages/home/section/code-snippet-section';
import PlatformSupportSection from '@site/src/components/pages/home/section/platform-support-section';
import TestimonialsSection from '@site/src/components/pages/home/section/testimonials-section';
import DonateCtaSection from '@site/src/components/pages/home/section/donate-cta-section';

export default function Home(): React.JSX.Element {
  return (
    <Layout
      title="Unity CI/CD for GitHub Actions, GitLab and more"
      description="Free and open source CI/CD for Unity and other game engines. Test, build and deploy your game automatically with GitHub Actions, GitLab CI or CircleCI."
    >
      <main>
        <HeroSection />
        <TrustedBySection />
        <FeaturesGridSection />
        <HowItWorksSection />
        <CodeSnippetSection />
        <PlatformSupportSection />
        <TestimonialsSection />
        <DonateCtaSection />
      </main>
    </Layout>
  );
}
