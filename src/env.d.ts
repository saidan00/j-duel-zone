// Do tools/vite-game.ts sinh lúc dựng: mã của luồng phụ, và dấu mã nguồn của từng loại đồ dựng sẵn
declare module 'virtual:bake'{
  export const worker:string;
  export const marks:Record<string,string>;
}
