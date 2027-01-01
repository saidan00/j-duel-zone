// Số giả ngẫu nhiên theo chỉ số. Mã thuần, chạy được cả ở luồng phụ: chỉ nhập từ tệp *.bake.ts (hoặc core/math.ts)
// @ts-nocheck
export const osHash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
