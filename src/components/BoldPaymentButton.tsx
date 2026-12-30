import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { TE } from "../lib/aportes";
import { displayPriceLabel } from "../i18n/price-labels";
import { DOCUMENT_TYPES, BOOKING_LIMITS, cleanCity, cleanDocument, isValidDocument, type DocumentType } from "../lib/reserva";

// ---------------------------------------------------------------------------
// Global type declaration — elimina todos los (window as any).BoldCheckout
// FIX Leg 1
// ---------------------------------------------------------------------------

declare global {
  interface Window {
    BoldCheckout: new (config: Record<string, string>) => { open(): void };
  }
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CustomerData {
  email: string;
  fullName: string;
  phone?: string;
  dialCode?: string;
  /** Documento y ciudad de quien paga: los pide la facturación. */
  documentType: DocumentType;
  document: string;
  city: string;
}

/** Quien acompaña a quien paga: solo para la lista de asistentes. Opcional. */
interface AttendeeDraft {
  name: string;
  document: string;
}

interface CheckoutPayload {
  orderId: string;
  amount: number;
  currency: string;
  integritySignature: string;
  apiKey: string;
  description: string;
  redirectionUrl: string;
}

interface PriceTier {
  label: string;
  amount: number;
  min_quantity?: number;
}

type Locale = "es" | "en";

interface BoldPaymentButtonProps {
  contentType: "event" | "pasadia";
  contentId: string;
  prices: PriceTier[];
  fixedDate?: string;
  /** Idioma de la interfaz (solo afecta textos y formato de números). */
  locale?: Locale;
  onSuccess?: (orderId: string) => void;
  onError?: (error: Error) => void;
}

// ---------------------------------------------------------------------------
// Textos de la interfaz (ES/EN). El español es el copy original.
// ---------------------------------------------------------------------------

const TEXTS = {
  es: {
    loadFailed: "No se pudo cargar la pasarela de pago. Intenta recargar la página.",
    notReady: "La pasarela de pago aún no está lista. Intenta de nuevo en un momento.",
    invalidDate: "La fecha seleccionada no es válida.",
    paymentFailed: "El pago no pudo completarse. Intenta nuevamente.",
    statusNotify: "Estado: {status}. Te notificaremos cuando se confirme.",
    serverError: "Error del servidor",
    unexpectedError: "Error inesperado",
    boldUnavailable: "BoldCheckout no está disponible. Recarga la página.",
    successTitle: "¡Pago exitoso!",
    successMessage:
      "Pronto recibirás un correo de confirmación con los detalles de tu reserva.",
    errorTitle: "Error",
    errorFallback: "Ocurrió un error inesperado.",
    retry: "Intentar nuevamente",
    checking: "Verificando disponibilidad...",
    chooseDate: "Elige la fecha",
    people: "Personas",
    perPerson: "{price} / persona",
    selectQuantity: "Selecciona la cantidad",
    discountApplied: "¡Descuento por volumen aplicado!",
    buyForDiscount: "Compra {n}+ para obtener descuento",
    decrease: "Quitar una persona",
    increase: "Agregar una persona",
    total: "Total",
    addTea: "Sumar un té para la aldea",
    addTeaHint: "Aporte voluntario, no cambia tu reserva.",
    yourDetails: "Tus datos",
    emailPlaceholder: "Correo electrónico *",
    namePlaceholder: "Nombre completo *",
    phonePlaceholder: "Teléfono (opcional)",
    loadingGateway: "Cargando pasarela de pago...",
    pickDate: "Elige una fecha",
    selectOnePerson: "Selecciona al menos una persona",
    reserveNow: "Reservar ahora",
    emailLabel: "Correo electrónico",
    nameLabel: "Nombre completo",
    phoneLabel: "Teléfono (opcional)",
    dialCodeLabel: "Indicativo",
    required: "obligatorio",
    invalidEmailInline: "Revisa el correo: debe verse como nombre@correo.com.",
    missingIntro: "Para reservar falta:",
    missingDate: "elegir la fecha",
    missingPeople: "elegir al menos una persona",
    missingEmail: "un correo válido",
    missingName: "tu nombre",
    maxPerOrder: "Máximo {n} personas por reserva. Para grupos más grandes escríbenos por WhatsApp.",
    notForSale: "Ya no hay entradas a la venta para esta fecha.",
    category: "{label}",
    err_forbidden_origin: "No pudimos iniciar el pago desde esta página. Recárgala e inténtalo de nuevo.",
    err_rate_limited: "Hiciste varios intentos seguidos. Espera un minuto e inténtalo de nuevo.",
    err_invalid_request: "No pudimos procesar la reserva. Recarga la página e inténtalo de nuevo.",
    err_payment_unavailable: "El pago en línea no está disponible ahora. Inténtalo de nuevo más tarde; la reserva se completa únicamente en esta página.",
    err_missing_customer: "Escribe tu nombre y tu correo.",
    err_invalid_email: "Revisa el correo: debe verse como nombre@correo.com.",
    err_invalid_date: "La fecha no es válida. Elige otra.",
    err_past_date: "Esa fecha ya no se puede reservar. Elige una a partir de mañana.",
    err_date_too_far: "Solo se puede reservar hasta un año adelante.",
    err_event_past: "Este evento ya pasó.",
    err_presale_ended: "La preventa terminó. Recarga la página para ver el precio actual.",
    err_no_tickets: "Elige al menos una persona.",
    err_invalid_ticket: "El tipo de entrada ya no está disponible. Recarga la página.",
    err_too_many: "Máximo {n} personas por reserva. Para grupos más grandes escríbenos por WhatsApp.",
    err_not_for_sale: "Ya no hay entradas a la venta para esta fecha.",
    err_insufficient_stock: "Solo quedan {n} cupos para esa fecha.",
    err_insufficient_stock_none: "No quedan cupos para esa fecha. Prueba con otra.",
    err_server_error: "No pudimos crear la reserva. Inténtalo de nuevo en unos minutos.",
    err_missing_document: "Escribe tu tipo y número de documento.",
    err_invalid_document: "Revisa el número de documento: solo números, sin puntos (en pasaporte también letras).",
    err_missing_city: "Escribe tu ciudad.",
    err_invalid_attendees: "Revisa los datos de tus acompañantes.",
    stepOf: "Paso {n} de {total}",
    stepBooking: "Tu reserva",
    stepFinish: "Para terminar",
    billingLegend: "Datos para la factura",
    acceptBefore: "He leído y acepto la ",
    acceptPayments: "política de pagos y reservas",
    acceptTerms: "los términos",
    acceptPrivacy: "la política de privacidad",
    acceptAnd: " y ",
    acceptNote: "Aceptar no autoriza publicidad ni el uso de tu imagen.",
    acceptChoices: "Tus decisiones sobre datos e imagen",
    missingAccept: "aceptar las políticas",
    stepAttendees: "Quiénes te acompañan",
    continue: "Continuar",
    back: "Volver",
    change: "Cambiar",
    onePerson: "1 persona",
    nPeople: "{n} personas",
    documentTypeLabel: "Tipo de documento",
    documentLabel: "Número de documento",
    cityLabel: "Ciudad",
    billingHelp: "El documento y la ciudad son para la factura.",
    doc_CC: "Cédula de ciudadanía",
    doc_CE: "Cédula de extranjería",
    doc_TI: "Tarjeta de identidad",
    doc_PA: "Pasaporte",
    doc_NIT: "NIT",
    invalidDocumentInline: "Revisa el número: solo números, sin puntos (en pasaporte también letras).",
    missingDocument: "tu documento",
    missingCity: "tu ciudad",
    attendeesIntro: "Opcional. Con sus nombres preparamos la lista de ingreso. Puedes dejarlo vacío y reservar.",
    attendeeN: "Acompañante {n}",
    attendeeName: "Nombre completo",
    attendeeDocument: "Documento (opcional)",
  },
  en: {
    loadFailed: "We couldn't load the payment gateway. Please try reloading the page.",
    notReady: "The payment gateway isn't ready yet. Please try again in a moment.",
    invalidDate: "The selected date is not valid.",
    paymentFailed: "The payment could not be completed. Please try again.",
    statusNotify: "Status: {status}. We'll let you know once it's confirmed.",
    serverError: "Server error",
    unexpectedError: "Unexpected error",
    boldUnavailable: "BoldCheckout is not available. Please reload the page.",
    successTitle: "Payment successful!",
    successMessage:
      "You'll soon receive a confirmation email with the details of your booking.",
    errorTitle: "Error",
    errorFallback: "An unexpected error occurred.",
    retry: "Try again",
    checking: "Checking availability...",
    chooseDate: "Choose a date",
    people: "Guests",
    perPerson: "{price} / person",
    selectQuantity: "Select the number of guests",
    discountApplied: "Group discount applied!",
    buyForDiscount: "Book {n}+ to get a discount",
    decrease: "Remove one guest",
    increase: "Add one guest",
    total: "Total",
    addTea: "Add a cup of tea for the village",
    addTeaHint: "A voluntary contribution; it does not change your booking.",
    yourDetails: "Your details",
    emailPlaceholder: "Email address *",
    namePlaceholder: "Full name *",
    phonePlaceholder: "Phone (optional)",
    loadingGateway: "Loading payment gateway...",
    pickDate: "Choose a date",
    selectOnePerson: "Select at least one guest",
    reserveNow: "Book now",
    emailLabel: "Email address",
    nameLabel: "Full name",
    phoneLabel: "Phone (optional)",
    dialCodeLabel: "Country code",
    required: "required",
    invalidEmailInline: "Please check the email: it should look like name@mail.com.",
    missingIntro: "To book you still need:",
    missingDate: "a date",
    missingPeople: "at least one guest",
    missingEmail: "a valid email",
    missingName: "your name",
    maxPerOrder: "Up to {n} guests per booking. For larger groups, write to us on WhatsApp.",
    notForSale: "Tickets are no longer on sale for this date.",
    category: "{label}",
    err_forbidden_origin: "We couldn't start the payment from this page. Please reload it and try again.",
    err_rate_limited: "You tried several times in a row. Please wait a minute and try again.",
    err_invalid_request: "We couldn't process the booking. Please reload the page and try again.",
    err_payment_unavailable: "Online payment isn't available right now. Please try again later; bookings are completed only on this website.",
    err_missing_customer: "Please enter your name and email.",
    err_invalid_email: "Please check the email: it should look like name@mail.com.",
    err_invalid_date: "That date isn't valid. Please choose another one.",
    err_past_date: "That date can no longer be booked. Choose one from tomorrow on.",
    err_date_too_far: "Bookings are open up to one year ahead.",
    err_event_past: "This event has already taken place.",
    err_presale_ended: "The presale has ended. Reload the page to see the current price.",
    err_no_tickets: "Please choose at least one guest.",
    err_invalid_ticket: "That ticket type is no longer available. Please reload the page.",
    err_too_many: "Up to {n} guests per booking. For larger groups, write to us on WhatsApp.",
    err_not_for_sale: "Tickets are no longer on sale for this date.",
    err_insufficient_stock: "Only {n} spots left for that date.",
    err_insufficient_stock_none: "There are no spots left for that date. Try another one.",
    err_server_error: "We couldn't create the booking. Please try again in a few minutes.",
    err_missing_document: "Please enter your ID type and number.",
    err_invalid_document: "Please check the ID number: digits only, no dots (passports may include letters).",
    err_missing_city: "Please enter your city.",
    err_invalid_attendees: "Please check your companions' details.",
    stepOf: "Step {n} of {total}",
    stepBooking: "Your booking",
    stepFinish: "Almost done",
    billingLegend: "Invoice details",
    acceptBefore: "I have read and accept the ",
    acceptPayments: "payments and bookings policy",
    acceptTerms: "the terms",
    acceptPrivacy: "the privacy policy",
    acceptAnd: " and ",
    acceptNote: "Accepting does not grant permission for advertising or use of your image.",
    acceptChoices: "Your data and image choices",
    missingAccept: "accepting the policies",
    stepAttendees: "Who is coming with you",
    continue: "Continue",
    back: "Back",
    change: "Change",
    onePerson: "1 guest",
    nPeople: "{n} guests",
    documentTypeLabel: "ID type",
    documentLabel: "ID number",
    cityLabel: "City",
    billingHelp: "We ask for your ID and city for the invoice.",
    doc_CC: "Colombian ID (cédula)",
    doc_CE: "Foreigner ID (cédula de extranjería)",
    doc_TI: "Identity card (minors)",
    doc_PA: "Passport",
    doc_NIT: "NIT (company tax ID)",
    invalidDocumentInline: "Please check the number: digits only, no dots (passports may include letters).",
    missingDocument: "your ID",
    missingCity: "your city",
    attendeesIntro: "Optional. We use their names to prepare the entry list. You can leave this empty and book.",
    attendeeN: "Guest {n}",
    attendeeName: "Full name",
    attendeeDocument: "ID (optional)",
  },
} as const satisfies Record<Locale, Record<string, string>>;

type Texts = (typeof TEXTS)[Locale];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// FIX Leg 3: formatCOP ahora maneja valores inválidos
function formatCOP(amount: number, locale: Locale = "es"): string {
  if (!Number.isFinite(amount) || amount < 0) return "$0";
  return "$" + amount.toLocaleString(locale === "en" ? "en-US" : "es-CO");
}

// FIX Seg 3: validación de formato de email en cliente
function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Dynamically load the Bold checkout script and resolve when BoldCheckout is
 * available on `window`.  Based on Bold's "Inicializar el script sólo en el
 * momento que lo necesites" pattern from the personalised-button docs.
 */
export function loadBoldScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    // Already available
    if (typeof window.BoldCheckout !== "undefined") {
      resolve();
      return;
    }

    // FIX Bug 2: la rama "script ya existe" ahora tiene timeout de seguridad
    // para evitar un interval infinito si el script nunca expone BoldCheckout
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.bold.co/library/boldPaymentButton.js"]',
    );
    if (existing) {
      let elapsed = 0;
      const check = setInterval(() => {
        elapsed += 100;
        if (typeof window.BoldCheckout !== "undefined") {
          clearInterval(check);
          resolve();
        } else if (elapsed >= 8000) {
          clearInterval(check);
          reject(new Error("BoldCheckout load timeout"));
        }
      }, 100);
      return;
    }

    // Create & inject a fresh script tag
    const script = document.createElement("script");
    script.src = "https://checkout.bold.co/library/boldPaymentButton.js";

    script.onload = () => {
      // Small guard: give the browser a tick to expose the constructor
      const check = setInterval(() => {
        if (typeof window.BoldCheckout !== "undefined") {
          clearInterval(check);
          resolve();
        }
      }, 50);
      // Safety timeout: reject after 5 s even if not ready
      setTimeout(() => {
        clearInterval(check);
        reject(new Error("BoldCheckout not available after load"));
      }, 5000);
    };
    script.onerror = () => {
      reject(new Error("Failed to load Bold checkout script"));
    };

    document.head.appendChild(script);
  });
}

