// Crea una familia con un token secreto y muestra el enlace para el NFC.
// Uso:
//   npm run crear-familia -- "Casa"            (base local, para probar)
//   npm run crear-familia -- "Casa" --remoto   (base real en Cloudflare)
import { execFileSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const remoto = args.includes('--remoto');
const nombre = args.find((a) => !a.startsWith('--')) ?? 'Casa';

const token = randomBytes(18).toString('base64url');
const sql = `INSERT INTO familias (id, nombre, token, creado_en) VALUES ('${randomUUID()}', '${nombre.replace(/'/g, "''")}', '${token}', ${Date.now()});`;

// El SQL va en un archivo para no pelear con las comillas de la terminal.
const carpeta = mkdtempSync(join(tmpdir(), 'lista-super-'));
const archivo = join(carpeta, 'familia.sql');
writeFileSync(archivo, sql);
try {
  execFileSync(
    'npx',
    [
      'wrangler', 'd1', 'execute', 'DB', `--file=${archivo}`, '--yes',
      // En local, la misma carpeta que usa `npm run dev` (plugin de Cloudflare para Vite).
      ...(remoto ? ['--remote'] : ['--local', '--persist-to', '.cloudflare/state']),
    ],
    { stdio: 'inherit', shell: process.platform === 'win32' },
  );
} finally {
  rmSync(carpeta, { recursive: true, force: true });
}

console.log(`\nFamilia "${nombre}" creada.`);
console.log(remoto
  ? `Graba en el NFC: https://<tu-app>.workers.dev/f/${token}`
  : `Para probar en local: http://localhost:5173/f/${token}`);
