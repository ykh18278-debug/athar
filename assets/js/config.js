/**
 * Athar (أثر) - Public Frontend Configuration
 *
 * SECURITY NOTE:
 * Only the public Supabase URL and public `anon` key belong here.
 * NEVER put `service_role` or any secret key in frontend files.
 */
window.ATHAR_CONFIG = {
  // Replace with your Supabase Project URL and public anon key
  SUPABASE_URL: 'https://rwmjjbnkulflfprlcnof.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_fNK74qsdGi_ZNVI-0WT9RA_BFmIaShr',

  // Must match the email in supabase/setup.sql -> public.is_admin()
  ADMIN_EMAIL: 'ykh18278@gmail.com',

  // Optional: Google Analytics 4 Measurement ID (e.g. 'G-XXXXXXXXXX')
  GA_MEASUREMENT_ID: '',

  // Theme colors
  COLORS: {
    background: '#F5F7FA',
    text: '#1F2A37',
    primary: '#14315C',
    accent: '#D9A566',
    types: {
      restaurant: '#1E3A5F',
      portfolio: '#2B2F6B',
      teacher: '#1F4E79'
    }
  }
};
