// Kiểu cho những thứ lấy từ tệp chưa kiểm kiểu (engine, stances, finishers). Chỉ có kiểu, nhập bằng import type
export interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation>; ready?: boolean }
export interface Mesh { vao: WebGLVertexArrayObject; n: number }
export interface Move { rage?: number; twist?: number; pull?: boolean }
export interface Pose { pos: number[]; f: number[]; u: number[] }
export interface Cmd { kind?: string; K: Move; power?: number; speed?: number }
export interface Hand {
  s: number; phase: string; t: number; pose: Pose; from: Pose; cmd?: Cmd | null;
  queue: unknown; smear: unknown; gb?: Pose; gk?: number[]; // gb, gk: lúc đỡ, xem bosses/wooden/guard.ts
}
export interface Lamp { at: number[]; c: number[] }
/** Những phần finisher đang diễn được chen vào lúc vẽ mục tiêu */
export interface DrawHooks {
  rope?: number; sand?: boolean;
  lit?(): number[];
  lamp?(): Lamp | null | undefined;
  crush?(): { v: Float32Array | number[]; mesh: Mesh } | null | undefined;
  links?(links: Float32Array[], pivot: number[], swivel: number[], gone: boolean | null): void;
}
/** Hạt 2D của engine/fx.ts */
export interface Dot { k: string; x: number; y: number; r?: number; t: number; life: number; [k: string]: unknown }
