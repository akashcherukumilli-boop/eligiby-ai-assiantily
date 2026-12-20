# Eligify AI — Smart Welfare Eligibility Assessment Platform

A full-stack civic-tech web application developed for a **B.Tech Community Service Project (CSP)** conducted in **Vedullanarava, Duvvada, Visakhapatnam, Andhra Pradesh**.

Eligify AI helps citizens—students, farmers, women, senior citizens, daily wage workers, persons with disabilities, and economically weaker sections—discover Central and Andhra Pradesh government welfare schemes using **deterministic rule-based filtering**, **Gemini AI reasoning**, **voice input/readout (Web Speech API)**, and **multilingual UI support** (**English, Telugu తెలుగు, Hindi हिन्दी, Tamil தமிழ்**).

> **Important Disclaimer:** Seeded scheme criteria and benefits are illustrative CSP reference data. Citizens should always verify the latest eligibility rules, benefit amounts, and deadlines on official government portals or at their nearest Village/Ward Secretariat (Grama/Ward Sachivalayam) before applying.

---

## Tech Stack

- **Frontend (`/client`)**: React.js 18 (Vite), Tailwind CSS, ShadCN UI (Radix UI primitives), React Router v7, Recharts, i18next, Lucide Icons, Sonner, Web Speech API
- **Backend (`/server`)**: Node.js (ESM), Express.js, Helmet, CORS, Express Rate Limit, Zod validation, Morgan
- **Database**: MongoDB with Mongoose schemas
- **Authentication**: Firebase Authentication (Email/Password) + Firebase Admin SDK role-based access (`citizen` & `admin`)
- **AI Engine**: Google Gemini API (`@google/generative-ai`) proxied strictly on the server, with automatic deterministic fallback when `GEMINI_API_KEY` is not set

---

## Project Structure

```text
eligify-ai/
├── package.json              # Root convenience scripts
├── .gitignore
├── README.md
├── server/
│   ├── package.json
│   ├── .env.example
│   ├── scripts/
│   │   └── seedSchemes.js    # Idempotent seed script (16 Central & AP schemes)
│   └── src/
│       ├── app.js            # Express middleware, CORS, rate limiting, routes
│       ├── server.js         # Entry point & graceful shutdown
│       ├── config/
│       │   ├── db.js
│       │   └── firebase.js
│       ├── models/
│       │   ├── User.js
│       │   ├── Scheme.js
│       │   ├── Assessment.js
│       │   ├── ApplicationTracker.js
│       │   └── ChatLog.js
│       ├── middleware/
│       │   ├── auth.js       # verifyAuth, optionalAuth, requireRole
│       │   └── errorHandler.js
│       ├── services/
│       │   ├── eligibilityEngine.js
│       │   └── geminiService.js
│       ├── utils/
│       │   └── validators.js # Zod schemas
│       └── routes/
│           ├── health.js
│           ├── schemes.js
│           ├── assessments.js
│           ├── chat.js
│           ├── users.js
│           └── admin.js
└── client/
    ├── package.json
    ├── .env.example
    ├── index.html
    ├── vite.config.js        # Includes /api dev proxy to localhost:5000
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── jsconfig.json
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── lib/
        │   ├── firebase.js
        │   ├── i18n.js
        │   └── utils.js
        ├── locales/
        │   ├── en.json
        │   ├── te.json
        │   ├── hi.json
        │   └── ta.json
        ├── contexts/
        │   └── AuthContext.jsx
        ├── hooks/
        │   └── useSpeech.js
        ├── services/
        │   └── api.js
        ├── components/
        │   ├── ui/           # ShadCN UI primitives
        │   ├── layout/       # Navbar, Footer, LanguageSwitcher, ProtectedRoute
        │   ├── schemes/      # SchemeCard
        │   └── chat/         # Floating ChatWidget & full ChatPanel
        └── pages/
            ├── HomePage.jsx
            ├── AssessmentWizardPage.jsx
            ├── SchemesPage.jsx
            ├── SchemeDetailPage.jsx
            ├── AssistantPage.jsx
            ├── LoginPage.jsx
            ├── RegisterPage.jsx
            ├── DashboardPage.jsx
            ├── AdminDashboardPage.jsx
            └── NotFoundPage.jsx
```

---

## Core Features

