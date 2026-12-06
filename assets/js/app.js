/**
 * Athar (أثر) - Main Frontend Application Logic (SaaS Redesign)
 */
(function () {
  'use strict';

  const { client, isConfigured, signInWithGoogle, signOut, getSession, isAdminUser, escapeHtml } =
    window.AtharBackend;

  // --------------------------------------------------------------------------
  // 1. Weak-device / reduced-motion detection & Toast Helper
  // --------------------------------------------------------------------------
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lowCores = navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2;
  const lowMemory = navigator.deviceMemory && navigator.deviceMemory <= 2;
  const isLowPower = Boolean(prefersReducedMotion || lowCores || lowMemory);
  if (isLowPower) {
    document.documentElement.classList.add('low-power-device');
  }

  function showToast(text, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = text;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3600);
  }

  // --------------------------------------------------------------------------
  // 2. Subtle Floating Particles Background (Canvas, skipped on low-power)
  // --------------------------------------------------------------------------
  function initParticles() {
    // Editorial studio aesthetic: clean static background without floating particles
  }

  // Subtle 3D tilt on capable desktop devices
  const deviceStage = document.getElementById('deviceStage');
  const deviceCluster = document.getElementById('deviceCluster');
  if (deviceStage && deviceCluster && !isLowPower) {
    deviceStage.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      const rect = deviceStage.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      deviceCluster.style.transform = `rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 10).toFixed(2)}deg)`;
    });
    deviceStage.addEventListener('pointerleave', function () {
      deviceCluster.style.transform = 'rotateX(0deg) rotateY(0deg)';
    });
  }

  // --------------------------------------------------------------------------
  // 3. Default Data & Real-World Preview Templates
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
      demoUrl: 'https://athar-demo.example/lokma-hanyia',
      sourceUrl: 'https://unsplash.com/photos/b5b7c5121f99',
      image: './assets/images/work-restaurant.webp',
      alt: 'نموذج تجريبي لموقع مطعم يعرض المنيو والطلب عبر واتساب',
      summary: 'منيو رقمي مقسم حسب الأصناف مع صور عالية الجودة، حساب إجمالي الطلب، وإرسال فوري عبر واتساب.',
      highlights: ['قائمة طعام مصنفة بالأسعار', 'سلة طلبات ترسل تلقائياً إلى واتساب', 'خريطة تفاعلية وساعات العمل']
    },
    portfolio: {
      title: 'بورتفوليو المصور والمصمم كريم',
      badge: 'نموذج تجريبي',
      demoUrl: 'https://athar-demo.example/kareem-studio',
      sourceUrl: 'https://unsplash.com/photos/6870744d04b2',
      image: './assets/images/work-portfolio.webp',
      alt: 'نموذج تجريبي لموقع بورتفوليو شخصي يعرض الأعمال والنبذة الشخصية',
      summary: 'معرض أعمال أنيق سريع التصفح مع نبذة تعريفية، آراء العملاء، ووسائل تواصل مباشرة.',
      highlights: ['معرض صور وفيديو سريع التحميل', 'صفحة نبذة وخبرات مهنية', 'نموذج تواصل وروابط اجتماعية']
    },
    teacher: {
      title: 'منصة أ. محمود للفيزياء والسنتر',
      badge: 'نموذج تجريبي',
      demoUrl: 'https://athar-demo.example/mr-mahmoud-physics',
      sourceUrl: 'https://unsplash.com/photos/3755977927d7',
      image: './assets/images/work-teacher.webp',
      alt: 'نموذج تجريبي لموقع مدرس وسنتر تعليمي يعرض الجداول والمذكرات',
      summary: 'جدول المجموعات الأسبوعي، حجز مقعد للطلاب الجدد، ومكتبة مذكرات PDF منظمة حسب الصف الدراسي.',
      highlights: ['جداول الحصص لجميع الصفوف', 'حجز مجموعات أونلاين أو بالسنتر', 'تحميل المذكرات والواجبات']
    }
  };

  const SCENE_PREVIEWS = {
    restaurant: {
      video: './assets/videos/restaurant.mp4',
      image: './assets/images/service-restaurant.webp',
      label: 'أثر للمطاعم — تجربة طلب سريعة عبر واتساب'
    },
    portfolio: {
      video: './assets/videos/portfolio.mp4',
      image: './assets/images/service-portfolio.webp',
      label: 'أثر للبورتفوليو — معرض أعمال يعكس هويتك'
    },
    teacher: {
      video: './assets/videos/teacher.mp4',
      image: './assets/images/service-teacher.webp',
      label: 'أثر للتعليم — منصة حديثة للحصص والمذكرات'
    }
  };

  // --------------------------------------------------------------------------
  // 4. Dynamic Theme Selection, Single-Package View & Live Preview Studio
  // --------------------------------------------------------------------------
  let selectedType = 'restaurant';
  let cachedServices = DEFAULT_SERVICES;
  const websiteTypeSelect = document.getElementById('websiteType');

  function renderLivePreview(type) {
    const item = WORK_EXAMPLES[type];
    const body = document.getElementById('livePreviewBody');
    const urlBar = document.getElementById('previewUrlBar');
    if (!item || !body) return;

    if (urlBar) urlBar.textContent = item.demoUrl;

    document.querySelectorAll('[data-preview-tab]').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.previewTab === type);
    });

    let interactiveMockup = '';
    if (type === 'restaurant') {
      interactiveMockup = `
        <div style="background:#1A110B;border:1px solid var(--border);border-radius:8px;padding:1rem;margin-top:0.75rem;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.65rem;">
            <strong style="color:var(--accent);font-size:0.95rem;">منيو اليوم (نموذج تجريبي)</strong>
            <span style="font-size:0.8rem;color:var(--text-muted);">التوصيل خلال 30 دقيقة</span>
          </div>
          <div style="display:grid;gap:0.5rem;font-size:0.86rem;">
            <div style="display:flex;justify-content:space-between;padding:0.4rem 0;border-bottom:1px solid var(--border);">
              <span>وجبة مشويات مشكلة</span><strong style="color:var(--accent);">240 ج.م</strong>
            </div>
            <div style="display:flex;justify-content:space-between;padding:0.4rem 0;border-bottom:1px solid var(--border);">
              <span>باستا ألفريدو بالدجاج</span><strong style="color:var(--accent);">165 ج.م</strong>
            </div>
            <div style="display:flex;justify-content:space-between;padding:0.4rem 0;">
              <span>لاتيه كراميل مثلج</span><strong style="color:var(--accent);">75 ج.م</strong>
            </div>
          </div>
        </div>`;
    } else if (type === 'portfolio') {
      interactiveMockup = `
        <div style="background:#1A110B;border:1px solid var(--border);border-radius:8px;padding:1rem;margin-top:0.75rem;">
          <strong style="color:var(--accent);font-size:0.95rem;display:block;margin-bottom:0.5rem;">معرض الأعمال المختارة (نموذج تجريبي)</strong>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.5rem;font-size:0.8rem;text-align:center;">
            <div style="padding:0.55rem;background:#241810;border-radius:6px;border:1px solid var(--border);">هوية بصرية</div>
            <div style="padding:0.55rem;background:#241810;border-radius:6px;border:1px solid var(--border);">تصوير منتجات</div>
            <div style="padding:0.55rem;background:#241810;border-radius:6px;border:1px solid var(--border);">تصميم واجهات</div>
          </div>
        </div>`;
    } else {
      interactiveMockup = `
        <div style="background:#1A110B;border:1px solid var(--border);border-radius:8px;padding:1rem;margin-top:0.75rem;">
          <strong style="color:var(--accent);font-size:0.95rem;display:block;margin-bottom:0.5rem;">جدول الحصص والمذكرات (نموذج تجريبي)</strong>
          <div style="display:grid;gap:0.45rem;font-size:0.84rem;">
            <div style="display:flex;justify-content:space-between;padding:0.35rem 0;border-bottom:1px solid var(--border);">
              <span>السبت والثلاثاء — 4:00 عصراً</span><span style="color:var(--accent);">3 ثانوي</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding:0.35rem 0;">
              <span>مذكرة المراجعة النهائية (PDF)</span><span style="color:var(--accent);">متاحة للتحميل</span>
            </div>
          </div>
        </div>`;
    }

    const videoMap = {
      restaurant: './assets/videos/restaurant.mp4',
      portfolio: './assets/videos/portfolio.mp4',
      teacher: './assets/videos/teacher.mp4'
    };

    body.innerHTML = `
      <div class="preview-image-box">
        <video autoplay loop muted playsinline poster="${escapeHtml(item.image)}">
          <source src="${escapeHtml(videoMap[type] || './assets/videos/hero.mp4')}" type="video/mp4">
        </video>
        <span class="demo-badge">${escapeHtml(item.badge)}</span>
      </div>
      <div>
        <h3 style="margin:0 0 0.45rem;color:#FFFFFF;font-size:1.3rem;">${escapeHtml(item.title)}</h3>
        <p style="margin:0 0 0.75rem;color:var(--text-muted);font-size:0.92rem;">${escapeHtml(item.summary)}</p>
        ${interactiveMockup}
        <div class="preview-meta-links">
          <a href="#order" class="btn btn-primary btn-sm" id="livePreviewOrderBtn">اطلب موقع مشابه</a>
          <a href="#contact" class="btn btn-outline btn-sm">تواصل معنا</a>
        </div>
      </div>
    `;
  }

  function renderServices(servicesList) {
    cachedServices = servicesList;
    const grid = document.getElementById('servicesGrid');
    if (!grid) return;

    const srv = servicesList.find((s) => s.slug === selectedType) || servicesList[0];
    if (!srv) return;
    const features = Array.isArray(srv.features) ? srv.features : [];

    const srvVideoMap = {
      restaurant: './assets/videos/restaurant.mp4',
      portfolio: './assets/videos/portfolio.mp4',
      teacher: './assets/videos/teacher.mp4'
    };

    grid.innerHTML = `
      <article class="card single-package-card is-selected" data-service-card="${escapeHtml(srv.slug)}">
        <div class="card-media">
          <video autoplay loop muted playsinline poster="${escapeHtml(srv.image_url)}">
            <source src="${escapeHtml(srvVideoMap[srv.slug] || './assets/videos/hero.mp4')}" type="video/mp4">
          </video>
        </div>
        <div class="card-body">
          <span class="section-badge" style="align-self:flex-start;margin-bottom:0.65rem;">الباقة المختارة</span>
          <h3 class="card-title">${escapeHtml(srv.title)}</h3>
          <p class="card-text">${escapeHtml(srv.subtitle)}</p>
          <ul class="feature-list">
            ${features.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
          </ul>
          <div class="card-footer">
            <div>
              <span class="price-tag">${escapeHtml(srv.price_label)}</span>
              <div style="font-size:0.78rem;color:var(--text-muted);">سعر استرشادي • التسليم خلال 3–7 أيام عمل</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-choose-service="${escapeHtml(srv.slug)}">
              اطلب هذه الباقة الآن
            </button>
          </div>
        </div>
      </article>
    `;

    grid.querySelectorAll('[data-choose-service]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('order')?.scrollIntoView({ behavior: 'smooth' });
      });
    });
  }

  function applyWebsiteTypeTheme(type, updateHeroImage = true) {
    if (!['restaurant', 'portfolio', 'teacher'].includes(type)) return;
    selectedType = type;
    document.body.setAttribute('data-site-type', type);

    document.querySelectorAll('.type-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.type === type);
    });

    if (websiteTypeSelect && websiteTypeSelect.value !== type) {
      websiteTypeSelect.value = type;
    }

    if (updateHeroImage) {
      const preview = SCENE_PREVIEWS[type];
      const heroVid = document.getElementById('heroVideo');
      const laptopOverlay = document.querySelector('.device-screen-overlay');
      if (preview && heroVid && laptopOverlay) {
        if (deviceCluster && !isLowPower) {
          deviceCluster.classList.add('is-switching');
          setTimeout(() => deviceCluster.classList.remove('is-switching'), 320);
        }
        heroVid.poster = preview.image;
        heroVid.src = preview.video;
        heroVid.play().catch(() => {});
        laptopOverlay.textContent = preview.label;
      }
    }

    renderServices(cachedServices);
    renderLivePreview(type);

    const activeSrv = cachedServices.find((s) => s.slug === type) || cachedServices[0];
    const sumTitle = document.getElementById('orderSummaryTitle');
    const sumPrice = document.getElementById('orderSummaryPrice');
    if (activeSrv && sumTitle && sumPrice) {
      sumTitle.textContent = activeSrv.title;
      sumPrice.textContent = activeSrv.price_label;
    }
  }

  document.querySelectorAll('.type-chip').forEach((chip) => {
    chip.addEventListener('click', () => applyWebsiteTypeTheme(chip.dataset.type));
  });

  document.querySelectorAll('[data-preview-tab]').forEach((tab) => {
    tab.addEventListener('click', () => applyWebsiteTypeTheme(tab.dataset.previewTab));
  });

  document.querySelectorAll('[data-viewport-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const vp = btn.dataset.viewportBtn;
      const browser = document.getElementById('previewBrowser');
      if (browser) browser.setAttribute('data-viewport', vp);
      document.querySelectorAll('[data-viewport-btn]').forEach((b) => {
        b.classList.toggle('active', b.dataset.viewportBtn === vp);
      });
    });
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
  // 5. Scroll Spy (Active Navigation Indicator While Scrolling)
  // --------------------------------------------------------------------------
  function initScrollSpy() {
    const navAnchors = Array.from(document.querySelectorAll('#navLinks a[href^="#"]'));
    const sections = navAnchors
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    if (sections.length === 0) return;

    function updateActiveNav() {
      const scrollY = window.scrollY + 130;
      let currentId = sections[0].id;

      for (const sec of sections) {
        if (sec.offsetTop <= scrollY) {
          currentId = sec.id;
        }
      }

      // Highlight last section when scrolled to bottom
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        currentId = sections[sections.length - 1].id;
      }

      navAnchors.forEach((a) => {
        const isMatch = a.getAttribute('href') === `#${currentId}`;
        a.classList.toggle('active', isMatch);
        if (isMatch && window.innerWidth <= 768) {
          a.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });
    }

    window.addEventListener('scroll', () => {
      updateActiveNav();
      const bar = document.getElementById('scrollProgressBar');
      if (bar) {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
        bar.style.width = `${pct.toFixed(1)}%`;
      }
    }, { passive: true });
    updateActiveNav();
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
    if (settings.contact_whatsapp && contactWhatsapp && !settings.contact_whatsapp.includes('000000')) {
      const cleanWa = String(settings.contact_whatsapp).replace(/[^\d]/g, '');
      contactWhatsapp.href = `https://wa.me/${cleanWa}`;
      contactWhatsapp.textContent = settings.contact_whatsapp;
    }
    if (settings.contact_email && contactEmail && !settings.contact_email.includes('example')) {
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
      // Keep defaults gracefully
    }
  }

  // --------------------------------------------------------------------------
  // 6. Work Preview Modal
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
          <h3 style="margin:0;color:#FFFFFF;">${escapeHtml(item.title)}</h3>
          <span class="section-badge" style="margin:0;">${escapeHtml(item.badge)}</span>
        </div>
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.alt)}" style="width:100%;border-radius:12px;aspect-ratio:16/9;object-fit:cover;margin-bottom:1rem;">
        <p style="color:var(--text-muted);margin-bottom:1rem;">${escapeHtml(item.summary)}</p>
        <ul class="feature-list">
          ${item.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
        </ul>
        <div style="margin-top:1.25rem;display:flex;gap:0.75rem;flex-wrap:wrap;">
          <a href="#order" class="btn btn-primary" id="modalOrderBtn">اطلب موقع مشابه</a>
          <a href="#contact" class="btn btn-outline btn-sm" id="modalContactBtn">تواصل معنا</a>
        </div>
      `;
      workModal.classList.add('open');
      document.getElementById('modalOrderBtn')?.addEventListener('click', () => {
        workModal.classList.remove('open');
      });
      document.getElementById('modalContactBtn')?.addEventListener('click', () => {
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
  // 7. File Upload Preview, Change, Remove & Validation
  // --------------------------------------------------------------------------
  const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
  const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

  const logoInput = document.getElementById('logoFile');
  const uploadDropzone = document.getElementById('uploadDropzone');
  const filePreviewCard = document.getElementById('filePreviewCard');
  const filePreviewThumb = document.getElementById('filePreviewThumb');
  const filePreviewName = document.getElementById('filePreviewName');
  const filePreviewSize = document.getElementById('filePreviewSize');
  const filePreviewFormat = document.getElementById('filePreviewFormat');
  const filePreviewStatus = document.getElementById('filePreviewStatus');
  const changeFileBtn = document.getElementById('changeFileBtn');
  const removeFileBtn = document.getElementById('removeFileBtn');

  let selectedFile = null;
  let previewObjectUrl = null;

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function clearSelectedFile(notify = false) {
    selectedFile = null;
    if (logoInput) logoInput.value = '';
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
    if (filePreviewCard) filePreviewCard.hidden = true;
    if (notify) showToast('تمت إزالة الملف المرفق.', 'info');
  }

  function handleFileSelection(file) {
    if (!file) {
      clearSelectedFile(false);
      return;
    }

    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }

    const validType = ALLOWED_MIME_TYPES.includes(file.type);
    const validSize = file.size <= MAX_FILE_BYTES;

    if (filePreviewCard) filePreviewCard.hidden = false;
    if (filePreviewName) filePreviewName.textContent = file.name;
    if (filePreviewSize) filePreviewSize.textContent = `الحجم: ${formatBytes(file.size)}`;
    if (filePreviewFormat) filePreviewFormat.textContent = `الصيغة: ${file.type || 'غير معروفة'}`;

    if (validType) {
      previewObjectUrl = URL.createObjectURL(file);
      if (filePreviewThumb) filePreviewThumb.src = previewObjectUrl;
    } else if (filePreviewThumb) {
      filePreviewThumb.removeAttribute('src');
    }

    if (!validType) {
      selectedFile = null;
      if (filePreviewStatus) {
        filePreviewStatus.textContent = 'صيغة غير مدعومة ✕';
        filePreviewStatus.style.color = '#FCA5A5';
      }
      showToast('نوع الملف غير مدعوم. المسموح: PNG, JPG, WebP, SVG.', 'error');
      return;
    }

    if (!validSize) {
      selectedFile = null;
      if (filePreviewStatus) {
        filePreviewStatus.textContent = 'الحجم يتجاوز 2MB ✕';
        filePreviewStatus.style.color = '#FCA5A5';
      }
      showToast('حجم الملف يتجاوز الحد الأقصى (2MB).', 'error');
      return;
    }

    selectedFile = file;
    if (filePreviewStatus) {
      filePreviewStatus.textContent = 'جاهز للرفع ✓';
      filePreviewStatus.style.color = '#6EE7B7';
    }
    showToast(`تم اختيار الملف: ${file.name}`, 'success');
  }

  if (logoInput) {
    logoInput.addEventListener('change', () => {
      handleFileSelection(logoInput.files && logoInput.files[0] ? logoInput.files[0] : null);
    });
  }

  if (uploadDropzone) {
    uploadDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadDropzone.classList.add('is-dragover');
    });
    uploadDropzone.addEventListener('dragleave', () => {
      uploadDropzone.classList.remove('is-dragover');
    });
    uploadDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadDropzone.classList.remove('is-dragover');
      if (logoInput?.disabled) return;
      const file = e.dataTransfer?.files?.[0];
      if (file) handleFileSelection(file);
    });
  }

  changeFileBtn?.addEventListener('click', () => logoInput?.click());
  removeFileBtn?.addEventListener('click', () => clearSelectedFile(true));

  // --------------------------------------------------------------------------
  // 8. Authentication State & My Orders (with File Download/Preview)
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
        const fileName = order.logo_path ? order.logo_path.split('/').pop() : '';
        return `
          <article class="order-item">
            <div style="flex:1;min-width:240px;">
              <div style="display:flex;align-items:center;gap:0.65rem;flex-wrap:wrap;margin-bottom:0.4rem;">
                <strong style="font-size:1.05rem;color:#FFFFFF;">${escapeHtml(typeLabel(order.website_type))}</strong>
                <span class="status-badge ${statusBadgeClass(order.status)}">${escapeHtml(order.status)}</span>
              </div>
              <p style="margin:0 0 0.35rem;color:var(--text-muted);font-size:0.93rem;">${escapeHtml(order.description)}</p>
              <div style="font-size:0.84rem;color:var(--text-muted);display:flex;gap:1rem;flex-wrap:wrap;">
                <span>تاريخ الطلب: ${escapeHtml(created)}</span>
                ${order.deadline ? `<span>الموعد المطلوب: ${escapeHtml(order.deadline)}</span>` : ''}
                ${order.preferred_colors ? `<span>الألوان: ${escapeHtml(order.preferred_colors)}</span>` : ''}
              </div>
              ${order.logo_path ? `
                <div style="margin-top:0.65rem;display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;">
                  <button type="button" class="btn btn-outline btn-sm" data-download-order-file="${escapeHtml(order.logo_path)}">
                    عرض / تحميل المرفق (${escapeHtml(fileName)})
                  </button>
                </div>` : ''}
              ${order.admin_notes ? `<div class="alert alert-info" style="margin-top:0.65rem;">ملاحظة الإدارة: ${escapeHtml(order.admin_notes)}</div>` : ''}
            </div>
          </article>
        `;
      })
      .join('');

    container.querySelectorAll('[data-download-order-file]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const path = btn.dataset.downloadOrderFile;
        const originalText = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'جاري تجهيز الملف...';
        try {
          const { data: signed, error: signErr } = await client.storage
            .from('order-files')
            .createSignedUrl(path, 120);
          if (signErr || !signed?.signedUrl) {
            throw new Error(signErr?.message || 'تعذر فتح الملف');
          }
          showToast('تم تجهيز الملف للعرض والتحميل.', 'success');
          window.open(signed.signedUrl, '_blank', 'noopener,noreferrer');
        } catch (err) {
          showToast(err.message || 'فشل تحميل الملف.', 'error');
        } finally {
          btn.disabled = false;
          btn.textContent = originalText;
        }
      });
    });
  }

  async function updateAuthUI(session) {
    currentUser = session ? session.user : null;

    const navAuthArea = document.getElementById('navAuthArea');
    const orderAuthGate = document.getElementById('orderAuthGate');
    const orderForm = document.getElementById('orderForm');

    if (navAuthArea) {
      if (currentUser) {
        let displayName = currentUser.user_metadata?.username || currentUser.user_metadata?.full_name || currentUser.email || currentUser.phone;
        if (client) {
          const { data: prof } = await client
            .from('profiles')
            .select('username')
            .eq('id', currentUser.id)
            .maybeSingle();
          if (prof?.username) displayName = prof.username;
        }
        const avatar = currentUser.user_metadata?.avatar_url;
        const roleInfo = await window.AtharBackend.getMyRole();
        const isStaff = roleInfo && (roleInfo.role === 'owner' || roleInfo.role === 'admin');
        const adminLink = isStaff
          ? `<a href="./admin/" class="btn btn-accent btn-sm">لوحة الإدارة</a>`
          : '';
        navAuthArea.innerHTML = `
          ${adminLink}
          <a href="./profile/" class="user-pill" title="حسابي الشخصي">
            ${avatar ? `<img src="${escapeHtml(avatar)}" alt="صورة الحساب">` : ''}
            <span>${escapeHtml(displayName)}</span>
          </a>
          <button type="button" class="btn btn-outline btn-sm" id="signOutBtn">خروج</button>
        `;
        document.getElementById('signOutBtn')?.addEventListener('click', async () => {
          await signOut();
          showToast('تم تسجيل الخروج بنجاح.', 'info');
        });
      } else {
        navAuthArea.innerHTML = `
          <a href="./auth/" class="btn btn-primary btn-sm">دخول / تسجيل</a>
          <button type="button" class="btn btn-outline btn-sm" data-google-login>Google</button>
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
    checkUserRated();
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
          showToast(err.message || 'تعذر بدء تسجيل الدخول.', 'error');
        }
      });
    });
  }

  // --------------------------------------------------------------------------
  // 9. Order Form Submission
  // --------------------------------------------------------------------------
  const orderForm = document.getElementById('orderForm');
  if (orderForm) {
    const deadlineInput = document.getElementById('deadline');
    if (deadlineInput) {
      deadlineInput.min = new Date().toISOString().split('T')[0];
    }

    orderForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msgEl = document.getElementById('orderFormMessage');
      const submitBtn = document.getElementById('submitOrderBtn');

      if (!currentUser || !client) {
        showMessage(msgEl, 'يجب تسجيل الدخول بحساب Google أولاً.', 'error');
        showToast('يجب تسجيل الدخول بحساب Google أولاً.', 'error');
        return;
      }

      const clientName = document.getElementById('clientName').value.trim();
      const whatsapp = document.getElementById('whatsapp').value.trim().replace(/[\s\-()]/g, '');
      const websiteType = document.getElementById('websiteType').value;
      const preferredColors = document.getElementById('preferredColors').value.trim();
      const description = document.getElementById('description').value.trim();
      const deadline = document.getElementById('deadline').value || null;

      if (clientName.length < 2) {
        showMessage(msgEl, 'من فضلك أدخل اسمك بشكل صحيح.', 'error');
        return;
      }
      if (!/^\+?[0-9]{8,16}$/.test(whatsapp)) {
        showMessage(msgEl, 'رقم الواتساب غير صالح (أدخل أرقام فقط، مثال: +201012345678).', 'error');
        return;
      }
      if (description.length < 10) {
        showMessage(msgEl, 'من فضلك اكتب وصفاً أوضح للموقع (10 أحرف على الأقل).', 'error');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'جاري رفع البيانات وإرسال الطلب...';

      try {
        let logoPath = null;
        if (selectedFile) {
          if (filePreviewStatus) {
            filePreviewStatus.textContent = 'جاري الرفع...';
            filePreviewStatus.style.color = '#93C5FD';
          }
          const ext = selectedFile.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
          const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
          logoPath = `${currentUser.id}/${safeName}`;

          const { error: uploadErr } = await client.storage
            .from('order-files')
            .upload(logoPath, selectedFile, {
              contentType: selectedFile.type,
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
        clearSelectedFile(false);
        applyWebsiteTypeTheme(websiteType);
        showMessage(msgEl, 'تم إرسال طلبك بنجاح! يمكنك متابعة حالته في قسم "طلباتي" بالأسفل.', 'success');
        showToast('تم إرسال طلبك بنجاح!', 'success');
        await loadMyOrders();
      } catch (err) {
        showMessage(msgEl, err.message || 'حدث خطأ أثناء إرسال الطلب.', 'error');
        showToast(err.message || 'فشل إرسال الطلب.', 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'تأكيد وإرسال الطلب (للموقع)';
      }
    });

    function buildClientOrderMessage() {
      const name = document.getElementById('clientName').value.trim() || 'عميل جديد';
      const wa = document.getElementById('whatsapp').value.trim() || 'غير محدد';
      const type = typeLabel(document.getElementById('websiteType').value);
      const colors = document.getElementById('preferredColors').value.trim() || 'غير محدد';
      const dl = document.getElementById('deadline').value || 'مرن';
      const desc = document.getElementById('description').value.trim() || '';
      return `طلب موقع جديد من منصة أثر (Athar):\nالاسم: ${name}\nواتساب: ${wa}\nنوع الموقع: ${type}\nالألوان المفضلة: ${colors}\nالموعد المطلوب: ${dl}\nالتفاصيل: ${desc}`;
    }

    document.getElementById('sendOrderWhatsappBtn')?.addEventListener('click', () => {
      const text = buildClientOrderMessage();
      showToast('جاري فتح واتساب لإرسال تفاصيل طلبك...', 'info');
      window.open(`https://wa.me/201090208564?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    });

    document.getElementById('sendOrderEmailBtn')?.addEventListener('click', () => {
      const text = buildClientOrderMessage();
      const subject = 'طلب موقع جديد - منصة أثر (Athar)';
      showToast('جاري فتح البريد لإرسال تفاصيل طلبك...', 'info');
      window.location.href = `mailto:ykh18278@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    });
  }

  // --------------------------------------------------------------------------
  // 10. Tap Ripple, Scroll Reveal & Initialize App
  // --------------------------------------------------------------------------
  function initInteractions() {
    if (isLowPower) return;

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

    if (deviceStage) {
      const types = ['restaurant', 'portfolio', 'teacher'];
      deviceStage.addEventListener('click', () => {
        const next = types[(types.indexOf(selectedType) + 1) % types.length];
        applyWebsiteTypeTheme(next);
      });
    }

    const revealEls = document.querySelectorAll('.section-header, .card, .editorial-row, .step-editorial, .faq-item, .panel, .preview-studio, .vodafone-card, .about-image');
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
        { threshold: 0.08 }
      );
      revealEls.forEach((el, idx) => {
        el.classList.add('reveal-item');
        el.style.transitionDelay = `${(idx % 4) * 60}ms`;
        io.observe(el);
      });
    }
  }

  async function loadTestimonials() {
    const list = document.getElementById('testimonialsList');
    if (!list || !client) return;
    const { data, error } = await client
      .from('testimonials')
      .select('rating');
    if (error || !data || data.length === 0) {
      list.innerHTML = `<p style="margin:0;color:var(--text-muted);">لا توجد تقييمات بعد — قيّمنا بالنجوم بالأسفل!</p>`;
      return;
    }
    const avg = (data.reduce((sum, r) => sum + Number(r.rating || 0), 0) / data.length).toFixed(1);
    const fullStars = Math.round(Number(avg));
    const stars = '★'.repeat(fullStars) + '☆'.repeat(5 - fullStars);
    list.innerHTML = `
      <div style="color:var(--accent);font-size:1.6rem;margin-bottom:0.3rem;">${stars}</div>
      <strong style="color:#FFFFFF;font-size:1.05rem;">${escapeHtml(avg)} / 5</strong>
      <div style="color:var(--text-muted);font-size:0.85rem;margin-top:0.2rem;">بناءً على ${data.length} تقييم</div>
    `;
  }

  async function checkUserRated() {
    const btn = document.getElementById('submitReviewBtn');
    const select = document.getElementById('reviewRating');
    if (!btn || !client) return;
    if (!currentUser) {
      btn.disabled = false;
      btn.textContent = 'سجّل الدخول للتقييم';
      if (select) select.disabled = false;
      return;
    }
    const { data } = await client
      .from('testimonials')
      .select('id')
      .eq('user_id', currentUser.id)
      .eq('item_key', 'athar-service')
      .maybeSingle();

    if (data) {
      btn.disabled = true;
      btn.textContent = 'لقد قمت بتقييم هذه الخدمة مسبقاً ✓';
      if (select) select.disabled = true;
    } else {
      btn.disabled = false;
      btn.textContent = 'إرسال التقييم';
      if (select) select.disabled = false;
    }
  }

  document.getElementById('testimonialForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser || !client) {
      showToast('يجب تسجيل الدخول أولاً لإرسال تقييمك.', 'error');
      window.location.href = './auth/';
      return;
    }
    const author_name = 'مستخدم';
    const rating = parseInt(document.getElementById('reviewRating').value, 10);
    const comment = 'تقييم بالنجوم';
    const btn = document.getElementById('submitReviewBtn');
    btn.disabled = true;
    const { error } = await client
      .from('testimonials')
      .insert({ author_name, rating, comment, item_key: 'athar-service' });
    if (error) {
      if (error.code === '23505' || (error.message && error.message.includes('duplicate'))) {
        showToast('لقد قمت بتقييم هذه الخدمة مسبقاً (مسموح بتقييم واحد لكل حساب).', 'error');
        btn.textContent = 'لقد قمت بتقييم هذه الخدمة مسبقاً ✓';
      } else {
        btn.disabled = false;
        showToast('تعذر نشر التقييم: ' + error.message, 'error');
      }
    } else {
      showToast('تم إرسال تقييمك بنجاح!', 'success');
      await loadTestimonials();
      await checkUserRated();
    }
  });

  document.getElementById('copyVodafoneBtn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('01090208564');
      showToast('تم نسخ رقم فودافون كاش: 01090208564 ✓', 'success');
    } catch (_) {
      showToast('رقم فودافون كاش: 01090208564', 'info');
    }
  });

  document.getElementById('shareSiteBtn')?.addEventListener('click', async () => {
    const shareData = {
      title: 'أثر (Athar) | موقعك اللي بيسيب علامة',
      text: 'بنصمم مواقع سريعة وشيك على الموبايل والتابلت والكمبيوتر',
      url: 'https://ykh18278-debug.github.io/athar/'
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (_) {}
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareData.url);
      showToast('تم نسخ رابط الموقع للمشاركة ✓', 'success');
    }
  });

  (async function init() {
    const openingScreen = document.getElementById('openingScreen');
    const getStartedBtn = document.getElementById('getStartedBtn');
    if (openingScreen && getStartedBtn) {
      getStartedBtn.addEventListener('click', () => {
        openingScreen.classList.add('is-hidden');
      });
    }

    initParticles();
    initScrollSpy();
    applyWebsiteTypeTheme('restaurant', false);
    await loadDynamicContent();
    await loadTestimonials();
    initInteractions();

    // Auto-cycle live preview carousel every 5s (pauses on user interaction)
    if (!isLowPower) {
      const previewTypes = ['restaurant', 'portfolio', 'teacher'];
      let autoPaused = false;
      const studio = document.getElementById('previewStudio');
      studio?.addEventListener('pointerenter', () => { autoPaused = true; });
      studio?.addEventListener('pointerleave', () => { autoPaused = false; });
      studio?.addEventListener('click', () => { autoPaused = true; });
      setInterval(() => {
        if (autoPaused) return;
        const next = previewTypes[(previewTypes.indexOf(selectedType) + 1) % previewTypes.length];
        applyWebsiteTypeTheme(next, true);
      }, 5000);
    }

    if (!isConfigured()) {
      const msgEl = document.getElementById('orderFormMessage');
      if (msgEl) {
        showMessage(
          msgEl,
          'ملاحظة للمطور: لم يتم وضع مفاتيح Supabase في assets/js/config.js بعد.',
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
