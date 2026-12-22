# Upload Widget

A React upload widget that compresses images in the browser before sending them, with real progress, cancel, retry and download.

<img src="docs/widget.png" alt="Upload widget showing two finished uploads and one in progress" width="360" />

## Features

- Drag and drop with multiple files
- Client-side resize and WebP conversion using only the Canvas API
- Progress per file and for the whole queue
- Cancel and retry
- Copy the remote URL or download the compressed image

## Getting started

You need Node.js 24, pnpm 11 or later, and the [upload-server](https://github.com/vHugo00/upload-server) API running.

```bash
git clone https://github.com/vHugo00/upload-server-web.git
cd upload-server-web
pnpm install
pnpm dev
```

Open http://localhost:5173.

The API address defaults to `http://localhost:3333`. To change it, copy `.env.example` to `.env` and edit `VITE_API_URL`.

## Just want the image compression?

Copy [`src/utils/compress-image.ts`](src/utils/compress-image.ts). It has no dependencies.

```ts
const compressed = await compressImage({
  file,
  maxWidth: 1000,
  maxHeight: 1000,
  quality: 0.8,
});
```

It keeps the aspect ratio, never upscales, and returns the original file when compression would make it larger.

## Where to look

| File | What it shows |
| --- | --- |
| [`src/utils/compress-image.ts`](src/utils/compress-image.ts) | Resizing and converting images with canvas |
| [`src/store/uploads.ts`](src/store/uploads.ts) | Upload queue with Zustand and Immer, cancel, retry and global progress |
| [`src/http/upload-file-to-storage.ts`](src/http/upload-file-to-storage.ts) | Axios upload with progress and `AbortController` |
| [`src/components/ui/button.tsx`](src/components/ui/button.tsx) | Button that can render as a link with Radix Slot |

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Type-check and build for production |
| `pnpm lint` | Run ESLint |

## Good to know

- Firefox saves the downloaded `.webp` and may also open it in a new tab.
- The queue lives in memory, so it is cleared when the page reloads.

## License

[MIT](LICENSE)
