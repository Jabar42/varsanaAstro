/**
 * Suspensión temporal del sitio.
 *
 * Con SITIO_SUSPENDIDO en true, toda página responde 503 con un aviso neutro.
 * Siguen vivos: /api/* (aviso de pagos de Bold, consulta de órdenes, lectura de
 * reservas desde Opsroom71), /.well-known/* (el catálogo de APIs), /pago/exito
 * (quien ya estaba pagando ve su resultado) y los archivos estáticos.
 *
 * Para reactivar: poner false, commit y push a main.
 */
export const SITIO_SUSPENDIDO = false;

const SIGUE_VIVO = /^(?:\/api\/|\/_|\/\.well-known\/|(?:\/en)?\/(?:pago\/exito|donar\/gracias)\/?$)/;

export function estaSuspendida(pathname: string): boolean {
  if (!SITIO_SUSPENDIDO) return false;
  if (SIGUE_VIVO.test(pathname)) return false;
  return !/\.[a-z0-9]+$/i.test(pathname);
}

const PAGINA = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Sitio suspendido temporalmente · Varsana</title>
<link rel="icon" type="image/svg+xml" href="/logo/favicon.svg">
<style>
  html, body { height: 100%; margin: 0; }
  body {
    display: grid; place-items: center; padding: 24px; box-sizing: border-box;
    background: #faf7f2; color: #2b2330;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
    line-height: 1.55; text-align: center;
  }
  main { max-width: 34rem; }
  h1 { color: #52185b; font-size: clamp(1.5rem, 5vw, 2.1rem); line-height: 1.2; margin: 0 0 0.75rem; }
  p { margin: 0 0 0.75rem; font-size: 1.05rem; }
  hr { border: 0; border-top: 1px solid #d9cfdc; margin: 1.75rem auto; width: 4rem; }
  .en { color: #5c5262; }
  .en h2 { color: #52185b; font-size: 1.15rem; margin: 0 0 0.5rem; }
  .en p { font-size: 0.98rem; }
</style>
</head>
<body>
<main>
  <h1>Sitio suspendido temporalmente</h1>
  <p>Por ahora no es posible ver el contenido ni hacer reservas en línea.</p>
  <p>Si ya tienes una reserva o un pago en curso, comunícate directamente con Varsana.</p>
  <hr>
  <div class="en" lang="en">
    <h2>Site temporarily suspended</h2>
    <p>The content and online bookings are not available for now.</p>
    <p>If you already have a booking or a payment in progress, please contact Varsana directly.</p>
  </div>
</main>
</body>
</html>
`;

export function respuestaDeSuspension(): Response {
  return new Response(PAGINA, {
    status: 503,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'retry-after': '86400',
      'x-robots-tag': 'noindex',
    },
  });
}
