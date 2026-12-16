# QuickPOS — Retail POS & GST Invoice App

A full-stack **Laravel 10 + React (TypeScript + Vite + Tailwind CSS)** retail Point-of-Sale & GST billing system featuring keyboard-friendly SKU search, live discount + slab-wise GST calculation, printable thermal receipts, and daily sales reporting.

## Features
- **Fast SKU / Barcode Register:** Press `/` to jump to SKU search; press `Enter` on matching items to add immediately.
- **Tax & Discount Engine:** Line-item GST slabs (`5%`, `12%`, `18%`), percentage discounts, atomic stock deduction (`DB::transaction`).
- **Printable GST Thermal Receipt:** Clean `80mm`-style receipt modal with `window.print()` CSS support (`print:hidden`).
- **Daily Sales Summary:** Real-time bill count, gross sales, and total GST collected for today.

## Step-by-Step Installation
```bash
git clone https://github.com/girid3220-ship-it/laravel-react-pos-billing.git
cd laravel-react-pos-billing/backend
composer install && cp .env.example .env && php artisan key:generate
touch database/database.sqlite && php artisan migrate --seed
php artisan serve --port=8004
```
Open a second terminal for React (`http://localhost:5177`):
```bash
cd laravel-react-pos-billing/frontend
npm install && npm run dev
```
- **Run Tests:** `cd backend && php artisan test`

## Author
**Deepak Giri** — [Portfolio](https://deepakgiri001.vercel.app) • [GitHub](https://github.com/girid3220-ship-it) • [LinkedIn](https://www.linkedin.com/in/deepak-giri01/)
