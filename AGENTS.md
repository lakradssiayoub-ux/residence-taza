# Working on Résidence Taza

Read README.md before making changes. This is a French-language real estate website with a static frontend and three optimized WebGL 2 tours.

- Use the current repository and confirm the destination with `git remote -v`. A fork belongs to its own maintainer. Keep pushes and deployment changes in the requested repository.
- Serve `dist/` via HTTP. Keep asset paths relative so the site works at a GitHub Pages subpath.
- Edit the live UI in `dist/index.html`, `dist/style.css` and `dist/app.js`. These three files are maintained by hand.
- Edit the renderer in `src/tour.js` and the models, materials, room paths and lighting in `src/bake.mjs`. Run `npm ci` on Node 24, then `npm run build` after edits. Use `npm run assets` if the original views or finish texture changed. Commit regenerated outputs alongside their sources.
- Keep full-size plans, keyboard and touch navigation, the no-WebGL fallback, on-demand loading and adaptive resolution working.
- Keep the architectural credits and distinguish illustrative furnishings from plan facts. The plans cover 45 apartments plus a separate concierge unit. Only three GH 2 layouts have 3D tours.
- Before publishing, run `npm test`, preview the changed screens at desktop and phone sizes, and check the browser console. Changes to main deploy the contents of `dist/` through GitHub Pages when enabled.
