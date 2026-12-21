# معمار پایگاه داده — استودیو پروژه پایانی SQL

> **Normalized SQL Database Design Studio** with interactive ERD diagramming, step-by-step 3NF/BCNF normalization walkthroughs, multi-dialect DDL/DML SQL generation, and print-ready A4 PDF report export.

یک اپلیکیشن وب تعاملی و راست‌به‌چپ (RTL) برای طراحی، مستندسازی و ارائه **پروژه پایانی درس پایگاه داده‌ها** مطابق با استانداردهای دانشگاهی.

---

## امکانات اصلی

- **۳ سناریوی آماده و قابل پیاده‌سازی در دنیای واقعی** با نرمال‌سازی کامل تا سطح `3NF / BCNF`:
  - **مدیریت کلینیک تخصصی و نوبت‌دهی پزشکی** (`ClinicManagementDB`) — ۹ جدول، ۱۰ کلید اصلی (PK) و ۸ کلید خارجی (FK)
  - **فروشگاه اینترنتی و مدیریت انبار** (`OnlineShopDB`) — ۸ جدول نرمال‌شده با ثبت قیمت لحظه خرید
  - **کتابخانه دانشگاهی و امانت منابع** (`UniversityLibraryDB`) — ۷ جدول با تفکیک عنوان کتاب از نسخه فیزیکی
- **فرهنگ داده کامل (Data Dictionary):** نمایش تمام موجودیت‌ها، صفات، نوع داده‌ها، قیود (`NOT NULL`, `UNIQUE`, `CHECK`) و ارجاعات `PK / FK` همراه با جستجو و فیلتر.
- **افزودن موجودیت دلخواه:** امکان تعریف جدول جدید همراه با کلید اصلی و اتصال کلید خارجی به جداول موجود؛ تغییرات به‌صورت خودکار در دیاگرام، کد SQL و فایل PDF اعمال و در مرورگر ذخیره می‌شوند.
- **دیاگرام تعاملی دیتابیس (ERD):** جابه‌جایی جداول روی بوم (Drag & Drop)، بزرگ‌نمایی/کوچک‌نمایی، برجسته‌سازی روابط جدول انتخاب‌شده، نمایش کاردینالیتی (`1:N`, `1:1`) و دانلود خروجی برداری **`SVG`**.
- **مستندات گام‌به‌گام نرمال‌سازی:** مقایسه قبل و بعد در مراحل `UNF` ← `1NF` ← `2NF` ← `3NF / BCNF` همراه با قوانین و ناهنجاری‌های حل‌شده.
- **تولید خودکار کد SQL چندگویشی:** تولید مرتب‌شده (مبتنی بر ترتیب توپولوژیکی والد به فرزند) اسکریپت‌های `DDL`، داده‌های نمونه (`INSERT`) و کوئری‌های تحلیلی برای:
  - **SQL Server (T-SQL)**
  - **PostgreSQL**
  - **MySQL 8+**
  - همراه با کپی سریع و دانلود فایل `.sql`
- **پیش‌نمایش و خروجی PDF دانشگاهی:** قالب رسمی A4 شامل مشخصات دانشجو، استاد و دانشگاه روی سربرگ، سناریو، جداول فرهنگ داده، مراحل نرمال‌سازی، دیاگرام برداری و کد `DDL` آماده چاپ یا ذخیره با `Save as PDF`.

---

## سناریوهای پایگاه داده

| موضوع | نام پایگاه داده | سطح نرمال | جداول کلیدی |
| :--- | :--- | :---: | :--- |
| سلامت و درمان (کلینیک) | `ClinicManagementDB` | `3NF / BCNF` | `Specialties`, `Doctors`, `Patients`, `PatientPhones`, `Appointments`, `Payments`, `Prescriptions`, `Medications`, `PrescriptionItems` |
| تجارت الکترونیک (فروشگاه) | `OnlineShopDB` | `3NF / BCNF` | `Customers`, `CustomerAddresses`, `Categories`, `Products`, `Orders`, `OrderItems`, `Payments`, `Shipments` |
| آموزش و دانشگاه (کتابخانه) | `UniversityLibraryDB` | `3NF / BCNF` | `Publishers`, `Categories`, `Books`, `BookCopies`, `Members`, `Loans`, `Fines` |

---

## نحوه اجرای پروژه روی سیستم

پیش‌نیاز: نصب بودن **Node.js**

```bash
# نصب وابستگی‌ها
npm install

# اجرای سرور توسعه روی پورت 3000
npm run dev

# بررسی خطاهای TypeScript
npm run lint

# اجرای تست‌های واحد منطق تولید SQL و اعتبارسنجی PK/FK
npx tsx --test src/utils/sqlGenerator.test.ts

# ساخت نسخه نهایی (Production Build)
npm run build
```

---

## ساخت دیاگرام در SQL Server (SSMS)

1. در تب **کد SQL**، گویش **SQL Server (T-SQL)** را انتخاب کرده و فایل `.sql` را دانلود یا کپی کنید.
2. کد را در **SQL Server Management Studio (SSMS)** اجرا کنید تا دیتابیس و تمام جداول همراه با قیود `PK/FK` ساخته شوند.
3. در پنل *Object Explorer*، زیر نام دیتابیس (مثلاً `ClinicManagementDB`) روی **Database Diagrams** کلیک راست کرده و گزینه **New Database Diagram** را بزنید.
4. همه جداول را انتخاب و **Add** کنید تا دیاگرام کامل با روابط ترسیم شود و سپس از مسیر `File → Print → Microsoft Print to PDF` خروجی PDF بگیرید.

---

## ساختار پروژه

```text
├── index.html                  # تنظیمات RTL، فونت‌های Vazirmatn و JetBrains Mono
├── package.json                # وابستگی‌ها و اسکریپت‌های اجرا و بیلد
├── src/
│   ├── App.tsx                 # مدیریت وضعیت اصلی، تب‌ها و ذخیره در localStorage
│   ├── index.css               # استایل‌های Tailwind CSS و قوانین چاپ A4/PDF
│   ├── data/
│   │   └── scenarios.ts        # تعریف ۳ سناریوی کامل، جداول، روابط، نرمال‌سازی و داده‌های نمونه
│   ├── types/
│   │   └── database.ts         # تایپ‌های TypeScript مدل پایگاه داده
│   ├── utils/
│   │   ├── sqlGenerator.ts     # اعتبارسنجی اسکیما، مرتب‌سازی توپولوژیکی و تولید کد SQL
│   │   └── sqlGenerator.test.ts# تست‌های واحد (node:test)
│   └── components/
│       ├── Header.tsx              # نوار ناوبری اصلی و دکمه خروجی PDF
│       ├── ScenarioOverview.tsx    # نمایش سناریو، فرهنگ داده و فرم افزودن جدول
│       ├── DatabaseDiagram.tsx     # بوم تعاملی ERD با Drag & Drop و دانلود SVG
│       ├── StaticSvgDiagram.tsx    # رندر برداری SVG برای دانلود و چاپ PDF
│       ├── NormalizationView.tsx   # نمایش مرحله‌به‌مرحله UNF تا 3NF
│       ├── SqlGeneratorView.tsx    # نمایشگر و خروجی SQL چندگویشی
│       └── PdfDeliverableView.tsx  # گزارش A4 آماده چاپ و ذخیره PDF
```

---

## تکنولوژی‌ها

- **React 19** + **TypeScript**
- **Vite 8**
- **Tailwind CSS v4**
- **Lucide React**
- **Node.js built-in test runner (`node:test`)** + **tsx**
