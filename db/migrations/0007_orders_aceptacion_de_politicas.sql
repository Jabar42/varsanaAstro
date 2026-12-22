-- Constancia de que quien reservó marcó la casilla de políticas (pagos y reservas, términos, privacidad):
-- cuándo la marcó y qué versión de los documentos estaba publicada (LEGAL_VERSION de src/lib/legal-documents.ts).
-- Las órdenes anteriores a la casilla quedan en NULL. Aplicar ANTES de publicar el código que lo escribe.
ALTER TABLE orders ADD COLUMN terms_accepted_at TEXT;
ALTER TABLE orders ADD COLUMN terms_version TEXT;
