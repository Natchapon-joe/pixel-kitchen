# Pixel Kitchen

Pixel Kitchen is a full-screen 3D kitchen where each chop turns a block of tofu into a sharper pixel mosaic. It uses Next.js, TypeScript, Tailwind CSS, Motion, Three.js, and Canvas for image sampling.

## Run locally

Requires Node.js 20.9 or later and pnpm 12.11.2.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [Pixel Kitchen](http://localhost:3000) and select **Start chopping** to use the sample, or choose your own image. Each chop splits the longer side of the tiles to reveal more detail. The finished mosaic keeps the source image's proportions and stays on the cutting board. Select **Replay** to watch it again.

## Image support

Pixel Kitchen accepts JPEG, PNG, and WebP images up to 12 MB, 16 megapixels, and 8,192 pixels per side. The mosaic supports up to 16,384 tiles. Images within that limit use one tile per source pixel. Larger images are sampled to a grid that preserves their proportions. Browsers without WebGL 2 can use the 2D Canvas fallback.

## Deploy to GitHub Pages

In the repository's **Settings → Pages → Build and deployment**, choose **GitHub Actions** as the publishing source before the first deployment. Then push to `main` or run **Deploy to GitHub Pages** from the Actions tab. The workflow exports the site to `out/` for the default project URL, with the repository name as the base path.

If deployment reports a Pages 404, check that the publishing source is set to **GitHub Actions**. Once it is enabled, run **Deploy to GitHub Pages** again.

To build the same static export locally for the `/pixel-kitchen/` project path, run:

```sh
PIXEL_KITCHEN_STATIC_EXPORT=true NEXT_PUBLIC_BASE_PATH=/pixel-kitchen pnpm build
```

## Checks

```sh
pnpm typecheck
pnpm build
```
