// Types for things taken from files not yet type checked (engine, stances, finishers). Types only, import with import type
export interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation>; ready?: boolean }
export interface Mesh { vao: WebGLVertexArrayObject; n: number }
export interface Move { rage?: number; twist?: number; pull?: boolean }
export interface Pose { pos: number[]; f: number[]; u: number[] }
export interface Cmd { kind?: string; K: Move; power?: number; speed?: number }
export interface Hand {
  s: number; phase: string; t: number; pose: Pose; from: Pose; cmd?: Cmd | null;
  queue: unknown; smear: unknown; gb?: Pose; gk?: number[]; // gb, gk: while guarding, see bosses/wooden/guard.ts
}
export interface Lamp { at: number[]; c: number[] }
/** The parts where the playing finisher can hook into drawing the target */
export interface DrawHooks {
  rope?: number; sand?: boolean;
  lit?(): number[];
  lamp?(): Lamp | null | undefined;
  sun?(): { from: number[]; c: number[]; air: number[]; k: number; skin?: number } | null | undefined;
  crush?(): { v: Float32Array | number[]; mesh: Mesh } | null | undefined;
  links?(links: Float32Array[], pivot: number[], swivel: number[], gone: boolean | null): void;
}
/** 2D particles of engine/fx.ts */
export interface Dot { k: string; x: number; y: number; r?: number; t: number; life: number; [k: string]: unknown }
