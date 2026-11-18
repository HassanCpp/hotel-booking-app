# Hotel Booking App — Boutique Hospitality, Luxury Marketplace & AI Concierge Client

> **Repository:** [hotel-booking-app](https://github.com/abanchaudry/hotel-booking-app)  
> **Status:** Production-Ready • 0 TypeScript Compilation Errors  
> **Core Stack:** React 19 • TypeScript (Strict) • Vite • Tailwind CSS v4 • Lucide Icons • Axios

---

## 📖 Overview

The **Hotel Booking App** is a luxury hospitality frontend client providing an operational, administrative, consumer-facing, and agentic AI experience across four integrated domains:
1. **Public Marketplace & Guest Commerce:** Geo-targeted home feeds, floating Airbnb-grade search pill, multi-facet property search, 5-photo bento box property pages, real-time room booking checkout, digital stay vouchers, and synchronized wishlists.
2. **Hotel Operations Portal:** Front-desk operations board, 14-day tape chart inventory matrix, dynamic rate plans, promotional coupons, reservation state machine (`CONFIRMED` ➔ `CHECKED_IN` ➔ `CHECKED_OUT`), verified guest review moderation, and an interactive **AI Knowledge Base** with document ingestion and simulator playground.
3. **Super Admin Platform Console:** Platform-wide oversight, 4-step onboarding wizard, hotel tenant credentials, audit trail inspection, marketplace destination curation, and **AI & Vector Governance** featuring live Pinecone index health metrics and a real-time **Client Chat Surveillance & Audit Feed**.
4. **Global AI Concierge Chatbot:** A persistent, floating concierge assistant accessible across the marketplace, portal, and admin views (`z-[9999]`), offering grounded property policy answers, multi-turn coreference resolution, and verified citation accordions.

---

## 🎨 Design Philosophy: "Minimal Luxury Hospitality + Serious Enterprise Software"

The interface departs from generic SaaS clichés in favor of high-end hotel editorial standards:
* **Typography:** Classic serif typography (`font-serif`) for headings paired with crisp `font-sans` for UI controls, and uppercase monospace (`font-mono`) for metadata tags.
* **Palette:** Warm off-white background (`#F6F9F6`), deep charcoal typography (`stone-900` / `slate-800`), muted slate secondary text (`slate-500`), and restrained forest green accents (`emerald-800` / `emerald-700`).
* **Centered Balance:** Mathematically centered search pill and category filter strips with balanced flex columns.
* **Visual Restraint:** Every element serves an operational or editorial purpose; information density is calibrated for clarity.

---

## 🛍️ Public Marketplace & Guest Experience

### 1. Geo-Targeted Discovery Home Feed (`HomePage.tsx`)
* **Dynamic Regional Detection:** Inspects client timezone and headers via `GET /api/v1/marketplace/home-feed` to display curated destination cards (Lahore, Islamabad, Karachi, Dubai, Abu Dhabi, Riyadh).
* **Country Switcher Pill:** Interactive quick-switcher allowing guests to toggle between regions (e.g. `Pakistan (PK)`, `UAE (AE)`, `Saudi Arabia (SA)`, `All Global`).
* **Editorial Spotlight Banner:** Prominently showcases the super-admin designated hero property with high-res photography, star ratings, and 1-click booking link.
* **Category Filter Strip (`CategoryFilterStrip.tsx`):** Centered filter pills for `All Stays`, `Boutique`, `Luxury Suite`, `City Center`, `Mountain View`, `Resort & Spa`, `Poolside`, and `Family Friendly`.

### 2. Centered Floating Search Pill (`SearchPill.tsx`)
* **Balanced Header Placement:** Centered between the logo crest and right navigation controls.
* **Interactive Popover:** Expands into destination autocomplete, check-in/check-out date pickers with validation, and adult/child guest counters.

### 3. Faceted Search Results (`SearchResultsPage.tsx` — `/search`)
* Multi-parameter URL search synchronization (`city`, `checkIn`, `checkOut`, `adults`, `category`).
* Filter sidebar with live price range slider, star rating filters, property types, and hotel amenities.
* Automatic exclusion of hotels with zero availability on searched stay dates.
* Sort dropdown: `Featured`, `Price: Low to High`, `Price: High to Low`, `Highest Rated`.

### 4. Luxury Property Detail Page (`PropertyDetailPage.tsx` — `/properties/:slug`)
* **5-Photo Bento Box Gallery:** High-res editorial photo layout with full gallery view modal.
* **Search Context Retention:** Seamlessly inherits check-in/out dates, guest counts, and room type selections from search queries.
* **Interactive Availability Calendar (`AvailabilityCalendarWidget.tsx`):** 2-month side-by-side interactive calendar displaying occupied spans, blocked dates, and available inventory.
* **Property Concierge Q&A (`PropertyConciergeWidget.tsx`):** In-page assistant answering policy, amenity, dining, and pet questions directly on the property sheet.

### 5. Multi-Step Checkout Page (`CheckoutPage.tsx` — `/checkout`)
* **Checkout Safety Shield:** Prominent warning banner and disabled submission button when rooms are unavailable for selected dates.
* **Price Transparency:** Itemized room rates, occupancy surcharges, regional taxes (16%), and optional luxury add-ons (Airport Chauffeur, Breakfast Buffet, Spa Passes).
* **Promo Code Engine:** Live redemption against `/api/v1/marketplace/promo/validate` with immediate discount reflection.
* **Idempotency Safeguard:** Generates a unique submission key to eliminate double charges and duplicate bookings.

### 6. Guest Reservations & Digital Stay Voucher
* **My Reservations (`GuestBookingsPage.tsx` — `/guest/bookings`):** Active and past stays with live status chips (`CONFIRMED`, `CHECKED_IN`, `CHECKED_OUT`, `CANCELLED`).
* **Digital Stay Voucher (`GuestVoucherPage.tsx` — `/guest/bookings/:id/voucher`):** Printable luxury reservation voucher with QR verification mockup, guest access instructions, and property contact details.
* **Post-Stay Review Modal:** Guests can submit a 6-category verified review after checking out.

### 7. Synchronized Wishlist System (`WishlistPage.tsx` — `/wishlist`)
* **Navbar Heart Counter:** Persistent badge in the top navigation showing current saved stay count.
* **Dual-Layer Persistence:** Anonymous visitors saved locally in `sessionStorage` / `localStorage`; authenticated guests synced with MongoDB endpoints.

---

## 🤖 Global Floating AI Concierge Chatbot (`FloatingChatbotWidget.tsx`)

* **Omnipresent Launcher (`z-[9999]`):** Floats cleanly in the bottom-right corner across Marketplace, Hotel Portal, and Admin layouts without obscuring modals or tables.
* **Context Auto-Detection:** Automatically detects whether you are viewing a marketplace property page (`/properties/:slug`), a portal property sheet (`/portal/properties/:id`), or browsing general pages, dynamically scoping concierge inquiries.
* **Session Surveillance Continuity:** Generates and maintains a persistent `sessionId` in `sessionStorage`, streaming client IP, user agent, turns, and citations to the Super Admin surveillance console.
* **Interactive Prompt Pills:** Dynamic suggested question pills based on active property context (e.g. breakfast hours, heated pool, pet fees, check-in schedule).
* **Verified Citation Accordions:** Every grounded answer displays expandable citation pills showing document title, chunk hierarchy tier (`LARGE`, `MEDIUM`, `SMALL`), and the exact policy quote snippet.
* **Citation Suppression:** Automatically suppresses citation pills if a policy is not listed or if the concierge indicates a refusal/fallback.

---

## 🏨 Hotel Operations Portal (`/portal`)

* **Operations Dashboard (`PortalDashboard.tsx`):** Today's Front-Desk board displaying expected check-ins, check-outs, in-house guests, and active properties.
* **Tape Chart Availability Matrix (`AvailabilityCalendarPage.tsx`):** 14-day PMS grid showing total, booked, and remaining units per room type with manual stop-sell overrides.
* **Dynamic Rate Plans (`RatePlansPage.tsx`):** Weekend discounts, early-bird promotions, and seasonal surges.
* **Promotional Discount Codes (`PromoCodesPage.tsx`):** Create and track custom coupon codes with usage caps and minimum spend requirements.
* **Reservations Management (`ReservationsPage.tsx`, `BookingDetailPage.tsx`):** Complete booking ledger with status transitions (`Confirm`, `Check-In`, `Check-Out`, `Cancel`).
* **Verified Reviews & Management Replies (`ReviewsManagementPage.tsx`):** Monitor guest feedback and publish public hotel management responses.
* **Property & Room Catalog (`PropertyDetailPage.tsx`):** Edit room specs, bedding configurations, bathroom fixtures, policies, and upload media galleries.
* **AI Knowledge Base & RAG Index (`KnowledgeBasePage.tsx` — `/portal/knowledge`):**
  * **Document Ingestion:** Upload verified house rules, cancellation policies, and amenity guides (`.txt` or searchable `.pdf`).
  * **3-Tier Chunk Inspector Drawer:** Deep inspection modal displaying the generated Large (~1000 tokens), Medium (~400 tokens), and Small (~150 tokens) chunks, parent linkage, and Pinecone vector IDs.
  * **Document Audit Table:** Shows filename, file size, tenant scope, chunk distributions, token totals, and index status (`INDEXED`, `PROCESSING`, `FAILED`).
  * **Knowledge Simulator Playground:** Test questions and inspect confidence scores and citations before policies are published to guests.
* **Portal Settings (`SettingsPage.tsx`):** Self-service hotel profile management and account security.

---

## 👑 Super Admin Platform Console (`/admin`)

* **Platform KPI Analytics (`AdminDashboard.tsx`):** Registered hotels, active vs onboarding tenants, total room inventory, and platform activity logs.
* **4-Step Onboarding Wizard (`OnboardWizard.tsx`):** Seamless creation of new hotel accounts and primary administrator credentials.
* **Hotel Management & Credential Reset (`HotelDetailPage.tsx`):** Edit tenant metadata, reset administrator passwords, update emails, and inspect audit logs.
* **Marketplace Curation (`MarketplaceCurationTab.tsx`):** Real-time management of featured home destinations, display priorities, and homepage spotlight hotel designations.
* **AI Knowledge Base & Vector Governance (`AiGovernancePage.tsx` — `/admin/ai-governance`):**
  * **Tab 1: Vector Index & Knowledge Documents:**
    * Live Pinecone index health overview: connectivity status, dimensions (e.g. 1024D), metric (`cosine`), total record counts, and document schema detection.
    * Platform-wide MongoDB document and chunk aggregation counters.
    * Cross-tenant document audit table with search and status filters.
    * Platform-wide Master Policy uploader (applies baseline knowledge across all hotels).
    * Global 3-Tier Chunk Hierarchy Inspector.
  * **Tab 2: Client Chat Surveillance & Observability:**
    * Real-time surveillance metric cards: Total Monitored Sessions, Active Live Sessions, Flagged Anomalies, and Audited Resolved Sessions.
    * Live surveillance feed table: Session ID hash, target hotel/property name, client network IP address, browser/device user-agent, guest identity, turns count, and anomaly status (`ACTIVE`, `FLAGGED`, `RESOLVED`).
    * **Full Transcript Inspector Modal:** Inspect the verbatim message-by-message dialog with exact timestamps, route classification (`PROPERTY_INQUIRY`, `SMALL_TALK`, `OUT_OF_SCOPE`), confidence rating (`HIGH`, `MEDIUM`, `FALLBACK`), response latency (ms), and attached verified citations.
    * Administrative classification controls: Mark sessions as `RESOLVED`, re-activate, or flag with custom audit reasons (e.g. `UNVERIFIED_POLICY_FALLBACK`, `HALLUCINATION_PROBE`).

---

## 🧭 Complete Application Routing

| Path | Access | Component | Purpose |
| :--- | :--- | :--- | :--- |
| `/` | Public | `HomePage` | Geo-targeted home feed & destinations |
| `/search` | Public | `SearchResultsPage` | Filterable property search results |
| `/properties/:slug` | Public | `MarketplacePropertyDetailPage`| Luxury property page, bento box & rooms |
| `/checkout` | Public / Guest | `CheckoutPage` | Booking confirmation & promo engine |
| `/wishlist` | Public / Guest | `WishlistPage` | Saved properties with dual persistence |
| `/guest/bookings` | `GUEST` | `GuestBookingsPage` | Guest reservation history & reviews |
| `/guest/bookings/:id/voucher` | `GUEST` | `GuestVoucherPage` | Printable luxury digital stay voucher |
| `/login` | Public | `LoginPage` | Editorial sign-in with 1-click demo logins |
| `/admin` | `SUPER_ADMIN` | `AdminDashboard` | Platform KPIs & hotel account ledger |
| `/admin/hotels/:hotelId`| `SUPER_ADMIN` | `HotelDetailPage` | Tenant detail, audit logs & credentials |
| `/admin/ai-governance` | `SUPER_ADMIN` | `AiGovernancePage` | Pinecone health, master policies & chat surveillance |
| `/portal` | `HOTEL_ADMIN` | `PortalDashboard` | Front-desk operations board & properties|
| `/portal/properties/:propertyId`| `HOTEL_ADMIN`| `PropertyDetailPage`| Room catalog, media, & policies |
| `/portal/availability`| `HOTEL_ADMIN` | `AvailabilityCalendarPage` | 14-day tape chart inventory matrix |
| `/portal/rate-plans` | `HOTEL_ADMIN` | `RatePlansPage` | Dynamic seasonal & weekend pricing |
| `/portal/promo-codes`| `HOTEL_ADMIN` | `PromoCodesPage` | Promotional coupons & usage limits |
| `/portal/reservations`| `HOTEL_ADMIN`| `ReservationsPage` | Reservations ledger & lifecycle actions |
| `/portal/reservations/:id`| `HOTEL_ADMIN`| `BookingDetailPage`| Guest details, pricing & folio |
| `/portal/reviews` | `HOTEL_ADMIN` | `ReviewsManagementPage` | Review moderation & management replies |
| `/portal/knowledge` | `HOTEL_ADMIN` / `SUPER_ADMIN` | `KnowledgeBasePage` | Document ingestion, 3-tier chunks & simulator |
| `/portal/settings` | `HOTEL_ADMIN` | `SettingsPage` | Tenant profile & password settings |

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js:** v18+
- **Backend API:** Running on `http://localhost:5000` (from [hotel-booking-api](https://github.com/abanchaudry/hotel-booking-api))

### 2. Installation
```bash
npm install
```

### 3. Environment Configuration
```bash
cp .env.example .env
```
Ensure `.env` contains:
```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

### 4. Running Development Server
```bash
npm run dev
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser.

### 5. Production Build Verification
```bash
npm run build
```

---

## 🔑 Demo Access Credentials

The `/login` screen includes convenient 1-click test credentials for the primary demo accounts:

### Platform & Guest Accounts
* **Super Admin:** `superadmin@hotelagent.com` / `Admin123!` (Super Admin Platform Console & AI Governance)
* **Demo Guest:** `guest@hotelai.com` / `Guest123!` (*Hamza Farooq* — pre-seeded bookings & wishlist)
* **Test Guest:** `bilal@example.com` / `Bilal123!` (Active reservation holder on Milli Dorms)
* **Test Guest:** `ayesha@guest.com` / `Ayesha123!` (Verified review author)

### Hotel Operations Admin Accounts
* **The Grand Heritage Mall Road (Lahore):** `admin@heritagehotel.com` / `Heritage123!`
* **Milli Dorms (Lahore):** `hamza@millidorms.com` / `Hamza123!`
* **Serene Oasis Beach & Spa (Karachi):** `admin@sereneresort.com` / `Oasis123!`
* **The Margalla Ridge Boutique & Spa (Islamabad):** `admin@margallaridge.com` / `Margalla123!`
* **Mayfair Royal Georgian Residence (London):** `admin@mayfairresidence.co.uk` / `London123!`
* **Burj Vista Sky Penthouse (Dubai):** `admin@burjvista.ae` / `Dubai123!`
