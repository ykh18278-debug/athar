/**
 * Athar (أثر) - User Authentication (Username / Phone / Email + Password)
 */
(function () {
  'use strict';

  const { client, signInWithGoogle, getSession } = window.AtharBackend;
  const authMsg = document.getElementById('authMsg');

  function showMsg(text, type) {
    if (!authMsg) return;
    authMsg.className = `alert alert-${type}`;
    authMsg.textContent = text;
    authMsg.hidden = false;
  }

  function normalizePhone(raw) {
    let p = String(raw || '').trim().replace(/[\s\-()]/g, '');
    if (/^01[0-9]{9}$/.test(p)) p = '+20' + p.slice(1);
    return p;
  }

  // Tab switching
  document.querySelectorAll('[data-auth-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.authTab;
      document.querySelectorAll('[data-auth-tab]').forEach((t) => t.classList.toggle('active', t === tab));
      document.querySelectorAll('.auth-pane').forEach((p) => p.classList.toggle('active', p.id === `pane-${target}`));
      if (authMsg) authMsg.hidden = true;
    });
  });

  // Google Sign-In
  document.getElementById('googleAuthBtn')?.addEventListener('click', async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      showMsg(err.message || 'تعذر تسجيل الدخول بـ Google.', 'error');
    }
  });

  // 1. Login with Username, Phone, or Email + Password
  document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!client) return showMsg('لم يتم إعداد Supabase.', 'error');

    const rawId = document.getElementById('loginIdentifier').value.trim();
    const password = document.getElementById('loginPassword').value;
    const btn = document.getElementById('loginSubmitBtn');
    btn.disabled = true;

    try {
      let email = rawId;
      if (!rawId.includes('@')) {
        const lookup = rawId.startsWith('01') || rawId.startsWith('+') ? normalizePhone(rawId) : rawId;
        const { data: resolvedEmail, error: rpcErr } = await client.rpc('get_login_email_by_identifier', {
          p_identifier: lookup
        });
        if (rpcErr || !resolvedEmail) {
          throw new Error('اسم المستخدم أو رقم الموبايل غير مسجل.');
        }
        email = resolvedEmail;
      }

      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;

      showMsg('تم تسجيل الدخول بنجاح! جاري تحويلك...', 'success');
      window.location.href = '../profile/';
    } catch (err) {
      showMsg(err.message || 'بيانات الدخول غير صحيحة.', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  // 2. Register (Unique Username + Unique Phone + Email + Password)
  document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!client) return showMsg('لم يتم إعداد Supabase.', 'error');

    const username = document.getElementById('regUsername').value.trim();
    const phone = normalizePhone(document.getElementById('regPhone').value);
    const email = document.getElementById('regEmail').value.trim().toLowerCase();
    const password = document.getElementById('regPassword').value;
    const confirm = document.getElementById('regPasswordConfirm').value;

    if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
      return showMsg('اسم المستخدم يجب أن يكون 3-24 حرفاً إنجليزياً أو أرقام أو _.', 'error');
    }
    if (!/^\+?[0-9]{8,16}$/.test(phone)) {
      return showMsg('أدخل رقم موبايل صحيح (مثال: +201012345678).', 'error');
    }
    if (!email.includes('@')) {
      return showMsg('أدخل بريداً إلكترونياً صحيحاً.', 'error');
    }
    if (password.length < 8) {
      return showMsg('كلمة المرور يجب أن تكون 8 أحرف على الأقل.', 'error');
    }
    if (password !== confirm) {
      return showMsg('كلمتا المرور غير متطابقتين.', 'error');
    }

    const btn = document.getElementById('regSubmitBtn');
    btn.disabled = true;

    try {
      const { data: avail, error: availErr } = await client.rpc('check_registration_availability', {
        p_username: username,
        p_phone: phone
      });
      if (availErr) throw availErr;
      if (avail?.username_taken) throw new Error('اسم المستخدم مسجل بالفعل. اختر اسماً آخر.');
      if (avail?.phone_taken) throw new Error('رقم الموبايل مسجل بالفعل لحساب آخر.');

      const { data, error: signUpErr } = await client.auth.signUp({
        email,
        password,
        options: {
          data: { username, phone },
          emailRedirectTo: window.location.origin + window.location.pathname.replace(/\/auth\/.*$/, '/profile/')
        }
      });
      if (signUpErr) throw signUpErr;

      if (data?.user) {
        const { error: profErr } = await client.from('profiles').upsert({
          id: data.user.id,
          username,
          phone,
          email,
          phone_verified: false
        });
        if (profErr) throw profErr;
      }

      if (data?.session) {
        showMsg('تم إنشاء حسابك بنجاح! جاري تحويلك...', 'success');
        window.location.href = '../profile/';
      } else {
        showMsg('تم إنشاء الحساب! افحص بريدك الإلكتروني لتأكيد الحساب ثم سجّل الدخول.', 'success');
      }
    } catch (err) {
      showMsg(err.message || 'تعذر إنشاء الحساب. تأكد من تشغيل supabase/auth_ratings.sql.', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  // 3. Password Recovery via Email
  document.getElementById('recoverRequestForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!client) return;
    const email = document.getElementById('recEmail').value.trim().toLowerCase();
    const btn = document.getElementById('recSendBtn');
    btn.disabled = true;

    try {
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + window.location.pathname
      });
      if (error) throw error;
      showMsg('تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.', 'success');
    } catch (err) {
      showMsg(err.message || 'تعذر إرسال رابط الاستعادة.', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  // Redirect if already signed in
  (async function () {
    const session = await getSession();
    if (session?.user) {
      window.location.href = '../profile/';
    }
  })();
})();
