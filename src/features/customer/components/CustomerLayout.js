import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import AuthModal from './AuthModal';

export default function CustomerLayout() {
  return (
    <div className="customer-layout">
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <AuthModal />
    </div>
  );
}