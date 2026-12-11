"use client";

import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { preparePhoto, prepareSample, releaseSource, type PixelSource, type Size } from "@/lib/pixel-source";
import { Icon } from "./icon";
import { KitchenStage } from "./kitchen-stage";

type Status = "idle" | "ready" | "processing" | "completed" | "error";
const labels: Record<Status, string> = {
  idle: "รอวัตถุดิบ",
  ready: "พร้อมลงเขียง",
  processing: "กำลังสับพิกเซล",
  completed: "สับเสร็จแล้ว",
  error: "มีบางอย่างติดขัด",
};
const dimensions = (size: Size) => `${size.width.toLocaleString("en-US")} × ${size.height.toLocaleString("en-US")} px`;
const fileError = (error: unknown) => error instanceof Error ? error.message : "เกิดปัญหา กรุณาลองอีกครั้ง";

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
  const kitchen = useRef<HTMLDivElement>(null);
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
      setError("วางภาพทีละหนึ่งไฟล์");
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
    if (kitchen.current) {
      const bounds = kitchen.current.getBoundingClientRect();
      if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
        kitchen.current.scrollIntoView({ block: "start", behavior: reduced ? "instant" : "smooth" });
      }
    }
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

  const stageStatus = loading || (processing && !photo) ? "กำลังเปิดภาพ" : labels[status];

  return (
    <>
      <header className="site-header">
        <div className="shell header-inner">
          <div className="brand"><img src="/pixel.svg" alt="" width="36" height="36" /><span>Pixel Kitchen</span></div>
        </div>
      </header>

      <main className="shell kitchen-main">
        <div className="hero">
          <h1>สับเต้าหู้<span>ให้เป็นภาพ</span></h1>
          <p className="hero-description">เริ่มจากก้อนเดียว แล้วดูภาพค่อย ๆ ชัดขึ้นทีละชิ้นบนเขียง</p>
        </div>

        <div ref={kitchen} className="stage-anchor">
          <KitchenStage photo={photo} running={processing} finished={completed} reduced={reduced}
            status={stageStatus} statusKind={status} onFinished={finish} />
        </div>

        <section className="workbench" aria-label="เลือกภาพและเล่นอนิเมชัน">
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
              {photo ? <img src={photo.url} alt="ภาพที่ใช้เป็นต้นแบบ" /> : <Icon name="image" />}
            </div>
            <div className="upload-details">
              <div className="upload-title" title={photo?.name}>
                {loading ? "กำลังเปิดภาพ…" : photo?.name ?? "เลือกภาพสำหรับโมเสก"}
              </div>
              <div className="upload-meta">{photo ? dimensions(photo) : "ลาก JPEG, PNG หรือ WebP มาวาง · สูงสุด 12 MB"}</div>
              <div className="file-actions">
                <button className="text-button" type="button" onClick={() => input.current?.click()} disabled={processing}>
                  <Icon name="upload" /> {photo ? "เปลี่ยนภาพ" : "เลือกไฟล์"}
                </button>
                {!photo && <span className="sample-hint">หรือเริ่มด้วยภาพตัวอย่าง</span>}
              </div>
            </div>
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" hidden
              aria-label="เลือกภาพต้นฉบับ" disabled={processing}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) void selectPhoto(file);
              }} />
          </div>

          <div className="workbench-action">
            {processing ? (
              <button type="button" className="secondary-button cancel-button" onClick={cancel}><Icon name="close" /> ยกเลิก</button>
            ) : (
              <motion.button ref={startButton} type="button" className="primary-button"
                whileTap={reduced ? undefined : { scale: .98 }} disabled={loading} onClick={() => void start()}>
                <Icon name={completed ? "reset" : "chef"} /> {completed ? "เล่นอีกครั้ง" : "เริ่มสับพิกเซล"}
              </motion.button>
            )}
          </div>
        </section>

        {error && <div className="feedback feedback-error" role="alert"><Icon name="info" />{error}</div>}
        {cancelled && <div className="feedback" role="status"><Icon name="info" />ยกเลิกแล้ว พร้อมเริ่มใหม่</div>}
      </main>
    </>
  );
}