1. **Landing Page & Community Context**: Hero section, 3-step "How It Works", live featured Central & AP schemes, and Vedullanarava/Duvvada CSP impact section.
2. **AI Eligibility Assessment Wizard**: 4-step guided form (personal/location, occupation/income/BPL, priority flags, documents already owned) powered by rule-based pre-filtering + Gemini AI reasoning returning confidence scores, "Why you qualify", "What to verify", and missing documents checklist. Supports read-aloud and downloadable summary report.
3. **Scheme Directory & Details**: Debounced search, Central/State and category filtering, pagination, localized titles/summaries (EN/TE/HI/TA), save & track actions, official portal links, and verification disclaimers.
4. **Multilingual AI Chatbot + Voice Input**: Floating widget and dedicated `/assistant` page using Web Speech API (`SpeechRecognition` + `SpeechSynthesis`) across `en-IN`, `te-IN`, `hi-IN`, and `ta-IN`.
5. **User Dashboard (Auth-Protected)**: Saved schemes, past assessments with downloadable `.txt` reports, and Application Status Tracker (status updates, reference numbers, personal notes).
6. **Admin Dashboard (Role-Protected)**: Full CRUD for welfare schemes (create, edit, publish/archive, delete, eligibility rules), Recharts analytics, and strictly anonymized recent assessment table.

---

## Setup & Exact Local Run Commands

### Prerequisites
- **Node.js 18+** (`node -v`) and **npm**
- **MongoDB** (local MongoDB Community Server or MongoDB Atlas free tier)
- **Firebase Project** (Email/Password sign-in enabled + Service Account key for Admin SDK)
- **Google Gemini API Key** (optional for testing — falls back cleanly to rule engine if omitted)

### 1. Install Dependencies
```bash
cd eligify-ai
npm run install:all
```

*(Or individually:)*
```bash
cd server
npm install
cd ../client
npm install
```

### 2. Configure Environment Variables

**Backend (`server/.env`):**
```bash
copy server\.env.example server\.env   # Windows PowerShell/CMD
# cp server/.env.example server/.env   # macOS/Linux
```
Update at minimum:
- `MONGODB_URI` (e.g., `mongodb://127.0.0.1:27017/eligify_ai` or Atlas SRV string)
- `GEMINI_API_KEY` (server-side only!)
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (or `FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json`)
- `ADMIN_EMAILS` (comma-separated emails automatically granted the `admin` role on sign-in)

**Frontend (`client/.env`):**
```bash
copy client\.env.example client\.env   # Windows PowerShell/CMD
# cp client/.env.example client/.env   # macOS/Linux
```
Update with your Firebase Web App config keys (`VITE_FIREBASE_*`). Leave `VITE_API_BASE_URL` empty in local development to use the built-in Vite proxy (`/api` → `http://localhost:5000`).

### 3. Seed Welfare Schemes into MongoDB
```bash
cd server
npm run seed
```

### 4. Run Backend & Frontend (Two Terminals)

**Terminal 1 — Express API (port 5000):**
```bash
cd server
npm run dev
```

**Terminal 2 — React Vite App (port 5173):**
```bash
cd client
npm run dev
```

Open **http://localhost:5173** in Chrome or Edge (recommended for best Web Speech API voice support).

### 5. Production Build Check
```bash
cd client
npm run build
npm run preview
```

---

## REST API Overview

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/api/health` | Public | DB, Firebase Admin & Gemini status |
| `GET` | `/api/schemes` | Public (Admin sees all statuses) | Search, filter, paginate schemes |
| `GET` | `/api/schemes/meta` | Public | Categories, states, counts |
| `GET` | `/api/schemes/:idOrSlug` | Public | Full scheme details |
| `POST` | `/api/schemes` | Admin | Create scheme |
| `PUT` | `/api/schemes/:id` | Admin | Update scheme |
| `PATCH` | `/api/schemes/:id/status` | Admin | Publish / draft / archive |
| `DELETE` | `/api/schemes/:id` | Admin | Delete scheme |
| `POST` | `/api/assessments/evaluate` | Public / Auth | Rule filter + Gemini AI evaluation |
| `GET` | `/api/assessments/mine` | Auth | User's past assessments |
| `POST` | `/api/chat` | Public / Auth | Multilingual AI & voice chat proxy |
| `GET/PATCH` | `/api/users/me` | Auth | Profile & preferred language |
| `GET/POST/DELETE` | `/api/users/me/saved/:schemeId?` | Auth | Saved schemes |
| `GET/POST/PATCH/DELETE` | `/api/users/me/tracker/:id?` | Auth | Application status tracker |
| `GET` | `/api/admin/metrics` | Admin | Aggregate stats & anonymized logs |
| `GET` | `/api/admin/users` | Admin | Anonymized role/language counts |
