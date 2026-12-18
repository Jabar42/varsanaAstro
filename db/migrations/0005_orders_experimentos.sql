-- Experimentos que vio quien compra (src/lib/experimentos.ts) y su sesión en Umami (token x-umami-cache).
-- El checkout los guarda; el webhook de Bold manda «pago-aprobado» a Umami con las variantes, en la visita de esa sesión.
-- Aplicar ANTES de publicar el código que lo escribe: el INSERT del checkout nombra las columnas.
ALTER TABLE orders ADD COLUMN experimentos TEXT;
ALTER TABLE orders ADD COLUMN sesion_umami TEXT;
