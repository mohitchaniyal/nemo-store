import React from 'react';
import logo from "../../assets/logo.jpeg";

const Header = () => {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white">
      {/* Top Navbar */}
      <div className="flex items-center justify-between px-4 py-3 h-14">
        {/* Hamburger Menu */}
        <button className="p-1 -ml-1 text-gray-700">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" x2="21" y1="6" y2="6" />
            <line x1="3" x2="21" y1="12" y2="12" />
            <line x1="3" x2="21" y1="18" y2="18" />
          </svg>
        </button>

        {/* Logo Area */}
        <div className="flex flex-col items-center justify-center">
          <div className="flex items-center space-x-1">
            <img src={logo} alt="Logo" width={100} height={100} />
          </div>
        </div>

        {/* Right Icons */}
        <div className="flex items-center space-x-4">
          <button className="text-gray-700">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </button>
          <button className="text-gray-700">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
              <path d="M3 6h18" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
          </button>
        </div>
      </div>

      {/* Cashback Banner */}
      <div className="bg-brand-500 text-white text-xs text-center py-2 font-medium">
        Inaguration Sale 40%off on all products
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 text-sm font-medium">
        <button className="flex-1 py-3 text-center border-b-2 border-brand-500 text-black">
          New Arrival
        </button>
        <div className="w-[1px] h-4 bg-gray-300 my-auto"></div>
        <button className="flex-1 py-3 text-center text-gray-600">
          Trending
        </button>
        {/* <div className="w-[1px] h-4 bg-gray-300 my-auto"></div>
        <button className="flex-1 py-3 text-center text-gray-600">
          SNEAKERS
        </button> */}
      </div>
    </header>
  );
};

export default Header;
