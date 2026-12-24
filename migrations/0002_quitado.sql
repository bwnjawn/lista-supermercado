-- quitado_en: el ítem salió de la lista (comprado y terminado, o eliminado con el basurero).
-- No se borra: sirve de historial para las sugerencias al escribir.
-- (eliminado = 1 queda solo para errores borrados desde "Editar", que no cuentan como historial.)
ALTER TABLE items ADD COLUMN quitado_en INTEGER;

-- Lo comprado antes de este cambio pasa directo al historial.
UPDATE items SET quitado_en = comprado_en WHERE comprado_en IS NOT NULL;

CREATE INDEX items_historial ON items (familia_id, eliminado, nombre);
