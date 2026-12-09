// Google Tag Manager, loaded once the page has loaded and the browser is idle, so it never competes
// with the page for the main thread. The gtm.js start event is queued at once, so Tag Manager still
// sees the visit from its start. Otherwise this matches @docusaurus/plugin-google-tag-manager.

const idleTimeoutMs = 5000;
const fallbackDelayMs = 2000;

/** @param {string} containerId */
const deferredLoader = (containerId) => `window.dataLayer = window.dataLayer || [];
window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
(function () {
  function loadTagManager() {
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=${containerId}';
    document.head.appendChild(script);
  }
  function whenIdle() {
    if ('requestIdleCallback' in window) requestIdleCallback(loadTagManager, { timeout: ${idleTimeoutMs} });
    else setTimeout(loadTagManager, ${fallbackDelayMs});
  }
  if (document.readyState === 'complete') whenIdle();
  else window.addEventListener('load', whenIdle, { once: true });
})();`;

/** @type {(context: unknown, options: { containerId: string }) => import('@docusaurus/types').Plugin | null} */
module.exports = function idleGoogleTagManager(context, { containerId }) {
  if (process.env.NODE_ENV !== 'production') return null;

  return {
    name: 'idle-google-tag-manager',
    injectHtmlTags() {
      return {
        headTags: [
          {
            tagName: 'link',
            attributes: { rel: 'preconnect', href: 'https://www.googletagmanager.com' },
          },
          { tagName: 'script', innerHTML: deferredLoader(containerId) },
        ],
        preBodyTags: [
          {
            tagName: 'noscript',
            innerHTML: `<iframe src="https://www.googletagmanager.com/ns.html?id=${containerId}" height="0" width="0" style="display:none;visibility:hidden"></iframe>`,
          },
        ],
      };
    },
  };
};
