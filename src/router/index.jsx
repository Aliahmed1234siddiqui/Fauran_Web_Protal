import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import Layout from "../components/layout/Layout.jsx";
import { Spinner } from "../components/common/States.jsx";
import { ForgotPage, LoginPage, RegisterPage, VerifyPage } from "../pages/auth/Auth.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";

const StorePage = lazy(() => import("../pages/home/StorePage.jsx"));
const ProductsPage = lazy(() => import("../pages/products/ProductsPage.jsx"));
const ProfilePage = lazy(() => import("../pages/account/Profile.jsx"));
const WishlistPage = lazy(() => import("../pages/account/Wishlist.jsx"));
const AddressesPage = lazy(() => import("../pages/account/Addresses.jsx"));
const CheckoutPage = lazy(() => import("../pages/checkout/Checkout.jsx"));
const OrdersPage = lazy(() => import("../pages/orders/Orders.jsx"));
const OrderDetailPage = lazy(() => import("../pages/orders/OrderDetail.jsx"));
const TrackPage = lazy(() => import("../pages/track/Track.jsx"));
const MessagesPage = lazy(() => import("../pages/chat/Messages.jsx"));
const ChatPage = lazy(() => import("../pages/chat/Chat.jsx"));
const NotificationsPage = lazy(() => import("../pages/account/Notifications.jsx"));
const DevPreview = import.meta.env.DEV ? lazy(() => import("../pages/dev/DevPreview.jsx")) : null;

/** Every route of the app in one place. Add a page here and it appears in the router. */
export default function AppRouter() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        {/* public */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify" element={<VerifyPage />} />
        <Route path="/forgot" element={<ForgotPage />} />
        {DevPreview && <Route path="/dev/store" element={<DevPreview />} />}

        {/* header + footer layout. The store and the tracking page are open to everyone */}
        <Route element={<Layout />}>
          <Route index element={<StorePage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="track" element={<TrackPage />} />

          {/* these need a signed-in customer */}
          <Route element={<ProtectedRoute><Outlet /></ProtectedRoute>}>
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:id" element={<OrderDetailPage />} />
          <Route path="addresses" element={<AddressesPage />} />
          <Route path="wishlist" element={<WishlistPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="messages" element={<MessagesPage />} />
          <Route path="messages/:id" element={<ChatPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
