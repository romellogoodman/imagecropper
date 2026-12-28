import { useEffect, useRef, useState } from "react";
import { cropSize, panCrop, ratioOf, rotationOf, zoomCrop } from "@/lib/crop";

const MARGIN = 48;
const ARROWS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

// The photo under a fixed frame. Drag, scroll, pinch or use the keyboard.
export default function Stage({ photo, crop, setCrop, grid }) {
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const stage = useRef(null);

  // The biggest frame of this shape that fits the stage
  const ratio = ratioOf(photo, crop);
  const frame = Math.min(room.width, room.height * ratio);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setRoom({
        width: Math.max(80, width - 2 * MARGIN),
        height: Math.max(80, height - 2 * MARGIN),
      });
    });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  // React's own wheel handler can't stop the page from zooming on a pinch
  useEffect(() => {
    const element = stage.current;
    function onWheel(event) {
      event.preventDefault();
      if (!frame) return;
      const box = element.getBoundingClientRect();
      const px = (event.clientX - box.x - box.width / 2) / frame;
      const py = (event.clientY - box.y - box.height / 2) / frame;
      // A trackpad pinch arrives as small ctrl+wheel steps
      const speed = event.ctrlKey ? 0.01 : 0.002;
      const factor = Math.exp(-event.deltaY * speed);
      setCrop((c) => zoomCrop(photo, c, c.zoom * factor, px, py));
    }
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [photo, frame, setCrop]);

  function onKeyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const step = event.shiftKey ? 10 : 1;
    if (ARROWS[event.key]) {
      event.preventDefault();
      const [dx, dy] = ARROWS[event.key];
      setCrop((c) =>
        panCrop(photo, c, (dx * step) / frame, (dy * step) / frame)
      );
    } else if (event.key === "+" || event.key === "=") {
      setCrop((c) => zoomCrop(photo, c, c.zoom * 1.05));
    } else if (event.key === "-") {
      setCrop((c) => zoomCrop(photo, c, c.zoom / 1.05));
    }
  }

  const scale = frame / cropSize(photo, crop).width;
  const x = crop.x * 100;
  const y = crop.y * 100;

  return (
    <div
      ref={stage}
      className={`stage${isDragging ? " stage--dragging" : ""}`}
      tabIndex={0}
      role="group"
      aria-label="Photo. Arrow keys move it, plus and minus zoom."
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        setIsDragging(true);
      }}
      onPointerMove={(event) => {
        if (!isDragging) return;
        const dx = event.movementX / frame;
        const dy = event.movementY / frame;
        setCrop((c) => panCrop(photo, c, dx, dy));
      }}
      onPointerUp={() => setIsDragging(false)}
      onPointerCancel={() => setIsDragging(false)}
    >
      <img
        className="stage__photo"
        src={photo.url}
        alt=""
        draggable={false}
        style={{
          width: photo.w * scale,
          height: photo.h * scale,
          transformOrigin: `${x}% ${y}%`,
          transform: `translate(${-x}%, ${-y}%) rotate(${rotationOf(crop)}deg)`,
        }}
      />
      <div
        className="stage__frame"
        style={{ width: frame, height: frame / ratio, "--grid": grid }}
      />
    </div>
  );
}
