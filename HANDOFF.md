# Continue the website in Codex

For independent development, [fork the repository](https://github.com/slaxamine/residence-taza/fork) into your own GitHub account and open that fork in Codex. If Codex has access to your GitHub account, it can also create or locate the fork for you.

## First prompt for Codex

> Take over development of Résidence Taza as my independent website. The original is https://github.com/slaxamine/residence-taza. Use my own fork or create it under my GitHub account if needed. Confirm that origin points to my fork. Keep all changes and deployments in my account. Leave the original repository and its live website unchanged.
>
> Read README.md and AGENTS.md. Run npm ci on Node 24, run npm test, serve dist over HTTP, and show me a preview. Verify the three 3D tours, the 45-apartment catalogue, the plan viewer and the gallery on phone and desktop layouts. Keep the French content, architectural credits, floor-plan accuracy and optimized graphics. Preserve relative URLs and include regenerated assets with any renderer or model changes.
>
> Set up GitHub Pages on my fork using the included workflow. If my account redirects to a different domain, report that before changing any domain settings. Verify anonymous access to the site and its 3D files, give me the live URL, and summarize which files I can edit. Keep the current branding and contact information until I supply replacements.

## For later changes

> Work in my fork. First inspect the current version. Implement the following change, preview and test it, then push it to my fork and verify the deployment. My change is [describe the change].

## Deployment notes

The GitHub workflow serves the committed files in `dist/`. In a fork, enable Actions and set **Settings → Pages → Source → GitHub Actions**. Select **Actions → Publish GitHub Pages → Run workflow** on `main` to launch it manually. Subsequent pushes to `main` trigger publication. See [GitHub’s publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

The original ChatGPT Sites deployment is separate. The fork has no credentials for it. Update the README demo link in your fork after verifying the new URL. Check the architect details and permissions for the plans and renders before rebranding or reusing the site for a different development.
