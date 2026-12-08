-- Teléfono del comprador (el checkout lo pide a Bold y ahora también lo guarda) y
-- estado `expired`: órdenes pendientes abandonadas cuyos cupos se devolvieron
-- (src/lib/db-d1.ts, PENDING_ORDER_TTL_MINUTES). `status` es TEXT sin CHECK.
ALTER TABLE orders ADD COLUMN customer_phone TEXT;
