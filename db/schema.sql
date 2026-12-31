-- Tabla de inventario (stock)
CREATE TABLE IF NOT EXISTS inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content_type TEXT NOT NULL,
  content_id TEXT NOT NULL,
  event_date TEXT NOT NULL,
  stock_max INTEGER NOT NULL,
  stock_reserved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(content_type, content_id, event_date)
);

-- Tabla de órdenes
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bold_order_id TEXT NOT NULL UNIQUE,
  content_type TEXT NOT NULL,
  content_id TEXT NOT NULL,
  event_date TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,       -- con indicativo, p. ej. +57 3001234567 (migración 0003)
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'COP',
  status TEXT NOT NULL DEFAULT 'pending', -- pending | paid | failed | expired (abandonada, cupos devueltos)
  quantity INTEGER NOT NULL DEFAULT 1,
  ticket_details TEXT,       -- JSON string con [{label, amount, quantity}]
  origen TEXT,               -- de dónde llegó la persona, según el navegador (migración 0004)
  experimentos TEXT,         -- «id~variante.…» de los experimentos que vio (migración 0005)
  sesion_umami TEXT,         -- token x-umami-cache de su visita (migración 0005)
  customer_document_type TEXT, -- CC | CE | TI | PA | NIT (migración 0006)
  customer_document TEXT,    -- número, sin puntos ni espacios (migración 0006)
  customer_city TEXT,        -- ciudad de quien paga, para facturación (migración 0006)
  attendees TEXT,            -- JSON [{name, document?}] de los acompañantes (migración 0006)
  terms_accepted_at TEXT,    -- cuándo marcó la casilla de políticas, ISO 8601 (migración 0007)
  terms_version TEXT,        -- versión de las políticas que aceptó (migración 0007)
  bold_tx_status TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_inventory_lookup ON inventory(content_type, content_id, event_date);
CREATE INDEX IF NOT EXISTS idx_orders_bold_id ON orders(bold_order_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(customer_email);

-- Tabla de contactos (formulario /contacto → POST /api/contact)
CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  email TEXT NOT NULL,
  mensaje TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_contacts_created ON contacts(created_at);

-- Postulaciones al voluntariado (/voluntariado/postular → /api/volunteer).
-- Columnas para filtrar; la postulación completa normalizada va en `datos` (JSON),
-- así una pregunta nueva del formulario no exige migrar la tabla.
CREATE TABLE IF NOT EXISTS volunteer_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  email TEXT NOT NULL,
  telefono TEXT,
  pais TEXT,
  edad INTEGER,
  llegada TEXT NOT NULL,
  salida TEXT NOT NULL,
  noches INTEGER NOT NULL,
  flexibilidad TEXT,
  areas TEXT,
  datos TEXT NOT NULL,
  locale TEXT,
  pago_token TEXT,           -- enlace de pago del aporte: 32 hex al azar (migración 0009)
  aporte INTEGER,            -- pesos: lo que calculó el formulario (migración 0009)
  pago_estado TEXT,          -- NULL | paid | replaced: la persona envió después otra postulación (migración 0009)
  pagado_en TEXT,            -- ISO 8601 (migración 0009)
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_volunteer_created ON volunteer_applications(created_at);
CREATE INDEX IF NOT EXISTS idx_volunteer_llegada ON volunteer_applications(llegada);

-- Pagos del aporte de manutención del voluntariado (/pago/voluntariado → /api/voluntariado-pago). Migración 0009.
-- Un intento de pago por fila; la postulación guarda si ya quedó pagada. Solo el webhook de Bold cambia `status`.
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

-- Aportes voluntarios («Invítanos un té», /donar → /api/aportes). Migración 0008.
-- Un aporte no reserva cupos ni tiene fecha: por eso no vive en `orders`.
CREATE TABLE IF NOT EXISTS donations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bold_order_id TEXT NOT NULL UNIQUE,   -- aporte-<UUID>
  amount INTEGER NOT NULL,              -- pesos, lo que eligió la persona
  currency TEXT NOT NULL DEFAULT 'COP',
  status TEXT NOT NULL DEFAULT 'pending', -- pending | paid | failed
  bold_tx_status TEXT,                  -- approved | declined | review
  donor_name TEXT NOT NULL,
  donor_email TEXT NOT NULL,
  locale TEXT,                          -- es | en: idioma del agradecimiento
  origen TEXT,                          -- de dónde llegó la persona, según el navegador
  sesion_umami TEXT,                    -- token de su visita, para contar el aporte en ella
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_donations_status ON donations(status);
CREATE INDEX IF NOT EXISTS idx_donations_created ON donations(created_at);

-- Va de último a propósito: en una base creada antes de la migración 0009 la columna `pago_token` no existe
-- hasta aplicarla, y esta sentencia falla. Al final, ese fallo no corta ninguna otra sentencia del archivo.
CREATE UNIQUE INDEX IF NOT EXISTS idx_volunteer_pago_token ON volunteer_applications(pago_token);
