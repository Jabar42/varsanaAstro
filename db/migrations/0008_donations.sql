-- Aportes voluntarios («Invítanos un té», /donar → POST /api/aportes).
-- Un aporte no reserva cupos ni tiene fecha: por eso no vive en `orders`.
-- Solo el webhook autenticado de Bold cambia `status`.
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
