// Genera public/icon-192.png y public/icon-512.png (cuadrado azul con un ✓ blanco).
// Sin dependencias: dibuja los píxeles y arma el PNG a mano.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const AZUL = [37, 99, 235];
const BLANCO = [255, 255, 255];

function distSegmento(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function icono(n) {
  const filas = [];
  const grosor = n * 0.075;
  // Puntos del check, en fracción del tamaño.
  const a = [0.28, 0.52], b = [0.43, 0.67], c = [0.73, 0.35];
  for (let y = 0; y < n; y++) {
    const fila = Buffer.alloc(1 + n * 3);
    for (let x = 0; x < n; x++) {
      const px = x + 0.5, py = y + 0.5;
      const d = Math.min(
        distSegmento(px, py, a[0] * n, a[1] * n, b[0] * n, b[1] * n),
        distSegmento(px, py, b[0] * n, b[1] * n, c[0] * n, c[1] * n),
      );
      const mezcla = Math.max(0, Math.min(1, grosor - d + 0.5)); // borde suavizado
      const col = AZUL.map((v, i) => Math.round(v + (BLANCO[i] - v) * mezcla));
      col.forEach((v, i) => (fila[1 + x * 3 + i] = v));
    }
    filas.push(fila);
  }
  return png(n, n, Buffer.concat(filas));
}

function png(w, h, crudo) {
  const tabla = new Int32Array(256).map((_, k) => {
    let c = k;
    for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c;
  });
  const crc = (buf) => {
    let c = -1;
    for (const byte of buf) c = tabla[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ -1) >>> 0;
  };
  const bloque = (tipo, datos) => {
    const largo = Buffer.alloc(4); largo.writeUInt32BE(datos.length);
    const td = Buffer.concat([Buffer.from(tipo), datos]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([largo, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8 bits, RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloque('IHDR', ihdr),
    bloque('IDAT', deflateSync(crudo)),
    bloque('IEND', Buffer.alloc(0)),
  ]);
}

for (const n of [192, 512]) {
  writeFileSync(new URL(`../public/icon-${n}.png`, import.meta.url), icono(n));
}
console.log('Íconos generados en public/');
