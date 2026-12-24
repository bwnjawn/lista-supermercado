import { bindings, defineConfig } from "cf/config";

// Configuración del Worker para el plugin de Vite y `cf deploy`.
// wrangler.jsonc se mantiene solo para los comandos de base de datos (wrangler d1 ...),
// que leen las migraciones de la carpeta migrations/.
export default defineConfig({
	worker: {
		name: "lista-supermercado",
		compatibilityDate: "2026-12-01",
		entrypoint: "worker/index.ts",
		assets: {
			notFoundHandling: "single-page-application",
			runWorkerFirst: ["/api/*"],
		},
		env: {
			DB: bindings.d1({
				name: "lista-supermercado",
				// Id de la base en Cloudflare (no es secreto). Mismo que en wrangler.jsonc.
				id: "91a7cbdd-32fb-4d5c-9415-564e4e9b380c",
			}),
		},
	},
});
