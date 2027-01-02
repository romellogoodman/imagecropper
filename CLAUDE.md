# Image Cropper

Drop a photo, crop it, export it. The crop editor was copied from Photo Tile
(`CropDialog`, `lib/crop.js`) and extended from squares to any shape.

## Model

- A **crop** (`src/lib/crop.js`) is a center, zoom, quarter turns, angle and
  ratio on the photo. A null ratio means the photo's own shape, which swaps on a
  quarter turn.
- `Stage` draws the crop with CSS and `cropCanvas` (`src/lib/photo.js`) draws it
  with canvas; keep them equal, or the export won't match the screen.
- Exports never scale a photo up. SVGs have no pixels of their own, so they
  export at a fixed size.

## Conventions

- Plain JS, `@/` aliases `src/`. SCSS with BEM names, all in `src/App.scss`
  except the reset.
- The look is copied from Postervg and Photo Tile (tokens, boxed fields, pinned
  footer, ruler scrollbar); each repo owns its copy. Use the tokens.
- Browser storage is a convenience: wrap every access in try/catch and work
  without it. No backend; photos never leave the browser.

## Verify

- `npm run lint` and `npm run build` must pass.
- Look at UI changes in a browser (`npm run dev`, port 8080).
- Pushing to main deploys to imagecropper.romellogoodman.com.
