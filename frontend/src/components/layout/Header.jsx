import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCommerce } from '../../context/CommerceContext';
import SearchBar from '../SearchBar';
import logo from "../../assets/logo.png";

const Header = () => {
  const { user, isAdmin, logout } = useAuth();
  const { cartCount } = useCommerce();
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm shadow-[0_1px_0_0_rgba(0,0,0,0.06)]">
      <div className="relative flex items-center justify-between px-4 h-[60px]">
        {searchOpen ? (
          <>
            <SearchBar />
            <button
              onClick={() => setSearchOpen(false)}
              className="text-sm text-gray-600 ml-2 flex-shrink-0 hover:text-gray-900 transition-colors"
            >
              Cancel
            </button>
          </>
        ) : (
          <>
          <button
                onClick={() => setSearchOpen(true)}
                className="text-gray-700 hover:text-brand-600 transition-colors"
                aria-label="Search"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </button>
            {/* Balances the right actions so the logo stays optically centered */}
            <div className="w-[88px] sm:w-[120px] flex-shrink-0" aria-hidden="true" />

            <Link
              to="/"
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 group"
              aria-label="The Nimo Store — Home"
            >
              <span className="block rounded-2xl overflow-hidden transition-transform duration-300 ease-out group-hover:scale-[1.04] group-active:scale-[0.98]">
                <img
                  src={logo}
                  alt="The Nimo Store"
                  className="h-[65px] w-[65px] sm:h-[60px] sm:w-[60px] object-contain"
                />
              </span>
            </Link>

            <div className="flex items-center justify-end gap-3 sm:gap-4 flex-shrink-0 min-w-[88px] sm:min-w-[120px]">
              {user ? (
                <>
                  {isAdmin && (
                    <Link to="/admin" className="text-xs font-medium text-brand-600 hover:underline hidden sm:inline">
                      Admin
                    </Link>
                  )}
                  <button onClick={logout} className="text-xs text-gray-600 hover:text-gray-800 transition-colors">
                    Logout
                  </button>
                </>
              ) : (
                <Link to="/login" className="text-xs font-medium text-brand-600 hover:underline">
                  Login
                </Link>
              )}
              
              <Link to="/cart" className="text-gray-700 hover:text-brand-600 relative transition-colors" aria-label="Cart">
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                  <path d="M3 6h18" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-brand-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {cartCount > 9 ? "9+" : cartCount}
                  </span>
                )}
              </Link>
            </div>
          </>
        )}
      </div>

      <div className="bg-brand-500 text-white text-xs text-center py-2 font-medium tracking-wide">
        Inaguration Sale 40%off on all products
      </div>
    </header>
  );
};

export default Header;
