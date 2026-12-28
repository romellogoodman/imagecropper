import { useEffect, useRef, useState } from "react";
import { FULL_CROP, clampCrop, isCrop } from "@/lib/crop";
import { loadImage, recallPhoto, rememberPhoto } from "@/lib/photo";
import { useSetting } from "@/lib/useSetting";

// The current photo and its crop
export function usePhoto(onError) {
  const [photo, setPhoto] = useState(null);
  const [crop, setCrop] = useSetting("crop", FULL_CROP, isCrop);
  const latest = useRef(0);

  async function open(file, startCrop) {
    const turn = ++latest.current;
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      if (turn !== latest.current) {
        URL.revokeObjectURL(url);
        return false;
      }
      const next = {
        file,
        img,
        url,
        w: img.naturalWidth || 1,
        h: img.naturalHeight || 1,
        isVector: file.type === "image/svg+xml",
      };
      setPhoto(next);
      setCrop(clampCrop(next, startCrop));
      onError(null);
      return true;
    } catch {
      URL.revokeObjectURL(url);
      onError(
        `${file.name} couldn't be opened. Try a JPG or PNG; most browsers can't read HEIC.`
      );
      return false;
    }
  }

  useEffect(() => {
    recallPhoto().then((file) => {
      if (file && latest.current === 0) open(file, crop);
    });
    // Only on the first load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!photo) return;
    return () => URL.revokeObjectURL(photo.url);
  }, [photo]);

  return {
    photo,
    crop,
    setCrop,
    // A new photo keeps the shape you were cropping to
    choose: async (file) => {
      if (await open(file, { ...FULL_CROP, ratio: crop.ratio })) {
        rememberPhoto(file);
      }
    },
    remove: () => {
      latest.current++;
      setPhoto(null);
      rememberPhoto(null);
    },
  };
}
