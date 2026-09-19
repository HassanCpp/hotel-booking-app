# Hotel Booking App — Boutique Hospitality Client

> **Repository:** [hotel-booking-app](https://github.com/abanchaudry/hotel-booking-app)  
> **Status:** Phase 1 (Phase A) Complete — Production-Grade Parity  
> **Core Stack:** React 19 • TypeScript (Strict) • Vite • Tailwind CSS v4 • Lucide Icons • Axios

---

## 📖 Overview

The **Hotel Booking App** is a luxury hospitality frontend client providing an operational and editorial interface for multi-tenant hotel commerce:
1. **Super Admin Platform Console:** Centralized management of hotel tenants, onboarding, credential administration, and audit trails.
2. **Hotel Management Portal:** Scoped workspace for hotel operators to manage physical properties, luxury room catalogs, operating policies, media galleries, and account settings.

---

## 🎨 Design Philosophy: "Minimal Luxury Hospitality + Serious Enterprise Software"

The interface departs from generic "AI SaaS" aesthetics (no neon gradients, glassmorphism, or decorative clutter) in favor of high-end hotel editorial standards:
* **Typography:** Classic `Cormorant Garamond` serif for headings paired with crisp `Plus Jakarta Sans` for UI elements and monospace for metadata tags.
* **Color Palette:** Warm off-white background (`#FAFAF9`), deep charcoal typography (`stone-900`), muted secondary text (`stone-500`), and restrained emerald accents for active statuses.
* **Layout Principles:** Generous but controlled whitespace, 12–16px card radii (`rounded-xl`), 8–10px control radii (`rounded-lg`), thin 1px borders (`border-stone-200`), and subtle shadows (`shadow-xs`).
* **Visual Restraint:** Every element has a functional purpose; information density is calibrated for operational efficiency.

---

## 🏆 Phase 1 Completed Features & Workspaces

### 1. 4-Step Guided Onboarding Wizard (`OnboardWizard.tsx`)
Replaces single-screen forms with progressive disclosure:
- **Step 1 — Hotel Identity**: Hotel name with live route slug preview (`/{slug}`), property type preference, and description.
- **Step 2 — Contact & Region**: Contact email, phone, searchable Country dropdown, Currency, and Timezone with sensible regional defaults.
- **Step 3 — Administrator Account**: Full name, email, password with live strength indicator (Weak / Good / Strong), and password confirmation.
- **Step 4 — Review & Confirm**: Grouped summary cards with instant "Edit" jump links to any step before final activation.

### 2. Super Admin Platform Console (`AdminDashboard.tsx`)
- **4 Metric Cards**: Total Hotels (with active/onboarding counts), Total Users, Properties (with published count), and Room Types.
- **Status Filter Tabs**: Quick filtering across `All`, `Active`, `Onboarding`, `Suspended`, and `Archived` accounts with live count badges.
- **Table Pagination**: Paginated hotel table (8 per page) with page navigation.
- **Recent Platform Activity Feed**: Audit trail of recent administrative actions.

### 3. Dedicated Hotel Management Page (`HotelDetailPage.tsx` — `/admin/hotels/:id`)
Comprehensive tenant management via 4 dedicated tabs:
- **Overview Tab**: Editable hotel metadata with save detection, plus editable **Primary Administrator Profile** (Full Name, Status).
- **Properties Tab**: Aggregated property counts (Total, Published, Draft) and room inventory statistics.
- **Activity Tab**: Real-time tenant audit trail showing all actions performed on the account.
- **Credentials Tab**: Super Admin password reset and login email update forms.

### 4. Hotel Portal Dashboard (`PortalDashboard.tsx` — `/portal`)
- **4 Summary Metric Cards**: Total Properties, Published Properties, Draft Properties, and Room Types.
- **Tenant Metadata Bar**: Live status badge, contact email, currency/region, timezone, and shortcut link to Settings.
- **Property Catalog Cards**: Direct links to property management with publication status indicators.

### 5. Property Management & Luxury Room Catalog (`PropertyDetailPage.tsx`)
Four operational tabs for complete property configuration:
- **Room Catalog Tab**:
  - **Luxury Room Attributes**: Classification tier (`Standard`, `Deluxe`, `Suite`, `Villa`, `Penthouse`), View/Outlook (`Sea View`, `City Skyline`, `Garden View`), Outdoor Space (`Balcony`, `Terrace`, `Private Pool`), Dual dimensions (`m²` and `ft²` with auto-conversion).
  - **Bedding & Extra Beds**: Primary bed type and count, Baby Crib allowed, Rollaway Bed allowed with custom nightly surcharge.
  - **Luxury Bathrooms**: Deep Soaking Tub, Walk-in Rain Shower, Double Vanity, and bathroom count.
  - **Pricing & Meal Plans**: Base nightly price, Extra Adult Fee, Extra Child Fee, and Meal Plans (`Room Only`, `Breakfast Included`, `Half Board`, `All Inclusive`).
  - **Card Display**: Thumbnail preview with extra photo counter, luxury tag chips, and occupancy/amenity summaries.
- **Property Media Tab**: Dedicated high-resolution image gallery manager.
- **Operating Policies Tab**: Cancellation terms, deadline hours, pet policies, smoking rules, and child policies.
- **Amenities Taxonomy Tab**: Standard hotel amenities indexed for discovery.
- **Publication Readiness Validator**: Interactive checklist verifying location, rooms, units, and cancellation policy before allowing marketplace publication.

### 6. Image Upload & Gallery Component (`ImageUploader.tsx`)
- Drag-and-drop or file picker multi-image upload to backend `/portal/upload`.
- Direct URL entry for external/CDN images.
- Thumbnail preview grid with "Set Primary Cover" and "Remove" actions.
- Integrated across both Property media galleries and Room type catalogs.

### 7. Hotel Portal Settings (`SettingsPage.tsx` — `/portal/settings`)
- **Hotel Profile Tab**: Hotel operators can update their own hotel name, contact email, and phone.
- **Account Security Tab**: Self-service password change and email update with current password verification.

---

## 🛠 Tech Stack

- **Framework:** React 19
- **Build Tool:** Vite
- **Language:** TypeScript (Strict Mode)
- **Styling:** Tailwind CSS v4
- **Icons:** Lucide React
- **HTTP Client:** Axios (with automatic token attachment and silent refresh interceptors)
- **Routing:** React Router v7

---

## 📁 Project Structure

```text
src/
├── api/                       # Axios client with interceptors & auto-refresh
│   └── client.ts
├── context/                   # AuthContext & session state
│   └── AuthContext.tsx
├── components/
│   ├── common/                # Shared UI & route guards
│   │   ├── ProtectedRoute.tsx
│   │   └── ImageUploader.tsx  # Drag & drop / URL media uploader
│   └── admin/
│       └── OnboardWizard.tsx  # 4-step hotel onboarding wizard
├── layouts/                   # Workspace shells
│   ├── AdminLayout.tsx        # Super Admin shell
│   └── PortalLayout.tsx       # Hotel Portal shell with sub-navigation
├── pages/
│   ├── auth/
│   │   └── LoginPage.tsx      # Editorial login with 1-click demo accounts
│   ├── admin/
│   │   ├── AdminDashboard.tsx # Platform analytics & tenant table
│   │   └── HotelDetailPage.tsx# 4-tab hotel management page
│   └── portal/
│       ├── PortalDashboard.tsx# Property catalog & quick metrics
│       ├── PropertyDetailPage.tsx # Rooms, media, policies, & amenities
│       └── SettingsPage.tsx   # Self-service profile & security settings
├── types/                     # Shared TypeScript interfaces
├── App.tsx                    # Route hierarchy & protection
├── index.css                  # Tailwind v4 import & custom typography
└── main.tsx                   # Application entry point
```

---

## 🧭 Routing Hierarchy

| Path | Access | Component | Purpose |
| :--- | :--- | :--- | :--- |
| `/login` | Public | `LoginPage` | Authentication with demo logins |
| `/admin` | `SUPER_ADMIN` | `AdminDashboard` | Platform analytics & hotel accounts |
| `/admin/hotels/:hotelId` | `SUPER_ADMIN` | `HotelDetailPage` | Dedicated hotel management & credentials |
| `/portal` | `HOTEL_ADMIN`, `HOTEL_STAFF` | `PortalDashboard` | Hotel properties & overview metrics |
| `/portal/properties/:propertyId` | `HOTEL_ADMIN`, `HOTEL_STAFF` | `PropertyDetailPage` | Room catalog, media, policies, & amenities |
| `/portal/settings` | `HOTEL_ADMIN`, `HOTEL_STAFF` | `SettingsPage` | Profile & account security management |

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

### 4. Production Build Verification
```bash
npm run build
```

---

## 🔑 Demo Access

The `/login` screen includes pre-configured demo account buttons:
* **Super Admin (`Fill ↵`):** `superadmin@hotelagent.com` / `Admin123!`
* **Hotel A Admin (`Fill ↵`):** `admin@heritagehotel.com` / `Heritage123!`
* **Hotel B Admin (`Fill ↵`):** `admin@sereneresort.com` / `Oasis123!`
