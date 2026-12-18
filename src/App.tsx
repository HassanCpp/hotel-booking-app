import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { LoginPage } from './pages/auth/LoginPage';

// Super Admin Layout & Pages
import { AdminLayout } from './layouts/AdminLayout';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { HotelDetailPage } from './pages/admin/HotelDetailPage';
import { AiGovernancePage } from './pages/admin/AiGovernancePage';
import { AdminChatsViewerPage } from './pages/admin/AdminChatsViewerPage';

// Hotel Operations Portal Layout & Pages
import { PortalLayout } from './layouts/PortalLayout';
import { PortalDashboard } from './pages/portal/PortalDashboard';
import { PropertyDetailPage } from './pages/portal/PropertyDetailPage';
import { SettingsPage } from './pages/portal/SettingsPage';
import { ReservationsPage } from './pages/portal/ReservationsPage';
import { BookingDetailPage } from './pages/portal/BookingDetailPage';
import { AvailabilityCalendarPage } from './pages/portal/AvailabilityCalendarPage';
import { RatePlansPage } from './pages/portal/RatePlansPage';
import { PromoCodesPage } from './pages/portal/PromoCodesPage';
import { ReviewsManagementPage } from './pages/portal/ReviewsManagementPage';
import { KnowledgeBasePage } from './pages/portal/KnowledgeBasePage';

// Public Marketplace & Guest Experience
import { MarketplaceLayout } from './layouts/MarketplaceLayout';
import { HomePage } from './pages/marketplace/HomePage';
import { SearchResultsPage } from './pages/marketplace/SearchResultsPage';
import { PropertyDetailPage as MarketplacePropertyDetailPage } from './pages/marketplace/PropertyDetailPage';
import { CheckoutPage } from './pages/marketplace/CheckoutPage';
import { WishlistPage } from './pages/guest/WishlistPage';
import { GuestBookingsPage } from './pages/guest/GuestBookingsPage';
import { GuestVoucherPage } from './pages/guest/GuestVoucherPage';
import { GuestChatsPage } from './pages/guest/GuestChatsPage';
import { WishlistProvider } from './context/WishlistContext';

export function App() {
  return (
    <AuthProvider>
      <WishlistProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Marketplace & Guest Account Routes */}
            <Route path="/" element={<MarketplaceLayout />}>
              <Route index element={<HomePage />} />
              <Route path="search" element={<SearchResultsPage />} />
              <Route path="properties/:slug" element={<MarketplacePropertyDetailPage />} />
              <Route path="checkout" element={<CheckoutPage />} />
              <Route path="wishlist" element={<WishlistPage />} />
              <Route path="guest/bookings" element={<GuestBookingsPage />} />
              <Route path="guest/bookings/:bookingId/voucher" element={<GuestVoucherPage />} />
              <Route path="guest/chats" element={<GuestChatsPage />} />
            </Route>

          {/* Admin & Staff Login */}
          <Route path="/login" element={<LoginPage />} />

          {/* Super Admin Protected Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="hotels/:hotelId" element={<HotelDetailPage />} />
            <Route path="ai-governance" element={<AiGovernancePage />} />
            <Route path="chats" element={<AdminChatsViewerPage />} />
          </Route>

          {/* Hotel Operations Portal Protected Routes */}
          <Route
            path="/portal"
            element={
              <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'HOTEL_ADMIN', 'HOTEL_STAFF']}>
                <PortalLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<PortalDashboard />} />
            <Route path="properties/:propertyId" element={<PropertyDetailPage />} />
            <Route path="reservations" element={<ReservationsPage />} />
            <Route path="reservations/:bookingId" element={<BookingDetailPage />} />
            <Route path="availability" element={<AvailabilityCalendarPage />} />
            <Route path="rate-plans" element={<RatePlansPage />} />
            <Route path="promo-codes" element={<PromoCodesPage />} />
            <Route path="reviews" element={<ReviewsManagementPage />} />
            <Route path="knowledge" element={<KnowledgeBasePage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </WishlistProvider>
    </AuthProvider>
  );
}

export default App;
