import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ShieldCheck,
  LogIn,
  LayoutDashboard,
  Menu,
  X,
  PlusCircle,
} from "lucide-react";
import { useAppSelector, type RootState } from "../../../../Redux/store";

export const PublicNavbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { isAuthenticated, user } = useAppSelector((state: RootState) => state.auth);

  const dashboardRoute = user?.role === "SUPER_ADMIN" ? "/admin" : "/dashboard";

  const navLinks = [
    { label: "Home", path: "/" },
    { label: "Explore PGs", path: "/explore" },
    { label: "Verify PG Code", path: "/lookup" },
    { label: "List Your PG", path: "/login", isSpecial: true },
  ];

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E8E0D8] shadow-2xs transition-all duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Left: Brand & Logo */}
          <Link
            to="/"
            className="flex items-center gap-3"
          >

            <div className="flex flex-col justify-center">
              <span className="text-4xl font-black tracking-tight text-[#111827] font-display flex items-baseline leading-none">
                Resido<span className="text-[#285F49]">z</span>
              </span>
              <span className="text-[11px] font-semibold text-[#64748B] tracking-wide mt-1">
                Verified PG & Co-Living
              </span>
            </div>
          </Link>

          {/* Center: Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 bg-[#FAF5EE] px-3 py-1.5 rounded-full border border-[#E8E0D8] shadow-2xs">
            {navLinks.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path + link.label}
                  to={link.path}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all duration-150 flex items-center gap-1.5 ${active
                    ? "bg-[#285F49] text-white shadow-2xs"
                    : "text-[#111827] hover:text-[#285F49] hover:bg-white"
                    }`}
                >
                  {link.isSpecial && <PlusCircle className="w-3.5 h-3.5 text-[#285F49] group-hover:text-white" />}
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Safe & Verified Indicator + Owner Login */}
          <div className="hidden md:flex items-center gap-3">
            {/* Safe & Verified indicator */}


            {isAuthenticated ? (
              <Link
                to={dashboardRoute}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#285F49] hover:bg-[#1F4B39] shadow-sm hover:shadow transition-all"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Go to Dashboard</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-[#111827] hover:text-white hover:bg-[#285F49] hover:border-[#285F49] bg-[#FAF5EE] border border-[#E8E0D8] shadow-2xs transition-all duration-150"
              >
                <LogIn className="w-4 h-4 text-[#285F49] group-hover:text-white" />
                <span>Owner Login</span>
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-[#111827] hover:bg-[#FAF5EE] transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[#E8E0D8] bg-white px-4 pt-3 pb-6 space-y-3 shadow-lg animate-page-enter">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path + link.label}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors ${active
                    ? "bg-[#285F49] text-white"
                    : "text-[#111827] hover:bg-[#FAF5EE]"
                    }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#E8E0D8] flex flex-col gap-2">
            <div className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#E7EEE8] text-[#285F49] text-xs font-bold border border-[#285F49]/15">
              <ShieldCheck className="w-4 h-4 text-[#285F49]" />
              <span>Safe & Verified PG Accommodations</span>
            </div>

            {isAuthenticated ? (
              <Link
                to={dashboardRoute}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#285F49]"
              >
                <LayoutDashboard className="w-4 h-4" />
                Go to Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-[#111827] bg-[#FAF5EE] border border-[#E8E0D8]"
              >
                <LogIn className="w-4 h-4 text-[#285F49]" />
                Owner Login
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
