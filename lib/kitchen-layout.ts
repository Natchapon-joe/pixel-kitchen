export type Rect = { x: number; y: number; w: number; h: number };

export type KitchenLayout = {
  width: number;
  height: number;
  board: Rect;
  workArea: Rect;
  wall: number;
};

export const desktop: KitchenLayout = {
  width: 1160, height: 418, wall: 145,
  board: { x: 282, y: 122, w: 596, h: 250 },
  workArea: { x: 345, y: 150, w: 470, h: 184 },
};

export const mobile: KitchenLayout = {
  width: 420, height: 384, wall: 96,
  board: { x: 21, y: 112, w: 378, h: 228 },
  workArea: { x: 49, y: 144, w: 310, h: 153 },
};

export function fitInside(frame: Rect, width: number, height: number): Rect {
  const scale = Math.min(frame.w / width, frame.h / height);
  const w = width * scale;
  const h = height * scale;
  return { x: frame.x + (frame.w - w) / 2, y: frame.y + (frame.h - h) / 2, w, h };
}
