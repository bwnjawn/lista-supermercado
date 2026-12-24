-- Familias: cada una tiene un token secreto que va en el enlace del NFC.
CREATE TABLE familias (
  id         TEXT PRIMARY KEY,
  nombre     TEXT NOT NULL,
  token      TEXT NOT NULL UNIQUE,
  creado_en  INTEGER NOT NULL
);

-- Ítems de la lista. El id lo genera el teléfono, así se puede agregar sin señal.
-- comprado_en NULL = pendiente. eliminado = 1 = borrado (se guarda para sincronizar).
-- actualizado_en decide qué cambio gana si dos teléfonos tocan el mismo ítem.
CREATE TABLE items (
  id              TEXT PRIMARY KEY,
  familia_id      TEXT NOT NULL REFERENCES familias(id),
  nombre          TEXT NOT NULL,
  cantidad        TEXT NOT NULL DEFAULT '',
  categoria       TEXT NOT NULL,
  agregado_por    TEXT NOT NULL DEFAULT '',
  creado_en       INTEGER NOT NULL,
  actualizado_en  INTEGER NOT NULL,
  comprado_en     INTEGER,
  eliminado       INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX items_familia ON items (familia_id, actualizado_en);
