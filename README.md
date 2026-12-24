# Lista del super

App web para la lista del super de la casa. Un sticker NFC en el refri abre el enlace secreto de la familia; cualquiera agrega lo que falta y en el super se usa el modo "Comprando".

- **Frontend:** React + Vite (`src/`)
- **API:** Hono sobre Cloudflare Workers (`worker/`)
- **Base de datos:** Cloudflare D1 / SQLite (`migrations/`)
- **Offline:** Service Worker (`public/sw.js`) + lista y cola de cambios guardadas en el teléfono (`src/store.ts`)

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
