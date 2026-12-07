/**
 * Athar (أثر) - Admin Panel Logic (Protected by Supabase RLS + Verified Email)
 */
(function () {
  'use strict';

  const { client, isConfigured, signInWithGoogle, signOut, revokeAllSessions, getSession, getMyRole, logSecurityEvent, escapeHtml } =
    window.AtharBackend;

  const adminGate = document.getElementById('adminGate');
  const adminDashboard = document.getElementById('adminDashboard');
  const adminGateMessage = document.getElementById('adminGateMessage');
  const adminAuthArea = document.getElementById('adminAuthArea');
  const statusFilter = document.getElementById('statusFilter');

  let allOrders = [];

  function showMsg(el, text, type) {
    if (!el) return;
    el.className = `alert alert-${type}`;
    el.textContent = text;
    el.hidden = false;
  }

  function renderOrders() {
    const list = document.getElementById('adminOrdersList');
    if (!list) return;
    const filter = statusFilter ? statusFilter.value : 'all';
    const filtered = filter === 'all' ? allOrders : allOrders.filter((o) => o.status === filter);

    if (filtered.length === 0) {
      list.innerHTML = `<p style="color:var(--text-muted);">لا توجد طلبات مطابقة.</p>`;
      return;
    }

    list.innerHTML = filtered
      .map((o) => {
        const created = new Date(o.created_at).toLocaleString('ar-EG');
        return `
          <article class="order-item" data-order-id="${escapeHtml(o.id)}">
            <div style="flex:1;min-width:260px;">
              <div style="display:flex;gap:0.65rem;flex-wrap:wrap;align-items:center;margin-bottom:0.4rem;">
                <strong>${escapeHtml(o.client_name)}</strong>
                <span class="section-badge" style="margin:0;">${escapeHtml(o.website_type)}</span>
                <span style="font-size:0.85rem;color:var(--text-muted);">${escapeHtml(o.user_email)}</span>
              </div>
              <p style="margin:0 0 0.4rem;">${escapeHtml(o.description)}</p>
              <div style="font-size:0.85rem;color:var(--text-muted);display:flex;gap:1rem;flex-wrap:wrap;">
                <span>واتساب: <strong dir="ltr">${escapeHtml(o.whatsapp_number)}</strong></span>
                <span>الألوان: ${escapeHtml(o.preferred_colors || 'غير محدد')}</span>
                <span>الموعد: ${escapeHtml(o.deadline || 'مرن')}</span>
                <span>تاريخ الإنشاء: ${escapeHtml(created)}</span>
              </div>
              ${o.logo_path ? `<div style="margin-top:0.5rem;"><button type="button" class="btn btn-outline btn-sm" data-view-file="${escapeHtml(o.logo_path)}">عرض الملف المرفق</button></div>` : ''}
            </div>
            <div style="min-width:250px;display:flex;flex-direction:column;gap:0.5rem;">
              <select class="form-control" data-order-status="${escapeHtml(o.id)}">
                <option value="جديد" ${o.status === 'جديد' ? 'selected' : ''}>جديد</option>
                <option value="قيد التنفيذ" ${o.status === 'قيد التنفيذ' ? 'selected' : ''}>قيد التنفيذ</option>
                <option value="تم التسليم" ${o.status === 'تم التسليم' ? 'selected' : ''}>تم التسليم</option>
              </select>
              <input type="text" class="form-control" placeholder="ملاحظة للعميل..." value="${escapeHtml(o.admin_notes || '')}" data-order-notes="${escapeHtml(o.id)}">
              <button type="button" class="btn btn-primary btn-sm" data-save-order="${escapeHtml(o.id)}">حفظ التحديث</button>
              <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
                <button type="button" class="btn btn-outline btn-sm" style="flex:1;" data-notify-wa="${escapeHtml(o.id)}" data-wa-num="${escapeHtml(o.whatsapp_number)}" data-client-name="${escapeHtml(o.client_name)}">إرسال واتساب</button>
                <button type="button" class="btn btn-outline btn-sm" style="flex:1;" data-notify-mail="${escapeHtml(o.id)}" data-client-email="${escapeHtml(o.user_email)}" data-client-name="${escapeHtml(o.client_name)}">إرسال Gmail</button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    list.querySelectorAll('[data-save-order]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.saveOrder;
        const newStatus = list.querySelector(`[data-order-status="${id}"]`).value;
        const newNotes = list.querySelector(`[data-order-notes="${id}"]`).value.trim();
        btn.disabled = true;
        btn.textContent = 'جاري الحفظ...';
        const { error } = await client
          .from('orders')
          .update({ status: newStatus, admin_notes: newNotes })
          .eq('id', id);
        btn.disabled = false;
        if (error) {
          btn.textContent = 'حفظ التحديث';
          alert('خطأ في التحديث: ' + error.message);
        } else {
          btn.textContent = 'تم الحفظ ✓';
          setTimeout(() => { btn.textContent = 'حفظ التحديث'; }, 2000);
        }
      });
    });

    list.querySelectorAll('[data-notify-wa]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.notifyWa;
        const rawNum = (btn.dataset.waNum || '').replace(/[^\d]/g, '');
        const waNum = rawNum.startsWith('0') ? '20' + rawNum.slice(1) : rawNum;
        const name = btn.dataset.clientName || '';
        const status = list.querySelector(`[data-order-status="${id}"]`).value;
        const notes = list.querySelector(`[data-order-notes="${id}"]`).value.trim();
        const text = `أهلاً ${name}، تحديث بخصوص طلب موقعك في أثر (Athar):\nالحالة الحالية: ${status}${notes ? `\nملاحظة: ${notes}` : ''}\nتابع طلبك من هنا: https://ykh18278-debug.github.io/athar/#my-orders`;
        window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
      });
    });

    list.querySelectorAll('[data-notify-mail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.notifyMail;
        const email = btn.dataset.clientEmail || '';
        const name = btn.dataset.clientName || '';
        const status = list.querySelector(`[data-order-status="${id}"]`).value;
        const notes = list.querySelector(`[data-order-notes="${id}"]`).value.trim();
        const subject = `تحديث طلب موقعك في أثر (Athar) - ${status}`;
        const body = `أهلاً ${name}،\n\nتم تحديث حالة طلبك إلى: ${status}${notes ? `\nملاحظة الإدارة: ${notes}` : ''}\n\nيمكنك متابعة طلبك في أي وقت من صفحة طلباتي:\nhttps://ykh18278-debug.github.io/athar/#my-orders`;
        window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      });
    });

    list.querySelectorAll('[data-view-file]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const path = btn.dataset.viewFile;
        const { data, error } = await client.storage.from('order-files').createSignedUrl(path, 120);
        if (error || !data?.signedUrl) {
          alert('تعذر فتح الملف: ' + (error?.message || 'غير متاح'));
          return;
        }
        window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
      });
    });
  }

  function renderServicesEditor(services) {
    const container = document.getElementById('adminServicesList');
    if (!container) return;

    container.innerHTML = services
      .map((s) => `
        <form class="panel" data-service-form="${escapeHtml(s.slug)}">
          <h3 style="margin-top:0;color:#FFFFFF;">${escapeHtml(s.slug)}</h3>
          <div class="form-group" style="margin-bottom:0.75rem;">
            <label>العنوان</label>
            <input type="text" name="title" class="form-control" value="${escapeHtml(s.title)}" required>
          </div>
          <div class="form-group" style="margin-bottom:0.75rem;">
            <label>الوصف المختصر</label>
            <input type="text" name="subtitle" class="form-control" value="${escapeHtml(s.subtitle)}" required>
          </div>
          <div class="form-group" style="margin-bottom:0.75rem;">
            <label>السعر</label>
            <input type="text" name="price_label" class="form-control" value="${escapeHtml(s.price_label)}" required>
          </div>
          <div class="form-group" style="margin-bottom:0.75rem;">
            <label>رابط الصورة</label>
            <input type="text" name="image_url" class="form-control" value="${escapeHtml(s.image_url)}" required>
          </div>
          <div class="form-group" style="margin-bottom:0.75rem;">
            <label>لون الباقة (Hex)</label>
            <input type="text" name="theme_color" class="form-control" value="${escapeHtml(s.theme_color)}" pattern="^#[0-9A-Fa-f]{6}$" required>
          </div>
          <div class="form-group" style="margin-bottom:0.75rem;">
            <label>المميزات (ميزة في كل سطر)</label>
            <textarea name="features" class="form-control" rows="4">${escapeHtml((s.features || []).join('\n'))}</textarea>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">حفظ الخدمة</button>
        </form>
      `)
      .join('');

    container.querySelectorAll('[data-service-form]').forEach((form) => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const slug = form.dataset.serviceForm;
        const fd = new FormData(form);
        const features = String(fd.get('features') || '')
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean);

        const { error } = await client
          .from('services')
          .update({
            title: String(fd.get('title')).trim(),
            subtitle: String(fd.get('subtitle')).trim(),
            price_label: String(fd.get('price_label')).trim(),
            image_url: String(fd.get('image_url')).trim(),
            theme_color: String(fd.get('theme_color')).trim(),
            features
          })
          .eq('slug', slug);

        if (error) {
          alert('خطأ في حفظ الخدمة: ' + error.message);
        } else {
          alert('تم حفظ الخدمة بنجاح.');
        }
      });
    });
  }

  async function loadAdminData() {
    if (!client) return;
    const [{ data: orders, error: oErr }, { data: services }, { data: settingsRow }] = await Promise.all([
      client.from('orders').select('*').order('created_at', { ascending: false }),
      client.from('services').select('*').order('sort_order', { ascending: true }),
      client.from('site_settings').select('value').eq('key', 'general').maybeSingle()
    ]);

    if (oErr) {
      document.getElementById('adminOrdersList').innerHTML =
        `<div class="alert alert-error">رفضت قاعدة البيانات الوصول (RLS): ${escapeHtml(oErr.message)}</div>`;
    } else {
      allOrders = orders || [];
      const countBadge = document.getElementById('ordersCountBadge');
      const statTotal = document.getElementById('statTotalOrders');
      const statNew = document.getElementById('statNewOrders');
      const statProg = document.getElementById('statProgressOrders');
      if (countBadge) countBadge.textContent = String(allOrders.length);
      if (statTotal) statTotal.textContent = String(allOrders.length);
      if (statNew) statNew.textContent = String(allOrders.filter((x) => x.status === 'جديد').length);
      if (statProg) statProg.textContent = String(allOrders.filter((x) => x.status === 'قيد التنفيذ').length);
      renderOrders();
    }

    if (Array.isArray(services)) {
      renderServicesEditor(services);
    }

    if (settingsRow && settingsRow.value) {
      const v = settingsRow.value;
      document.getElementById('setHeroHeadline').value = v.hero_headline || '';
      document.getElementById('setHeroSubtitle').value = v.hero_subtitle || '';
      document.getElementById('setHeroCta').value = v.hero_cta || '';
      document.getElementById('setPrimaryColor').value = v.primary_color || '#14315C';
      document.getElementById('setAccentColor').value = v.accent_color || '#D9A566';
      document.getElementById('setWhatsapp').value = v.contact_whatsapp || '';
      document.getElementById('setEmail').value = v.contact_email || '';
    }
  }

  async function loadAdmins() {
    const list = document.getElementById('adminsList');
    if (!list || !client) return;
    const { data, error } = await client.from('admin_roles').select('*').order('created_at', { ascending: false });
    if (error) {
      list.innerHTML = `<div class="alert alert-error">${escapeHtml(error.message)}</div>`;
      return;
    }
    if (!data || data.length === 0) {
      list.innerHTML = `<p style="color:var(--text-muted);margin:0;">لا يوجد مشرفون مضافون حالياً.</p>`;
      return;
    }
    list.innerHTML = data
      .map((a) => `
        <article class="order-item">
          <div>
            <strong style="color:#FFFFFF;">${escapeHtml(a.email)}</strong>
            <div style="font-size:0.84rem;color:var(--text-muted);margin-top:0.25rem;">
              الصلاحيات:
              ${a.can_manage_orders ? 'الطلبات ✓ ' : ''}
              ${a.can_manage_services ? 'الخدمات ✓ ' : ''}
              ${a.can_manage_settings ? 'الإعدادات ✓ ' : ''}
              ${a.can_view_audit ? 'سجل الأمان ✓' : ''}
            </div>
          </div>
          <button type="button" class="btn btn-danger btn-sm" data-remove-admin="${escapeHtml(a.email)}">إزالة الصلاحية</button>
        </article>
      `)
      .join('');

    list.querySelectorAll('[data-remove-admin]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const email = btn.dataset.removeAdmin;
        if (!confirm(`هل تريد إزالة صلاحيات المشرف ${email}؟`)) return;
        const { error: delErr } = await client.from('admin_roles').delete().eq('email', email);
        if (delErr) alert(delErr.message);
        else {
          await loadAdmins();
          await loadAuditLogs();
        }
      });
    });
  }

  async function loadAuditLogs() {
    const list = document.getElementById('auditLogsList');
    if (!list || !client) return;
    const { data, error } = await client
      .from('security_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(25);
    if (error) {
      list.innerHTML = `<div class="alert alert-error">${escapeHtml(error.message)}</div>`;
      return;
    }
    if (!data || data.length === 0) {
      list.innerHTML = `<p style="color:var(--text-muted);margin:0;">لا توجد سجلات أمنية بعد.</p>`;
      return;
    }
    list.innerHTML = data
      .map((l) => `
        <article class="order-item" style="padding:0.85rem 1rem;">
          <div>
            <strong style="color:var(--blue-bright);">${escapeHtml(l.action)}</strong>
            <span style="color:var(--text-muted);font-size:0.85rem;margin-inline:0.5rem;">${escapeHtml(l.actor_email || '')}</span>
            ${l.target ? `<span style="color:#FFFFFF;font-size:0.85rem;">→ ${escapeHtml(l.target)}</span>` : ''}
          </div>
          <span style="font-size:0.8rem;color:var(--text-muted);">${escapeHtml(new Date(l.created_at).toLocaleString('ar-EG'))}</span>
        </article>
      `)
      .join('');
  }

  async function handleSession(session) {
    const user = session ? session.user : null;

    if (!isConfigured()) {
      showMsg(adminGateMessage, 'يرجى إعداد مفاتيح Supabase في assets/js/config.js أولاً.', 'error');
      return;
    }

    if (!user) {
      adminGate.hidden = false;
      adminDashboard.hidden = true;
      adminAuthArea.innerHTML = `<a href="../" class="btn btn-outline btn-sm">العودة للموقع</a>`;
      return;
    }

    const emailLabel = document.getElementById('adminEmailLabel');
    const avatarLetter = document.getElementById('adminAvatarLetter');
    if (emailLabel) emailLabel.textContent = user.email || '';
    if (avatarLetter && user.email) avatarLetter.textContent = user.email[0].toUpperCase();

    document.getElementById('adminSignOutBtn')?.addEventListener('click', () => signOut());

    const roleInfo = await getMyRole();
    const role = roleInfo?.role || 'user';
    const perms = roleInfo?.permissions || {};

    if (role !== 'owner' && role !== 'admin') {
      adminGate.hidden = false;
      adminDashboard.hidden = true;
      await logSecurityEvent('SUSPICIOUS_ACCESS', '/admin/', { email: user.email });
      showMsg(adminGateMessage, 'هذا الحساب غير مصرح له بالدخول إلى لوحة الإدارة.', 'error');
      return;
    }

    adminGate.hidden = true;
    adminDashboard.hidden = false;

    const roleBadge = document.getElementById('roleBadge');
    if (roleBadge) {
      roleBadge.textContent = role === 'owner' ? 'المالك (Owner)' : 'مشرف (Admin)';
    }

    document.getElementById('navAdminsTab').hidden = role !== 'owner';
    document.getElementById('navOrdersTab').hidden = !perms.orders;
    document.getElementById('navServicesTab').hidden = !perms.services;
    document.getElementById('navSettingsTab').hidden = !perms.settings;
    document.getElementById('navAuditTab').hidden = !perms.audit;

    document.querySelectorAll('[data-admin-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.adminTab;
        document.querySelectorAll('[data-admin-tab]').forEach((t) => t.classList.toggle('active', t === tab));
        document.querySelectorAll('.admin-tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${target}`));
      });
    });

    await logSecurityEvent('LOGIN_SUCCESS', '/admin/', { role });
    loadAdminData();
    loadAdminMenu();
    if (role === 'owner') loadAdmins();
    if (perms.audit) loadAuditLogs();
  }

  async function loadAdminMenu() {
    const list = document.getElementById('adminMenuList');
    if (!list || !client) return;
    const { data, error } = await client
      .from('menu_items')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error) {
      list.innerHTML = `<div class="alert alert-info">لتفعيل إدارة المنيو، شغّل ملف <code>supabase/menu.sql</code> في Supabase SQL Editor.</div>`;
      return;
    }
    list.innerHTML = (data || [])
      .map((m) => `
        <article class="order-item">
          <div style="flex:1;min-width:220px;">
            <strong style="color:#FFFFFF;">${escapeHtml(m.name)}</strong>
            <span class="section-badge" style="margin-inline:0.4rem;">${escapeHtml(m.category)}</span>
            <div style="font-size:0.84rem;color:var(--text-muted);">${escapeHtml(m.description || '')}</div>
          </div>
          <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap;">
            <input type="text" class="form-control" style="width:200px;" placeholder="رابط الصورة..." value="${escapeHtml(m.image_url || '')}" data-inline-img="${escapeHtml(m.id)}" dir="ltr">
            <input type="number" class="form-control" style="width:95px;" value="${escapeHtml(m.price)}" data-inline-price="${escapeHtml(m.id)}">
            <button type="button" class="btn btn-primary btn-sm" data-save-price="${escapeHtml(m.id)}">حفظ</button>
            <button type="button" class="btn btn-outline btn-sm" data-toggle-avail="${escapeHtml(m.id)}" data-avail="${m.is_available}">${m.is_available ? 'متوفر ✓' : 'نفذ ✕'}</button>
            <button type="button" class="btn btn-danger btn-sm" data-del-menu="${escapeHtml(m.id)}">حذف</button>
          </div>
        </article>
      `)
      .join('');

    list.querySelectorAll('[data-save-price]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.savePrice;
        const price = parseFloat(list.querySelector(`[data-inline-price="${id}"]`).value);
        const image_url = list.querySelector(`[data-inline-img="${id}"]`).value.trim();
        await client.from('menu_items').update({ price, image_url }).eq('id', id);
        btn.textContent = 'تم ✓';
        setTimeout(() => { btn.textContent = 'حفظ'; }, 1500);
      });
    });

    list.querySelectorAll('[data-toggle-avail]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.toggleAvail;
        const next = btn.dataset.avail !== 'true';
        await client.from('menu_items').update({ is_available: next }).eq('id', id);
        await loadAdminMenu();
      });
    });

    list.querySelectorAll('[data-del-menu]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await client.from('menu_items').delete().eq('id', btn.dataset.delMenu);
        await loadAdminMenu();
      });
    });
  }

  document.getElementById('addMenuItemForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!client) return;
    const name = document.getElementById('menuName').value.trim();
    const category = document.getElementById('menuCategory').value;
    const price = parseFloat(document.getElementById('menuPrice').value);
    const description = document.getElementById('menuDesc').value.trim();
    const image_url = document.getElementById('menuImage').value.trim();
    const { error } = await client.from('menu_items').insert({ name, category, price, description, image_url, is_available: true });
    if (error) alert(error.message);
    else {
      document.getElementById('addMenuItemForm').reset();
      await loadAdminMenu();
    }
  });

  document.getElementById('addAdminForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('newAdminEmail').value.trim().toLowerCase();
    if (!email) return;
    const { error } = await client.from('admin_roles').upsert({
      email,
      role: 'admin',
      can_manage_orders: document.getElementById('permOrders').checked,
      can_manage_services: document.getElementById('permServices').checked,
      can_manage_settings: document.getElementById('permSettings').checked,
      can_view_audit: document.getElementById('permAudit').checked
    });
    if (error) {
      alert('خطأ: ' + error.message);
    } else {
      document.getElementById('addAdminForm').reset();
      await loadAdmins();
      await loadAuditLogs();
    }
  });

  document.getElementById('revokeAllSessionsBtn')?.addEventListener('click', async () => {
    if (!confirm('هل تريد إنهاء جميع الجلسات النشطة على كل الأجهزة؟')) return;
    await revokeAllSessions();
  });

  document.getElementById('adminLoginBtn')?.addEventListener('click', async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      showMsg(adminGateMessage, err.message, 'error');
    }
  });

  document.getElementById('refreshAdminBtn')?.addEventListener('click', loadAdminData);
  statusFilter?.addEventListener('change', renderOrders);

  document.getElementById('siteSettingsForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('settingsMsg');
    const payload = {
      hero_headline: document.getElementById('setHeroHeadline').value.trim(),
      hero_subtitle: document.getElementById('setHeroSubtitle').value.trim(),
      hero_cta: document.getElementById('setHeroCta').value.trim(),
      primary_color: document.getElementById('setPrimaryColor').value.trim(),
      accent_color: document.getElementById('setAccentColor').value.trim(),
      contact_whatsapp: document.getElementById('setWhatsapp').value.trim(),
      contact_email: document.getElementById('setEmail').value.trim()
    };

    const { error } = await client
      .from('site_settings')
      .upsert({ key: 'general', value: payload });

    if (error) {
      showMsg(msgEl, 'تعذر حفظ الإعدادات: ' + error.message, 'error');
    } else {
      showMsg(msgEl, 'تم حفظ الإعدادات العامة بنجاح.', 'success');
    }
  });

  (async function init() {
    const urlErr = window.AtharBackend.getUrlAuthError && window.AtharBackend.getUrlAuthError();
    if (urlErr) {
      showMsg(adminGateMessage, 'خطأ من تسجيل الدخول: ' + urlErr, 'error');
    }
    const session = await getSession();
    handleSession(session);
    if (client) {
      client.auth.onAuthStateChange((_event, s) => handleSession(s));
    }
  })();
})();
