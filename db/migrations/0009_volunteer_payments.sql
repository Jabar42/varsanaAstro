-- Pago del aporte de manutención del voluntariado (31-dic-2026): la aceptación lleva un enlace de
-- pago y el cupo solo se asegura con el pago del 100 % antes de llegar.
-- Aplicar ANTES de publicar el código que lo escribe (POST /api/volunteer guarda pago_token y aporte).
-- Las postulaciones anteriores quedan en NULL: no tienen enlace de pago.
ALTER TABLE volunteer_applications ADD COLUMN pago_token TEXT;   -- enlace de pago: 32 hex al azar
ALTER TABLE volunteer_applications ADD COLUMN aporte INTEGER;    -- pesos: lo que calculó el formulario
ALTER TABLE volunteer_applications ADD COLUMN pago_estado TEXT;  -- NULL | paid
ALTER TABLE volunteer_applications ADD COLUMN pagado_en TEXT;    -- ISO 8601
CREATE UNIQUE INDEX IF NOT EXISTS idx_volunteer_pago_token ON volunteer_applications(pago_token);

-- Un intento de pago por fila. Solo el webhook autenticado de Bold cambia `status`.
CREATE TABLE IF NOT EXISTS volunteer_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bold_order_id TEXT NOT NULL UNIQUE,     -- voluntariado-<UUID>
  application_id INTEGER NOT NULL,        -- volunteer_applications.id
  amount INTEGER NOT NULL,                -- pesos: el aporte de la postulación al abrir el pago
  currency TEXT NOT NULL DEFAULT 'COP',
  status TEXT NOT NULL DEFAULT 'pending', -- pending | paid | failed
  bold_tx_status TEXT,                    -- approved | declined | review
  sesion_umami TEXT,                      -- token de su visita, para contar el pago en ella
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_volunteer_payments_application ON volunteer_payments(application_id);
