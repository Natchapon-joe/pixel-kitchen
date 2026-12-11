"use client";

import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { preparePhoto, prepareSample, releaseSource, type PixelSource, type Size } from "@/lib/pixel-source";
import { publicAsset } from "@/lib/public-assets";
import { Icon } from "./icon";
import { KitchenStage } from "./kitchen-stage";

type Status = "idle" | "ready" | "processing" | "completed" | "error";
const labels: Record<Status, string> = {
  idle: "Waiting for an image",
  ready: "Ready to chop",
  processing: "Chopping pixels",
  completed: "Mosaic complete",
  error: "Something went wrong",
};
const dimensions = (size: Size) => `${size.width.toLocaleString("en-US")} × ${size.height.toLocaleString("en-US")} px`;
const fileError = (error: unknown) => error instanceof Error ? error.message : "Something went wrong. Please try again.";

export function PixelKitchen() {
  const reduced = useReducedMotion() ?? false;
  const [photo, setPhoto] = useState<PixelSource | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [cancelled, setCancelled] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const startButton = useRef<HTMLButtonElement>(null);
  const loadTask = useRef<AbortController | null>(null);
  const animationTask = useRef<AbortController | null>(null);
  const photoRef = useRef<PixelSource | null>(null);
  const dragDepth = useRef(0);
  const restoreFocus = useRef(false);
  const processing = status === "processing";
  const completed = status === "completed";

  useEffect(() => () => {
    loadTask.current?.abort();
    animationTask.current?.abort();
    releaseSource(photoRef.current);
  }, []);

  useEffect(() => {
    if (restoreFocus.current) startButton.current?.focus({ preventScroll: true });
    restoreFocus.current = false;
  }, [status]);

  function replacePhoto(next: PixelSource) {
    releaseSource(photoRef.current);
    photoRef.current = next;
    setPhoto(next);
  }

  async function selectPhoto(file: File) {
    if (animationTask.current) return;
    loadTask.current?.abort();
    const task = new AbortController();
    loadTask.current = task;
    setError("");
    setCancelled(false);
    setLoading(true);
    try {
      const next = await preparePhoto(file, task.signal);
      if (loadTask.current !== task || task.signal.aborted) {
        releaseSource(next);
        return;
      }
      replacePhoto(next);
      setStatus("ready");
    } catch (err) {
      if (loadTask.current !== task || task.signal.aborted) return;
      setError(fileError(err));
      if (!photoRef.current) setStatus("error");
    } finally {
      if (loadTask.current === task && !task.signal.aborted) {
        loadTask.current = null;
        setLoading(false);
      }
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    if (processing) return;
    const files = event.dataTransfer.files;
    if (files.length > 1) {
      loadTask.current?.abort();
      loadTask.current = null;
      setLoading(false);
      setCancelled(false);
      setError("Drop one image at a time.");
      if (!photoRef.current) setStatus("error");
    } else if (files.length === 1) void selectPhoto(files[0]);
  }

  async function start() {
    if (loadTask.current || animationTask.current) return;
    const task = new AbortController();
    animationTask.current = task;
    setError("");
    setCancelled(false);
    setStatus("processing");
    if (photoRef.current) return;

    try {
      const sample = await prepareSample(task.signal);
      if (animationTask.current === task && !task.signal.aborted) replacePhoto(sample);
    } catch (err) {
      if (animationTask.current !== task || task.signal.aborted) return;
      animationTask.current = null;
      setError(fileError(err));
      setStatus("error");
    }
  }

  const finish = useCallback(() => {
    if (!animationTask.current || animationTask.current.signal.aborted) return;
    animationTask.current = null;
    setStatus("completed");
  }, []);

  function cancel() {
    animationTask.current?.abort();
    animationTask.current = null;
    setCancelled(true);
    restoreFocus.current = true;
    setStatus(photoRef.current ? "ready" : "idle");
  }

  const stageStatus = loading || (processing && !photo) ? "Opening image" : labels[status];

  return (
    <main className="kitchen-main">
      <KitchenStage photo={photo} running={processing} finished={completed} reduced={reduced}
        status={stageStatus} statusKind={status} onFinished={finish} />

      <header className="kitchen-header">
        <h1 className="brand"><img src={publicAsset("/pixel.svg")} alt="" width="36" height="36" /><span>Pixel Kitchen</span></h1>
      </header>

      <div className="kitchen-dock">
        {error && <div className="feedback feedback-error" role="alert"><Icon name="info" />{error}</div>}
        {cancelled && <div className="feedback" role="status"><Icon name="info" />Chopping canceled. You can start again.</div>}
        <section className="workbench" aria-label="Image and playback controls">
          <div className={`upload-zone ${dragging ? "drop-active" : ""}`}
            onDragEnter={(event) => {
              if (processing || !event.dataTransfer.types.includes("Files")) return;
              event.preventDefault();
              dragDepth.current++;
              setDragging(true);
            }}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = processing ? "none" : "copy";
            }}
            onDragLeave={() => {
              dragDepth.current = Math.max(0, dragDepth.current - 1);
              if (!dragDepth.current) setDragging(false);
            }} onDrop={handleDrop}>
            <div className="upload-thumb">
              {photo ? <img src={photo.url} alt="Source image preview" /> : <Icon name="image" />}
            </div>
            <div className="upload-details">
              <div className="upload-title" title={photo?.name}>
                {loading ? "Opening image…" : photo?.name ?? "Choose a mosaic image"}
              </div>
              <div className="upload-meta">{photo ? dimensions(photo) : "Drop a JPEG, PNG, or WebP up to 12 MB"}</div>
              <div className="file-actions">
                <button className="text-button" type="button" onClick={() => input.current?.click()} disabled={processing}>
                  <Icon name="upload" /> {photo ? "Change image" : "Choose file"}
                </button>
                {!photo && <span className="sample-hint">or use the sample</span>}
              </div>
            </div>
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" hidden
              aria-label="Choose a source image" disabled={processing}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void selectPhoto(file);
              }} />
          </div>

          <div className="workbench-action">
            {processing ? (
              <button type="button" className="secondary-button cancel-button" onClick={cancel}><Icon name="close" /> Cancel</button>
            ) : (
              <motion.button ref={startButton} type="button" className="primary-button"
                whileTap={reduced ? undefined : { scale: .98 }} disabled={loading} onClick={() => void start()}>
                <Icon name={completed ? "reset" : "chef"} /> {completed ? "Replay" : "Start chopping"}
              </motion.button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
