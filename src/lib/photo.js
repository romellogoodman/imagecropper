import { cropSize, rotationOf } from "@/lib/crop";

// The photo: cutting the crop out of it, and remembering it between visits.

const VECTOR_SIDE = 2400;

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error("This browser can't open that image."));
    img.src = src;
  });
}

function toBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(
              new Error("The image was too big to save. Try a smaller size.")
            ),
      type,
      quality
    );
  });
}

// The exported size in pixels. `longest` caps the long side; null keeps every
// pixel the crop has. Never scales a photo up.
export function outputSize(photo, crop, longest) {
  const { width, height } = cropSize(photo, crop);
  const long = Math.max(width, height);
  const target = photo.isVector
    ? (longest ?? VECTOR_SIDE)
    : Math.min(long, longest ?? long);
  const k = target / long;
  return {
    k,
    width: Math.max(1, Math.round(width * k)),
    height: Math.max(1, Math.round(height * k)),
  };
}

function cropCanvas(photo, crop, { longest, format }) {
  const { k, width, height } = outputSize(photo, crop, longest);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  if (format === "jpeg") {
    // JPEG has no clear parts; make them white, as they would be on paper
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }
  const w = photo.w * k;
  const h = photo.h * k;
  ctx.translate(width / 2, height / 2);
  ctx.rotate((rotationOf(crop) * Math.PI) / 180);
  // Only a destination box, which also rasterizes SVGs sharply
  ctx.drawImage(photo.img, -crop.x * w, -crop.y * h, w, h);
  return canvas;
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function exportCrop(photo, crop, options) {
  const canvas = cropCanvas(photo, crop, options);
  const blob = await toBlob(canvas, `image/${options.format}`, 0.92);
  const name = photo.file.name.replace(/\.[^.]+$/, "");
  const extension = options.format === "jpeg" ? "jpg" : options.format;
  download(blob, `${name}-crop.${extension}`);
}

// IndexedDB holds the photo itself, because localStorage is too small for one
function openStore(mode) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("imagecropper", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("photo");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction("photo", mode);
      transaction.oncomplete = () => db.close();
      resolve(transaction.objectStore("photo"));
    };
  });
}

export async function recallPhoto() {
  try {
    const store = await openStore("readonly");
    return await new Promise((resolve, reject) => {
      const request = store.get("current");
      request.onsuccess = () => resolve(request.result ?? null);
      request.onerror = () => reject(request.error);
    });
  } catch {
    return null;
  }
}

export async function rememberPhoto(file) {
  try {
    const store = await openStore("readwrite");
    if (file) store.put(file, "current");
    else store.delete("current");
  } catch {
    // The photo still works for this visit
  }
}
