/**
 * Athar (أثر) - Shared Supabase Client, Auth, and Security Helpers
 */
(function () {
  'use strict';

  // Enforce HTTPS on non-local hosts
  if (
    window.location.protocol === 'http:' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    window.location.replace(window.location.href.replace('http://', 'https://'));
  }

  const cfg = window.ATHAR_CONFIG || {};

  function isConfigured() {
    return (
      typeof cfg.SUPABASE_URL === 'string' &&
      cfg.SUPABASE_URL.startsWith('https://') &&
      !cfg.SUPABASE_URL.includes('YOUR_PROJECT_ID') &&
      typeof cfg.SUPABASE_ANON_KEY === 'string' &&
      cfg.SUPABASE_ANON_KEY.length > 20 &&
      !cfg.SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY')
    );
  }

  let client = null;
  if (isConfigured() && window.supabase && typeof window.supabase.createClient === 'function') {
    client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: {
        flowType: 'implicit',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  }

  function getCleanRedirectUrl() {
    return window.location.origin + window.location.pathname;
  }

  async function signInWithGoogle() {
    if (!client) {
      throw new Error('لم يتم إعداد Supabase بعد. راجع ملف assets/js/config.js و README.md.');
    }
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getCleanRedirectUrl(),
        queryParams: {
          prompt: 'select_account'
        }
      }
    });
    if (error) throw error;
  }

  async function signOut() {
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) throw error;
  }

  async function revokeAllSessions() {
    if (!client) return;
    await logSecurityEvent('SESSIONS_REVOKED', 'global', {});
    const { error } = await client.auth.signOut({ scope: 'global' });
    if (error) throw error;
  }

  async function getSession() {
    if (!client) return null;
    const { data, error } = await client.auth.getSession();
    if (error) return null;
    return data.session;
  }

  async function getMyRole() {
    if (!client) return { role: 'anon', permissions: {} };
    const { data, error } = await client.rpc('get_my_role');
    if (!error && data) return data;

    // Fallback to backend is_admin() RPC if rbac_security.sql hasn't been run yet
    const { data: isAdm, error: admErr } = await client.rpc('is_admin');
    if (!admErr && isAdm === true) {
      return {
        role: 'owner',
        permissions: { orders: true, services: true, settings: true, audit: false, manage_admins: false }
      };
    }
    return { role: 'user', permissions: {} };
  }

  async function logSecurityEvent(action, target = '', details = {}) {
    if (!client) return;
    try {
      const session = await getSession();
      if (!session?.user) return;
      await client.from('security_audit_logs').insert({
        actor_id: session.user.id,
        actor_email: session.user.email,
        action,
        target,
        details
      });
    } catch (_) {
      // Non-blocking audit log
    }
  }

  function isAdminUser() {
    // Deprecated synchronous check; UI uses getMyRole() backed by DB RLS.
    return false;
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initAnalytics() {
    const gaId = (cfg.GA_MEASUREMENT_ID || '').trim();
    if (!gaId || !gaId.startsWith('G-')) return;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(gaId);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('js', new Date());
    gtag('config', gaId);
  }

  initAnalytics();

  function getUrlAuthError() {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const searchParams = new URLSearchParams(window.location.search);
    return (
      searchParams.get('error_description') ||
      hashParams.get('error_description') ||
      searchParams.get('error') ||
      hashParams.get('error') ||
      null
    );
  }

  window.AtharBackend = {
    client,
    isConfigured,
    signInWithGoogle,
    signOut,
    revokeAllSessions,
    getSession,
    getMyRole,
    logSecurityEvent,
    isAdminUser,
    escapeHtml,
    getUrlAuthError
  };
})();
