// Pseudo-random numbers by index. Pure code, also runs in a worker: only import from *.bake.ts files (or core/math.ts)
// @ts-nocheck
export const osHash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
