import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Home,
  Compass,
  ShieldCheck,
  Briefcase,
  PlusCircle,
  LayoutDashboard,
  Menu,
  X,
} from "lucide-react";
import { useAppSelector, type RootState } from "../../../../Redux/store";
import residozLogo from "../../../../assets/Loader.png";

export const PublicNavbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { isAuthenticated, user } = useAppSelector((state: RootState) => state.auth);

  const dashboardRoute = user?.role === "SUPER_ADMIN" ? "/admin" : "/dashboard";

  const navLinks = [
    { label: "Home", path: "/", icon: Home },
    { label: "Explore PGs", path: "/explore", icon: Compass },
    { label: "Verify PG Code", path: "/lookup", icon: ShieldCheck },
    { label: "Manage Your PG", path: "/manage-your-pg", icon: Briefcase },
    { label: "List Your PG", path: "/list-your-pg", icon: PlusCircle, badge: "FREE" },
  ];

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#D9DED7] shadow-2xs transition-all duration-200">
      <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Left: Brand & Logo */}
          <Link
            to="/"
            className="flex items-center gap-3"
          >
            <img
              src={residozLogo}
              alt="Residoz Logo"
              className="h-10 sm:h-11 w-auto object-contain shrink-0"
            />
            <div className="flex flex-col justify-center">
              <span className="text-4xl font-black tracking-tight text-[#17251D] font-display flex items-baseline leading-none">
                Resido<span className="text-[#28513D]">z</span>
              </span>
              <span className="text-[11px] font-semibold text-[#64748B] tracking-wide mt-1">
                Verified PG & Co-Living
              </span>
            </div>
          </Link>

          {/* Center: Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-3.5 lg:gap-6 xl:gap-7">
            {navLinks.map((link) => {
              const active = isActive(link.path);
              const Icon = link.icon;
              return (
                <Link
                  key={link.path + link.label}
                  to={link.path}
                  className={`group relative py-2 text-[13.5px] lg:text-[15px] transition-colors duration-150 flex items-center gap-2 whitespace-nowrap select-none ${active
                    ? "text-[#28513D] font-bold"
                    : "text-slate-700 hover:text-[#28513D] font-semibold"
                    }`}
                >
                  <Icon
                    className={`w-4 h-4 lg:w-[18px] lg:h-[18px] shrink-0 transition-colors ${active ? "text-[#28513D]" : "text-slate-500 group-hover:text-[#28513D]"
                      }`}
                  />
                  <div className="relative inline-flex items-center">
                    <span>{link.label}</span>
                    {link.badge && (
                      <span className="ml-1.5 -translate-y-2 px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-[#28513D] text-white leading-none shadow-xs">
                        {link.badge}
                      </span>
                    )}
                  </div>
                  {active && (
                    <span className="absolute -bottom-1 left-0 right-0 h-[2.5px] bg-[#28513D] rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Dashboard (if logged in) + Download App with Play Store link */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated && (
              <Link
                to={dashboardRoute}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#28513D] hover:bg-[#19382A] shadow-2xs hover:shadow-xs transition-all"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </Link>
            )}

            <a
              href="https://play.google.com/store/apps/details?id=com.residoz.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-[#17251D] hover:text-[#28513D] bg-[#F5F1E8] hover:bg-white border border-[#D9DED7] hover:border-[#28513D]/40 shadow-2xs hover:shadow-xs transition-all duration-150"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M32.5 17.5C28.5 21.6 26.2 28.1 26.2 36.7v438.6c0 8.6 2.3 15.1 6.3 19.2l1.1 1.1 245.7-245.7v-5.8L33.6 16.4l-1.1 1.1z" fill="#00D3FF" />
                <path d="M360.7 348.6l-81.4-81.4v-5.8l81.4-81.4 1.8 1 96.4 54.8c27.5 15.6 27.5 41.2 0 56.9l-96.4 54.8-1.8 1.1z" fill="#FFC800" />
                <path d="M362.5 347.5L279.3 264.3 32.5 511.1c9.1 9.6 23.9 10.8 40.5 1.4l289.5-165" fill="#FF3A44" />
                <path d="M362.5 164.5L73 2.5C56.4-6.9 41.6-5.7 32.5 3.9L279.3 250.7l83.2-86.2z" fill="#00F076" />
              </svg>
              <span>Download App</span>
            </a>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-[#17251D] hover:bg-[#F5F1E8] transition-colors"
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
        <div className="md:hidden border-b border-[#D9DED7] bg-white px-4 pt-3 pb-6 space-y-3 shadow-lg animate-page-enter">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => {
              const active = isActive(link.path);
              const Icon = link.icon;
              return (
                <Link
                  key={link.path + link.label}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3.5 py-2.5 text-sm rounded-xl transition-all flex items-center justify-between ${active
                    ? "text-[#28513D] font-bold bg-[#E7EEE8]"
                    : "text-slate-700 hover:text-[#28513D] hover:bg-[#F5F1E8] font-semibold"
                    }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[#28513D]" : "text-slate-500"}`} />
                    <span>{link.label}</span>
                  </div>
                  {link.badge && (
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-[#28513D] text-white leading-none">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#D9DED7] flex flex-col gap-2">
            <div className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#E7EEE8] text-[#28513D] text-xs font-bold border border-[#28513D]/15">
              <ShieldCheck className="w-4 h-4 text-[#28513D]" />
              <span>Safe & Verified PG Accommodations</span>
            </div>

            {isAuthenticated && (
              <Link
                to={dashboardRoute}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#28513D]"
              >
                <LayoutDashboard className="w-4 h-4" />
                Go to Dashboard
              </Link>
            )}

            <a
              href="https://play.google.com/store/apps/details?id=com.residoz.app"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold text-[#17251D] bg-[#F5F1E8] border border-[#D9DED7] hover:bg-white transition-colors"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M32.5 17.5C28.5 21.6 26.2 28.1 26.2 36.7v438.6c0 8.6 2.3 15.1 6.3 19.2l1.1 1.1 245.7-245.7v-5.8L33.6 16.4l-1.1 1.1z" fill="#00D3FF" />
                <path d="M360.7 348.6l-81.4-81.4v-5.8l81.4-81.4 1.8 1 96.4 54.8c27.5 15.6 27.5 41.2 0 56.9l-96.4 54.8-1.8 1.1z" fill="#FFC800" />
                <path d="M362.5 347.5L279.3 264.3 32.5 511.1c9.1 9.6 23.9 10.8 40.5 1.4l289.5-165" fill="#FF3A44" />
                <path d="M362.5 164.5L73 2.5C56.4-6.9 41.6-5.7 32.5 3.9L279.3 250.7l83.2-86.2z" fill="#00F076" />
              </svg>
              <span>Download App</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