// FIX Leg 2: lógica de apertura del SDK extraída como función pura,
// separando responsabilidades de handleReserve
function openBoldCheckout(
  payload: CheckoutPayload,
  customer: CustomerData,
  unavailableMessage: string,
): void {
  if (typeof window.BoldCheckout === "undefined") {
    throw new Error(unavailableMessage);
  }

  // Bold identifica el comercio con esta llave pública. La llave secreta
  // permanece en el servidor y nunca forma parte de este payload.
  const checkout = new window.BoldCheckout({
    orderId: payload.orderId,
    currency: payload.currency,
    amount: String(payload.amount),
    apiKey: payload.apiKey,
    integritySignature: payload.integritySignature,
    description: payload.description,
    redirectionUrl: payload.redirectionUrl,
    renderMode: "embedded",
    customerData: JSON.stringify({
      email: customer.email,
      fullName: customer.fullName,
      ...(customer.phone && { phone: customer.phone }),
      ...(customer.dialCode && { dialCode: customer.dialCode }),
      // Bold acepta los mismos tipos (CC, CE, TI, PA, NIT): así no se escribe dos veces.
      ...(customer.document && { documentNumber: cleanDocument(customer.document), documentType: customer.documentType }),
    }),
  });

  checkout.open();
}

/** Indicativos más comunes para quien reserva; +57 por defecto. */
const DIAL_CODES = ["57", "1", "34", "52", "54", "56", "51", "593", "58", "55", "44", "49", "33", "39"];
/** Errores del servidor que se corrigen en el segundo paso (documento y ciudad). */
const DETAILS_ERRORS = new Set(["missing_document", "invalid_document", "missing_city"]);
/** Errores que no dependen de un paso: el aviso sale donde está la persona. */
const STAY_ERRORS = new Set(["invalid_attendees", "rate_limited", "server_error", "payment_unavailable", "forbidden_origin"]);
/** Igual que MAX_PER_ORDER en src/pages/api/checkout.ts. */
const MAX_PER_ORDER = 10;

