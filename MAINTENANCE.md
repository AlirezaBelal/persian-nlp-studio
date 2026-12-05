# Maintenance

Node.js 22+ runs the dependency-free source suite and the local allowlisted server.

- npm run check
- npm test
- node scripts/serve-product.mjs
- node scripts/pages-manifest.mjs _site

Product CI runs Chromium, Firefox and WebKit across the seven widths. Browser QA dependencies are confined to CI. The preview and Pages use the same manifest. A pull request verifies staging and does not deploy Pages.

The nine document shells and their local navigation templates must stay in sync. The unit suite verifies template parity. The browser suite verifies exact routes, CSP, input lifecycle, layout and privacy. The previous single-document DOM tests are preserved at the baseline commit. Their stable behaviors are tested against the new entry points.

The retired optional skills submodule was neither shipped nor needed for any product runtime or test. CI no longer fetches it. Historical refs and releases are unchanged.
