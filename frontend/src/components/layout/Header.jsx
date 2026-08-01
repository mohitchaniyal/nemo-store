import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCommerce } from '../../context/CommerceContext';
import SearchBar from '../SearchBar';
import logo from "../../assets/logo.jpeg";

const Header = () => {
  const { user, isAdmin, logout } = useAuth();
  const { cartCount } = useCommerce();
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white">
      <div className="flex items-center justify-between px-4 py-3 h-14">
        {searchOpen ? (
          <>
            <SearchBar />
            <button
              onClick={() => setSearchOpen(false)}
              className="text-sm text-gray-600 ml-1 flex-shrink-0"
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            {/* <button className="p-1 -ml-1 text-gray-700">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" x2="21" y1="6" y2="6" />
                <line x1="3" x2="21" y1="12" y2="12" />
                <line x1="3" x2="21" y1="18" y2="18" />
              </svg>
            </button> */}

            <Link to="/" className="flex flex-col items-center justify-center">
              <img src={logo} alt="Logo" width={100} height={100} />
            </Link>

            <div className="flex items-center space-x-3">
              {user ? (
                <>
                  {isAdmin && (
                    <Link to="/admin" className="text-xs font-medium text-brand-600 hover:underline hidden sm:inline">
                      Admin
                    </Link>
                  )}
                  <button onClick={logout} className="text-xs text-gray-600 hover:text-gray-800">
                    Logout
                  </button>
                </>
              ) : (
                <Link to="/login" className="text-xs font-medium text-brand-600 hover:underline">
                  Login
                </Link>
              )}
              <button
                onClick={() => setSearchOpen(true)}
                className="text-gray-700"
                aria-label="Search"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </button>
              <Link to="/cart" className="text-gray-700 relative" aria-label="Cart">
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

      <div className="bg-brand-500 text-white text-xs text-center py-2 font-medium">
        Inaguration Sale 40%off on all products
      </div>
    </header>
  );
};

export default Header;
