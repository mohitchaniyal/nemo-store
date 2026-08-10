import React from 'react';
import Header from './Header';
import Footer from './Footer';
import WhatsAppFloat from '../WhatsAppFloat';
import { Outlet } from 'react-router-dom';

const Layout = () => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <Header />
      <main className="flex-grow pt-[104px] pb-[60px] md:pt-[108px] md:pb-0">
        <Outlet />
      </main>
      <Footer />
      <WhatsAppFloat />
    </div>
  );
};

export default Layout;
