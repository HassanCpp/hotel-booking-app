# Hotel Booking App — Boutique Hospitality Client

> **Repository:** [hotel-booking-app](https://github.com/abanchaudry/hotel-booking-app)  
> **Status:** Phase 1 Complete  
> **Core Architecture:** React 19 • TypeScript • Vite • Tailwind CSS v4 • Lucide Icons • Axios

---

## 📖 Overview

The **Hotel Booking App** is a luxury hospitality frontend client providing a unified **2-in-1 interface**:
1. **Hotel Management Portal:** High-efficiency, linear-grade dashboard for hotel operators to manage properties, rooms, knowledge base, and reservations.
2. **Super Admin Workspace:** Centralized platform overview for managing tenants and hotel accounts.
3. **Guest Marketplace (Upcoming in Phase 3):** Editorial-grade public marketplace and dedicated hotel showcase pages.

---

## 🎨 Design Philosophy: "Boutique Hospitality & Linear Precision"

To eliminate generic "AI slop" (fluorescent gradients, glowing neon boxes, and robotic templates), the interface follows a luxury boutique editorial aesthetic:
* **Typography:** Classic `Cormorant Garamond` serif for headings paired with crisp `Plus Jakarta Sans` for UI elements.
* **Palette:** Warm stone neutrals (`#FAFAF9`), soft zinc borders (`border-stone-200`), and dark charcoal text (`#18181B`).
* **Design Standards:** Generous whitespace, clean 1px borders, and high-density tabular precision for operational views.

---

## 🛠 Tech Stack

- **Framework:** React 19
- **Build Tool:** Vite
- **Language:** TypeScript (Strict Mode)
- **Styling:** Tailwind CSS v4
- **Icons:** Lucide React
- **HTTP Client:** Axios (with automatic token attachment and silent refresh interceptor)
- **Routing:** React Router v7

---

## 📁 Project Structure

```text
src/
├── api/                   # Axios client with interceptors & auto-refresh
│   └── client.ts
├── context/               # AuthContext & session management
│   └── AuthContext.tsx
├── components/common/     # Reusable components & route guards
│   └── ProtectedRoute.tsx
├── layouts/               # Workspace layouts
│   ├── AdminLayout.tsx    # Super Admin navigation & header
│   └── PortalLayout.tsx   # Hotel Portal tenant-scoped navigation & header
├── pages/
│   ├── auth/
│   │   └── LoginPage.tsx  # Boutique login view with 1-click demo logins
│   ├── admin/
│   │   └── AdminDashboard.tsx # Platform metrics & tenant accounts
│   └── portal/
│       └── PortalDashboard.tsx # Hotel properties & onboarding checklist
├── types/                 # Shared TypeScript interfaces
│   └── auth.ts
├── App.tsx                # Role-based route configuration
├── index.css              # Tailwind v4 import & custom typography
└── main.tsx               # Application entry point
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js:** v18+
- **Backend API:** Running on `http://localhost:5000` (from [hotel-booking-api](https://github.com/abanchaudry/hotel-booking-api))

### 2. Installation
```bash
npm install
```

### 3. Running Development Server
```bash
npm run dev
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser.

*(The Vite dev server automatically proxies all `/api` requests to `http://localhost:5000`).*

---

## 🔑 Demo Access (Instant 1-Click Login)

The `/login` screen includes pre-configured demo account buttons:
* **Super Admin (`Fill ↵`):** Accesses `/admin` platform console.
* **Hotel A Admin (`Fill ↵`):** Accesses `/portal` scoped to *"The Grand Heritage Lahore"*.
* **Hotel B Admin (`Fill ↵`):** Accesses `/portal` scoped to *"Serene Oasis Resort"*.

---

## 🛡 Session Management & Security

* **Access Token:** Stored safely in-memory (React State), never exposed in `localStorage`.
* **Refresh Token:** Handled via browser `HttpOnly` cookie.
* **Axios Interceptor:** Automatically detects token expiration (401) and fires a transparent silent refresh handshake to `/api/v1/auth/refresh` without logging the user out.
