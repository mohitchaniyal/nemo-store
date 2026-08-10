import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function MenuLink({ to, icon, label, onClick }) {
  const content = (
    <>
      <span className="text-gray-400">{icon}</span>
      <span className="text-sm text-gray-700">{label}</span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="flex items-center gap-3 w-full p-2 hover:bg-gray-50 rounded-lg text-left"
      >
        {content}
      </button>
    );
  }

  return (
    <Link to={to} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg">
      {content}
    </Link>
  );
}

const icons = {
  bag: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
    </svg>
  ),
  returns: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z" />
    </svg>
  ),
  user: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  ),
  card: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
    </svg>
  ),
  location: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  bell: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
  ),
  review: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.364 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.364-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
    </svg>
  ),
  logout: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
  ),
  heart: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
    </svg>
  ),
};

export default function Profile() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, logout, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="bg-gray-50 min-h-[60vh] flex flex-col">
        <div className="bg-white border-b border-gray-200 px-4 h-14 flex items-center gap-3 sticky top-0 z-10">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-5 h-5 text-gray-700">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </button>
          <h1 className="text-base font-semibold text-gray-900">Account</h1>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center px-4 text-center">
          <div className="w-16 h-16 rounded-full bg-brand-100 flex items-center justify-center mb-4">
            <span className="text-2xl text-brand-600">?</span>
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Welcome</h2>
          <p className="text-sm text-gray-500 mb-6">Login to manage your account</p>
          <div className="flex gap-3">
            <Link
              to="/login"
              state={{ from: "/profile" }}
              className="px-5 py-2.5 rounded-xl bg-brand-500 text-white text-sm font-semibold"
            >
              Login
            </Link>
            <Link
              to="/signup"
              className="px-5 py-2.5 rounded-xl border border-brand-500 text-brand-600 text-sm font-semibold"
            >
              Sign up
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const initial = (user.username || user.firstname || "?").slice(0, 1).toUpperCase();
  const displayName = user.firstname
    ? `${user.firstname} ${user.lastname || ""}`.trim()
    : user.username;

  return (
    <div className="bg-gray-50 min-h-screen pb-4">
      <div className="max-w-2xl mx-auto md:px-6 lg:px-8 md:pt-6 md:pb-8">
        {/* Header */}
        <nav className="sticky top-0 z-10 bg-white shadow-sm md:static md:rounded-t-2xl md:border md:border-gray-100 md:shadow-none">
          <div className="flex items-center justify-between h-14 px-2 md:px-4">
            <div className="flex items-center gap-1">
              <button
                onClick={() => navigate(-1)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors md:hidden"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-5 h-5 text-gray-700">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                </svg>
              </button>
              <h1 className="text-base md:text-lg font-semibold text-gray-900">Account</h1>
            </div>
            {isAdmin && (
              <Link to="/admin" className="text-xs font-medium text-brand-600 px-3 hover:underline">
                Admin Panel
              </Link>
            )}
          </div>
        </nav>

        {/* Profile Section */}
        <div className="bg-white px-4 py-5 border-b border-gray-200 md:border-x md:border-gray-100">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0">
              <span className="text-xl font-medium text-brand-600 uppercase">{initial}</span>
            </div>
            <div>
              <h2 className="text-lg font-medium text-gray-900 capitalize">{displayName}</h2>
              <p className="text-sm text-gray-500">{user.email}</p>
            </div>
          </div>
        </div>

        {/* Account Options */}
        <div className="py-2 bg-white md:rounded-b-2xl md:border md:border-t-0 md:border-gray-100">
          {/* Orders & Returns */}
          <div className="px-4 py-3">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide">
              Orders & Returns
            </h3>
            <div className="mt-3 space-y-1">
              <MenuLink to="/orders" icon={icons.bag} label="My Orders" />
              <MenuLink
                to="/wishlist"
                icon={icons.heart}
                label="Wishlist"
              />
              <MenuLink
                onClick={() => alert("Returns & Refunds coming soon")}
                icon={icons.returns}
                label="Returns & Refunds"
              />
            </div>
          </div>

          {/* Account Settings */}
          <div className="px-4 py-3 border-t border-gray-200">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide">
              Account Settings
            </h3>
            <div className="mt-3 space-y-1">
              <MenuLink
                onClick={() => alert("Edit Profile coming soon")}
                icon={icons.user}
                label="Edit Profile"
              />
              <MenuLink
                onClick={() => alert("Saved Payment Methods coming soon")}
                icon={icons.card}
                label="Saved Payment Methods"
              />
              <MenuLink
                onClick={() => alert("Saved Addresses coming soon")}
                icon={icons.location}
                label="Saved Addresses"
              />
            </div>
          </div>

          {/* Preferences */}
          <div className="px-4 py-3 border-t border-gray-200">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide">
              Preferences
            </h3>
            <div className="mt-3 space-y-1">
              <MenuLink
                onClick={() => alert("Notifications coming soon")}
                icon={icons.bell}
                label="Notifications"
              />
              <MenuLink
                onClick={() => alert("Your Reviews coming soon")}
                icon={icons.review}
                label="Your Reviews"
              />
            </div>
          </div>

          {/* Logout */}
          <div className="px-4 py-3 border-t border-gray-200">
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/");
              }}
              className="flex items-center gap-3 w-full p-2 text-red-600 hover:bg-red-50 rounded-lg"
            >
              {icons.logout}
              <span className="text-sm font-medium">Logout</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
