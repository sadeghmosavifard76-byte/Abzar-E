# Emperor Tools — امپراطور چرم

وب‌اپلیکیشن آفلاین (PWA) و قابل تبدیل مستقیم به **APK اندروید** شامل ۲۸ ابزار کاربردی فروشگاه **امپراطور چرم**.

## اجرای لینک وب زنده روی GitHub Pages
۱. در مخزن گیت‌هاب وارد **Settings → Pages** شوید.  
۲. در بخش **Source** گزینه **GitHub Actions** را انتخاب کنید (فقط یک‌بار).  
۳. بعد از ارسال کد (Push)، لینک وب‌اپ به صورت خودکار ساخته و منتشر می‌شود:  
   `https://<username>.github.io/<repo-name>/`

## دانلود فایل APK اندروید از گیت‌هاب
۱. وارد تب **Actions** شوید و روی آخرین اجرای **Deploy Web App & Build APK** بزنید.  
۲. در پایین صفحه، از بخش **Artifacts** فایل **`emperor-leather-tools-apk`** را دانلود کنید، از ZIP خارج کنید و **`emperor-leather-tools.apk`** را نصب نمایید.

## اجرا و ساخت محلی

```bash
npm install --legacy-peer-deps
npm run dev      # اجرای محیط توسعه
npm run lint     # بررسی TypeScript
npm run build    # ساخت نسخه نهایی در پوشه dist/
```
