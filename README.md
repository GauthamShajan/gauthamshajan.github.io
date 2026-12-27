# gauthamshajan.github.io

Portfolio site. Plain HTML, CSS and TypeScript, built with Vite. Every push to `main` is built and deployed to GitHub Pages.

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # writes dist/
```

Needs Node 22.18 or newer. The text is all in `index.html`.

## Changing the 3D scene

The two ribbons are stand-ins. To use the real model:

1. In Spline, export the scene as GLB.
2. Delete `scene/models/standin-g.glb` and `standin-s.glb`, and put the export in `scene/models/`.
3. Run `npm run poster`. It rebuilds the scene and retakes the still picture and the link preview image. It needs Chrome; set `CHROME_PATH` if it is not found.

You can add more `.glb` files to the same folder, up to 32 objects in total. Plain and vertex colours carry over. Image textures and Spline's layered materials do not.

## Why it stays fast

- All objects are packed into one buffer and drawn in one call.
- The triangle budget (30,000, in `scene/format.ts`) is for the whole scene. More objects get a little coarser; the scene does not get heavier.
- The canvas never has more than 1.2 million pixels, and drops to fewer if frames run late.
- Nothing is drawn while the scene is still, off screen or in a hidden tab.
- Without a working GPU, or if frames stay too slow, the page shows a still picture. It also stays still for people who ask for reduced motion.

`npm run bench` compares the scene with a copy that has 10 more objects.
