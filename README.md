# Image Cropper

A browser tool for cropping images. Drop, paste or choose a photo, pick a shape, move and turn the photo under the frame, and export.

- **Shape**: the photo's own, or 1:1, 4:5, 5:4, 2:3, 3:2, 9:16, 16:9.
- **Position**: drag or use the arrow keys, scroll or pinch a trackpad to zoom, straighten by up to 45°, turn by 90°.
- **Grid**: 3 × 3, 6 × 6 or 12 × 12 lines over the photo, never in the export.
- **Export**: `.png` or `.jpg`, at full size or with the longest side capped.

Everything stays in the browser, which reopens your last photo, crop and settings. React 19 + Vite, SCSS with BEM. The crop editor comes from [Photo Tile](https://github.com/romellogoodman/photo-tile).

## Quick Start

```bash
npm install
npm run dev
```

## Project Guidelines

See [CLAUDE.md](CLAUDE.md) for the crop model and conventions.
