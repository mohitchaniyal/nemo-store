import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const Footer = () => {
  const location = useLocation();
  const currentPath = location.pathname;

  const isActive = (path) => {
    if (path === '/') return currentPath === '/';
    return currentPath.startsWith(path);
  };

  const navColor = (path) => isActive(path) ? '#E3632A' : '#6b7280';

  return (
    <footer className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
      <div className="flex justify-between items-center px-4 py-2">

        {/* Home */}
        <Link to="/" className="flex flex-col items-center justify-center space-y-1 w-1/5" style={{ color: navColor('/'), textDecoration: 'none' }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
            <g clipPath="url(#clip0_15_3)">
              <rect width="24" height="24" fill="white" />
              <path
                d="M9 21H4C3.44772 21 3 20.5523 3 20V12.4142C3 12.149 3.10536 11.8946 3.29289 11.7071L11.2929 3.70711C11.6834 3.31658 12.3166 3.31658 12.7071 3.70711L20.7071 11.7071C20.8946 11.8946 21 12.149 21 12.4142V20C21 20.5523 20.5523 21 20 21H15M9 21H15M9 21V15C9 14.4477 9.44772 14 10 14H14C14.5523 14 15 14.4477 15 15V21"
                stroke={navColor('/')}
                strokeLinejoin="round"
              />
            </g>
            <defs>
              <clipPath id="clip0_15_3">
                <rect width="24" height="24" fill="white" />
              </clipPath>
            </defs>
          </svg>
          <span className="text-[10px] font-medium">Home</span>
        </Link>

        {/* WishList */}
        <button className="flex flex-col items-center justify-center space-y-1 w-1/5 relative" style={{ color: navColor('/wishlist'), background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
          <div className="relative">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
            </svg>
            <span className="absolute -top-1 -right-1.5 bg-brand-500 text-white text-[8px] font-bold w-4 h-4 flex items-center justify-center rounded-full border border-white">
              1
            </span>
          </div>
          <span className="text-[10px] font-medium">WishList</span>
        </button>

        {/* Categories */}
        <Link
          to="/categories"
          className="flex flex-col items-center justify-center space-y-1 w-1/5"
          style={{ color: navColor('/categories'), textDecoration: 'none' }}
        >
          <div style={{ position: 'relative' }}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect width="7" height="7" x="3" y="3" rx="1" />
              <rect width="7" height="7" x="14" y="3" rx="1" />
              <rect width="7" height="7" x="14" y="14" rx="1" />
              <rect width="7" height="7" x="3" y="14" rx="1" />
            </svg>
            {/* Active dot indicator */}
            {isActive('/categories') && (
              <span
                style={{
                  position: 'absolute',
                  bottom: -4,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 4,
                  height: 4,
                  borderRadius: '50%',
                  background: '#E3632A',
                  display: 'block',
                }}
              />
            )}
          </div>
          <span className="text-[10px] font-medium">Categories</span>
        </Link>

        {/* Orders */}
        <button className="flex flex-col items-center justify-center space-y-1 w-1/5" style={{ color: navColor('/orders'), background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
          </svg>
          <span className="text-[10px] font-medium">Orders</span>
        </button>

        {/* Profile */}
        <button className="flex flex-col items-center justify-center space-y-1 w-1/5" style={{ color: navColor('/profile'), background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <span className="text-[10px] font-medium">Profile</span>
        </button>
      </div>
    </footer>
  );
};

export default Footer;
