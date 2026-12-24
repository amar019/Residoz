import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import {
  Home,
  Compass,
  ShieldCheck,
  Briefcase,
  PlusCircle,
  Menu,
  X,
  LogIn,
} from "lucide-react";
import residozLogo from "../../../../assets/logo.png";

export const PublicNavbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const location = useLocation();

  const navLinks = [
    { label: "Home", path: "/", icon: Home },
    { label: "Explore PGs", path: "/explore", icon: Compass },

    { label: "Manage Your PG", path: "/manage-your-pg", icon: Briefcase },
    { label: "List Your PG", path: "/list-your-pg", icon: PlusCircle, badge: "FREE" },
  ];

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  // Smooth mount/unmount animation for mobile menu
  useEffect(() => {
    if (mobileMenuOpen) {
      setMenuMounted(true);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setMenuVisible(true));
      });
      return () => cancelAnimationFrame(raf);
    } else {
      setMenuVisible(false);
      const timer = setTimeout(() => setMenuMounted(false), 200);
      return () => clearTimeout(timer);
    }
  }, [mobileMenuOpen]);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Lock background scroll & handle Escape / resize while mobile menu is open
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const scrollContainer = document.getElementById("public-scroll-container");
    const prevContainerOverflow = scrollContainer?.style.overflowY ?? "";
    const prevBodyOverflow = document.body.style.overflow;

    if (scrollContainer) {
      scrollContainer.style.overflowY = "hidden";
    }
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);

    return () => {
      if (scrollContainer) {
        scrollContainer.style.overflowY = prevContainerOverflow;
      }
      document.body.style.overflow = prevBodyOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E5EBE7] md:border-[#D9DED7] shadow-[0_1px_8px_rgba(37,52,73,0.04)] md:shadow-2xs transition-all duration-200">
      <div className="max-w-8xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20 gap-2">
          {/* Left: Brand & Logo */}
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 md:gap-3 min-w-0"
          >
            <img
              src={residozLogo}
              alt="Residoz Logo"
              className="h-8 sm:h-9 md:h-11 w-auto object-contain shrink-0"
            />
            <div className="flex flex-col justify-center min-w-0">
              <span className="text-[22px] sm:text-2xl md:text-4xl font-black tracking-tight text-[#253449] md:text-[#17251D] font-display flex items-baseline leading-none">
                Resido<span className="text-[#245640] md:text-[#28513D]">z</span>
              </span>
              <span className="hidden sm:block text-[10px] md:text-[11px] font-semibold text-[#64748B] tracking-wide mt-0.5 md:mt-1 truncate">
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
                      <span className="absolute -top-3.5 right-0 px-1.5 py-[2px] rounded-full text-[8.5px] font-extrabold uppercase tracking-wider bg-[#087A50] text-white leading-none shadow-2xs">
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

          {/* Right: Login Button */}
          <div className="hidden md:flex items-center">
            <Link
              to="/login"
              className="group inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold text-[#17251D] bg-white border-[1.5px] border-[#17251D] hover:bg-[#F5F1E8] hover:border-[#28513D] hover:text-[#28513D] active:scale-[0.98] transition-all duration-150"
            >
              <LogIn className="w-4 h-4 shrink-0" strokeWidth={2.2} />
              <span>Login</span>
            </Link>
          </div>

          {/* Mobile Header Actions */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-[#17251D] bg-white border-[1.5px] border-[#17251D] hover:bg-[#F5F1E8] hover:border-[#28513D] hover:text-[#28513D] active:scale-95 transition-all min-h-[36px]"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
              <span>Login</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#F6F9F7] hover:bg-[#EAF2EC] border border-[#E5EBE7] text-[#253449] active:scale-95 transition-all cursor-pointer"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Overlay & Menu (Portaled to body to escape header backdrop-filter & page stacking contexts) */}
      {menuMounted &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            id="mobile-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            className="md:hidden fixed inset-x-0 top-16 bottom-0 z-[9999] flex flex-col"
          >
            {/* Dimmed Backdrop */}
            <div
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
              className={`fixed inset-x-0 top-16 bottom-0 bg-[#253449]/25 backdrop-blur-[2px] transition-opacity duration-200 ease-out ${menuVisible ? "opacity-100" : "opacity-0"
                }`}
            />

            {/* Scrollable Sheet Container */}
            <div className="relative z-10 w-full px-3 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain max-h-full pointer-events-none">
              <div
                className={`pointer-events-auto mx-auto max-w-md bg-white rounded-[24px] border border-[#E5EBE7] shadow-[0_20px_50px_rgba(37,52,73,0.14)] p-3.5 sm:p-4 space-y-3.5 transition-all duration-200 ease-out origin-top ${menuVisible
                    ? "opacity-100 translate-y-0 scale-100"
                    : "opacity-0 -translate-y-2 scale-[0.98]"
                  }`}
              >
                {/* Subtle Top Handle */}
                <div className="flex justify-center pt-0.5 pb-1" aria-hidden="true">
                  <span className="w-9 h-1 rounded-full bg-[#E5EBE7]" />
                </div>

                {/* Navigation Links */}
                <nav aria-label="Mobile Menu" className="flex flex-col gap-1">
                  {navLinks.map((link) => {
                    const active = isActive(link.path);
                    const Icon = link.icon;
                    return (
                      <Link
                        key={link.path + link.label}
                        to={link.path}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`group relative px-3 py-2.5 min-h-[52px] rounded-2xl transition-all duration-150 flex items-center justify-between gap-3 active:scale-[0.99] ${active
                            ? "bg-[#EAF2EC] text-[#245640] font-bold"
                            : "bg-transparent text-[#253449] hover:bg-[#F6F9F7] active:bg-[#EAF2EC]/60 font-semibold"
                          }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${active
                                ? "bg-[#DCEADF] text-[#245640]"
                                : "bg-[#F4F7F5] text-[#253449]/75 group-hover:bg-[#EAF2EC] group-hover:text-[#245640]"
                              }`}
                          >
                            <Icon className="w-[18px] h-[18px]" strokeWidth={2} />
                          </span>
                          <span className="text-[15px] tracking-tight truncate">
                            {link.label}
                          </span>
                          {link.badge && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#245640] text-white leading-none shrink-0">
                              {link.badge}
                            </span>
                          )}
                        </div>

                        {active && (
                          <span
                            aria-hidden="true"
                            className="w-1 h-5 rounded-full bg-[#245640] shrink-0"
                          />
                        )}
                      </Link>
                    );
                  })}
                </nav>

                {/* Trust Section */}
                <div className="relative overflow-hidden rounded-2xl bg-[#EAF2EC] border border-[#E5EBE7] px-3.5 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0 relative z-10">
                    <div className="w-8 h-8 rounded-xl bg-white/85 border border-[#E5EBE7] flex items-center justify-center shrink-0 mt-0.5 text-[#245640]">
                      <ShieldCheck className="w-4 h-4" strokeWidth={2.2} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-[#253449] leading-snug">
                        Safe & Verified PG Accommodations
                      </p>
                      <p className="text-[11px] font-medium text-[#253449]/70 mt-0.5">
                        Verified listings. Trusted stays.
                      </p>
                    </div>
                  </div>

                  {/* Subtle property-themed vector illustration */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 88 56"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-16 h-11 shrink-0 opacity-75 select-none pointer-events-none"
                  >
                    <path
                      d="M8 50H80"
                      stroke="#245640"
                      strokeOpacity="0.16"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M14 50V30L25 22L36 30V50H14Z"
                      fill="#DCEADF"
                      stroke="#245640"
                      strokeOpacity="0.22"
                      strokeWidth="1.2"
                    />
                    <rect x="20" y="34" width="4" height="4" rx="1" fill="#245640" fillOpacity="0.22" />
                    <rect x="26" y="34" width="4" height="4" rx="1" fill="#245640" fillOpacity="0.22" />
                    <rect x="23" y="42" width="4" height="8" rx="1" fill="#245640" fillOpacity="0.25" />
                    <path
                      d="M52 50V26L65 16L78 26V50H52Z"
                      fill="#D2E4D6"
                      stroke="#245640"
                      strokeOpacity="0.24"
                      strokeWidth="1.2"
                    />
                    <rect x="59" y="31" width="4.5" height="4.5" rx="1" fill="#245640" fillOpacity="0.25" />
                    <rect x="66.5" y="31" width="4.5" height="4.5" rx="1" fill="#245640" fillOpacity="0.25" />
                    <rect x="63" y="40" width="4" height="10" rx="1" fill="#245640" fillOpacity="0.28" />
                    <path
                      d="M44 10L54 14.5V22.5C54 29 49.7 34.5 44 36.5C38.3 34.5 34 29 34 22.5V14.5L44 10Z"
                      fill="#245640"
                      fillOpacity="0.88"
                    />
                    <path
                      d="M40.5 23L43 25.5L48 20.5"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                {/* Primary Bottom Login CTA */}
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-[#245640] hover:bg-[#1C4533] active:scale-[0.99] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(36,86,64,0.22)] transition-all duration-150"
                >
                  <LogIn className="w-[18px] h-[18px]" />
                  <span>Login</span>
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}
    </header>
  );
};
