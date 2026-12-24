# Lista del super

App web para la lista del super de la casa. Un sticker NFC en el refri abre el enlace secreto de la familia; cualquiera agrega lo que falta, y en el super se usa la vista **Super**, ordenada por pasillos.

- Sin cuentas ni contraseñas: entra quien tiene el enlace.
- Funciona sin señal y se sincroniza al volver la conexión.
- Sugiere y corrige lo que se escribe ("yogut" → Yogurt) para no repetir productos.
- Aprende el orden de los pasillos de tu super según cómo vas marcando.

## Cómo está hecho

| Parte | Tecnología | Carpeta |
|---|---|---|
| App (lo que se ve) | React + Vite + TypeScript | `src/` |
| API | Hono sobre Cloudflare Workers | `worker/` |
| Base de datos | Cloudflare D1 (SQLite) | `migrations/` |
| Tipos compartidos | TypeScript | `shared/` |
| Sin señal | Service Worker + copia en el teléfono | `public/sw.js`, `src/store.ts` |
| Comandos de ayuda | Node | `scripts/` |

Archivos principales de `src/`:

- `store.ts`: la lista en el teléfono, la cola de cambios y la sincronización.
- `sugerencias.ts`: predicción y corrección de lo que se escribe.
- `categorias.ts`: pasillos, colores, íconos y palabras de cada uno.
- `ordenPasillos.ts`: aprende el orden de los pasillos del super.
- `VistaAgregar.tsx` / `VistaComprando.tsx`: las vistas Casa y Super.

## Probar en el PC

```powershell
npm install
npm run db:migrar:local
npm run crear-familia -- "Casa"
npm run dev
```

Abre el enlace que imprime `crear-familia`. Para probar desde el celular en la misma red Wi-Fi, cambia `localhost` por la IP del PC que muestra `npm run dev`.

## Publicar en Cloudflare (gratis)

1. Crea una cuenta en cloudflare.com e inicia sesión desde la terminal: `npx wrangler login`
2. Crea la base de datos: `npx wrangler d1 create lista-supermercado`
3. Copia el `database_id` que te da en **dos** lugares: `wrangler.jsonc` y `cloudflare.config.ts`.
4. Crea las tablas en la base real: `npm run db:migrar:remoto`
5. Publica la app: `npm run deploy`
6. Crea la familia en la base real: `npm run crear-familia -- "Casa" --remoto`
7. Graba en el sticker NFC (app *NFC Tools* → Escribir → URL) el enlace `https://<tu-app>.workers.dev/f/<token>`.

## Instalar en el teléfono

Abre el enlace y luego:
- **iPhone (Safari):** Compartir → "Agregar a inicio".
- **Android (Chrome):** menú ⋮ → "Instalar app" o "Agregar a pantalla principal".

## El enlace secreto

El código es público, pero **el enlace de cada familia no está en el repositorio**: se crea con `crear-familia` y vive solo en la base de datos de Cloudflare. Sin ese enlace, la app solo responde "Enlace no válido".

- El token tiene 144 bits al azar: no se puede adivinar ni probar por fuerza bruta.
- La app pide a los buscadores que no la indexen (`robots.txt`, `X-Robots-Tag`) y no envía el enlace a otros sitios (`Referrer-Policy: no-referrer`).
- El `database_id` de Cloudflare no es secreto: sin tu sesión de Cloudflare no sirve para nada.

Quien tenga el enlace puede ver y cambiar la lista, así que trátalo como una llave: no lo publiques, y recuerda que cualquiera que acerque su teléfono al NFC del refri lo obtiene. Si se filtra, cámbialo:

```powershell
npm run cambiar-enlace -- "Casa" --remoto
```

El enlace anterior deja de funcionar al instante y la lista se mantiene. Después hay que grabar el nuevo en el NFC y abrirlo en cada teléfono.

## Otros comandos

- `npm run iconos`: vuelve a generar los íconos de la app (`public/icon-*.png`).
- `npm run db:migrar:local` / `npm run db:migrar:remoto`: aplica migraciones nuevas de `migrations/`.
