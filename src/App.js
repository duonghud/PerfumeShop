import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './shared/context/AuthContext';
import { CartProvider } from './shared/context/CartContext';
import { ToastProvider } from './shared/components/ToastProvider';

// Customer Layout & Pages
import CustomerLayout from './features/customer/components/CustomerLayout';
import HomePage from './features/customer/pages/HomePage';
import About from './features/customer/pages/About';
import Checkout from './features/customer/pages/Checkout';
import OrderHistory from './features/customer/pages/OrderHistory';
import CustomerProfilePage from './features/customer/pages/CustomerProfilePage';
import Cart from './features/customer/components/Cart';
import Contact from './features/customer/components/Contact';
import Product from './features/customer/products/Product';
import ProductDetail from './features/customer/products/ProductDetail';

// Admin Login & Layout & Pages
import LoginPage from './features/admin/pages/LoginPage';
import AdminLayout from './features/admin/components/AdminLayout';
import DashboardPage from './features/admin/dashboard/DashboardPage';
import CustomersPage from './features/admin/customers/CustomersPage';
import ProductsPage from './features/admin/products/ProductsPage';
import FragrancePage from './features/admin/fragrance/FragrancePage';
import OrdersPage from './features/admin/orders/OrdersPage';
import PaymentMethodsPage from './features/admin/payment-methods/PaymentMethodsPage';
import AdminsPage from './features/admin/admins/AdminsPage';
import AdminProfilePage from './features/admin/profile/AdminProfilePage';
import PerfumeTypesPage from './features/admin/Type/PerfumeTypesPage';

// Protected Route Guard
import ProtectedRoute from './shared/components/ProtectedRoute';
import CustomerProtectedRoute from './shared/components/CustomerProtectedRoute';

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <Router>
            <Routes>
              {/* ================= KHU VỰC CUSTOMER (Đã có Header & Footer) ================= */}
              <Route element={<CustomerLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<Product />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route element={<CustomerProtectedRoute />}>
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/orders" element={<OrderHistory />} />
                  <Route path="/account" element={<CustomerProfilePage />} />
                  <Route path="/cart" element={<Cart />} />
                </Route>
                <Route path="/products/:id" element={<ProductDetail />} />
              </Route>

              {/* ================= TRANG ĐĂNG NHẬP ADMIN ================= */}
              <Route path="/admin/login" element={<LoginPage />} />

              {/* ================= KHU VỰC ADMIN (BẢO VỆ BỞI AUTH) ================= */}
              <Route element={<ProtectedRoute />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<DashboardPage />} />
                  <Route path="customers" element={<CustomersPage />} />
                  <Route path="products" element={<ProductsPage />} />
                  <Route path="fragrance" element={<FragrancePage />} />
                  <Route path="orders" element={<OrdersPage />} />
                  <Route path="payment-methods" element={<PaymentMethodsPage />} />
                  <Route path="admins" element={<AdminsPage />} />
                  <Route path="profile" element={<AdminProfilePage />} />
                  <Route path="type" element={<PerfumeTypesPage />} />
                </Route>
              </Route>

              {/* Điều hướng mặc định */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;