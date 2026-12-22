-- Documento y ciudad de quien paga (facturación) y nombres de quienes lo acompañan (lista de asistentes).
-- El checkout los guarda; Opsroom los lee por /api/reservas (con clave). No van a Telegram, correos ni a la nota del CRM.
-- `attendees` es un JSON [{ name, document? }]: solo los acompañantes, no quien paga. Las órdenes anteriores quedan en NULL.
-- Aplicar ANTES de publicar el código que lo escribe: el INSERT del checkout nombra las columnas.
ALTER TABLE orders ADD COLUMN customer_document_type TEXT;
ALTER TABLE orders ADD COLUMN customer_document TEXT;
ALTER TABLE orders ADD COLUMN customer_city TEXT;
ALTER TABLE orders ADD COLUMN attendees TEXT;
