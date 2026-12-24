// Cambia el enlace secreto de una familia (por ejemplo, si se compartió por error).
// El enlace anterior deja de funcionar al instante; la lista no se pierde.
// Uso:
//   npm run cambiar-enlace -- "Casa"            (base local)
//   npm run cambiar-enlace -- "Casa" --remoto   (base real en Cloudflare)
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const remoto = args.includes('--remoto');
const nombre = args.find((a) => !a.startsWith('--'));
if (!nombre) {
  console.error('Indica el nombre de la familia: npm run cambiar-enlace -- "Casa"');
  process.exit(1);
}

const token = randomBytes(18).toString('base64url');
const sql = `UPDATE familias SET token = '${token}' WHERE nombre = '${nombre.replace(/'/g, "''")}' RETURNING id;`;

const carpeta = mkdtempSync(join(tmpdir(), 'lista-super-'));
const archivo = join(carpeta, 'enlace.sql');
writeFileSync(archivo, sql);
let salida;
try {
  salida = execFileSync(
    'npx',
    [
      'wrangler', 'd1', 'execute', 'DB', `--file=${archivo}`, '--yes', '--json',
      ...(remoto ? ['--remote'] : ['--local', '--persist-to', '.cloudflare/state']),
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], shell: process.platform === 'win32' },
  );
} finally {
  rmSync(carpeta, { recursive: true, force: true });
}

// RETURNING devuelve una fila por familia cambiada (en local, meta.changes no viene).
const cambios = JSON.parse(salida).reduce((n, r) => n + (r.results?.length ?? 0), 0);
if (cambios === 0) {
  console.error(`No existe una familia llamada "${nombre}". No se cambió nada.`);
  process.exit(1);
}

console.log(`\nEnlace de "${nombre}" cambiado. El anterior ya no funciona.`);
console.log(remoto
  ? `Graba en el NFC: https://<tu-app>.workers.dev/f/${token}`
  : `Para probar en local: http://localhost:5173/f/${token}`);
console.log('En cada teléfono: abre el enlace nuevo y, si la app estaba instalada en el inicio, vuelve a instalarla.');
