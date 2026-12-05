// The site is static files in ./dist, served by Cloudflare directly. This script only
// exists for the nightly rebuild: a cron trigger (wrangler.jsonc) calls the Workers Builds
// deploy hook, so new Google Drive files and calendar events appear without a commit.
//
// DEPLOY_HOOK_URL is a Worker secret: Cloudflare dashboard → Workers & Pages → st-marys-web
// → Settings → Variables and Secrets. Copy it from Settings → Builds → Deploy Hooks.

export default {
  // Requests that match a file never reach this script. Everything else goes back to the
  // asset server so not_found_handling (the 404 page) still applies.
  fetch(request, env) {
    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller, env) {
    if (!env.DEPLOY_HOOK_URL) {
      console.warn('Nightly rebuild skipped: the DEPLOY_HOOK_URL secret is not set.');
      return;
    }
    const res = await fetch(env.DEPLOY_HOOK_URL, { method: 'POST' });
    if (!res.ok) throw new Error(`Deploy hook returned ${res.status}: ${await res.text()}`);
    console.log('Nightly rebuild started.');
  },
};
