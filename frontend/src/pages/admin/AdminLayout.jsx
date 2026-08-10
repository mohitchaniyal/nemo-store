import { useRef, useState } from "react";
import { NavLink, Outlet, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const navItems = [
  { to: "/admin/categories", label: "Categories" },
  { to: "/admin/products", label: "Products" },
  { to: "/admin/banners", label: "Banners" },
  { to: "/admin/orders", label: "Orders" },
  { to: "/admin/payment", label: "Payment" },
  { to: "/admin/announcement", label: "Announcement" },
];

async function downloadAdminFile(endpoint, fallbackName) {
  const token = localStorage.getItem("access_token");
  const res = await fetch(endpoint, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    let message = "Download failed";
    try {
      const data = await res.json();
      message = data.detail || message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }

  const disposition = res.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackName;

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function uploadDumpFile(file) {
  const token = localStorage.getItem("access_token");
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/admin/load-data", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const message =
      (typeof data?.detail === "string" && data.detail) ||
      "Failed to load dump";
    throw new Error(message);
  }
  return data;
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const [busy, setBusy] = useState(null);
  const loadInputRef = useRef(null);

  const handleDump = async () => {
    setBusy("dump");
    try {
      await downloadAdminFile("/api/admin/dump-data", "ecommerce-dump.zip");
    } catch (err) {
      alert(err.message || "Dump failed");
    } finally {
      setBusy(null);
    }
  };

  const handleLoadClick = () => {
    if (
      !confirm(
        "Load data will REPLACE the current database and all uploaded images with the dump. Continue?"
      )
    ) {
      return;
    }
    loadInputRef.current?.click();
  };

  const handleLoadFile = async (e) => {
    const file = e.target.files?.[0];
    if (loadInputRef.current) loadInputRef.current.value = "";
    if (!file) return;

    setBusy("load");
    try {
      const result = await uploadDumpFile(file);
      alert(
        result?.detail ||
          "Data loaded successfully. Refresh the page if anything looks stale."
      );
      window.location.reload();
    } catch (err) {
      alert(err.message || "Load failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14 gap-2">
          <div className="flex items-center gap-6 min-w-0">
            <Link to="/admin" className="font-bold text-brand-600 text-lg shrink-0">
              Admin Panel
            </Link>
            <nav className="hidden sm:flex gap-1">
              {navItems.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-brand-50 text-brand-700"
                        : "text-gray-600 hover:bg-gray-50"
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={handleDump}
              disabled={!!busy}
              className="hidden md:inline text-sm font-medium text-brand-600 hover:text-brand-700 disabled:opacity-50"
            >
              {busy === "dump" ? "Dumping..." : "Dump data"}
            </button>
            <button
              onClick={handleLoadClick}
              disabled={!!busy}
              className="hidden md:inline text-sm font-medium text-brand-600 hover:text-brand-700 disabled:opacity-50"
            >
              {busy === "load" ? "Loading..." : "Load data"}
            </button>
            <input
              ref={loadInputRef}
              type="file"
              accept=".zip,application/zip"
              className="hidden"
              onChange={handleLoadFile}
            />
            <span className="text-sm text-gray-500 hidden lg:inline">
              {user?.firstname} ({user?.role})
            </span>
            <Link to="/" className="text-sm text-gray-600 hover:text-brand-600">
              Store
            </Link>
            <button
              onClick={logout}
              className="text-sm text-red-600 hover:text-red-700 font-medium"
            >
              Logout
            </button>
          </div>
        </div>
        <nav className="sm:hidden flex gap-1 px-4 pb-3 overflow-x-auto">
          {navItems.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap ${
                  isActive ? "bg-brand-50 text-brand-700" : "text-gray-600 bg-white border"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
          <button
            onClick={handleDump}
            disabled={!!busy}
            className="px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap text-brand-600 bg-white border disabled:opacity-50"
          >
            {busy === "dump" ? "..." : "Dump"}
          </button>
          <button
            onClick={handleLoadClick}
            disabled={!!busy}
            className="px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap text-brand-600 bg-white border disabled:opacity-50"
          >
            {busy === "load" ? "..." : "Load"}
          </button>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <Outlet />
      </main>
    </div>
  );
}
