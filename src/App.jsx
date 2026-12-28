import { useEffect, useEffectEvent, useRef, useState } from "react";
import Stage from "@/components/Stage";
import { Button, Choice, Section, Slider } from "@/components/controls";
import {
  FULL_CROP,
  MAX_ANGLE,
  MAX_ZOOM,
  clampCrop,
  zoomCrop,
} from "@/lib/crop";
import { exportCrop, outputSize } from "@/lib/photo";
import { usePhoto } from "@/lib/usePhoto";
import { useSetting } from "@/lib/useSetting";
import "./App.scss";

const SHAPES = [
  [null, "Original"],
  [1, "1:1"],
  [4 / 5, "4:5"],
  [5 / 4, "5:4"],
  [2 / 3, "2:3"],
  [3 / 2, "3:2"],
  [9 / 16, "9:16"],
  [16 / 9, "16:9"],
];
const FORMATS = [
  ["png", ".png"],
  ["jpeg", ".jpg"],
];
// Lines over the photo, in cells per side. Multiples of 3 keep the thirds.
const GRIDS = [
  [3, "3 × 3"],
  [6, "6 × 6"],
  [12, "12 × 12"],
];
// The longest side, in pixels
const SIZES = [
  [null, "Full"],
  [2000, "2000"],
  [1080, "1080"],
];

const isOneOf = (options) => (value) => options.some(([v]) => v === value);
const hasFiles = (event) => event.dataTransfer.types.includes("Files");

function App() {
  const [notice, setNotice] = useState(null);
  const { photo, crop, setCrop, choose, remove } = usePhoto(setNotice);
  const [format, setFormat] = useSetting("format", "png", isOneOf(FORMATS));
  const [longest, setLongest] = useSetting("size", null, isOneOf(SIZES));
  const [grid, setGrid] = useSetting("grid", 3, isOneOf(GRIDS));
  const [isDropping, setIsDropping] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const fileInput = useRef(null);

  const change = (patch) =>
    setCrop((c) => clampCrop(photo, { ...c, ...patch }));
  const size = photo && outputSize(photo, crop, longest);

  const onPaste = useEffectEvent((event) => {
    const file = Array.from(event.clipboardData.files).find((f) =>
      f.type.startsWith("image/")
    );
    if (file) choose(file);
  });
  useEffect(() => {
    const listener = (event) => onPaste(event);
    window.addEventListener("paste", listener);
    return () => window.removeEventListener("paste", listener);
  }, []);

  async function save() {
    setIsSaving(true);
    setNotice(null);
    try {
      await exportCrop(photo, crop, { longest, format });
    } catch (error) {
      setNotice(error.message);
    }
    setIsSaving(false);
  }

  return (
    <div
      className="editor"
      onDragOver={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        setIsDropping(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsDropping(false);
        }
      }}
      onDrop={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        setIsDropping(false);
        if (event.dataTransfer.files[0]) choose(event.dataTransfer.files[0]);
      }}
    >
      <aside className="sidebar">
        <div className="sidebar__scroll">
          <h1 className="sidebar__title">Image Cropper</h1>

          <Section label="Photo">
            {photo ? (
              <>
                <p className="photo-name" title={photo.file.name}>
                  {photo.file.name}
                </p>
                <div className="sidebar__actions">
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() => fileInput.current.click()}
                  >
                    Replace
                  </button>
                  <button type="button" className="text-btn" onClick={remove}>
                    Remove
                  </button>
                </div>
              </>
            ) : (
              <Button onClick={() => fileInput.current.click()}>
                Choose a photo
              </Button>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) => {
                if (event.target.files[0]) choose(event.target.files[0]);
                event.target.value = "";
              }}
            />
          </Section>

          {photo && (
            <>
              <Section label="Shape">
                <Choice
                  label="Shape"
                  columns={2}
                  options={SHAPES}
                  value={crop.ratio}
                  onChange={(ratio) => change({ ratio })}
                />
              </Section>

              <Section label="Position">
                <Slider
                  label="Zoom"
                  min={0}
                  max={Math.log2(MAX_ZOOM)}
                  step={0.01}
                  value={Math.log2(crop.zoom)}
                  onChange={(value) =>
                    setCrop((c) => zoomCrop(photo, c, 2 ** value))
                  }
                  format={() => `${crop.zoom.toFixed(1)}×`}
                />
                <Slider
                  label="Angle"
                  min={-MAX_ANGLE}
                  max={MAX_ANGLE}
                  step={0.1}
                  value={crop.angle}
                  onChange={(angle) => change({ angle })}
                  format={(value) => `${value.toFixed(1)}°`}
                />
                <div className="sidebar__pair">
                  <Button
                    onClick={() => change({ turns: (crop.turns + 1) % 4 })}
                  >
                    Turn 90°
                  </Button>
                  <Button
                    onClick={() => change({ ...FULL_CROP, ratio: crop.ratio })}
                  >
                    Reset
                  </Button>
                </div>
                <p className="sidebar__note">
                  Drag the photo to move it. Scroll or pinch to zoom in on a
                  spot. Arrow keys nudge.
                </p>
              </Section>

              <Section label="Grid">
                <Choice
                  label="Grid"
                  options={GRIDS}
                  value={grid}
                  onChange={setGrid}
                />
              </Section>

              <Section label="Longest side" meta="px">
                <Choice
                  label="Longest side in pixels"
                  options={SIZES}
                  value={longest}
                  onChange={setLongest}
                />
              </Section>

              <Section label="Format">
                <Choice
                  label="Format"
                  options={FORMATS}
                  value={format}
                  onChange={setFormat}
                />
              </Section>
            </>
          )}
        </div>

        {photo && (
          <footer className="sidebar__footer">
            <p className="sidebar__note">
              {size.width.toLocaleString("en-US")} ×{" "}
              {size.height.toLocaleString("en-US")} px
            </p>
            <Button primary disabled={isSaving} onClick={save}>
              {isSaving ? "Saving…" : "Export crop"}
            </Button>
          </footer>
        )}
      </aside>

      <main className="editor__main">
        {photo ? (
          <Stage photo={photo} crop={crop} setCrop={setCrop} grid={grid} />
        ) : (
          <button
            type="button"
            className="empty"
            onClick={() => fileInput.current.click()}
          >
            <span className="empty__title">Drop a photo, or click</span>
            <span>It stays in your browser.</span>
          </button>
        )}
        {isDropping && <div className="editor__drop">Drop a photo</div>}
        {notice && (
          <div className="editor__notice" role="alert">
            <span>{notice}</span>
            <button
              type="button"
              className="text-btn"
              onClick={() => setNotice(null)}
            >
              Dismiss
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
