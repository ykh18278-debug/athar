/**
 * Athar (أثر) - Main Frontend Application Logic
 */
(function () {
  'use strict';

  const { client, isConfigured, signInWithGoogle, signOut, getSession, isAdminUser, escapeHtml } =
    window.AtharBackend;

  // --------------------------------------------------------------------------
  // 1. Weak-device / reduced-motion detection for 3D fallback
  // --------------------------------------------------------------------------
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lowCores = navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2;
  const lowMemory = navigator.deviceMemory && navigator.deviceMemory <= 2;
  if (prefersReducedMotion || lowCores || lowMemory) {
    document.documentElement.classList.add('low-power-device');
  }

  // Subtle 3D tilt on capable desktop devices
  const deviceStage = document.getElementById('deviceStage');
  const deviceCluster = document.getElementById('deviceCluster');
  if (deviceStage && deviceCluster && !document.documentElement.classList.contains('low-power-device')) {
    deviceStage.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      const rect = deviceStage.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      const rotateY = (x * 10).toFixed(2);
      const rotateX = (-y * 8).toFixed(2);
      deviceCluster.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });
    deviceStage.addEventListener('pointerleave', function () {
      deviceCluster.style.transform = 'rotateX(0deg) rotateY(0deg)';
    });
  }

  // --------------------------------------------------------------------------
  // 2. Default Data (used immediately and overridden by Supabase if configured)
  // --------------------------------------------------------------------------
  const DEFAULT_SERVICES = [
    {
      slug: 'restaurant',
      title: 'مواقع المطاعم والكافيهات',
      subtitle: 'منيو رقمي جذاب يسهّل على عملائك الطلب مباشرة عبر واتساب',
      features: [
        'منيو تفاعلي بالأسعار والصور',
        'زر طلب مباشر عبر واتساب',
        'خريطة وموقع المطعم وساعات العمل',
        'تصميم متجاوب وسريع على الموبايل'
      ],
      price_label: 'تبدأ من 2500 ج.م',
      image_url: './assets/images/service-restaurant.webp',
      theme_color: '#1E3A5F'
    },
    {
      slug: 'portfolio',
      title: 'مواقع البورتفوليو الشخصية',
      subtitle: 'اعرض أعمالك ومهاراتك بشكل احترافي يترك انطباعاً قوياً',
      features: [
        'معرض أعمال منظم بتفاصيل كل مشروع',
        'نبذة شخصية احترافية وسيرة ذاتية',
        'روابط التواصل ونموذج مراسلة سريع',
        'هوية بصرية تعكس شخصيتك'
      ],
      price_label: 'تبدأ من 2000 ج.م',
      image_url: './assets/images/service-portfolio.webp',
      theme_color: '#2B2F6B'
    },
    {
      slug: 'teacher',
      title: 'مواقع المدرسين والسناتر التعليمية',
      subtitle: 'نظم مواعيد حصصك، حجوزات الطلاب، ومذكرات المراجعة في مكان واحد',
      features: [
        'جداول الحصص والمجموعات الدراسية',
        'نموذج حجز حصص أونلاين أو بالسنتر',
        'قسم تحميل المذكرات والملخصات',
        'تنبيهات ومعلومات التواصل للطلاب وأولياء الأمور'
      ],
      price_label: 'تبدأ من 2800 ج.م',
      image_url: './assets/images/service-teacher.webp',
      theme_color: '#1F4E79'
    }
  ];

  const WORK_EXAMPLES = {
    restaurant: {
      title: 'مطعم وكافيه لقمة هنية',
      badge: 'نموذج تجريبي',
      image: './assets/images/work-restaurant.webp',
      alt: 'نموذج تجريبي لموقع مطعم يعرض المنيو والطلب عبر واتساب',
      summary: 'منيو رقمي مقسم حسب الأصناف مع صور عالية الجودة وزر طلب فوري على واتساب وموقع المطعم على الخريطة.',
      highlights: ['قائمة طعام مصنفة بالأسعار', 'سلة طلبات ترسل تلقائياً إلى واتساب', 'خريطة تفاعلية وساعات العمل']
    },
    portfolio: {
      title: 'بورتفوليو المصور والمصمم كريم',
      badge: 'نموذج تجريبي',
      image: './assets/images/work-portfolio.webp',
      alt: 'نموذج تجريبي لموقع بورتفوليو شخصي يعرض الأعمال والنبذة الشخصية',
      summary: 'معرض أعمال أنيق سريع التصفح مع نبذة تعريفية، آراء العملاء، ووسائل تواصل مباشرة.',
      highlights: ['معرض صور وفيديو سريع التحميل', 'صفحة نبذة وخبرات مهنية', 'نموذج تواصل وروابط اجتماعية']
    },
    teacher: {
      title: 'منصة أ. محمود للفيزياء والسنتر',
      badge: 'نموذج تجريبي',
      image: './assets/images/work-teacher.webp',
      alt: 'نموذج تجريبي لموقع مدرس وسنتر تعليمي يعرض الجداول والمذكرات',
      summary: 'جدول المجموعات الأسبوعي، حجز مقعد للطلاب الجدد، ومكتبة مذكرات PDF منظمة حسب الصف الدراسي.',
      highlights: ['جداول الحصص لجميع الصفوف', 'حجز مجموعات أونلاين أو بالسنتر', 'تحميل المذكرات والواجبات']
    }
  };

  // --------------------------------------------------------------------------
  // 3. Dynamic Theme Selection (Restaurants / Portfolio / Teachers)
  // --------------------------------------------------------------------------
  const SCENE_PREVIEWS = {
    restaurant: {
      image: './assets/images/service-restaurant.webp',
      label: 'تجربة طلب سريعة للمطاعم والكافيهات عبر واتساب'
    },
    portfolio: {
      image: './assets/images/service-portfolio.webp',
      label: 'معرض أعمال احترافي يعكس هويتك الشخصية'
    },
    teacher: {
      image: './assets/images/service-teacher.webp',
      label: 'جداول الحصص والمذكرات منظمة لطلابك'
    }
  };

  let selectedType = 'restaurant';
  const websiteTypeSelect = document.getElementById('websiteType');

  function applyWebsiteTypeTheme(type) {
    if (!['restaurant', 'portfolio', 'teacher'].includes(type)) return;
    selectedType = type;
    document.body.setAttribute('data-site-type', type);

    document.querySelectorAll('.type-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.type === type);
    });

    document.querySelectorAll('[data-service-card]').forEach((card) => {
      card.classList.toggle('is-selected', card.dataset.serviceCard === type);
    });

    if (websiteTypeSelect && websiteTypeSelect.value !== type) {
      websiteTypeSelect.value = type;
    }

    // Animate device showcase & match scene preview
    const preview = SCENE_PREVIEWS[type];
    const laptopImg = document.querySelector('.device-laptop-screen img');
    const laptopOverlay = document.querySelector('.device-screen-overlay');
    if (preview && laptopImg && laptopOverlay) {
      if (deviceCluster && !document.documentElement.classList.contains('low-power-device')) {
        deviceCluster.classList.add('is-switching');
        setTimeout(() => deviceCluster.classList.remove('is-switching'), 320);
      }
      laptopImg.src = preview.image;
      laptopOverlay.textContent = preview.label;
    }
  }

  document.querySelectorAll('.type-chip').forEach((chip) => {
    chip.addEventListener('click', () => applyWebsiteTypeTheme(chip.dataset.type));
  });

  if (websiteTypeSelect) {
    websiteTypeSelect.addEventListener('change', (e) => applyWebsiteTypeTheme(e.target.value));
  }

  // Mobile nav toggle
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });
    navLinks.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => navLinks.classList.remove('open'));
    });
  }

  // --------------------------------------------------------------------------
  // 4. Render Services & Apply Dynamic Site Settings
  // --------------------------------------------------------------------------
  function renderServices(servicesList) {
    const grid = document.getElementById('servicesGrid');
    if (!grid) return;

    grid.innerHTML = servicesList
      .map((srv) => {
        const features = Array.isArray(srv.features) ? srv.features : [];
        return `
          <article class="card ${srv.slug === selectedType ? 'is-selected' : ''}" data-service-card="${escapeHtml(srv.slug)}">
            <div class="card-media">
              <img src="${escapeHtml(srv.image_url)}" alt="${escapeHtml(srv.title)}" loading="lazy" width="600" height="375">
            </div>
            <div class="card-body">
              <h3 class="card-title">${escapeHtml(srv.title)}</h3>
              <p class="card-text">${escapeHtml(srv.subtitle)}</p>
              <ul class="feature-list">
                ${features.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
              </ul>
              <div class="card-footer">
                <span class="price-tag">${escapeHtml(srv.price_label)}</span>
                <button type="button" class="btn btn-primary btn-sm" data-choose-service="${escapeHtml(srv.slug)}">
                  اختر هذا النوع
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-choose-service]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyWebsiteTypeTheme(btn.dataset.chooseService);
        document.getElementById('order')?.scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  function applySiteSettings(settings) {
    if (!settings) return;
    const heroHeadline = document.getElementById('heroHeadline');
    const heroSubtitle = document.getElementById('heroSubtitle');
    const heroCta = document.getElementById('heroCta');
    const contactWhatsapp = document.getElementById('contactWhatsapp');
    const contactEmail = document.getElementById('contactEmail');

    if (settings.hero_headline && heroHeadline) heroHeadline.textContent = settings.hero_headline;
    if (settings.hero_subtitle && heroSubtitle) heroSubtitle.textContent = settings.hero_subtitle;
    if (settings.hero_cta && heroCta) heroCta.textContent = settings.hero_cta;
    if (settings.primary_color) {
      document.documentElement.style.setProperty('--primary', settings.primary_color);
    }
    if (settings.accent_color) {
      document.documentElement.style.setProperty('--accent', settings.accent_color);
    }
    if (settings.contact_whatsapp && contactWhatsapp) {
      const cleanWa = String(settings.contact_whatsapp).replace(/[^\d]/g, '');
      contactWhatsapp.href = `https://wa.me/${cleanWa}`;
      contactWhatsapp.textContent = settings.contact_whatsapp;
    }
    if (settings.contact_email && contactEmail) {
      contactEmail.href = `mailto:${settings.contact_email}`;
      contactEmail.textContent = settings.contact_email;
    }
  }

  async function loadDynamicContent() {
    renderServices(DEFAULT_SERVICES);
    if (!client) return;
    try {
      const [{ data: srvData }, { data: setData }] = await Promise.all([
        client.from('services').select('*').order('sort_order', { ascending: true }),
        client.from('site_settings').select('value').eq('key', 'general').maybeSingle()
      ]);
      if (Array.isArray(srvData) && srvData.length > 0) {
        renderServices(srvData);
      }
      if (setData && setData.value) {
        applySiteSettings(setData.value);
      }
    } catch (_) {
      // Keep defaults gracefully if tables aren't initialized yet
    }
  }

  // --------------------------------------------------------------------------
  // 5. Work Preview Modal
  // --------------------------------------------------------------------------
  const workModal = document.getElementById('workModal');
  const workModalBody = document.getElementById('workModalBody');
  const closeWorkModal = document.getElementById('closeWorkModal');

  document.querySelectorAll('[data-preview-work]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.previewWork;
      const item = WORK_EXAMPLES[type];
      if (!item || !workModal || !workModalBody) return;

      applyWebsiteTypeTheme(type);
      workModalBody.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:1rem;">
          <h3 style="margin:0;color:var(--active-theme);">${escapeHtml(item.title)}</h3>
          <span class="section-badge" style="margin:0;">${escapeHtml(item.badge)}</span>
        </div>
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.alt)}" style="width:100%;border-radius:12px;aspect-ratio:16/9;object-fit:cover;margin-bottom:1rem;">
        <p style="color:var(--text-muted);margin-bottom:1rem;">${escapeHtml(item.summary)}</p>
        <ul class="feature-list">
          ${item.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
        </ul>
        <div style="margin-top:1.25rem;display:flex;gap:0.75rem;flex-wrap:wrap;">
          <a href="#order" class="btn btn-primary" id="modalOrderBtn">اطلب موقع مشابه</a>
        </div>
      `;
      workModal.classList.add('open');
      document.getElementById('modalOrderBtn')?.addEventListener('click', () => {
        workModal.classList.remove('open');
      });
    });
  });

  if (closeWorkModal && workModal) {
    closeWorkModal.addEventListener('click', () => workModal.classList.remove('open'));
    workModal.addEventListener('click', (e) => {
      if (e.target === workModal) workModal.classList.remove('open');
    });
  }

  // --------------------------------------------------------------------------
  // 6. Authentication State & My Orders
  // --------------------------------------------------------------------------
  let currentUser = null;

  function showMessage(el, text, type) {
    if (!el) return;
    el.className = `alert alert-${type}`;
    el.textContent = text;
    el.hidden = false;
  }

  function statusBadgeClass(status) {
    if (status === 'تم التسليم') return 'status-done';
    if (status === 'قيد التنفيذ') return 'status-progress';
    return 'status-new';
  }

  function typeLabel(type) {
    if (type === 'restaurant') return 'مطعم / كافيه';
    if (type === 'portfolio') return 'بورتفوليو شخصي';
    if (type === 'teacher') return 'مدرس / سنتر تعليمي';
    return type;
  }

  async function loadMyOrders() {
    const container = document.getElementById('myOrdersList');
    if (!container) return;

    if (!currentUser) {
      container.innerHTML = `
        <div class="auth-gate">
          <p style="margin:0 0 0.75rem;font-weight:700;">سجّل الدخول بحساب Google لمتابعة حالة طلباتك.</p>
          <button type="button" class="btn btn-primary btn-sm" data-google-login>تسجيل الدخول بـ Google</button>
        </div>
      `;
      bindLoginButtons();
      return;
    }

    if (!client) {
      container.innerHTML = `<div class="alert alert-info">يرجى ربط Supabase في ملف <code>assets/js/config.js</code> لعرض الطلبات.</div>`;
      return;
    }

    container.innerHTML = `<p style="text-align:center;color:var(--text-muted);">جاري تحميل طلباتك...</p>`;

    const { data, error } = await client
      .from('orders')
      .select('*')
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: false });

    if (error) {
      container.innerHTML = `<div class="alert alert-error">تعذر تحميل الطلبات: ${escapeHtml(error.message)}</div>`;
      return;
    }

    if (!data || data.length === 0) {
      container.innerHTML = `
        <div class="panel" style="text-align:center;">
          <p style="margin:0 0 0.75rem;color:var(--text-muted);">لا توجد طلبات مسجلة لحسابك حتى الآن.</p>
          <a href="#order" class="btn btn-primary btn-sm">اطلب موقعك الأول</a>
        </div>
      `;
      return;
    }

    container.innerHTML = data
      .map((order) => {
        const created = new Date(order.created_at).toLocaleDateString('ar-EG', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
        return `
          <article class="order-item">
            <div style="flex:1;min-width:240px;">
              <div style="display:flex;align-items:center;gap:0.65rem;flex-wrap:wrap;margin-bottom:0.4rem;">
                <strong style="font-size:1.05rem;color:var(--primary);">${escapeHtml(typeLabel(order.website_type))}</strong>
                <span class="status-badge ${statusBadgeClass(order.status)}">${escapeHtml(order.status)}</span>
              </div>
              <p style="margin:0 0 0.35rem;color:var(--text-muted);font-size:0.93rem;">${escapeHtml(order.description)}</p>
              <div style="font-size:0.85rem;color:var(--text-muted);display:flex;gap:1rem;flex-wrap:wrap;">
                <span>تاريخ الطلب: ${escapeHtml(created)}</span>
                ${order.deadline ? `<span>الموعد المطلوب: ${escapeHtml(order.deadline)}</span>` : ''}
                ${order.preferred_colors ? `<span>الألوان: ${escapeHtml(order.preferred_colors)}</span>` : ''}
              </div>
              ${order.admin_notes ? `<div class="alert alert-info" style="margin-top:0.65rem;">ملاحظة الإدارة: ${escapeHtml(order.admin_notes)}</div>` : ''}
            </div>
          </article>
        `;
      })
      .join('');
  }

  function updateAuthUI(session) {
    currentUser = session ? session.user : null;

    const navAuthArea = document.getElementById('navAuthArea');
    const orderAuthGate = document.getElementById('orderAuthGate');
    const orderForm = document.getElementById('orderForm');

    if (navAuthArea) {
      if (currentUser) {
        const name = currentUser.user_metadata?.full_name || currentUser.email;
        const avatar = currentUser.user_metadata?.avatar_url;
        const adminLink = isAdminUser(currentUser)
          ? `<a href="./admin/" class="btn btn-accent btn-sm">لوحة الإدارة</a>`
          : '';
        navAuthArea.innerHTML = `
          ${adminLink}
          <span class="user-pill">
            ${avatar ? `<img src="${escapeHtml(avatar)}" alt="صورة الحساب">` : ''}
            <span>${escapeHtml(name)}</span>
          </span>
          <button type="button" class="btn btn-outline btn-sm" id="signOutBtn">تسجيل الخروج</button>
        `;
        document.getElementById('signOutBtn')?.addEventListener('click', async () => {
          await signOut();
        });
      } else {
        navAuthArea.innerHTML = `
          <button type="button" class="btn btn-primary btn-sm" data-google-login>دخول بـ Google</button>
        `;
      }
    }

    if (orderAuthGate && orderForm) {
      if (currentUser) {
        orderAuthGate.hidden = true;
        orderForm.querySelectorAll('input, select, textarea, button[type="submit"]').forEach((el) => {
          el.disabled = false;
        });
      } else {
        orderAuthGate.hidden = false;
        orderForm.querySelectorAll('input, select, textarea, button[type="submit"]').forEach((el) => {
          el.disabled = true;
        });
      }
    }

    bindLoginButtons();
    loadMyOrders();
  }

  function bindLoginButtons() {
    document.querySelectorAll('[data-google-login]').forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', async () => {
        try {
          await signInWithGoogle();
        } catch (err) {
          const msgEl = document.getElementById('orderFormMessage');
          showMessage(msgEl, err.message || 'تعذر بدء تسجيل الدخول.', 'error');
        }
      });
    });
  }

  // --------------------------------------------------------------------------
  // 7. Order Form Submission & Upload Security
  // --------------------------------------------------------------------------
  const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
  const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

  const orderForm = document.getElementById('orderForm');
  if (orderForm) {
    // Prevent selecting past dates
    const deadlineInput = document.getElementById('deadline');
    if (deadlineInput) {
      deadlineInput.min = new Date().toISOString().split('T')[0];
    }

    orderForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msgEl = document.getElementById('orderFormMessage');
      const submitBtn = document.getElementById('submitOrderBtn');

      if (!currentUser || !client) {
        showMessage(msgEl, 'يجب تسجيل الدخول بحساب Google وإعداد Supabase أولاً.', 'error');
        return;
      }

      const clientName = document.getElementById('clientName').value.trim();
      const whatsapp = document.getElementById('whatsapp').value.trim().replace(/[\s\-()]/g, '');
      const websiteType = document.getElementById('websiteType').value;
      const preferredColors = document.getElementById('preferredColors').value.trim();
      const description = document.getElementById('description').value.trim();
      const deadline = document.getElementById('deadline').value || null;
      const fileInput = document.getElementById('logoFile');
      const file = fileInput && fileInput.files ? fileInput.files[0] : null;

      if (clientName.length < 2) {
        showMessage(msgEl, 'من فضلك أدخل اسمك بشكل صحيح.', 'error');
        return;
      }
      if (!/^\+?[0-9]{8,16}$/.test(whatsapp)) {
        showMessage(msgEl, 'رقم الواتساب غير صالح (أدخل أرقام فقط، مثال: 201012345678).', 'error');
        return;
      }
      if (description.length < 10) {
        showMessage(msgEl, 'من فضلك اكتب وصفاً أوضح للموقع (10 أحرف على الأقل).', 'error');
        return;
      }
      if (file) {
        if (!ALLOWED_MIME_TYPES.includes(file.type)) {
          showMessage(msgEl, 'نوع الملف غير مدعوم. المسموح: PNG, JPG, WebP, SVG فقط.', 'error');
          return;
        }
        if (file.size > MAX_FILE_BYTES) {
          showMessage(msgEl, 'حجم الملف كبير جداً. الحد الأقصى 2 ميجابايت.', 'error');
          return;
        }
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'جاري إرسال الطلب...';

      try {
        let logoPath = null;
        if (file) {
          const ext = file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
          const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
          logoPath = `${currentUser.id}/${safeName}`;

          const { error: uploadErr } = await client.storage
            .from('order-files')
            .upload(logoPath, file, {
              contentType: file.type,
              upsert: false
            });
          if (uploadErr) throw uploadErr;
        }

        const { error: insertErr } = await client.from('orders').insert({
          client_name: clientName,
          whatsapp_number: whatsapp,
          website_type: websiteType,
          preferred_colors: preferredColors,
          description: description,
          deadline: deadline,
          logo_path: logoPath
        });

        if (insertErr) {
          if (insertErr.message && insertErr.message.includes('RATE_LIMIT_EXCEEDED')) {
            throw new Error('وصلت للحد الأقصى للطلبات (3 طلبات في الساعة). حاول مرة أخرى لاحقاً.');
          }
          throw insertErr;
        }

        orderForm.reset();
        applyWebsiteTypeTheme(websiteType);
        showMessage(msgEl, 'تم إرسال طلبك بنجاح! يمكنك متابعة حالته في قسم "طلباتي" بالأسفل.', 'success');
        await loadMyOrders();
      } catch (err) {
        showMessage(msgEl, err.message || 'حدث خطأ أثناء إرسال الطلب.', 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'إرسال الطلب';
      }
    });
  }

  // --------------------------------------------------------------------------
  // 8. Tap Ripple, Scroll Reveal & Initialize App
  // --------------------------------------------------------------------------
  function initInteractions() {
    if (document.documentElement.classList.contains('low-power-device')) return;

    // Ripple effect on every button, chip, or card tap/click
    document.addEventListener('pointerdown', (e) => {
      const target = e.target.closest('.btn, .type-chip, .step-card, .card');
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'tap-ripple';
      const size = Math.max(rect.width, rect.height) * 0.45;
      ripple.style.width = ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
      target.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
    });

    // Tapping the device showcase cycles through the 3 website scenes
    if (deviceStage) {
      const types = ['restaurant', 'portfolio', 'teacher'];
      deviceStage.addEventListener('click', () => {
        const next = types[(types.indexOf(selectedType) + 1) % types.length];
        applyWebsiteTypeTheme(next);
      });
    }

    // Smooth scroll-reveal for cards and steps
    const revealEls = document.querySelectorAll('.card, .step-card, .faq-item, .panel');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      revealEls.forEach((el) => {
        el.classList.add('reveal-item');
        io.observe(el);
      });
    }
  }

  (async function init() {
    applyWebsiteTypeTheme('restaurant');
    await loadDynamicContent();
    initInteractions();

    if (!isConfigured()) {
      const msgEl = document.getElementById('orderFormMessage');
      if (msgEl) {
        showMessage(
          msgEl,
          'ملاحظة للمطور: لم يتم وضع مفاتيح Supabase في assets/js/config.js بعد. راجع README.md لتفعيل تسجيل الدخول والطلبات.',
          'info'
        );
      }
    }

    const session = await getSession();
    updateAuthUI(session);

    if (client) {
      client.auth.onAuthStateChange((_event, newSession) => {
        updateAuthUI(newSession);
      });
    }
  })();
})();
