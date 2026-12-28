// A crop is where the frame sits on the photo: its center (x and y, each 0–1
// across the photo), how far it is zoomed in, how far the photo is turned under
// it (quarter turns, plus an angle in degrees), and the frame's shape as width
// over height. A null ratio is the photo's own shape. Zoom 1 is the biggest
// frame that fits.

export const FULL_CROP = {
  x: 0.5,
  y: 0.5,
  zoom: 1,
  angle: 0,
  turns: 0,
  ratio: null,
};
export const MAX_ZOOM = 10;
export const MAX_ANGLE = 45;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Everything the photo is turned by, in degrees
export const rotationOf = ({ turns, angle }) => turns * 90 + angle;

function turnOf(crop) {
  const radians = (rotationOf(crop) * Math.PI) / 180;
  return [Math.cos(radians), Math.sin(radians)];
}

export function ratioOf({ w, h }, { ratio, turns }) {
  return ratio ?? (turns % 2 ? h / w : w / h);
}

// The frame's width and height, in photo pixels
export function cropSize(photo, crop) {
  const [cos, sin] = turnOf(crop).map(Math.abs);
  const ratio = ratioOf(photo, crop);
  const height =
    Math.min(photo.w / (ratio * cos + sin), photo.h / (ratio * sin + cos)) /
    crop.zoom;
  return { width: height * ratio, height };
}

// Keep the whole frame on the photo
export function clampCrop(photo, crop) {
  const next = {
    ...crop,
    zoom: clamp(crop.zoom, 1, MAX_ZOOM),
    angle: clamp(crop.angle, -MAX_ANGLE, MAX_ANGLE),
  };
  const [cos, sin] = turnOf(next).map(Math.abs);
  const { width, height } = cropSize(photo, next);
  // Rounding can push the reach a hair past the middle
  const reachX = Math.min(0.5, (width * cos + height * sin) / 2 / photo.w);
  const reachY = Math.min(0.5, (width * sin + height * cos) / 2 / photo.h);
  next.x = clamp(crop.x, reachX, 1 - reachX);
  next.y = clamp(crop.y, reachY, 1 - reachY);
  return next;
}

// Slide the photo by a distance measured in widths of the frame
export function panCrop(photo, crop, dx, dy) {
  const { width } = cropSize(photo, crop);
  const [cos, sin] = turnOf(crop);
  return clampCrop(photo, {
    ...crop,
    x: crop.x - ((dx * cos + dy * sin) * width) / photo.w,
    y: crop.y - ((dy * cos - dx * sin) * width) / photo.h,
  });
}

// Zoom, holding still the spot (px, py) widths away from the frame's center
export function zoomCrop(photo, crop, zoom, px = 0, py = 0) {
  const next = clamp(zoom, 1, MAX_ZOOM);
  const shift = 1 - next / crop.zoom;
  return panCrop(photo, { ...crop, zoom: next }, px * shift, py * shift);
}

export function isCrop(value) {
  return (
    ["x", "y", "zoom", "angle"].every((key) => Number.isFinite(value?.[key])) &&
    [0, 1, 2, 3].includes(value.turns) &&
    (value.ratio === null || (Number.isFinite(value.ratio) && value.ratio > 0))
  );
}