/** Fecha de hoy en Colombia (UTC-5) como YYYY-MM-DD, más `days`. */
function bogotaDate(days = 0): string {
  return new Date(Date.now() - 5 * 3_600_000 + days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Categorías que se pueden comprar. Con una sola etiqueta base, las demás son
 * escalas de volumen de esa misma entrada (General/Pareja): una categoría.
 * Con varias (Preventa/General/Pareja, Adulto/Niño), una por etiqueta base y
 * cada una con sus propias escalas. Es el mismo contrato que el servidor.
 */
function categoriesOf(prices: PriceTier[]): { label: string; tiers: PriceTier[] }[] {
  const base = [...new Set(prices.filter((p) => (p.min_quantity ?? 1) === 1).map((p) => p.label))];
  if (base.length <= 1) return prices.length ? [{ label: base[0] ?? prices[0].label, tiers: prices }] : [];
  return base.map((label) => ({ label, tiers: prices.filter((p) => p.label === label) }));
}

function priceFor(tiers: PriceTier[], quantity: number): number {
  const sorted = [...tiers].sort((a, b) => (b.min_quantity ?? 1) - (a.min_quantity ?? 1));
  const tier = sorted.find((p) => quantity >= (p.min_quantity ?? 1));
  return tier ? tier.amount : tiers[tiers.length - 1]?.amount ?? 0;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function BoldPaymentButton({
  contentType,
  contentId,
  prices,
  fixedDate,
  locale = "es",
  onSuccess,
  onError,
}: BoldPaymentButtonProps) {
  const tx: Texts = TEXTS[locale] ?? TEXTS.es;
  // verifying: volviendo de Bold con ?bold-order-id (consulta D1). submitting: creando la orden.
  const [phase, setPhase] = useState<"idle" | "verifying" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [customerData, setCustomerData] = useState<CustomerData>({
    email: "", fullName: "", dialCode: "57", documentType: locale === "en" ? "PA" : "CC", document: "", city: "",
  });
  const [emailTouched, setEmailTouched] = useState(false);
  const [documentTouched, setDocumentTouched] = useState(false);
  const [attendees, setAttendees] = useState<AttendeeDraft[]>([]);
  // Dos pasos: la reserva como siempre (fecha, personas y tus datos) → factura, acompañantes y aceptar.
  const [step, setStep] = useState(0);
  const [accepted, setAccepted] = useState(false);
  // Hacia dónde se mueve el cambio de paso (adelante o atrás) y dónde empieza el formulario, para llevar la vista ahí.
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const rootRef = useRef<HTMLFormElement>(null);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const stepMounted = useRef(false);
  const [boldReady, setBoldReady] = useState(false);
  const [selectedDate, setSelectedDate] = useState(fixedDate || "");
  const needsDatePicker = contentType === "pasadia" && !fixedDate;
  const errorRef = useRef<HTMLDivElement>(null);

  const onSuccessRef = useRef(onSuccess);
  useEffect(() => { onSuccessRef.current = onSuccess; }, [onSuccess]);
  const onErrorRef = useRef(onError);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);

  const categories = useMemo(() => categoriesOf(prices), [prices]);
  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    Object.fromEntries(categories.map((c) => [c.label, categories.length === 1 ? 1 : 0])),
  );
  const lines = categories.map((c) => {
    const quantity = quantities[c.label] ?? 0;
    const unit = priceFor(c.tiers, Math.max(1, quantity));
    const baseAmount = c.tiers.find((p) => (p.min_quantity ?? 1) === 1)?.amount ?? unit;
    const discountTier = c.tiers.find((p) => (p.min_quantity ?? 1) > 1 && p.amount < baseAmount);
    return { ...c, quantity, unit, baseAmount, discountTier, subtotal: unit * quantity };
  });
  const totalQuantity = lines.reduce((n, l) => n + l.quantity, 0);
  const [conTe, setConTe] = useState(false);
  const totalAmount = lines.reduce((n, l) => n + l.subtotal, 0) + (conTe ? TE : 0);

  // Mínimo: mañana en hora de Colombia (antes se calculaba en UTC y después
  // de las 7 p. m. saltaba un día). Máximo: un año, como el servidor.
  const minDate = useMemo(() => bogotaDate(1), []);
  const maxDate = useMemo(() => bogotaDate(365), []);

  // ------------------------------------------------------------------
  // 1. Load Bold script on mount
  // ------------------------------------------------------------------
  useEffect(() => {
    loadBoldScript()
      .then(() => setBoldReady(true))
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "Unknown error";
        console.error("Bold script load failed:", msg);
        setErrorMsg(tx.loadFailed);
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ------------------------------------------------------------------
  // 2. El redirect solo identifica la orden; su estado NO prueba un pago.
  //    Únicamente mostramos éxito tras consultar el estado confirmado en D1.
  // ------------------------------------------------------------------
  useEffect(() => {
    const url = new URL(window.location.href);
    const boldOrderId = url.searchParams.get("bold-order-id");
    if (!boldOrderId) return;

    const controller = new AbortController();
    let active = true;
    setPhase("verifying");
    void fetch(`/api/order-status?bold-order-id=${encodeURIComponent(boldOrderId)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = (await response.json()) as { status?: string };
        if (!active) return;
        if (result.status === "paid") {
          setPhase("success");
          onSuccessRef.current?.(boldOrderId);
        } else if (result.status === "failed" || result.status === "refunded" || result.status === "expired") {
          setPhase("error");
          setErrorMsg(tx.paymentFailed);
        } else {
          const prefix = locale === "en" ? "/en" : "";
          window.location.assign(`${prefix}/pago/exito?bold-order-id=${encodeURIComponent(boldOrderId)}`);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        setPhase("error");
        setErrorMsg(tx.serverError);
        onErrorRef.current?.(error instanceof Error ? error : new Error(tx.serverError));
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // El error se anuncia y recibe el foco; el formulario queda como estaba.
  useEffect(() => {
    if (errorMsg && phase === "idle") errorRef.current?.focus();
  }, [errorMsg, phase]);

  /** Texto del error del servidor en el idioma de la página. */
  const messageFor = (body: { code?: string; available?: number; max?: number }): string => {
    if (body.code === "insufficient_stock") {
      return (body.available ?? 0) > 0
        ? tx.err_insufficient_stock.replace("{n}", String(body.available))
        : tx.err_insufficient_stock_none;
    }
    if (body.code === "too_many") return tx.err_too_many.replace("{n}", String(body.max ?? MAX_PER_ORDER));
    const key = `err_${body.code ?? "server_error"}` as keyof Texts;
    return (tx[key] as string | undefined) ?? tx.err_server_error;
  };

  // ------------------------------------------------------------------
  // 3. «Reservar ahora» → API → BoldCheckout.open()
  // ------------------------------------------------------------------
  const handleReserve = useCallback(async () => {
    if (phase === "submitting") return;
    if (!boldReady) {
      setErrorMsg(tx.notReady);
      return;
    }
    if (needsDatePicker && selectedDate && isNaN(new Date(selectedDate).getTime())) {
      setErrorMsg(tx.invalidDate);
      return;
    }

    setPhase("submitting");
    setErrorMsg(null);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentType,
          contentId,
          eventDate: selectedDate || undefined,
          tickets: lines.filter((l) => l.quantity > 0).map((l) => ({ label: l.label, quantity: l.quantity, amount: l.unit })),
          customerData: { ...customerData, document: cleanDocument(customerData.document), city: cleanCity(customerData.city) },
          acceptedTerms: accepted,
          aporteTes: conTe ? 1 : 0,
          attendees: attendees.slice(0, Math.max(0, totalQuantity - 1))
            .filter((a) => a.name.trim())
            .map((a) => ({ name: a.name.trim(), ...(a.document.trim() && { document: a.document.trim() }) })),
          locale,
          origen: (window as unknown as { varsanaAnalitica?: { origen?: () => string } }).varsanaAnalitica?.origen?.() ?? "",
          // Experimentos que vio y su sesión en Umami: el webhook de Bold atribuye el pago a esa variante y esa visita.
          experimentos: (window as unknown as { varsanaAnalitica?: { experimentos?: () => string } }).varsanaAnalitica?.experimentos?.() ?? "",
          sesion: (window as unknown as { umami?: { getSession?: () => { cache?: string } } }).umami?.getSession?.()?.cache ?? "",
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { code?: string; available?: number; max?: number };
        // Volver al formulario con lo escrito y el motivo, en el idioma de la página.
        setPhase("idle");
        setErrorMsg(messageFor(body));
        // El motivo se muestra en el paso donde se corrige.
        if (DETAILS_ERRORS.has(body.code ?? "")) setStep(1);
        else if (!STAY_ERRORS.has(body.code ?? "")) setStep(0);
        return;
      }

      const payload = (await response.json()) as CheckoutPayload;
      openBoldCheckout(payload, customerData, tx.boldUnavailable);
      // Umami: embudo de conversión (checkout → pago-aprobado en /pago/exito). Nunca bloquea el pago.
      try {
        (window as unknown as { umami?: { track(e: string, d?: Record<string, unknown>): void } })
          .umami?.track("checkout", { tipo: contentType, contenido: contentId, monto: payload.amount });
      } catch { /* analítica opcional */ }
      setPhase("idle");
    } catch (err) {
      setPhase("idle");
      setErrorMsg(err instanceof Error && err.message === tx.boldUnavailable ? tx.boldUnavailable : tx.err_server_error);
      onErrorRef.current?.(err instanceof Error ? err : new Error(tx.unexpectedError));
    }
  }, [contentType, contentId, lines, customerData, attendees, accepted, totalQuantity, selectedDate, phase, boldReady, needsDatePicker, tx, locale]); // eslint-disable-line react-hooks/exhaustive-deps

  const emailOk = isValidEmail(customerData.email);
  const documentOk = isValidDocument(customerData.documentType, customerData.document);
  const cityOk = cleanCity(customerData.city).length >= 2;
  const missingPeople = [
    needsDatePicker && !selectedDate ? tx.missingDate : null,
    totalQuantity === 0 ? tx.missingPeople : null,
    !emailOk ? tx.missingEmail : null,
    !customerData.fullName.trim() ? tx.missingName : null,
  ].filter(Boolean) as string[];
  const missingDetails = [
    !documentOk ? tx.missingDocument : null,
    !cityOk ? tx.missingCity : null,
    !accepted ? tx.missingAccept : null,
  ].filter(Boolean) as string[];
  const canSubmit = boldReady && missingPeople.length + missingDetails.length === 0 && phase !== "submitting";

  // La primera vista es la de siempre; lo nuevo (factura, acompañantes y aceptar) va en la segunda.
  const companions = Math.max(0, totalQuantity - 1);
  const steps = ["people", "details"] as const;
  const stepIndex = Math.min(step, steps.length - 1);
  const current = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;
  const missing = current === "people" ? missingPeople : missingDetails;
  const stepTitle = current === "people" ? tx.stepBooking : tx.stepFinish;
  const legal = (path: string) => (locale === "en" ? `/en${path}` : path);
  const legalLink = "underline underline-offset-2 hover:text-near-black";

  // Al cambiar de paso, el foco va a su título (o al error, si lo hay) para quien usa teclado o lector de pantalla.
  useEffect(() => {
    if (!stepMounted.current) { stepMounted.current = true; return; }
    // El paso nuevo puede ser más corto que el anterior: si el inicio del formulario quedó fuera de la vista, se trae.
    const root = rootRef.current;
    if (root && root.getBoundingClientRect().top < 0) {
      const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      root.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    }
    (errorRef.current ?? stepHeadingRef.current)?.focus({ preventScroll: true });
  }, [stepIndex]);

  const goTo = (next: number) => { setErrorMsg(null); setDirection(next < stepIndex ? "back" : "forward"); setStep(Math.max(0, next)); };

  const setQuantity = (label: string, next: number) =>
    setQuantities((q) => {
      const others = totalQuantity - (q[label] ?? 0);
      return { ...q, [label]: Math.max(0, Math.min(next, MAX_PER_ORDER - others)) };
    });

  const setAttendee = (index: number, patch: Partial<AttendeeDraft>) =>
    setAttendees((prev) => {
      const next = [...prev];
      while (next.length <= index) next.push({ name: "", document: "" });
      next[index] = { ...next[index], ...patch };
      return next;
    });

  // ==================================================================
  // Render
  // ==================================================================

  if (categories.length === 0) {
    return (
      <div className="rounded-xl bg-sacred-sand/60 border border-near-black/10 p-4 text-center" role="status">
        <p className="text-near-black font-semibold">{tx.notForSale}</p>
      </div>
    );
  }

  if (phase === "success") {
    return (
      <div className="rounded-xl bg-forest/10 border border-forest/20 p-4 text-center" role="status">
        <p className="text-forest-deep font-semibold">{tx.successTitle}</p>
        <p className="text-forest-deep text-sm mt-1">{tx.successMessage}</p>
      </div>
    );
  }

  if (phase === "error") {
    // Solo al volver de Bold con un pago fallido: no hay formulario que conservar.
    return (
      <div className="space-y-3">
        <div className="rounded-xl bg-rausch/10 border border-rausch/20 p-4 text-center" role="alert">
          <p className="text-rausch font-semibold">{tx.errorTitle}</p>
          <p className="text-near-black text-sm mt-1">{errorMsg || tx.errorFallback}</p>
        </div>
        <button onClick={() => { setPhase("idle"); setErrorMsg(null); }} className="btn btn-outline btn-block">
          {tx.retry}
        </button>
      </div>
    );
  }

  if (phase === "verifying") {
    return (
      <div className="flex items-center justify-center gap-3 rounded-lg bg-sacred-sand/50 px-4 py-3" role="status">
        <Spinner />
        <span className="text-sm font-medium text-near-black">{tx.checking}</span>
      </div>
    );
  }

  const busy = phase === "submitting";
  const field =
    "w-full min-w-0 max-w-full rounded-lg border border-near-black/15 bg-white px-3 py-2.5 text-base text-near-black placeholder:text-secondary-gray focus:border-forest-dark focus:outline-none focus:ring-2 focus:ring-forest-dark/20 disabled:opacity-60";
  const selectCls =
    "min-w-0 rounded-lg border border-near-black/15 bg-white px-2 py-2.5 text-base text-near-black focus:border-forest-dark focus:outline-none focus:ring-2 focus:ring-forest-dark/20";
  const labelCls = "block text-sm font-semibold text-near-black";
  const req = <span className="text-rausch" aria-hidden="true"> *</span>;
  const documentInvalid = documentTouched && !!customerData.document && !documentOk;

  return (
    <form
      ref={rootRef}
      noValidate
      // Un <form> con campos con nombre es lo que el navegador necesita para sugerir los datos guardados.
      // Enter hace lo mismo que el botón del paso.
      onSubmit={(e) => {
        e.preventDefault();
        if (busy || missing.length > 0) return;
        if (isLast) { if (canSubmit) void handleReserve(); } else goTo(stepIndex + 1);
      }}
      className="-mx-1 space-y-4 overflow-x-clip px-1 scroll-mt-28"
    >
      <div>
        {/* Dos tramos que se llenan: se ve de un vistazo en cuál paso se está */}
        <div className="mb-2 flex gap-1.5" aria-hidden="true">
          {steps.map((s, i) => (
            <span key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-near-black/10">
              <span className={`block h-full rounded-full bg-forest-dark transition-transform duration-500 ease-out origin-left motion-reduce:transition-none ${i <= stepIndex ? "scale-x-100" : "scale-x-0"}`} />
            </span>
          ))}
        </div>
        <p className="text-xs font-bold uppercase tracking-wide text-secondary-gray">
          {tx.stepOf.replace("{n}", String(stepIndex + 1)).replace("{total}", String(steps.length))}
        </p>
        <h3 ref={stepHeadingRef} tabIndex={-1} className="mt-0.5 text-base font-bold text-near-black focus:outline-none">
          {stepTitle}
        </h3>
      </div>

      {/* El contenido del paso entra deslizándose desde el lado hacia el que se avanza */}
      <div key={current} className={`space-y-4 ${stepMounted.current ? (direction === "back" ? "step-enter-back" : "step-enter") : ""}`}>

      {/* Lo ya elegido, a la vista en los pasos siguientes */}
      {current !== "people" && (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-sacred-sand/60 px-3 py-2 text-sm text-near-black">
          <span>
            {totalQuantity === 1 ? tx.onePerson : tx.nPeople.replace("{n}", String(totalQuantity))}
            {" · "}
            <strong>{formatCOP(totalAmount, locale)}</strong>
          </span>
          <button type="button" disabled={busy} onClick={() => goTo(0)} className="font-semibold text-rausch underline underline-offset-2 disabled:opacity-60">
            {tx.change}
          </button>
        </div>
      )}

      {current === "people" && (
        <>
          {needsDatePicker && (
            <div className="space-y-1.5">
              <label htmlFor="bold-selected-date" className={labelCls}>
                {tx.chooseDate}{req}
              </label>
              <input
                id="bold-selected-date"
                type="date"
                min={minDate}
                max={maxDate}
                required
                disabled={busy}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className={`${field} min-h-[2.875rem] appearance-none`}
              />
            </div>
          )}

          {/* Personas: una fila por categoría (General con descuento por volumen, o Preventa/General/Pareja) */}
          <fieldset className="min-w-0 space-y-2" disabled={busy}>
            <legend className={`${labelCls} mb-2`}>{tx.people}</legend>
            {lines.map((l) => {
              const id = `bold-qty-${l.label.replace(/\W+/g, "-")}`;
              return (
                <div key={l.label} className="flex items-center justify-between gap-3 rounded-xl border border-near-black/10 bg-lotus-white px-3 py-2.5">
                  <div className="flex-1 min-w-0">
                    {categories.length > 1 && <p className="text-sm font-semibold text-near-black">{displayPriceLabel(l.label, locale)}</p>}
                    <p className="text-sm text-near-black">{tx.perPerson.replace("{price}", formatCOP(l.unit, locale))}</p>
                    {l.discountTier && l.quantity > 0 && (
                      <p className="text-xs text-forest-deep mt-0.5">
                        {l.unit < l.baseAmount
                          ? tx.discountApplied
                          : tx.buyForDiscount.replace("{n}", String(l.discountTier.min_quantity ?? 2))}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`${tx.decrease}${categories.length > 1 ? ` (${displayPriceLabel(l.label, locale)})` : ""}`}
                      aria-controls={id}
                      onClick={() => setQuantity(l.label, l.quantity - 1)}
                      disabled={l.quantity === 0}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-near-black/15 text-lg font-medium text-near-black transition-colors hover:bg-sacred-sand/50 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      −
                    </button>
                    <output id={id} aria-live="polite" className="w-8 text-center text-base font-bold tabular-nums">
                      {l.quantity}
                    </output>
                    <button
                      type="button"
                      aria-label={`${tx.increase}${categories.length > 1 ? ` (${displayPriceLabel(l.label, locale)})` : ""}`}
                      aria-controls={id}
                      onClick={() => setQuantity(l.label, l.quantity + 1)}
                      disabled={totalQuantity >= MAX_PER_ORDER}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-near-black/15 text-lg font-medium text-near-black transition-colors hover:bg-sacred-sand/50 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
            {totalQuantity >= MAX_PER_ORDER && (
              <p className="text-xs text-secondary-gray">{tx.maxPerOrder.replace("{n}", String(MAX_PER_ORDER))}</p>
            )}
          </fieldset>

          {totalQuantity > 0 && (
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-near-black/10 p-3 text-sm text-near-black has-[:checked]:border-forest has-[:checked]:bg-forest/5">
              <input
                type="checkbox"
                name="aporte-te"
                checked={conTe}
                disabled={busy}
                onChange={(e) => setConTe(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-forest"
              />
              <span className="flex-1">
                <span className="font-medium">{tx.addTea}</span>
                <span className="block text-xs text-secondary-gray">{tx.addTeaHint}</span>
              </span>
              <span className="font-semibold">+{formatCOP(TE, locale)}</span>
            </label>
          )}

          {totalQuantity > 0 && (
            <div className="flex items-center justify-between border-t border-near-black/10 pt-2">
              <span className="text-sm font-medium text-near-black">{tx.total}</span>
              <span className="text-lg font-bold text-near-black">{formatCOP(totalAmount, locale)}</span>
            </div>
          )}
        </>
      )}

      {/* Datos de quien reserva y paga */}
      {current === "people" && (
        <fieldset className="min-w-0 space-y-3 rounded-xl border border-near-black/10 p-3" disabled={busy}>
          <legend className="px-1 text-sm font-semibold text-near-black">{tx.yourDetails}</legend>
          <div className="space-y-1.5">
            <label htmlFor="bold-email" className={labelCls}>{tx.emailLabel}{req}</label>
            <input
              id="bold-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              maxLength={254}
              value={customerData.email}
              aria-invalid={emailTouched && !!customerData.email && !emailOk}
              aria-describedby={emailTouched && customerData.email && !emailOk ? "bold-email-error" : undefined}
              onBlur={() => setEmailTouched(true)}
              onChange={(e) => setCustomerData((prev) => ({ ...prev, email: e.target.value }))}
              className={field}
            />
            {emailTouched && customerData.email && !emailOk && (
              <p id="bold-email-error" className="text-sm text-red-700">{tx.invalidEmailInline}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="bold-name" className={labelCls}>{tx.nameLabel}{req}</label>
            <input
              id="bold-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              maxLength={120}
              value={customerData.fullName}
              onChange={(e) => setCustomerData((prev) => ({ ...prev, fullName: e.target.value }))}
              className={field}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="bold-phone" className={labelCls}>{tx.phoneLabel}</label>
            <div className="flex gap-2">
              <select
                aria-label={tx.dialCodeLabel}
                name="tel-country-code"
                autoComplete="tel-country-code"
                value={customerData.dialCode}
                onChange={(e) => setCustomerData((prev) => ({ ...prev, dialCode: e.target.value }))}
                className={`${selectCls} shrink-0`}
              >
                {DIAL_CODES.map((c) => <option key={c} value={c}>+{c}</option>)}
              </select>
              <input
                id="bold-phone"
                name="tel-national"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                maxLength={20}
                value={customerData.phone || ""}
                onChange={(e) => setCustomerData((prev) => ({ ...prev, phone: e.target.value }))}
                className={field}
              />
            </div>
          </div>
        </fieldset>
      )}

      {/* Para la factura: documento y ciudad */}
      {current === "details" && (
        <fieldset className="min-w-0 space-y-3" disabled={busy}>
          <legend className="sr-only">{tx.billingLegend}</legend>
          <div className="space-y-1.5">
            <label htmlFor="bold-document" className={labelCls}>{tx.documentLabel}{req}</label>
            <div className="flex gap-2">
              <select
                aria-label={tx.documentTypeLabel}
                value={customerData.documentType}
                onChange={(e) => setCustomerData((prev) => ({ ...prev, documentType: e.target.value as DocumentType }))}
                className={`${selectCls} max-w-[45%]`}
              >
                {DOCUMENT_TYPES.map((d) => <option key={d} value={d}>{tx[`doc_${d}`]}</option>)}
              </select>
              <input
                id="bold-document"
                name="document"
                type="text"
                inputMode={customerData.documentType === "PA" ? "text" : "numeric"}
                autoComplete="off"
                required
                maxLength={BOOKING_LIMITS.document + 6}
                value={customerData.document}
                aria-invalid={documentInvalid}
                aria-describedby={documentInvalid ? "bold-document-error" : "bold-billing-help"}
                onBlur={() => setDocumentTouched(true)}
                onChange={(e) => setCustomerData((prev) => ({ ...prev, document: e.target.value }))}
                className={field}
              />
            </div>
            {documentInvalid && (
              <p id="bold-document-error" className="text-sm text-red-700">{tx.invalidDocumentInline}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="bold-city" className={labelCls}>{tx.cityLabel}{req}</label>
            <input
              id="bold-city"
              name="city"
              type="text"
              autoComplete="address-level2"
              required
              maxLength={BOOKING_LIMITS.city}
              value={customerData.city}
              onChange={(e) => setCustomerData((prev) => ({ ...prev, city: e.target.value }))}
              className={field}
            />
            <p id="bold-billing-help" className="text-xs text-secondary-gray">{tx.billingHelp}</p>
          </div>
        </fieldset>
      )}

      {/* Acompañantes: opcional, para la lista de ingreso */}
      {current === "details" && companions > 0 && (
        <div className="space-y-3 border-t border-near-black/10 pt-3">
          <p className={labelCls}>{tx.stepAttendees}</p>
          <p className="text-sm text-secondary-gray">{tx.attendeesIntro}</p>
          {Array.from({ length: companions }, (_, i) => {
            const a = attendees[i] ?? { name: "", document: "" };
            const legend = tx.attendeeN.replace("{n}", String(i + 1));
            return (
              <fieldset key={i} className="min-w-0 space-y-2" disabled={busy}>
                <legend className={labelCls}>{legend}</legend>
                <input
                  type="text"
                  autoComplete="off"
                  aria-label={`${legend}: ${tx.attendeeName}`}
                  placeholder={tx.attendeeName}
                  maxLength={BOOKING_LIMITS.attendeeName}
                  value={a.name}
                  onChange={(e) => setAttendee(i, { name: e.target.value })}
                  className={field}
                />
                <input
                  type="text"
                  autoComplete="off"
                  aria-label={`${legend}: ${tx.attendeeDocument}`}
                  placeholder={tx.attendeeDocument}
                  maxLength={BOOKING_LIMITS.document + 6}
                  value={a.document}
                  onChange={(e) => setAttendee(i, { document: e.target.value })}
                  className={field}
                />
              </fieldset>
            );
          })}
        </div>
      )}

      {/* Lo último antes de reservar: aceptar las políticas, en una línea discreta */}
      {current === "details" && (
        <div className="space-y-1 text-xs leading-relaxed text-secondary-gray">
          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              required
              disabled={busy}
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-near-black/30 accent-forest-dark"
            />
            <span>
              {tx.acceptBefore}
              <a className={legalLink} href={legal("/politica-de-pagos-y-reservaciones")} target="_blank" rel="noopener">{tx.acceptPayments}</a>
              {", "}
              <a className={legalLink} href={legal("/terminos-y-condiciones")} target="_blank" rel="noopener">{tx.acceptTerms}</a>
              {tx.acceptAnd}
              <a className={legalLink} href={legal("/politica-de-privacidad")} target="_blank" rel="noopener">{tx.acceptPrivacy}</a>
              {"."}
            </span>
          </label>
          <p className="pl-6">
            {tx.acceptNote}{" "}
            <a className={legalLink} href={legal("/autorizaciones")} target="_blank" rel="noopener">{tx.acceptChoices}</a>
          </p>
        </div>
      )}

      </div>

      {errorMsg && (
        <div ref={errorRef} tabIndex={-1} role="alert" className="rounded-lg border border-rausch/25 bg-rausch/10 px-3 py-2.5 text-sm text-near-black">
          {errorMsg}
        </div>
      )}

      <div className="flex gap-2">
        {stepIndex > 0 && (
          <button type="button" onClick={() => goTo(stepIndex - 1)} disabled={busy} className="btn btn-outline">
            {tx.back}
          </button>
        )}
        {isLast ? (
          <button
            type="button"
            onClick={handleReserve}
            disabled={!canSubmit}
            aria-describedby={missing.length ? "bold-missing" : undefined}
            className="btn flex-1"
          >
            {busy ? (
              <span className="inline-flex items-center gap-2"><Spinner /> {tx.checking}</span>
            ) : !boldReady ? tx.loadingGateway : tx.reserveNow}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => goTo(stepIndex + 1)}
            disabled={missing.length > 0}
            aria-describedby={missing.length ? "bold-missing" : undefined}
            className="btn flex-1"
          >
            {tx.continue}
          </button>
        )}
      </div>
      {!busy && missing.length > 0 && (
        <p id="bold-missing" className="text-sm text-secondary-gray" aria-live="polite">
          {tx.missingIntro} {missing.join(", ")}.
        </p>
      )}
    </form>
  );
}

function Spinner() {
  return (
    <svg className="h-5 w-5 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
