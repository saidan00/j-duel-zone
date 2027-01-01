/* ───── Bản lưu của người chơi ─────
   Một khối JSON trong localStorage, có số phiên bản v. Đổi cấu trúc thì tăng SAVE_VERSION và thêm một hàm vào cuối STEPS, đừng sửa các hàm cũ:
   máy người chơi có thể đang giữ bản rất cũ, sẽ đi lần lượt qua từng bước. Ảnh dán lên bao quá nặng nên vẫn để ô riêng (punchbag.photo). */
export const SAVE_KEY = 'punchbag.save';
export const SAVE_VERSION = 1;

export interface SaveData {
  v: number;
  opts?: Record<string, unknown>;
  binds?: Record<string, string | null>;
  best?: number;
  photoCfg?: Record<string, unknown>;
  [k: string]: unknown; // ô của bản mới hơn mà bản này chưa biết: giữ nguyên
}
/** Đọc một ô rời của các bản trước khi có số phiên bản, không có thì undefined */
export type OldKey = (key: string) => unknown;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

const STEPS: ((d: SaveData, old: OldKey) => SaveData)[] = [
  // 0 → 1: gom các ô rời punchbag.opts, binds, best, photoCfg vào một khối. Ô cũ để nguyên, phòng khi người chơi mở lại bản cũ
  (d, old) => {
    const out: SaveData = { ...d }, opts = old('opts'), binds = old('binds'), best = old('best'), photoCfg = old('photoCfg');
    if (isObj(opts)) {
      const { fin, cut, ...rest } = opts;
      if (!Array.isArray(rest.fins) && (fin || cut !== undefined)) { // bản cũ chỉ có một finisher (fin), cũ hơn nữa chỉ có công tắc cảnh anime (cut): giữ lựa chọn đó ở nút đầu
        const first = fin || (cut === false ? 'none' : 'punch');
        rest.fins = [first, ...['punch', 'kame', 'blaze'].filter(f => f !== first)].slice(0, 3);
      }
      out.opts = rest;
    }
    if (isObj(binds)) out.binds = binds as SaveData['binds'];
    if (typeof best === 'number' && best > 0) out.best = best;
    if (isObj(photoCfg)) out.photoCfg = photoCfg;
    return out;
  },
];

/** Đưa bản lưu lên phiên bản hiện tại. raw không đọc được thì làm lại từ các ô rời. Bản lưu của game mới hơn thì giữ nguyên số phiên bản */
export function upgrade(raw: unknown, old: OldKey): SaveData {
  let d: SaveData = isObj(raw) && typeof raw.v === 'number' && raw.v >= 0 ? { ...raw, v: raw.v } : { v: 0 };
  while (d.v < SAVE_VERSION) { const v = Math.floor(d.v); d = { ...STEPS[v]!(d, old), v: v + 1 } }
  return d;
}
