import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import {
  LayoutGrid,
  Users,
  BedDouble,
  CreditCard,
  Receipt,
  TrendingUp,
  Wrench,
  UtensilsCrossed,
  PackageCheck,
  UserCheck,
  Settings,
  LogOut,
  Menu,
  Search,
  Bell,
  ChevronDown,
  X,
  Building2,
  ShieldAlert,
  ChevronRight,
  User as UserIcon,
  Layers,
  DoorOpen,
  History,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../Redux/store";
import { logoutThunk } from "../../modules/auth/authThunks";
import logoImg from "../../assets/Logo.jpeg";
import { useProcessedLogo } from "../../utils/useProcessedLogo";

export interface NavItemConfig {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badge?: string | number;
  path?: string;
}

export interface NavGroupConfig {
  id: string;
  title: string;
  items: NavItemConfig[];
}

export interface NotificationItem {
  id: string | number;
  title: string;
  desc: string;
  time: string;
  unread: boolean;
}

export interface LayoutProps {
  children?: React.ReactNode;
  activeItemId?: string;
  onItemSelect?: (itemId: string) => void;
  title?: string;
  navGroups?: NavGroupConfig[];
  notifications?: NotificationItem[];
}

const DEFAULT_NAV_GROUPS: NavGroupConfig[] = [


  {
    id: "finance",
    title: "FINANCE",
    items: [
      { id: "billing", label: "Rent & Collections", icon: CreditCard, path: "/rents" },
      { id: "analytics", label: "Revenue Analytics", icon: TrendingUp },
    ],
  },
  {
    id: "operations",
    title: "OPERATIONS",
    items: [
      { id: "residents", label: "Resident Directory", icon: Users, path: "/residents" },
      { id: "allocations", label: "Bed Allocation", icon: BedDouble, path: "/bed-allocation" },
      { id: "properties", label: "Properties", icon: Building2, path: "/properties" },
      { id: "buildings-floors", label: "Buildings & Floors", icon: Layers, path: "/buildings-floors" },
      { id: "rooms-beds", label: "Rooms & Beds", icon: DoorOpen, path: "/rooms-beds" },

      { id: "history", label: "Room & Bed History", icon: History, path: "/room-bed-history" },

    ],
  },

  {
    id: "facility",
    title: "FACILITY SERVICES",
    items: [
      { id: "maintenance", label: "Maintenance Desk", icon: Wrench },
      { id: "meals", label: "Meal Rosters", icon: UtensilsCrossed },
      { id: "inventory", label: "Asset Inventory", icon: PackageCheck },
    ],
  },
  {
    id: "management",
    title: "MASTERS",
    items: [
      { id: "staff", label: "Staff & Roster", icon: UserCheck },
      { id: "settings", label: "Settings & Profile", icon: Settings, path: "/settings" },
    ],
  },
];

const RESIDENT_NAV_GROUPS: NavGroupConfig[] = [
  {
    id: "resident-residency",
    title: "MY STAY",
    items: [
      { id: "resident-stay", label: "My Stay & Room", icon: BedDouble, path: "/resident" },
      { id: "resident-bills", label: "My Rent & Bills", icon: Receipt, path: "/resident/bills" },
    ],
  },
];

const SUPER_ADMIN_NAV_GROUPS: NavGroupConfig[] = [
  {
    id: "platform-governance",
    title: "PLATFORM CONSOLE",
    items: [
      { id: "platform-tenants", label: "Tenant Organizations", icon: Building2, path: "/admin" },
      { id: "platform-users", label: "Global User Status", icon: ShieldAlert, path: "/admin" },
    ],
  },
];

const ROUTE_CONFIG: Record<string, { id: string; label: string }> = {
  "/dashboard": { id: "dashboard", label: "Dashboard" },
  "/properties": { id: "properties", label: "Properties" },
  "/buildings-floors": { id: "buildings-floors", label: "Buildings & Floors" },
  "/rooms-beds": { id: "rooms-beds", label: "Rooms & Beds" },
  "/bed-allocation": { id: "allocations", label: "Bed Allocation" },
  "/room-bed-history": { id: "history", label: "Room & Bed History" },
  "/rents": { id: "billing", label: "Rent & Collections" },
  "/residents": { id: "residents", label: "Resident Directory" },
  "/settings": { id: "settings", label: "Settings & Profile" },
  "/resident": { id: "resident-stay", label: "My Stay & Room" },
  "/resident/bills": { id: "resident-bills", label: "My Rent & Bills" },
  "/admin": { id: "platform-tenants", label: "Platform Console" },
};

export const Layout: React.FC<LayoutProps> = ({
  children,
  activeItemId: controlledActiveId,
  onItemSelect,
  title,
  navGroups = DEFAULT_NAV_GROUPS,
  notifications = [],
}) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const mainContentRef = useRef<HTMLElement>(null);

  // Processed transparent official brand logo
  const logoTransparent = useProcessedLogo(logoImg);

  const handleBrandClick = () => {
    const destination =
      user?.role === "SUPER_ADMIN"
        ? "/admin"
        : user?.role === "PG_USER"
          ? "/resident"
          : "/dashboard";
    navigate(destination);
  };

  // Auth Redux state
  const { user, profile } = useAppSelector((state) => state.auth);

  const effectiveNavGroups =
    navGroups === DEFAULT_NAV_GROUPS
      ? user?.role === "SUPER_ADMIN"
        ? SUPER_ADMIN_NAV_GROUPS
        : user?.role === "PG_USER"
          ? RESIDENT_NAV_GROUPS
          : DEFAULT_NAV_GROUPS
      : navGroups;

  // Layout interactive states: match active item from explicit prop, route map, or nav groups
  const currentRouteMeta =
    ROUTE_CONFIG[location.pathname] ||
    (location.pathname.startsWith("/properties") ? ROUTE_CONFIG["/properties"] : undefined);
  const matchedItem = currentRouteMeta
    ? currentRouteMeta
    : effectiveNavGroups.flatMap((g) => g.items).find((i) => i.path === location.pathname);

  const activeItem = controlledActiveId ?? (matchedItem ? matchedItem.id : "dashboard");

  const [isSidebarOpenMobile, setIsSidebarOpenMobile] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Dropdown states
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [showProfileMenu, setShowProfileMenu] = useState<boolean>(false);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  // Smooth scroll reset to top whenever tab or navigation changes
  useEffect(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [location.pathname]);

  // Close popovers when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target as Node)
      ) {
        setShowNotifications(false);
      }
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleItemClick = (item: NavItemConfig) => {
    if (onItemSelect) {
      onItemSelect(item.id);
    }
    if (item.path && location.pathname !== item.path) {
      navigate(item.path);
    }
    setIsSidebarOpenMobile(false);
  };

  const handleLogout = async () => {
    try {
      await dispatch(logoutThunk());
    } finally {
      navigate("/login", { replace: true });
    }
  };

  const userInitial = profile?.firstName
    ? profile.firstName.charAt(0).toUpperCase()
    : user?.mobile
      ? user.mobile.replace(/\D/g, "").slice(-1)
      : "";

  const userFullName = profile?.firstName
    ? `${profile.firstName} ${profile.lastName || ""}`.trim()
    : user?.mobile || "";

  const getActiveLabel = () => {
    if (title) return title;
    if (currentRouteMeta) return currentRouteMeta.label;
    if (activeItem === "dashboard") return "Dashboard";
    for (const group of effectiveNavGroups) {
      const found = group.items.find((i) => i.id === activeItem);
      if (found) return found.label;
    }
    return "";
  };

  const currentLabel = getActiveLabel();

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 font-sans text-slate-800">
      {/* Mobile Backdrop Overlay */}
      {isSidebarOpenMobile && (
        <div
          onClick={() => setIsSidebarOpenMobile(false)}
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs transition-opacity lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Side Navbar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white border-r border-[#E8E0D8] shadow-sm transition-all duration-300 ease-in-out lg:static lg:z-auto ${isSidebarCollapsed ? "w-20" : "w-64"
          } ${isSidebarOpenMobile ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
      >
        {/* Brand Header — Premium Official Identity */}
        <div
          className={`flex items-center h-16 border-b border-[#E8E0D8] shrink-0 transition-all duration-300 ${
            isSidebarCollapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          <div
            onClick={handleBrandClick}
            className="flex items-center gap-3 overflow-hidden cursor-pointer group select-none"
            title="Residoz - Smarter PG Management"
          >
            {/* Premium Logo Tile with Official RZ Emblem */}
            <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FAF7F2] via-white to-[#F7EEE5] border border-[#E8E0D8] p-1.5 flex items-center justify-center shadow-2xs group-hover:border-[#285F49]/40 group-hover:shadow-sm group-hover:shadow-[#285F49]/15 group-hover:scale-105 transition-all duration-200 shrink-0">
              <img
                src={logoTransparent}
                alt="Residoz Logo"
                className="w-full h-full object-contain filter drop-shadow-[0_1px_2px_rgba(40,95,73,0.18)]"
              />
            </div>

            {/* Brand Typography & Tagline */}
            {!isSidebarCollapsed && (
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-[17.5px] text-[#111827] tracking-tight leading-none group-hover:text-[#285F49] transition-colors">
                    Residoz
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#285F49] opacity-80" />
                </div>
                <span className="text-[10px] font-semibold tracking-wide text-slate-500 mt-1 truncate">
                  Smarter PG Management
                </span>
              </div>
            )}
          </div>

          {/* Mobile close button */}
          {!isSidebarCollapsed && (
            <button
              onClick={() => setIsSidebarOpenMobile(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-[#F7EEE5]/60 lg:hidden cursor-pointer"
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Scrollable Navigation Menu */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4 custom-scrollbar">
          {/* Top Standalone Dashboard Item (Only for non-residents) */}
          {user?.role !== "PG_USER" && (
            <div className="space-y-1">
              <button
                onClick={() =>
                  handleItemClick({
                    id: "dashboard",
                    label: "Dashboard",
                    icon: LayoutGrid,
                    path: "/dashboard",
                  })
                }
                title={isSidebarCollapsed ? "Dashboard" : undefined}
                className={`w-full flex items-center transition-all duration-200 ease-in-out cursor-pointer ${isSidebarCollapsed ? "justify-center p-2.5 rounded-xl" : "px-3.5 py-2.5 rounded-2xl gap-3"
                  } ${activeItem === "dashboard"
                    ? "text-[#285F49] font-bold bg-[#F7EEE5] border border-[#E8E0D8] shadow-xs"
                    : "text-slate-600 hover:text-[#111827] hover:bg-[#F7EEE5]/50 font-medium"
                  }`}
              >
                <LayoutGrid
                  size={19}
                  className={`transition-colors duration-200 shrink-0 ${
                    activeItem === "dashboard"
                      ? "text-[#285F49]"
                      : "text-slate-500"
                  }`}
                />
                {!isSidebarCollapsed && (
                  <>
                    <span className="text-[13.5px] truncate flex-1 text-left transition-colors duration-200">
                      Dashboard
                    </span>
                    {activeItem === "dashboard" && (
                      <span className="w-2 h-2 rounded-full bg-[#285F49] shrink-0 transition-transform duration-200" />
                    )}
                  </>
                )}
              </button>
            </div>
          )}

          {/* Categorized Nav Groups */}
          {effectiveNavGroups.map((group) => (
            <div key={group.id} className="space-y-1">
              {/* Category Header */}
              {!isSidebarCollapsed ? (
                <div className="flex items-center gap-2 px-2 pt-3 pb-1.5 text-[11px] font-bold tracking-wider text-[#285F49]/80 select-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#285F49] shrink-0" />
                  <span className="uppercase">{group.title}</span>
                  <span className="h-px flex-1 bg-[#E8E0D8] ml-1" />
                </div>
              ) : (
                <div className="flex justify-center py-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#285F49]/60" />
                </div>
              )}

              {/* Group Items */}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const IconComponent = item.icon;
                  const isActive = activeItem === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => handleItemClick(item)}
                      title={isSidebarCollapsed ? item.label : undefined}
                      className={`w-full flex items-center transition-all duration-200 ease-in-out cursor-pointer ${isSidebarCollapsed
                        ? "justify-center p-2.5 rounded-xl"
                        : "px-3.5 py-2.5 rounded-2xl gap-3"
                        } ${isActive
                          ? "text-[#285F49] font-bold bg-[#F7EEE5] border border-[#E8E0D8] shadow-xs"
                          : "text-slate-600 hover:text-[#111827] hover:bg-[#F7EEE5]/50 font-medium"
                        }`}
                    >
                      <IconComponent
                        size={19}
                        className={`transition-colors duration-200 shrink-0 ${
                          isActive
                            ? "text-[#285F49]"
                            : "text-slate-500"
                        }`}
                      />

                      {!isSidebarCollapsed && (
                        <>
                          <span className="text-[13.5px] truncate flex-1 text-left transition-colors duration-200">
                            {item.label}
                          </span>

                          {item.badge !== undefined && (
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F0D8C0]/60 text-[#285F49] border border-[#E8E0D8] mr-1">
                              {item.badge}
                            </span>
                          )}

                          {isActive && (
                            <span className="w-2 h-2 rounded-full bg-[#285F49] shrink-0 ml-auto transition-transform duration-200" />
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Pinned Footer */}
        <div className="p-3 border-t border-[#E8E0D8] bg-white shrink-0">
          <button
            onClick={handleLogout}
            title={isSidebarCollapsed ? "Logout" : undefined}
            className={`w-full flex items-center text-slate-600 hover:text-rose-600 hover:bg-rose-50/70 transition-all cursor-pointer ${isSidebarCollapsed
              ? "justify-center p-2.5 rounded-xl"
              : "px-3.5 py-2.5 rounded-2xl gap-3 text-[13.5px] font-medium"
              }`}
          >
            <LogOut size={19} className="text-slate-500 shrink-0" />
            {!isSidebarCollapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Layout Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-[#E8E0D8] px-4 sm:px-6 flex items-center justify-between gap-3 z-30 shrink-0 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
          {/* Left section: Hamburger button & Search bar & Breadcrumb */}
          <div className="flex items-center gap-3 sm:gap-4 flex-1 max-w-2xl">
            {/* Hamburger Toggle Button */}
            <button
              onClick={() => {
                if (window.innerWidth < 1024) {
                  setIsSidebarOpenMobile(!isSidebarOpenMobile);
                } else {
                  setIsSidebarCollapsed(!isSidebarCollapsed);
                }
              }}
              className="w-9 h-9 rounded-xl border border-[#E8E0D8] bg-white hover:bg-[#F7EEE5]/50 flex items-center justify-center text-slate-600 hover:text-[#285F49] transition-colors shadow-2xs shrink-0 cursor-pointer"
              aria-label="Toggle Navigation"
              title="Toggle Menu"
            >
              <Menu size={18} />
            </button>

            {/* Mobile Official Brand Identity (Visible when sidebar is closed on small viewports) */}
            <div
              onClick={handleBrandClick}
              className="flex items-center gap-2 lg:hidden cursor-pointer shrink-0 select-none"
              title="Residoz"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#FAF7F2] to-white border border-[#E8E0D8] p-1 flex items-center justify-center shadow-2xs">
                <img
                  src={logoTransparent}
                  alt="Residoz"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-black text-base text-[#111827] tracking-tight">
                Residoz
              </span>
            </div>

            {/* Pill Search Input */}
            <div className="relative flex items-center flex-1 max-w-md rounded-full bg-[#F7EEE5]/40 border border-[#E8E0D8] hover:border-[#285F49]/40 focus-within:bg-white focus-within:border-[#285F49] focus-within:ring-2 focus-within:ring-[#285F49]/15 transition-all px-3.5 py-1.5 shadow-2xs">
              <Search size={16} className="text-slate-400 shrink-0 mr-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="w-full bg-transparent text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Breadcrumb / Title */}
            {currentLabel && (
              <div className="hidden xl:flex items-center gap-1.5 text-xs text-slate-400 border-l border-[#E8E0D8] pl-3">
                <ChevronRight size={13} className="text-slate-300" />
                <span className="font-semibold text-[#111827]">{currentLabel}</span>
              </div>
            )}
          </div>

          {/* Right section: Notifications & User profile pill */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Notifications Dropdown */}
            <div className="relative" ref={notificationsRef}>
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowProfileMenu(false);
                }}
                className="w-9 h-9 rounded-xl border border-[#E8E0D8] bg-white hover:bg-[#F7EEE5]/50 flex items-center justify-center text-slate-600 hover:text-[#285F49] transition-colors shadow-2xs relative cursor-pointer"
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white shadow-xs">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notifications Popover */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E8E0D8] rounded-2xl shadow-xl shadow-slate-900/10 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="p-3.5 border-b border-[#E8E0D8] flex items-center justify-between bg-[#F7EEE5]/40">
                    <span className="font-bold text-xs text-[#111827]">Notifications</span>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E8E0D8] custom-scrollbar">
                    {notifications.length > 0 ? (
                      notifications.map((item) => (
                        <div
                          key={item.id}
                          className={`p-3 hover:bg-[#F7EEE5]/40 transition cursor-pointer ${item.unread ? "bg-[#F7EEE5]/30" : ""
                            }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-[#111827] leading-snug">
                              {item.title}
                            </p>
                            <span className="text-[10px] text-slate-400 whitespace-nowrap">
                              {item.time}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                            {item.desc}
                          </p>
                        </div>
                      ))
                    ) : (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No notifications
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Pill & Dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <button
                onClick={() => {
                  setShowProfileMenu(!showProfileMenu);
                  setShowNotifications(false);
                }}
                className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border border-[#E8E0D8] bg-white hover:bg-[#F7EEE5]/60 hover:border-[#285F49]/40 transition shadow-2xs cursor-pointer group"
                aria-label="User profile menu"
              >
                <div className="w-7 h-7 rounded-full bg-[#F0D8C0] border border-[#E8E0D8] text-[#285F49] font-bold text-xs flex items-center justify-center shrink-0">
                  {userInitial ? userInitial : <UserIcon size={14} className="text-[#285F49]" />}
                </div>
                <ChevronDown
                  size={14}
                  className={`text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${showProfileMenu ? "rotate-180" : ""
                    }`}
                />
              </button>

              {/* User Profile Popover */}
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-[#E8E0D8] rounded-2xl shadow-xl shadow-slate-900/10 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="p-4 border-b border-[#E8E0D8] bg-gradient-to-b from-[#F7EEE5]/60 to-white">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#F0D8C0] border border-[#E8E0D8] text-[#285F49] font-bold text-sm flex items-center justify-center shrink-0 shadow-2xs">
                        {userInitial ? userInitial : <UserIcon size={18} className="text-[#285F49]" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        {userFullName && (
                          <p className="text-xs font-bold text-[#111827] truncate">
                            {userFullName}
                          </p>
                        )}
                        {user?.mobile && (
                          <p className="text-[11px] text-slate-400 truncate">
                            {user.mobile}
                          </p>
                        )}
                        {user?.role && (
                          <div className="mt-1">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold inline-block ${user.role === "SUPER_ADMIN"
                                ? "bg-[#F0D8C0]/60 text-[#285F49] border border-[#E8E0D8]"
                                : user.role === "PG_USER"
                                  ? "bg-[#285F49]/10 text-[#285F49] border border-[#285F49]/20"
                                  : "bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8]"
                                }`}
                            >
                              {user.role}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-2 space-y-0.5">
                    {user?.role === "SUPER_ADMIN" ? (
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          navigate("/admin");
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#285F49] hover:bg-[#F7EEE5] rounded-xl transition cursor-pointer"
                      >
                        <ShieldAlert size={15} className="text-[#285F49]" />
                        <span>Platform Console</span>
                      </button>
                    ) : user?.role === "PG_USER" ? (
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          navigate("/resident");
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#111827] hover:bg-[#F7EEE5] rounded-xl transition cursor-pointer"
                      >
                        <BedDouble size={15} className="text-[#285F49]" />
                        <span>Resident Portal</span>
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            navigate("/settings?tab=profile");
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-[#111827] hover:bg-[#F7EEE5]/70 rounded-xl transition cursor-pointer"
                        >
                          <UserIcon size={15} className="text-slate-500" />
                          <span>Admin Profile</span>
                        </button>
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            navigate("/residents");
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-[#111827] hover:bg-[#F7EEE5]/70 rounded-xl transition cursor-pointer"
                        >
                          <Users size={15} className="text-slate-500" />
                          <span>Resident Directory</span>
                        </button>
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            navigate("/settings");
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-[#111827] hover:bg-[#F7EEE5]/70 rounded-xl transition cursor-pointer"
                        >
                          <Settings size={15} className="text-slate-500" />
                          <span>Settings & Profile</span>
                        </button>
                      </>
                    )}
                  </div>

                  <div className="p-2 border-t border-[#E8E0D8] bg-[#F7EEE5]/20">
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                    >
                      <LogOut size={15} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main
          ref={mainContentRef}
          className="flex-1 overflow-y-auto bg-[#FAF7F2] p-4 sm:p-6 lg:p-8 custom-scrollbar"
        >
          <div key={location.pathname} className="animate-page-enter min-h-full">
            {children ? children : <Outlet />}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
