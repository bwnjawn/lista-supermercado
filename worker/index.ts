import { Hono } from 'hono';
import type { EntradaHistorial, Item, PeticionSync, RespuestaSync } from '../shared/tipos';

interface Env {
  DB: D1Database;
}

interface FilaItem {
  id: string;
  nombre: string;
  cantidad: string;
  categoria: string;
  agregado_por: string;
  creado_en: number;
  actualizado_en: number;
  comprado_en: number | null;
  quitado_en: number | null;
  eliminado: number;
}

const MAX_TEXTO = 80;
const MAX_HISTORIAL = 600;

const app = new Hono<{ Bindings: Env; Variables: { familiaId: string; familiaNombre: string } }>();

// La API tampoco se indexa ni filtra el enlace a otros sitios.
app.use('/api/*', async (c, next) => {
  await next();
  c.header('Referrer-Policy', 'no-referrer');
  c.header('X-Robots-Tag', 'noindex, nofollow');
  c.header('Cache-Control', 'no-store');
});

// Todas las rutas de una familia validan su token secreto.
app.use('/api/f/:token/*', async (c, next) => {
  const familia = await c.env.DB.prepare('SELECT id, nombre FROM familias WHERE token = ?')
    .bind(c.req.param('token'))
    .first<{ id: string; nombre: string }>();
  if (!familia) return c.json({ error: 'Enlace no válido' }, 404);
  c.set('familiaId', familia.id);
  c.set('familiaNombre', familia.nombre);
  await next();
});

// Un solo endpoint: recibe los cambios pendientes del teléfono y devuelve la lista actual.
app.post('/api/f/:token/sync', async (c) => {
  const familiaId = c.get('familiaId');
  const cuerpo = await c.req.json<PeticionSync>().catch(() => null);
  const cambios = Array.isArray(cuerpo?.cambios) ? cuerpo.cambios.slice(0, 500) : [];

  const sentencias = cambios.filter(esItemValido).map((it) =>
    c.env.DB.prepare(
      `INSERT INTO items (id, familia_id, nombre, cantidad, categoria, agregado_por,
                          creado_en, actualizado_en, comprado_en, quitado_en, eliminado)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
       ON CONFLICT (id) DO UPDATE SET
         nombre = excluded.nombre, cantidad = excluded.cantidad,
         categoria = excluded.categoria, actualizado_en = excluded.actualizado_en,
         comprado_en = excluded.comprado_en, quitado_en = excluded.quitado_en,
         eliminado = excluded.eliminado
       WHERE items.familia_id = excluded.familia_id
         AND excluded.actualizado_en >= items.actualizado_en`,
    ).bind(
      it.id,
      familiaId,
      it.nombre.trim().slice(0, MAX_TEXTO),
      it.cantidad.trim().slice(0, MAX_TEXTO),
      it.categoria.slice(0, MAX_TEXTO),
      it.agregadoPor.slice(0, 40),
      it.creadoEn,
      it.actualizadoEn,
      it.compradoEn ?? null,
      it.quitadoEn ?? null,
      it.eliminado ? 1 : 0,
    ),
  );
  // Olvidar un nombre: lo ya quitado de la lista con ese nombre deja de contar.
  // Lo que sigue en la lista no se toca.
  const olvidar = Array.isArray(cuerpo?.olvidar)
    ? cuerpo.olvidar.filter((n): n is string => typeof n === 'string' && n.trim().length > 0).slice(0, 50)
    : [];
  for (const nombre of olvidar) {
    sentencias.push(
      c.env.DB.prepare(
        `UPDATE items SET eliminado = 1, actualizado_en = ?1
         WHERE familia_id = ?2 AND nombre = ?3 AND quitado_en IS NOT NULL AND eliminado = 0`,
      ).bind(Date.now(), familiaId, nombre.slice(0, MAX_TEXTO)),
    );
  }
  if (sentencias.length) await c.env.DB.batch(sentencias);

  const { results } = await c.env.DB.prepare(
    `SELECT * FROM items
     WHERE familia_id = ? AND eliminado = 0 AND quitado_en IS NULL
     ORDER BY creado_en`,
  )
    .bind(familiaId)
    .all<FilaItem>();

  const respuesta: RespuestaSync = {
    familia: c.get('familiaNombre'),
    items: results.map(aItem),
    ahora: Date.now(),
  };

  if (cuerpo?.conHistorial) {
    // Para cada nombre, la categoría más reciente y cuántas veces se ha agregado.
    const { results: historial } = await c.env.DB.prepare(
      `SELECT nombre,
              (SELECT i2.categoria FROM items i2
               WHERE i2.familia_id = i.familia_id AND i2.nombre = i.nombre AND i2.eliminado = 0
               ORDER BY i2.actualizado_en DESC LIMIT 1) AS categoria,
              COUNT(*) AS veces,
              MAX(creado_en) AS ultima
       FROM items i
       WHERE familia_id = ? AND eliminado = 0
       GROUP BY nombre
       ORDER BY veces DESC, ultima DESC
       LIMIT ?`,
    )
      .bind(familiaId, MAX_HISTORIAL)
      .all<EntradaHistorial>();
    respuesta.historial = historial;
  }

  return c.json(respuesta);
});

// Manifest por familia: al instalar la app en el inicio, abre directo en su lista.
app.get('/api/f/:token/manifest.webmanifest', (c) => {
  const manifest = {
    name: `Lista ${c.get('familiaNombre')}`,
    short_name: 'Lista super',
    start_url: `/f/${c.req.param('token')}`,
    scope: '/',
    display: 'standalone',
    // Android (Chrome): si la app ya está abierta, el NFC la reutiliza en vez de abrir otra ventana.
    launch_handler: { client_mode: ['navigate-existing', 'auto'] },
    // Pide que los enlaces de la app se abran en la app instalada (Chrome lo aplica donde lo soporta).
    handle_links: 'preferred',
    background_color: '#f6f7f9',
    theme_color: '#f6f7f9',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
  return c.json(manifest, 200, { 'Content-Type': 'application/manifest+json' });
});

app.all('/api/*', (c) => c.json({ error: 'No encontrado' }, 404));

function esFechaONula(v: unknown): boolean {
  return v === null || v === undefined || Number.isFinite(v);
}

function esItemValido(it: unknown): it is Item {
  const x = it as Item;
  return (
    !!x &&
    typeof x.id === 'string' && x.id.length > 0 && x.id.length <= 64 &&
    typeof x.nombre === 'string' && x.nombre.trim().length > 0 &&
    typeof x.cantidad === 'string' &&
    typeof x.categoria === 'string' &&
    typeof x.agregadoPor === 'string' &&
    Number.isFinite(x.creadoEn) &&
    Number.isFinite(x.actualizadoEn) &&
    esFechaONula(x.compradoEn) &&
    esFechaONula(x.quitadoEn) &&
    typeof x.eliminado === 'boolean'
  );
}

function aItem(f: FilaItem): Item {
  return {
    id: f.id,
    nombre: f.nombre,
    cantidad: f.cantidad,
    categoria: f.categoria,
    agregadoPor: f.agregado_por,
    creadoEn: f.creado_en,
    actualizadoEn: f.actualizado_en,
    compradoEn: f.comprado_en,
    quitadoEn: f.quitado_en,
    eliminado: f.eliminado === 1,
  };
}

export default app;
