# Zimbabwe Agricultural Market Linkage System

Digital marketplace connecting smallholder farmers and buyers, designed for **low-connectivity** conditions. Built with Django (backend), PostgreSQL, and React (frontend). API-ready for future USSD/SMS integration.

## Core users

- **Farmer** – post produce, view buyer requests, receive AI price suggestions  
- **Buyer** – browse produce, search/filter, place orders  
- **Admin** – manage users, listings, transactions, analytics  

## Project structure

```
Zimbabwe Agricultural Market Linkage system/
├── backend/                 # Django API
│   ├── config/              # Project settings, URLs
│   ├── accounts/            # Auth & profiles (Farmer/Buyer/Admin)
│   ├── manage.py
│   └── requirements.txt
├── frontend/                # React (Vite)
│   ├── src/
│   │   ├── api/             # API client
│   │   ├── components/      # Layout, etc.
│   │   ├── context/        # AuthContext
│   │   └── pages/          # Home, Login, Register, Profile, Dashboard
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Frontend setup

```bash
cd frontend
npm install
npm run dev
```

App runs at **http://localhost:3000**. Vite proxies `/api` and `/admin` to the backend (port 8080), so no CORS issues during development.

**Pages:** Home, Login, Register, Profile, Dashboard (role-based placeholder for Farmer/Buyer).

## Backend setup

### 1. Python environment

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\Activate.ps1
# macOS/Linux:
source venv/bin/activate
pip install -r requirements.txt
```

### 2. PostgreSQL

Create a database and user, e.g.:

```sql
CREATE DATABASE agri_market_db;
CREATE USER agri_user WITH PASSWORD 'your_password';
ALTER ROLE agri_user SET client_encoding TO 'utf8';
GRANT ALL PRIVILEGES ON DATABASE agri_market_db TO agri_user;
```

### 3. Environment

Copy `.env.example` to `.env` and set:

- `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`
- `DJANGO_SECRET_KEY` (use a strong key in production)
- `CORS_ORIGINS` (e.g. `http://localhost:3000` for React)

### 4. Migrate and run

```bash
cd backend
python manage.py migrate
python manage.py createsuperuser   # email or phone + password
python manage.py runserver 8080
```

API base: **http://127.0.0.1:8080/**

## Auth API (Phase 1)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register/` | Register as Farmer or Buyer |
| POST | `/api/auth/login/` | Login (email or phone + password) → JWT + user |
| POST | `/api/auth/token/refresh/` | Refresh JWT access token |
| GET/PUT/PATCH | `/api/auth/me/` | Current user (requires auth) |
| GET/PUT/PATCH | `/api/auth/profile/` | Profile (display_name, location, etc.) |

### Register (Farmer or Buyer)

```json
POST /api/auth/register/
{
  "email": "farmer@example.com",
  "phone": "+263771234567",
  "password": "securepass123",
  "password_confirm": "securepass123",
  "first_name": "John",
  "last_name": "Doe",
  "role": "farmer",
  "display_name": "John's Farm",
  "location": "Harare",
  "province": "Harare",
  "district": "Harare Urban"
}
```

Either `email` or `phone` is required. Response includes `access`, `refresh` (JWT), and `user`.

### Login

```json
POST /api/auth/login/
{
  "email": "farmer@example.com",
  "password": "securepass123"
}
```

Or use `phone` instead of `email`. Response: `access`, `refresh`, `user`.

### Authenticated requests

Send the access token in the header:

```
Authorization: Bearer <access_token>
```

## Tech stack

- **Backend:** Django 4.2, Django REST Framework, Simple JWT, django-cors-headers, django-filter  
- **Database:** PostgreSQL (psycopg2-binary)  
- **Frontend:** React 18, Vite, React Router (mobile-friendly, low-bandwidth conscious)  
- **Future:** USSD/SMS via same API  

## Next steps (MVP)

1. Farmer module – produce listings, buyer requests, AI price suggestions  
2. Buyer module – browse, search/filter, place orders  
3. Transaction module – orders, status, simulated payment  
4. Admin dashboard – users, listings, transactions, analytics  
5. AI component – explainable price suggestion from recent listings  
