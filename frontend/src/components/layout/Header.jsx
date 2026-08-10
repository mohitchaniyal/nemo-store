import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCommerce } from '../../context/CommerceContext';
import SearchBar from '../SearchBar';
import logo from "../../assets/logo.png";
import { siteSettingsApi } from '../../services/adminService';

const NAV_LINKS = [
  { to: '/', label: 'Home', match: (path) => path === '/' },
  { to: '/categories', label: 'Categories', match: (path) => path.startsWith('/categories') },
  { to: '/wishlist', label: 'Wishlist', match: (path) => path.startsWith('/wishlist'), badge: 'wishlist' },
  { to: '/orders', label: 'Orders', match: (path) => path.startsWith('/orders') },
  { to: '/profile', label: 'Profile', match: (path) => path.startsWith('/profile') },
];

const Header = () => {
  const { user, isAdmin, logout } = useAuth();
  const { cartCount, wishlistCount } = useCommerce();
  const [searchOpen, setSearchOpen] = useState(false);
  const [announcement, setAnnouncement] = useState(null);
  const location = useLocation();

  useEffect(() => {
    let cancelled = false;
    siteSettingsApi
      .get()
      .then((data) => {
        if (!cancelled) setAnnouncement(data);
      })
      .catch(() => {
        if (!cancelled) setAnnouncement(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const showAnnouncement =
    announcement?.announcement_enabled &&
    Boolean(announcement?.announcement_text?.trim());

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm shadow-[0_1px_0_0_rgba(0,0,0,0.06)]">
      {/* Mobile header */}
      <div className="relative flex items-center justify-between px-4 h-[60px] md:hidden">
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

            <div className="w-[88px] flex-shrink-0" aria-hidden="true" />

            <Link
              to="/"
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 group"
              aria-label="The Nimo Store — Home"
            >
              <span className="block rounded-2xl overflow-hidden transition-transform duration-300 ease-out group-hover:scale-[1.04] group-active:scale-[0.98]">
                <img
                  src={logo}
                  alt="The Nimo Store"
                  className="h-[65px] w-[65px] object-contain"
                />
              </span>
            </Link>

            <div className="flex items-center justify-end gap-3 flex-shrink-0 min-w-[88px]">
              {user ? (
                <button onClick={logout} className="text-xs text-gray-600 hover:text-gray-800 transition-colors">
                  Logout
                </button>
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

      {/* Desktop header */}
      <div className="hidden md:block">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-[68px] flex items-center gap-6">
          <Link to="/" className="flex-shrink-0 group" aria-label="The Nimo Store — Home">
            <img
              src={logo}
              alt="The Nimo Store"
              className="h-14 w-14 object-contain transition-transform duration-300 group-hover:scale-[1.04]"
            />
          </Link>

          <nav className="flex items-center gap-1 flex-shrink-0">
            {NAV_LINKS.map(({ to, label, match, badge }) => {
              const active = match(location.pathname);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`relative px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    active
                      ? 'text-brand-600 bg-brand-50'
                      : 'text-gray-600 hover:text-brand-600 hover:bg-gray-50'
                  }`}
                >
                  {label}
                  {badge === 'wishlist' && wishlistCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-brand-500 text-white text-[9px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                      {wishlistCount > 9 ? '9+' : wishlistCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex-1 min-w-0 max-w-md ml-auto">
            <SearchBar />
          </div>

          <div className="flex items-center gap-4 flex-shrink-0">
            {user ? (
              <>
                {isAdmin && (
                  <Link to="/admin" className="text-sm font-medium text-brand-600 hover:underline">
                    Admin
                  </Link>
                )}
                <button
                  onClick={logout}
                  className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link to="/login" className="text-sm font-medium text-brand-600 hover:underline">
                Login
              </Link>
            )}

            <Link
              to="/cart"
              className="relative text-gray-700 hover:text-brand-600 transition-colors p-1.5 rounded-lg hover:bg-gray-50"
              aria-label="Cart"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                <path d="M3 6h18" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-brand-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {cartCount > 9 ? "9+" : cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>

      {showAnnouncement && (
        <div className="bg-brand-500 text-white text-xs text-center py-2 font-medium tracking-wide">
          {announcement.announcement_text.trim()}
        </div>
      )}
    </header>
  );
};

export default Header;
