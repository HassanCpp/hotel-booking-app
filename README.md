# Hotel Booking App — Boutique Hospitality & Luxury Marketplace Client

> **Repository:** [hotel-booking-app](https://github.com/abanchaudry/hotel-booking-app)  
> **Status:** Production-Ready • 0 TypeScript Compilation Errors  
> **Core Stack:** React 19 • TypeScript (Strict) • Vite • Tailwind CSS v4 • Lucide Icons • Axios

---

## 📖 Overview

The **Hotel Booking App** is a luxury hospitality frontend client providing an operational, administrative, and consumer-facing experience across three integrated workspaces:
1. **Public Marketplace & Guest Commerce:** Geo-targeted home feeds, floating Airbnb-grade search pill, multi-facet property search, 5-photo bento box property pages, real-time room booking checkout, digital stay vouchers, and synchronized wishlists.
2. **Hotel Operations Portal:** Front-desk operations board, 14-day tape chart inventory matrix, dynamic rate plan management, promotional coupons, reservation state machine (`CONFIRMED` ➔ `CHECKED_IN` ➔ `CHECKED_OUT`), and verified guest review moderation.
3. **Super Admin Platform Console:** Platform-wide oversight, 4-step onboarding wizard, hotel tenant credentials, audit trail inspection, and marketplace destination curation.

---

## 🎨 Design Philosophy: "Minimal Luxury Hospitality + Serious Enterprise Software"

The interface departs from generic SaaS clichés (no neon gradients, glassmorphism, or decorative clutter) in favor of high-end hotel editorial standards:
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
* **Interactive Availability & Booked Dates Calendar (`AvailabilityCalendarWidget.tsx`):**
  * 2-month side-by-side interactive calendar with smooth month navigation.
  * Real-time booked dates visualization in soft rose with strikethrough styling and red indicator dots.
  * Live "Currently Reserved Dates" lock badge displaying occupied spans (e.g. `🔒 2026-10-15 → 2026-11-18 (1 / 1 units reserved)`).
  * Click-to-select range validation that blocks span selections across already-booked nights.
* **Live Room Status & Disabled States:**
  * Room cards display live `● Sold Out for Selected Dates` badges when occupied.
  * Sticky reservation sidebar displays red alert banner and disables the primary button to `Sold Out for Selected Dates`.
* **Airbnb 6-Category Rating Breakdown:** Verified breakdown of Cleanliness, Accuracy, Check-in, Communication, Location, and Value.

### 5. Multi-Step Checkout Page (`CheckoutPage.tsx` — `/checkout`)
* **Checkout Safety Shield:** Prominent warning banner and disabled submission button when rooms are unavailable for selected dates, with direct link back to hotel page to select open dates.
* **Price Transparency:** Itemized room rates, occupancy surcharges, regional taxes (16%), and optional luxury add-ons (Airport Chauffeur, Breakfast Buffet, Spa Passes).
* **Promo Code Engine:** Live redemption against `/api/v1/marketplace/promo/validate` with immediate discount reflection.
* **Idempotency Safeguard:** Generates a unique submission key to eliminate double charges and duplicate bookings.

### 6. Guest Reservations & Digital Stay Voucher
* **My Reservations (`GuestBookingsPage.tsx` — `/guest/bookings`):** Active and past stays with live status chips (`CONFIRMED`, `CHECKED_IN`, `CHECKED_OUT`, `CANCELLED`).
* **Digital Stay Voucher (`GuestVoucherPage.tsx` — `/guest/bookings/:id/voucher`):** Printable, luxury reservation voucher with QR verification mockup, guest access instructions, and property contact details.
* **Post-Stay Review Modal:** Guests can submit a 6-category verified review after checking out.

### 7. Synchronized Wishlist System (`WishlistPage.tsx` — `/wishlist`)
* **Navbar Heart Counter:** Persistent badge in the top navigation showing current saved stay count.
* **Dual-Layer Persistence:**
  * Anonymous visitors: saved locally in `localStorage` across browser reloads.
  * Authenticated guests: automatically synchronized with MongoDB backend endpoints (`/api/v1/guest/saved-properties`).
* **Null-Safety Guard:** Immune to unhandled exceptions if a saved hotel is unpublished or archived.
* **Optimistic Toggling:** Immediate heart animation and instant removal when un-hearting items on the wishlist page.
* **Luxury Empty State:** Custom editorial message with "Explore Properties" CTA when no stays are saved.

---

## 🏨 Hotel Operations Portal (`/portal`)

* **Operations Dashboard (`PortalDashboard.tsx`):** Today's Front-Desk board displaying expected check-ins, check-outs, in-house guests, and active properties.
* **Tape Chart Availability Matrix (`AvailabilityCalendarPage.tsx`):** 14-day PMS grid showing total, booked, and remaining units per room type with manual stop-sell overrides.
* **Dynamic Rate Plans (`RatePlansPage.tsx`):** Weekend discounts, early-bird promotions, and seasonal surges.
* **Promotional Discount Codes (`PromoCodesPage.tsx`):** Create and track custom coupon codes with usage caps and minimum spend requirements.
* **Reservations Management (`ReservationsPage.tsx`, `BookingDetailPage.tsx`):** Complete booking ledger with status transitions (`Confirm`, `Check-In`, `Check-Out`, `Cancel`).
* **Verified Reviews & Management Replies (`ReviewsManagementPage.tsx`):** Monitor guest feedback and publish public hotel management responses.
* **Property & Room Catalog (`PropertyDetailPage.tsx`):** Edit room specs, bedding configurations, bathroom luxury fixtures, policies, and upload media galleries.
* **Portal Settings (`SettingsPage.tsx`):** Self-service hotel profile management and account security.

---

## 👑 Super Admin Platform Console (`/admin`)

* **Platform KPI Analytics (`AdminDashboard.tsx`):** Registered hotels, active vs onboarding tenants, total room inventory, and platform activity logs.
* **4-Step Onboarding Wizard (`OnboardWizard.tsx`):** Seamless creation of new hotel accounts and primary administrator credentials.
* **Hotel Management & Credential Reset (`HotelDetailPage.tsx`):** Edit tenant metadata, reset administrator passwords, update emails, and inspect audit logs.
* **Marketplace Curation (`MarketplaceCurationTab.tsx`):** Real-time management of featured home destinations, display priorities, and homepage spotlight hotel designations.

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
| `/portal` | `HOTEL_ADMIN` | `PortalDashboard` | Front-desk operations board & properties|
| `/portal/properties/:propertyId`| `HOTEL_ADMIN`| `PropertyDetailPage`| Room catalog, media, & policies |
| `/portal/availability`| `HOTEL_ADMIN` | `AvailabilityCalendarPage` | 14-day tape chart inventory matrix |
| `/portal/rate-plans` | `HOTEL_ADMIN` | `RatePlansPage` | Dynamic seasonal & weekend pricing |
| `/portal/promo-codes`| `HOTEL_ADMIN` | `PromoCodesPage` | Promotional coupons & usage limits |
| `/portal/reservations`| `HOTEL_ADMIN`| `ReservationsPage` | Reservations ledger & lifecycle actions |
| `/portal/reservations/:id`| `HOTEL_ADMIN`| `BookingDetailPage`| Guest details, pricing & folio |
| `/portal/reviews` | `HOTEL_ADMIN` | `ReviewsManagementPage` | Review moderation & management replies |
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
Create a `.env` file from the example template:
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

The `/login` screen includes convenient 1-click test credentials for the primary demo accounts, and all hotel admins have direct access to their dedicated `/portal` dashboard:

### Platform & Guest Accounts
* **Super Admin:** `superadmin@hotelagent.com` / `Admin123!` (Super Admin Platform Console)
* **Demo Guest:** `guest@hotelai.com` / `Guest123!` (*Hamza Farooq* — pre-seeded bookings & wishlist)
* **Test Guest:** `bilal@example.com` / `Bilal123!` (Active reservation holder on Milli Dorms)
* **Test Guest:** `ayesha@guest.com` / `Ayesha123!` (Verified review author)

### Pakistan Hotel Operations Admin Accounts
| Property Name | Property Type | City, Country | Admin Email | Password |
| :--- | :--- | :--- | :--- | :--- |
| **The Grand Heritage Mall Road** | `BOUTIQUE` | Lahore, Pakistan | `admin@heritagehotel.com` | `Heritage123!` |
| **Serene Oasis Beach & Spa** | `RESORT` | Karachi, Pakistan | `admin@sereneresort.com` | `Oasis123!` |
| **Milli Dorms** | `APARTMENT` | Lahore, Pakistan | `hamza@millidorms.com` | `Hamza123!` |
| **Hunza Serai Mountain Glamping** | `GLAMPING` | Hunza, Pakistan | `admin@hunzaserai.com` | `Hunza123!` |
| **The Margalla Ridge Boutique & Spa** | `BOUTIQUE` | Islamabad, Pakistan | `admin@margallaridge.com` | `Margalla123!` |
| **Shangrila Pines Heritage Villa** | `VILLA` | Murree, Pakistan | `admin@shangrilapines.com` | `Pines123!` |
| **Skardu Celestial Stargazing Resort** | `RESORT` | Skardu, Pakistan | `admin@skarduresort.com` | `Skardu123!` |
| **Gwadar Pearl Oceanfront Resort** | `RESORT` | Gwadar, Pakistan | `admin@gwadarpearl.com` | `Gwadar123!` |
| **Gulberg Executive Luxury Apartments** | `APARTMENT` | Lahore, Pakistan | `admin@gulbergsuites.com` | `Gulberg123!` |
| **Qissa Khwani Heritage Haveli** | `BOUTIQUE` | Peshawar, Pakistan | `admin@peshawarhaveli.com` | `Peshawar123!` |

### Global & International Hotel Operations Admin Accounts
| Property Name | Property Type | City, Country | Admin Email | Password |
| :--- | :--- | :--- | :--- | :--- |
| **Burj Vista Sky Penthouse** | `APARTMENT` | Dubai, United Arab Emirates | `admin@burjvista.ae` | `Dubai123!` |
| **Al Ula Desert Rose Canyon Oasis** | `RESORT` | Al Ula, Saudi Arabia | `admin@alulaoasis.sa` | `Alula123!` |
| **Bosphorus Waterfront Ottoman Palace** | `HOTEL` | Istanbul, Turkey | `admin@bosphoruspalace.com` | `Istanbul123!` |
| **Mayfair Royal Georgian Residence** | `BOUTIQUE` | London, United Kingdom | `admin@mayfairresidence.co.uk` | `London123!` |
| **Le Marais Haussmann Luxury Loft** | `APARTMENT` | Paris, France | `admin@lemaraisloft.fr` | `Paris123!` |
| **Tribeca Designer Penthouse** | `APARTMENT` | New York, United States | `admin@tribecapenthouse.com` | `Newyork123!` |
| **Ubud Sacred Valley Rainforest Villa** | `VILLA` | Bali, Indonesia | `admin@ubudrainforest.com` | `Bali123!` |
| **Shinjuku Zen Modern Ryokan & Onsen** | `BOUTIQUE` | Tokyo, Japan | `admin@zenryokan.jp` | `Tokyo123!` |
