-- De dónde llegó quien compra (public/analitica.js: campaña utm_* o sitio que enlazó, página de entrada y fecha).
-- El checkout lo guarda y el webhook de Bold lo agrega a la nota de la venta en Opsroom («Llegó desde: …»).
-- Aplicar ANTES de publicar el código que lo escribe: el INSERT del checkout nombra la columna.
ALTER TABLE orders ADD COLUMN origen TEXT;
