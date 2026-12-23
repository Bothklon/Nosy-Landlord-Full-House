/**
 * Supabase Cloud Save Configuration (Nosy Landlord: Full House — Bothklon-cloud)
 * Uses Supabase public Publishable Key (sb_publishable_...) sent only via the `apikey` header.
 * NEVER put sb_secret_..., service_role key, or any database password in client-side code.
 */

export const CLOUD_CONFIG = Object.freeze({
  url: 'https://pmnhkdflyivygleiqvxq.supabase.co',
  publishableKey: 'sb_publishable_QcqtioAg5jk9_xVClMu2mg_-M0E1HSL',
  gameId: 'nosy-landlord',
  maxSaveChars: 600000,
});
