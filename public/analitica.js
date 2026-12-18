// Analítica del sitio (Umami): lo que el contador clásico no ve solo.
//
// 1. Campañas. Umami recibe la dirección con sus parámetros, pero solo los de campaña (utm_*): así se sabe qué
//    publicación o anuncio trajo a la persona, y nada más sale del navegador (ni la orden de Bold de /pago/exito, ni
//    identificadores de clic). Lo mismo con la página de origen (referrer): solo su dirección, sin parámetros.
// 2. Contactos y tarjetas. Abrir una tarjeta con data-tarjeta cuenta como «abrir-<tipo>». Un clic en WhatsApp, teléfono, correo, un enlace a otro sitio o el cambio de idioma se cuenta como
//    evento, con la página y la zona (encabezado, pie o contenido) donde estaba el enlace.
// 3. Chat. Abrir el chat del sitio cuenta una vez por pestaña (el lanzador lleva data-chat-toggle).
// 4. Página no encontrada. La 404 lleva data-pagina-no-encontrada: se cuenta con la dirección que falló.
// 5. Origen del lead: `varsanaAnalitica.origen()` lo dan los formularios y el pago; el servidor lo agrega a la nota.
// 6. Experimentos (src/lib/experimentos.ts): una exposición por sesión y experimento visto, y la variante en la primera
//    conversión de cada tipo de la sesión. `varsanaAnalitica.experimentos()` lo manda el pago.
// 7. Grabaciones de sesión (Umami): el 30 % de las sesiones, sin lo que se escribe en formularios.
// 8. Navegadores automatizados (navigator.webdriver: bots que ejecutan JavaScript) no se cuentan.
//
// Va en un archivo propio (no inline) para que el navegador lo guarde en caché. Con ClientRouter el documento no se
// recarga entre páginas: el escucha de clics se registra una sola vez y la 404 se revisa en cada astro:page-load.
(() => {
  if (window.varsanaAnalitica) return;

  const CAMPANA = /^utm_/i;
  function limpiar(direccion, conCampana) {
    if (!direccion) return direccion;
    try {
      const url = new URL(direccion, location.href);
      const quedan = conCampana ? [...url.searchParams].filter(([k]) => CAMPANA.test(k)) : [];
      url.search = new URLSearchParams(quedan).toString();
      url.hash = '';
      return url.toString();
    } catch { return direccion; }
  }

  const automatizado = navigator.webdriver === true;
  const PRODUCCION = new Set(['varsana.com', 'www.varsana.com', 'varsana-co.iaforchange.workers.dev']);

  // 6. Experimentos vistos: { id: { v, en } } 90 días en este navegador; en la sesión, cuáles ya se contaron.
  const EXP = 'varsana:experimentos', CONVERSIONES = 'varsana:conversiones';
  const leer = (almacen, clave, vacio) => { try { return JSON.parse(almacen.getItem(clave) || 'null') ?? vacio; } catch { return vacio; } };
  const guardar = (almacen, clave, valor) => { try { almacen.setItem(clave, JSON.stringify(valor)); } catch { /* sin almacenamiento */ } };
  function vistos() {
    const limite = Date.now() - 90 * 86_400_000;
    return Object.fromEntries(Object.entries(leer(localStorage, EXP, {})).filter(([, x]) => x && x.v && x.en > limite));
  }
  /** «id~variante.id~variante» de los experimentos que vio esta persona: lo manda el pago. */
  const experimentos = () => Object.entries(vistos()).map(([id, x]) => `${id}~${x.v}`).join('.');
  function conVariantes(payload) {
    const m = vistos();
    if (!Object.keys(m).length) return;
    const ya = leer(sessionStorage, CONVERSIONES, []);
    if (ya.includes(payload.name)) return;   // una conversión de cada tipo por sesión lleva la variante
    guardar(sessionStorage, CONVERSIONES, [...ya, payload.name]);
    payload.data = { ...(payload.data || {}), ...Object.fromEntries(Object.entries(m).map(([id, x]) => [`exp_${id}`, x.v])) };
  }

  // Umami la llama antes de cada envío (data-before-send): devolver el payload lo envía, null lo descarta.
  window.varsanaAntesDeEnviar = (tipo, payload) => {
    if (automatizado) return null;
    if (payload && typeof payload === 'object') {
      payload.url = limpiar(payload.url, true);
      payload.referrer = limpiar(payload.referrer, false);
      if (tipo === 'event' && typeof payload.name === 'string' && payload.name !== 'experimento') conVariantes(payload);
    }
    return payload;
  };

  // Un evento, aunque el contador todavía no haya cargado (va con defer): espera al load y lo envía entonces.
  const pendientes = [];
  function contar(nombre, datos) {
    if (window.umami) { window.umami.track(nombre, datos); return; }
    pendientes.push([nombre, datos]);
  }
  window.addEventListener('load', () => {
    if (!window.umami) return;   // bloqueado por el navegador: se pierden, no se reintenta
    for (const [n, d] of pendientes.splice(0)) window.umami.track(n, d);
  });

  const zona = (el) => (el.closest('header') ? 'encabezado' : el.closest('footer') ? 'pie' : 'contenido');
  const PROPIOS = new Set(['varsana.com', 'www.varsana.com', 'varsana-co.iaforchange.workers.dev', location.hostname]);

  document.addEventListener('click', (e) => {
    const destino = e.target instanceof Element ? e.target : null;
    if (!destino) return;

    if (destino.closest('[data-chat-toggle]')) {
      try {
        if (sessionStorage.getItem('varsana:chat-contado')) return;
        sessionStorage.setItem('varsana:chat-contado', '1');
      } catch { /* sin sessionStorage se cuenta igual */ }
      contar('chat-abierto', { pagina: location.pathname });
      return;
    }

    // Abrir una tarjeta (evento, …): `abrir-<tipo>` con su id. Es la meta de experimentos como «precio-pareja».
    const tarjeta = destino.closest('[data-tarjeta]');
    if (tarjeta) return contar(`abrir-${tarjeta.getAttribute('data-tarjeta')}`, { id: tarjeta.getAttribute('data-tarjeta-id') || '', pagina: location.pathname });

    const a = destino.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    const base = { pagina: location.pathname, zona: zona(a) };
    if (/^tel:/i.test(href)) return contar('telefono', base);
    if (/^mailto:/i.test(href)) return contar('correo', base);
    let url;
    try { url = new URL(href, location.href); } catch { return; }
    if (!/^https?:$/.test(url.protocol)) return;
    if (/(^|\.)wa\.me$|(^|\.)whatsapp\.com$/i.test(url.hostname)) return contar('whatsapp', base);
    if (!PROPIOS.has(url.hostname)) return contar('salida', { ...base, destino: url.hostname });
    if (a.hasAttribute('hreflang')) return contar('idioma', { ...base, a: a.getAttribute('hreflang') });
  }, { capture: true });

  document.addEventListener('astro:page-load', () => {
    if (document.querySelector('[data-pagina-no-encontrada]')) contar('pagina-no-encontrada', { ruta: location.pathname });
    exponer();
    grabar();
  });

  // 6. La página dice qué experimentos se ven en ella (<meta name="varsana-experimentos">, lo pone el Layout).
  function exponer() {
    const meta = document.querySelector('meta[name="varsana-experimentos"]');
    if (!meta) return;
    const m = vistos();
    const sesion = leer(sessionStorage, EXP, {});
    for (const par of (meta.getAttribute('content') || '').split('.')) {
      const [id, v] = par.split('~');
      if (!id || !v) continue;
      m[id] = { v, en: Date.now() };
      if (sesion[id] !== v) { sesion[id] = v; contar('experimento', { [`exp_${id}`]: v }); }
    }
    guardar(localStorage, EXP, m);
    guardar(sessionStorage, EXP, sesion);
  }

  // 7. Grabación de la sesión: se decide una vez por sesión; el grabador sigue entre páginas (ClientRouter).
  //    Lo escrito en formularios no se graba, ni lo marcado con data-no-grabar (p. ej. el resultado del pago).
  const GRABAR = 'varsana:grabar', MUESTRA = 0.3;
  function grabar() {
    if (automatizado || window.varsanaGrabando || !PRODUCCION.has(location.hostname)) return;
    let toca;
    try {
      toca = sessionStorage.getItem(GRABAR);
      if (toca === null) { toca = Math.random() < MUESTRA ? '1' : '0'; sessionStorage.setItem(GRABAR, toca); }
    } catch { return; }
    if (toca !== '1') return;
    window.varsanaGrabando = true;
    const s = document.createElement('script');
    s.src = '/api/v/g.js';
    s.defer = true;
    for (const [k, v] of Object.entries({ 'website-id': '053d3a9c-261e-44c7-8137-af1cc1a0e82c', 'sample-rate': '1', 'mask-level': 'moderate', 'max-duration': '600000', 'block-selector': '[data-no-grabar]' })) s.setAttribute(`data-${k}`, v);
    document.head.appendChild(s);
  }

  // 5. De dónde llegó la persona, para la ficha del lead en Opsroom. Se recuerda 30 días en este navegador: la última
  //    llegada con origen (una campaña o un sitio que enlaza) gana; entrar directo no borra un origen que ya había.
  //    Solo el nombre del sitio y los utm_*, nunca la dirección completa de la página de origen.
  const ORIGEN = 'varsana:origen', DIAS = 30;
  const NOMBRES = [[/(^|\.)instagram\.com$/, 'Instagram'], [/(^|\.)facebook\.com$|(^|\.)fb\.com$/, 'Facebook'],
    [/(^|\.)google\./, 'Google'], [/(^|\.)bing\.com$/, 'Bing'], [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'],
    [/(^|\.)whatsapp\.com$|(^|\.)wa\.me$/, 'WhatsApp'], [/(^|\.)t\.co$|(^|\.)x\.com$|(^|\.)twitter\.com$/, 'X'],
    [/(^|\.)tiktok\.com$/, 'TikTok'], [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, 'YouTube'], [/(^|\.)linkedin\.com$|(^|\.)lnkd\.in$/, 'LinkedIn'],
    [/(^|\.)chatgpt\.com$|(^|\.)openai\.com$/, 'ChatGPT'], [/(^|\.)perplexity\.ai$/, 'Perplexity']];
  const corto = (v) => String(v).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
  function llegada() {
    const p = new URLSearchParams(location.search);
    const utm = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].map((k) => p.get(k)).map((v) => (v ? corto(v) : ''));
    let fuente = null;
    if (utm[0]) {
      fuente = `${utm[0]}${utm[1] ? ` / ${utm[1]}` : ''}${utm[2] ? ` · campaña «${utm[2]}»` : ''}${utm[3] ? ` (${utm[3]})` : ''}`;
    } else if (document.referrer) {
      try {
        const host = new URL(document.referrer).hostname.replace(/^www\./, '');
        // Volver de la pasarela de pago (Bold) no es una llegada nueva: no pisa el origen.
        if (/(^|\.)bold\.co$/.test(host)) return null;
        if (!PROPIOS.has(host) && !PROPIOS.has(`www.${host}`)) fuente = (NOMBRES.find(([re]) => re.test(host)) || [null, host])[1];
      } catch { /* referrer ilegible: como directo */ }
    }
    return fuente;
  }
  try {
    const visto = JSON.parse(localStorage.getItem(ORIGEN) || 'null');
    const vigente = visto && Date.now() - visto.en < DIAS * 86_400_000 ? visto : null;
    const fuente = llegada();
    if (fuente || !vigente) {
      localStorage.setItem(ORIGEN, JSON.stringify({ fuente: fuente || 'Directo (sin sitio de origen)', entrada: location.pathname.slice(0, 120), en: Date.now() }));
    }
  } catch { /* sin localStorage no hay origen: los formularios siguen igual */ }
  /** «Instagram · entró por /pasadias · 2026-12-12», o '' si no se sabe. */
  function origen() {
    try {
      const o = JSON.parse(localStorage.getItem(ORIGEN) || 'null');
      if (!o?.fuente) return '';
      const fecha = new Date(o.en - 5 * 3_600_000).toISOString().slice(0, 10);   // día en Colombia (UTC−5, sin horario de verano)
      return `${o.fuente} · entró por ${o.entrada || '/'} · ${fecha}`.slice(0, 200);
    } catch { return ''; }
  }

  window.varsanaAnalitica = { contar, origen, experimentos };
})();
