/**
 * Athar (أثر) - User Authentication (Phone + Password + SMS OTP + Recovery)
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

  // 1. Login with Username or Phone + Password
  document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!client) return showMsg('لم يتم إعداد Supabase.', 'error');

    const rawId = document.getElementById('loginIdentifier').value.trim();
    const password = document.getElementById('loginPassword').value;
    const btn = document.getElementById('loginSubmitBtn');
    btn.disabled = true;

    try {
      let phone = normalizePhone(rawId);
      if (!phone.startsWith('+')) {
        const { data: resolvedPhone, error: rpcErr } = await client.rpc('get_login_phone_by_username', {
          p_username: rawId
        });
        if (rpcErr || !resolvedPhone) {
          throw new Error('اسم المستخدم غير موجود أو لم يتم تفعيل رقم الهاتف بعد.');
        }
        phone = resolvedPhone;
      }

      const { error } = await client.auth.signInWithPassword({ phone, password });
      if (error) throw error;

      showMsg('تم تسجيل الدخول بنجاح! جاري تحويلك...', 'success');
      window.location.href = '../profile/';
    } catch (err) {
      showMsg(err.message || 'بيانات الدخول غير صحيحة.', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  // 2. Register (Username + Phone + Password + SMS OTP)
  let pendingReg = null;

  document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!client) return showMsg('لم يتم إعداد Supabase.', 'error');

    const username = document.getElementById('regUsername').value.trim();
    const phone = normalizePhone(document.getElementById('regPhone').value);
    const password = document.getElementById('regPassword').value;
    const confirm = document.getElementById('regPasswordConfirm').value;

    if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
      return showMsg('اسم المستخدم يجب أن يكون 3-24 حرفاً إنجليزياً أو أرقام أو _.', 'error');
    }
    if (!/^\+[0-9]{8,16}$/.test(phone)) {
      return showMsg('أدخل رقم موبايل صحيح مع رمز الدولة (مثال: +201012345678).', 'error');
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

      const { error: signUpErr } = await client.auth.signUp({
        phone,
        password,
        options: { data: { username } }
      });
      if (signUpErr) throw signUpErr;

      pendingReg = { username, phone };
      document.getElementById('otpVerifyForm').hidden = false;
      showMsg('تم إرسال كود التحقق عبر SMS إلى رقمك. أدخله بالأسفل لتفعيل الحساب.', 'success');
    } catch (err) {
      showMsg(
        err.message || 'تعذر إرسال كود SMS. تأكد من تفعيل مزود SMS (مثل Twilio) في Supabase.',
        'error'
      );
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('otpVerifyForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!pendingReg || !client) return;
    const token = document.getElementById('regOtpCode').value.trim();
    const btn = document.getElementById('otpVerifyBtn');
    btn.disabled = true;

    try {
      const { data, error } = await client.auth.verifyOtp({
        phone: pendingReg.phone,
        token,
        type: 'sms'
      });
      if (error) throw error;

      if (data?.user) {
        const { error: profErr } = await client.from('profiles').upsert({
          id: data.user.id,
          username: pendingReg.username,
          phone: pendingReg.phone,
          phone_verified: true
        });
        if (profErr) throw profErr;
      }

      showMsg('تم تفعيل حسابك بنجاح! جاري تحويلك لملفك الشخصي...', 'success');
      window.location.href = '../profile/';
    } catch (err) {
      showMsg(err.message || 'كود التحقق غير صحيح أو منتهي الصلاحية.', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  // 3. Password Recovery via SMS OTP
  let recoverPhone = '';

  document.getElementById('recoverRequestForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!client) return;
    recoverPhone = normalizePhone(document.getElementById('recPhone').value);
    const btn = document.getElementById('recSendBtn');
    btn.disabled = true;

    try {
      const { error } = await client.auth.signInWithOtp({ phone: recoverPhone });
      if (error) throw error;
      document.getElementById('recoverResetForm').hidden = false;
      showMsg('تم إرسال كود الاستعادة عبر SMS.', 'success');
    } catch (err) {
      showMsg(err.message || 'تعذر إرسال كود الاستعادة.', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('recoverResetForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!client || !recoverPhone) return;
    const token = document.getElementById('recOtp').value.trim();
    const newPass = document.getElementById('recNewPass').value;
    const confirmPass = document.getElementById('recNewPassConfirm').value;

    if (newPass.length < 8 || newPass !== confirmPass) {
      return showMsg('تأكد من تطابق كلمة المرور الجديدة (8 أحرف على الأقل).', 'error');
    }

    const btn = document.getElementById('recResetBtn');
    btn.disabled = true;

    try {
      const { error: vErr } = await client.auth.verifyOtp({
        phone: recoverPhone,
        token,
        type: 'sms'
      });
      if (vErr) throw vErr;

      const { error: uErr } = await client.auth.updateUser({ password: newPass });
      if (uErr) throw uErr;

      showMsg('تم تحديث كلمة المرور بنجاح!', 'success');
      window.location.href = '../profile/';
    } catch (err) {
      showMsg(err.message || 'تعذر تحديث كلمة المرور.', 'error');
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
