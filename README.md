# أثر (Athar) — منصة طلب وتصميم المواقع الإلكترونية

موقع عربي متكامل (`RTL`) لطلب تصميم مواقع احترافية (مطاعم، بورتفوليو شخصي، مدرسين وسناتر تعليمية) يعمل كـ Static Frontend على **GitHub Pages** مع **Supabase** كقاعدة بيانات ومصادقة وتخزين ملفات.

---

## أولاً: إعداد Supabase وتسجيل الدخول بـ Google

1. أنشئ حساباً مجانياً على [Supabase](https://supabase.com/) ثم أنشئ مشروعاً جديداً (**New Project**).
2. افتح ملف `supabase/setup.sql` في المشروع، واستبدل `ADMIN_EMAIL@gmail.com` ببريدك الشخصي على Gmail (الذي ستدخل به للوحة الإدارة).
3. من لوحة تحكم Supabase، اذهب إلى **SQL Editor**، الصق محتوى `supabase/setup.sql` واضغط **Run**.
4. لتفعيل تسجيل الدخول بـ Google فقط:
   - افتح [Google Cloud Console](https://console.cloud.google.com/) وأنشئ مشروعاً جديداً.
   - اذهب إلى **APIs & Services → OAuth consent screen** واختر **External** وأكمل اسم التطبيق.
   - اذهب إلى **Credentials → Create Credentials → OAuth client ID** واختر **Web application**.
   - في **Authorized redirect URIs** أضف رابط Callback الخاص بـ Supabase (تجده في Supabase تحت **Authentication → Providers → Google**، ويكون بصيغة `https://YOUR_PROJECT_ID.supabase.co/auth/v1/callback`).
   - انسخ **Client ID** و **Client Secret** وضعهما في Supabase تحت **Authentication → Providers → Google** ثم فعّل المزود (**Enable**).
5. في Supabase تحت **Authentication → URL Configuration**:
   - ضع **Site URL**: `https://USERNAME.github.io/REPO_NAME/`
   - وأضف في **Redirect URLs**:
     - `https://USERNAME.github.io/REPO_NAME/`
     - `https://USERNAME.github.io/REPO_NAME/admin/`
6. افتح ملف `assets/js/config.js` في المشروع وضع:
   - `SUPABASE_URL` (من **Project Settings → API**)
   - `SUPABASE_ANON_KEY` (المفتاح العام `anon public` فقط — **لا تضع `service_role` أبداً!**)
   - `ADMIN_EMAIL` (نفس بريدك على Gmail).

---

## ثانياً: تثبيت Git ورفع المشروع على GitHub

1. حمّل وثبّت **Git** من [git-scm.com](https://git-scm.com/downloads).
2. أنشئ مستودعاً جديداً (**New Repository**) على حسابك في GitHub (مثلاً باسم `athar`) واجعله **Public** (للاستضافة المجانية على GitHub Pages).
3. افتح موجه الأوامر (PowerShell أو Terminal) داخل مجلد المشروع ونفّذ:

```bash
git init
git add .
git commit -m "Initial Athar website"
git branch -M main
git remote add origin https://github.com/USERNAME/athar.git
git push -u origin main
```

---

## ثالثاً: تفعيل GitHub Pages والحصول على رابط الموقع

1. ادخل إلى مستودعك على GitHub ثم افتح **Settings → Pages**.
2. تحت **Build and deployment → Source** اختر **GitHub Actions**.
3. سيعمل ملف `.github/workflows/deploy.yml` تلقائياً عند كل `push` على فرع `main`.
4. بعد انتهاء التشغيل (دقيقة تقريباً)، سيظهر رابط موقعك في أعلى صفحة **Settings → Pages**، ويكون بالشكل:
   - الموقع الرئيسي: `https://USERNAME.github.io/athar/`
   - لوحة الإدارة: `https://USERNAME.github.io/athar/admin/`

---

## رابعاً: النسخ الاحتياطي للبيانات (Backup) والأمان

- **لا ترفع بيانات العملاء أو ملفات النسخ الاحتياطي إلى GitHub أبداً** (ملف `.gitignore` يمنع رفع `.env` ومجلد `backups/` وملفات `.csv`).
- لأخذ نسخة احتياطية من الطلبات:
  1. من لوحة Supabase اذهب إلى **Table Editor → orders** واضغط **Export → Export to CSV** واحفظ الملف في مجلد محلي مشفر أو على جهازك الشخصي.
  2. أو من **Project Settings → Database → Backups** (في الخطط المدفوعة) أو عبر `pg_dump` محلياً.
- لحفظ ملفات اللوجو المرفوعة، يمكنك تنزيلها من **Storage → order-files** في لوحة Supabase.
