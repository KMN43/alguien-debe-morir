// Escribe un PNG (RGBA) sin dependencias; solo para Node
import { deflateSync, crc32 } from 'node:zlib'; import { writeFileSync } from 'node:fs';
export function png(ruta, w, h, d, k = 1) { const W = w * k, H = h * k, f = Buffer.alloc((W * 4 + 1) * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = (Math.floor(y / k) * w + Math.floor(x / k)) * 4, t = y * (W * 4 + 1) + 1 + x * 4; for (let c = 0; c < 4; c++) f[t + c] = d[s + c]; }
  const b = (t, c) => { const o = Buffer.alloc(12 + c.length); o.writeUInt32BE(c.length); o.write(t, 4, 'latin1'); c.copy(o, 8); o.writeUInt32BE(crc32(o.subarray(4, 8 + c.length)), 8 + c.length); return o; }, i = Buffer.alloc(13); i.writeUInt32BE(W); i.writeUInt32BE(H, 4); i[8] = 8; i[9] = 6;
  writeFileSync(ruta, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), b('IHDR', i), b('IDAT', deflateSync(f)), b('IEND', Buffer.alloc(0))])); }
