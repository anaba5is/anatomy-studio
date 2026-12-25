# Hosting Anatomy Studio

Production is configured for `https://anatomystudio.org` on Cloudflare Workers Static Assets. [GitHub Pages](https://anaba5is.github.io/anatomy-studio/) provides an independent fallback.

Both deployment jobs use the same `dist/` artifact from the existing validation and build job on `main`. A Cloudflare deployment failure does not prevent the GitHub Pages job from running.

## Cloudflare account setup

1. Add `anatomystudio.org` to Cloudflare on the Free plan. Preserve any existing email or verification DNS records. If DNSSEC is already enabled, disable it at the registrar before changing nameservers. At the registrar, set the domain's nameservers to the two assigned by Cloudflare. Wait for Cloudflare to mark the zone active. DNSSEC can then be re-enabled with Cloudflare's DS record.
2. Create a Cloudflare API token using the **Edit Cloudflare Workers** template. Scope it to the account and `anatomystudio.org` zone. Include Workers editing rights on the account and Zone > Workers Routes > Write on the domain, so Wrangler can deploy and attach the custom domain.
3. In [GitHub Environments](https://github.com/anaba5is/anatomy-studio/settings/environments), configure `cloudflare-production` with the selected deployment branch `main` only. Add the environment variable `CLOUDFLARE_ACCOUNT_ID` and environment secret `CLOUDFLARE_API_TOKEN`. Never put the token in the repository, a local handoff, or a command line. When migrating from repository-scoped credentials, add and verify the environment entries first, release the updated workflow, then delete both repository-level entries. GitHub cannot reveal an existing secret, so enter the original token from secure storage or create a replacement and revoke the old token after verification.
4. If Cloudflare imported apex A or CNAME records pointing to the registrar's parking page, remove those obsolete records before deployment. Run the [Atlas checks workflow](https://github.com/anaba5is/anatomy-studio/actions/workflows/atlas.yml) on `main`. Wrangler deploys the verified assets and attaches the apex domain as specified in `wrangler.jsonc`. Cloudflare provisions DNS and HTTPS for the custom domain.
5. In Cloudflare DNS, add a proxied `A` record for `www` pointing to `192.0.2.0`. Create a [redirect rule](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/#redirect-between-www-and-root-domain) from `www.anatomystudio.org` to `anatomystudio.org`, preserving the path and query string.

## TLS and response security

- Confirm the apex and `www` have active HTTPS certificates before enabling HSTS. Enable Always Use HTTPS, set the minimum TLS version to 1.2, and enable TLS 1.3 in Cloudflare. Use Full (strict) for any proxied origin that is added later.
- `public/_headers` sets a 30-day HSTS policy for the apex, matching the initial Cloudflare setup. Keep the edge HSTS setting consistent with this policy. Increase the duration only after verifying operation. Enable `includeSubDomains` or preload only once every covered hostname can permanently serve HTTPS.
- Confirm the production page returns the Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, Cross-Origin-Opener-Policy and Cross-Origin-Resource-Policy headers. Cloudflare applies `_headers` to static assets. GitHub Pages does not apply that file.
- Keep scripts, fonts, geometry and requests same-origin. React and the viewer currently use dynamic inline styles, so inline CSS is allowed. Keep scripts external, including the early theme and model-preload boot script. Review any proposed CSP exception and verify it under the production policy. HTML responses include `no-transform` to prevent Cloudflare from automatically inserting its Web Analytics script. Edge traffic analytics remain available. See the [Web Analytics FAQ](https://developers.cloudflare.com/web-analytics/faq/).
- Keep Wrangler pinned to an exact version in the lockfile. CI installs with `npm ci --ignore-scripts` before the token is supplied to the deploy command. Do not use runtime package downloads or expose deployment credentials to install or build steps.

## Verify a release

- Open the apex domain and the fallback. Check both body models, a direct lab or quiz link, and the cross-sectional CT view.
- Confirm that `www` redirects to the apex with its query string intact.
- Confirm successful deployment in both GitHub Actions jobs. A missing Cloudflare environment account variable skips the deployment steps while the fallback continues publishing. A configured account without a token fails the Cloudflare deploy step.
- Confirm the browser reports no CSP violations and that geometry, fonts and JavaScript load with the expected cache headers. Stable model URLs revalidate; content-addressed assets can be reused across visits.

Study progress is stored per browser origin. Export progress with **Backup** in the course interface on the old site and use **Restore** on the new domain. Keep the fallback address available for learners who need to export their existing progress.

For Cloudflare setup and troubleshooting, see the [GitHub Actions deployment guide](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/) and the [custom domain guide](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

See the [Workers static asset header guide](https://developers.cloudflare.com/workers/static-assets/headers/), [minimum TLS guidance](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/minimum-tls/), [HSTS guidance](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/http-strict-transport-security/) and [GitHub environment guidance](https://docs.github.com/en/actions/concepts/workflows-and-actions/deployment-environments).

## Contributor release check

Open **More options → Contribute** on both hosts. Check that the page opens in a separate tab, its task links point to the current repository and the atlas link returns to the same host. Check the mobile layout and keyboard focus before announcing a release.

If a release breaks the viewer, identify the last main revision that passed both deployments. Revert the affected change on a branch, open a pull request and require the verify job before merging. Check both publish jobs and repeat the release checks above. Keep the fallback available and avoid rewriting main history.
