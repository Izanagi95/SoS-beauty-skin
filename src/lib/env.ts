/** Configurazione letta dalle variabili d'ambiente. Ogni servizio esterno è opzionale. */
export const env = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  geminiModel: process.env.GEMINI_MODEL ?? "gemini-flash-lite-latest",
  adminEmails: (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  /** Registrazioni via email aperte. Tenerlo spento finché non c'è un SMTP vero. */
  emailSignup: process.env.ALLOW_EMAIL_SIGNUP === "1",
  awinPublisherId: process.env.AWIN_PUBLISHER_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
};

export const features = {
  /** Supabase configurato → login reale e storage su Supabase. */
  supabase: Boolean(env.supabaseUrl && env.supabaseAnonKey),
  /** Chiave LLM presente → riassunti IA attivi. */
  ai: Boolean(env.geminiApiKey),
  /**
   * Login di sviluppo (senza Supabase, solo email). Mai attivo se Supabase è configurato.
   * In una build di produzione si attiva solo con ALLOW_DEV_AUTH=1 (usato dai test e2e):
   * non impostarlo mai sul server pubblico.
   */
  get devAuth() {
    if (this.supabase) return false;
    if (!env.isProduction) return true;
    // Anche con ALLOW_DEV_AUTH=1, solo se il sito gira su localhost
    const host = new URL(env.siteUrl).hostname;
    return process.env.ALLOW_DEV_AUTH === "1" && (host === "localhost" || host === "127.0.0.1");
  },
};

/** Recensioni approvate necessarie prima di generare un riassunto. */
export const MIN_REVIEWS_FOR_SUMMARY = 5;
