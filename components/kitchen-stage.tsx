"use client";

import { useEffect, useRef, useState } from "react";
import { createKitchenScene } from "@/lib/kitchen-animation";
import { createKitchen3D, type Kitchen3D } from "@/lib/kitchen-3d";
import type { PixelSource } from "@/lib/pixel-source";
import { KitchenArt } from "./kitchen-art";

function formatPixelCount(value: number) {
  return `${value.toLocaleString("en-US")} ${value === 1 ? "pixel" : "pixels"}`;
}

type StageProps = {
  photo: PixelSource | null;
  running: boolean;
  finished: boolean;
  reduced: boolean;
  status: string;
  statusKind: string;
  onFinished: () => void;
};

export function KitchenStage({ photo, running, finished, reduced, status, statusKind, onFinished }: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const webglCanvas = useRef<HTMLCanvasElement>(null);
  const webgl = useRef<Kitchen3D | null>(null);
  const count = useRef<HTMLSpanElement>(null);
  const [renderer, setRenderer] = useState<"loading" | "3d" | "2d">("loading");
  const finishedCallback = useRef(onFinished);
  const is3D = renderer === "3d";
  const useFallback = renderer === "2d";

  useEffect(() => {
    finishedCallback.current = onFinished;
  }, [onFinished]);

  useEffect(() => {
    const target = webglCanvas.current;
    if (!target) return;
    const updateCount = (value: number) => {
      if (count.current) count.current.textContent = formatPixelCount(value);
    };
    const dispose = () => {
      webgl.current?.dispose();
      webgl.current = null;
    };
    const fallback = () => {
      dispose();
      setRenderer("2d");
    };
    target.addEventListener("webglcontextlost", fallback);
    try {
      webgl.current = createKitchen3D(target, () => finishedCallback.current(), updateCount);
      setRenderer("3d");
    } catch (error: unknown) {
      console.warn("Pixel Kitchen could not start the 3D renderer", error);
      fallback();
    }
    return () => {
      target.removeEventListener("webglcontextlost", fallback);
      dispose();
    };
  }, []);

  useEffect(() => {
    if (is3D) webgl.current?.configure(photo, running, reduced, finished);
  }, [is3D, photo, running, reduced, finished]);

  useEffect(() => {
    if (!canvas.current || !useFallback) return;
    const controller = createKitchenScene(canvas.current, photo, running, reduced, finished,
      () => finishedCallback.current(), (value) => {
        if (count.current) count.current.textContent = formatPixelCount(value);
      });
    return () => controller.dispose();
  }, [photo, running, finished, reduced, useFallback]);

  return (
    <section className="kitchen-scene" aria-label="Pixel Kitchen chopping scene" data-state={statusKind} data-renderer={renderer}>
      <canvas className="scene-3d" ref={webglCanvas} aria-hidden="true" />
      {renderer === "loading" && <p className="scene-loading" role="status">Loading the 3D kitchen</p>}
      {useFallback && <div className="scene-flat">
        <KitchenArt />
        <KitchenArt compact />
        <canvas className="scene-canvas" ref={canvas} aria-hidden="true" />
      </div>}
      {renderer !== "loading" && <div className="scene-hud">
        <div className="scene-status" role="status">
          <span className="state-dot" />{status}
          {useFallback && <span className="scene-fallback">2D fallback</span>}
        </div>
        <span className="board-caption" ref={count}>{formatPixelCount(1)}</span>
      </div>}
    </section>
  );
}
