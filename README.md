# gauthamshajan.github.io

Portfolio site. Plain HTML, CSS and TypeScript, built with Vite. Every push to `main` is built and deployed to GitHub Pages.

In the repository's Settings, Pages, the source must be **GitHub Actions**. With "Deploy from a branch", GitHub also publishes the unbuilt source over the built site, and the 3D scene, scripts and images go missing.

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # writes dist/
```

Needs Node 22.18 or newer. The home page text is in `index.html`, the skills are in `skills/`, and each project has its own page in `projects/`. The resume is `public/Gautham_Shajan_Resume.pdf`. A new page also needs a line in `vite.config.ts` and `public/sitemap.xml`.

The header has two switches, for light mode and for color blocks (`src/look.ts`). To give a section a color block, add `band` and one of `teal`, `peach`, `lilac` or `pink` to its class.

## Changing the 3D scene

`scene/models/brand-logo.glb` is the "Brand Logo" ribbon from Spline. Its shape was read from the Spline file, and its colours were taken from Spline's own front and back renders, because the site does not run Spline's layered materials.

To change it:

1. Put the new `.glb` in `scene/models/` in place of the old one.
2. Run `npm run poster`. It rebuilds the scene and retakes the still picture, the small logo in the header and the link preview image. It needs Chrome; set `CHROME_PATH` if it is not found.

You can add more `.glb` files to the same folder, up to 32 objects in total. Plain and vertex colours carry over. Image textures and Spline's layered materials do not.

## Why it stays fast

- All objects are packed into one buffer and drawn in one call.
- The triangle budget (30,000, in `scene/format.ts`) is for the whole scene. More objects get a little coarser; the scene does not get heavier.
- The canvas never has more than 1.2 million pixels, and drops to fewer if frames run late.
- Nothing is drawn while the scene is still, off screen or in a hidden tab.
- Without a working GPU, or if frames stay too slow, the page shows a still picture. It also stays still for people who ask for reduced motion.

`npm run bench` compares the scene with a copy that has 10 more objects.
