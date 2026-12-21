# Hosting Anatomy Studio

Production is configured for `https://anatomystudio.org` on Cloudflare Workers Static Assets. [GitHub Pages](https://anaba5is.github.io/anatomy-studio/) provides an independent fallback.

Both deployment jobs use the same `dist/` artifact from the existing validation and build job on `main`. A Cloudflare deployment failure does not prevent the GitHub Pages job from running.

## Cloudflare account setup

1. Add `anatomystudio.org` to Cloudflare on the Free plan. Preserve any existing email or verification DNS records. If DNSSEC is already enabled, disable it at Spaceship before changing nameservers. In Spaceship, set the domain's nameservers to the two assigned by Cloudflare. Wait for Cloudflare to mark the zone active. DNSSEC can then be re-enabled with Cloudflare's DS record.
2. Create a Cloudflare API token using the **Edit Cloudflare Workers** template. Scope it to the account and `anatomystudio.org` zone. Include Workers editing rights on the account and Zone > Workers Routes > Write on the domain, so Wrangler can deploy and attach the custom domain.
3. In [GitHub Actions settings](https://github.com/anaba5is/anatomy-studio/settings/secrets/actions), add the repository variable `CLOUDFLARE_ACCOUNT_ID` and repository secret `CLOUDFLARE_API_TOKEN`. Keep the token in GitHub's secrets store.
4. If Cloudflare imported apex A or CNAME records pointing to the registrar's parking page, remove those obsolete records before deployment. Run the [Atlas checks workflow](https://github.com/anaba5is/anatomy-studio/actions/workflows/atlas.yml) on `main`. Wrangler deploys the verified assets and attaches the apex domain as specified in `wrangler.jsonc`. Cloudflare provisions DNS and HTTPS for the custom domain.
5. In Cloudflare DNS, add a proxied `A` record for `www` pointing to `192.0.2.0`. Create a [redirect rule](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/#redirect-between-www-and-root-domain) from `www.anatomystudio.org` to `anatomystudio.org`, preserving the path and query string.

## Verify a release

- Open the apex domain and the fallback. Check both body models, a direct lab or quiz link, and the cross-sectional CT view.
- Confirm that `www` redirects to the apex with its query string intact.
- Confirm successful deployment in both GitHub Actions jobs. A missing Cloudflare account variable skips the Cloudflare job while the fallback continues publishing.
- Confirm that geometry and JavaScript load with the expected cache headers. Stable model URLs revalidate; content-addressed assets can be reused across visits.

Study progress is stored per browser origin. Export progress with **Backup** in the course interface on the old site and use **Restore** on the new domain. Keep the fallback address available for learners who need to export their existing progress.

For Cloudflare setup and troubleshooting, see the [GitHub Actions deployment guide](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/) and the [custom domain guide](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).
