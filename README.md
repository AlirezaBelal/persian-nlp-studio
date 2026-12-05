<h1><img src="assets/brand/textnema.svg" width="40" height="40" alt=""> متن‌نما | Persian NLP Studio</h1>

متن‌نما محیط مرور و پردازش محلی متن فارسی است. متن یا فایل خود را وارد کنید، نتیجهٔ قابل توضیح را بررسی کنید و در تحلیل متن شمارنده‌های JSON را دریافت کنید.

[باز کردن متن‌نما](https://alirezabelal.github.io/persian-nlp-studio/) · [انتشار v0.6.0](https://github.com/AlirezaBelal/persian-nlp-studio/releases/tag/v0.6.0)

## ابزارها

- تحلیل متن، مقایسهٔ واژگانی و کاوش پیکرهٔ TXT یا JSONL
- بازبینی نگارشی با پیشنهادهای قابل بررسی
- ساختار نوشتاری شعر، شواهد واژگانی احساسات و جست‌وجوی املایی نام ژنریک در [فهرست محدود مستند](GENERIC_NAMES.md)

## اجرای محلی

با Node.js 22 یا جدیدتر، از پوشهٔ مخزن اجرا کنید.

    node scripts/serve-product.mjs

سپس [پیش‌نمایش محلی](http://127.0.0.1:8765/) را باز کنید. سقف متن ۲۰٬۰۰۰ واحد UTF-16، سقف فایل UTF-8 برابر ۸۰٬۰۰۰ بایت و سقف JSONL برابر ۱٬۰۰۰ رکورد غیرخالی است. تحلیل و ورود فایل در مرورگر انجام می‌شوند. [حریم خصوصی](PRIVACY.md) · [راهنمای نگهداری](MAINTENANCE.md)

برای باگ‌های عادی از [Issues](https://github.com/AlirezaBelal/persian-nlp-studio/issues) و برای مسائل امنیتی از مسیر خصوصی [SECURITY](SECURITY.md) استفاده کنید.

ساختهٔ [علیرضا بلال](https://alirezabelal.github.io/). کد [MIT](LICENSE) و فونت وزیرمتن [OFL](assets/fonts/OFL-Vazirmatn.txt) است.
