# Boarding-House Information System in SorSu Bulan

Starter MVP using React (Vite), PHP REST API, and MySQL.

## Requirements
- PHP 8.1+ with PDO MySQL enabled
- MySQL 8+ or MariaDB
- Node.js 20+
- XAMPP is suitable for local PHP/MySQL development

## 1. Database
1. Start Apache and MySQL in XAMPP.
2. Open phpMyAdmin.
3. Import `database/schema.sql`.
4. The schema creates `boarding_house_system`.

## 2. PHP API
1. Copy the `backend` folder into `C:\xampp\htdocs\boarding-house-system\backend`.
2. Edit `backend/config/database.php` if your MySQL username/password differs.
3. Ensure PHP has `pdo_mysql` enabled.
4. API base URL: `http://localhost/boarding-house-system/backend/api`

## 3. Create the first admin
From a terminal in the backend folder, run:
```bash
php scripts/create_admin.php admin@example.com "ChangeMe123!" "System Admin"
```
Change the password after initial setup. Do not publish these development credentials.

## 4. React frontend
From the project root:
```bash
cd frontend
npm install
npm run dev
```
Open the local URL printed by Vite (usually http://localhost:5173).

Create `frontend/.env` if needed:
```env
VITE_API_URL=http://localhost/boarding-house-system/backend/api
```

## Current starter features
- Public boarding-house directory and keyword search
- Listing details and room/price/availability summary
- Register/login with Student and Owner roles
- Owner can submit a boarding-house listing
- Admin can review and approve/reject submitted listings
- MySQL schema for users, boarding houses, rooms, photos, amenities, favorites, and inquiries

## Important MVP notes
- Listing submissions are `pending` until an administrator approves them.
- Public directory displays approved listings only.
- Owners can manage only listings they own.
- Availability and prices must be verified with the owner; the system is an information directory, not a guarantee of vacancy.
- This starter does not yet include online payments, live map integration, file upload UI, or a full comparison/favorites UI. These can be developed in later steps.
- Before deployment, configure HTTPS, secure secrets, backups, rate limiting, and production CORS settings.
