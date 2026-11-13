import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import {
  LayoutGrid,
  Users,
  BedDouble,
  CreditCard,
  UserCheck,
  Settings,
  LogOut,
  Loader2,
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
  MessageSquare,
  ShieldCheck,
  ClipboardList,
  Clock,
  AlertTriangle,
  Megaphone,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../Redux/store";
import { logoutThunk } from "../../modules/auth/authThunks";
import { fetchSubscriptionStatusThunk } from "../../modules/subscription/subscriptionSlice";
import { fetchSubscriptionSummaryThunk } from "../../modules/subscription/superAdminSubscriptionSlice";
import { BedLimitUpgradeModal } from "../../modules/subscription/components/BedLimitUpgradeModal";
import { PropertyLimitUpgradeModal } from "../../modules/subscription/components/PropertyLimitUpgradeModal";
import logoImg from "../../assets/Logo.jpeg";
import { useProcessedLogo } from "../../utils/useProcessedLogo";
import { useTenantWorkspace } from "../../utils/useTenantWorkspace";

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
    id: "operations",
    title: "OPERATIONS",
    items: [
      { id: "residents", label: "Resident Directory", icon: Users, path: "/residents" },
      { id: "allocations", label: "Assign Bed", icon: UserCheck, path: "/bed-allocation" },
      { id: "announcements", label: "Notice Board", icon: Megaphone, path: "/announcements" },


      { id: "properties", label: "Properties", icon: Building2, path: "/properties" },

      { id: "buildings-floors", label: "Buildings & Floors", icon: Layers, path: "/buildings-floors" },
      { id: "rooms-beds", label: "Rooms & Beds", icon: DoorOpen, path: "/rooms-beds" },
      { id: "enquiries", label: "Enquiries & Complaints", icon: MessageSquare, path: "/enquiries" },
      { id: "history", label: "Room & Bed History", icon: History, path: "/room-bed-history" },

    ],
  },
  {
    id: "finance",
    title: "FINANCE",
    items: [
      { id: "billing", label: "Rent & Collections", icon: CreditCard, path: "/rents" },
      { id: "deposits", label: "Security Deposits", icon: ShieldCheck, path: "/deposits" },
      { id: "subscription", label: "Subscription & Billing", icon: CreditCard, path: "/subscription" },
    ],
  },

  // {
  //   id: "facility",
  //   title: "FACILITY SERVICES",
  //   items: [
  //     { id: "maintenance", label: "Maintenance Desk", icon: Wrench },
  //     { id: "meals", label: "Meal Rosters", icon: UtensilsCrossed },
  //     { id: "inventory", label: "Asset Inventory", icon: PackageCheck },
  //   ],
  // },
  {
    id: "management",
    title: "MASTERS",
    items: [
      // { id: "staff", label: "Staff & Roster", icon: UserCheck },
      { id: "settings", label: "Settings & Profile", icon: Settings, path: "/settings" },
    ],
  },
];

const ROUTE_CONFIG: Record<string, { id: string; label: string }> = {
  "/dashboard": { id: "dashboard", label: "Dashboard" },
  "/properties": { id: "properties", label: "Properties" },
  "/buildings-floors": { id: "buildings-floors", label: "Buildings & Floors" },
  "/rooms-beds": { id: "rooms-beds", label: "Rooms & Beds" },
  "/bed-allocation": { id: "allocations", label: "Assign Resident" },
  "/room-bed-history": { id: "history", label: "Room & Bed History" },
  "/rents": { id: "billing", label: "Rent & Collections" },
  "/deposits": { id: "deposits", label: "Security Deposits" },
  "/subscription": { id: "subscription", label: "Subscription & Billing" },
  "/subscription/plans": { id: "subscription", label: "Subscription & Billing" },
  "/subscription/history": { id: "subscription", label: "Subscription & Billing" },
  "/residents": { id: "residents", label: "Resident Directory" },
  "/announcements": { id: "announcements", label: "Notice Board & Announcements" },
  "/enquiries": { id: "enquiries", label: "Enquiries & Complaints" },
  "/settings": { id: "settings", label: "Settings & Profile" },
  "/admin": { id: "platform-tenants", label: "Platform Console" },
  "/admin/listings": { id: "platform-listings", label: "Free PG Listings" },
  "/admin/subscriptions": { id: "sub-pending", label: "Payment Verifications" },
  "/admin/subscriptions/pending": { id: "sub-pending", label: "Payment Verifications" },
  "/admin/subscriptions/tenants": { id: "sub-tenants", label: "Tenant Subscriptions" },
  "/admin/subscriptions/plans": { id: "sub-plans", label: "Subscription Plans" },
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
    const destination = user?.role === "SUPER_ADMIN" ? "/admin" : "/dashboard";
    navigate(destination);
  };

  // Auth & Subscription Redux state
  const { user, profile } = useAppSelector((state) => state.auth);
  const { statusData } = useAppSelector((state) => state.subscription);
  const { summary: adminSubSummary } = useAppSelector((state) => state.superAdminSubscription);
  const { tenantName } = useTenantWorkspace();

  useEffect(() => {
    if (user?.role === "PG_ADMIN") {
      dispatch(fetchSubscriptionStatusThunk());
    } else if (user?.role === "SUPER_ADMIN") {
      dispatch(fetchSubscriptionSummaryThunk());
    }
  }, [dispatch, user?.role]);

  const superAdminNavGroups = useMemo<NavGroupConfig[]>(() => {
    const pendingCount = adminSubSummary?.pendingVerifications;
    return [
      {
        id: "platform-governance",
        title: "PLATFORM CONSOLE",
        items: [
          { id: "platform-tenants", label: "Tenant Organizations", icon: Building2, path: "/admin" },
          { id: "platform-listings", label: "Free PG Listings", icon: ClipboardList, path: "/admin/listings" },
        ],
      },
      {
        id: "platform-subscriptions-group",
        title: "SUBSCRIPTIONS",
        items: [
          {
            id: "sub-pending",
            label: "Payment Verifications",
            icon: Clock,
            path: "/admin/subscriptions",
            badge: pendingCount && pendingCount > 0 ? pendingCount : undefined,
          },
          { id: "sub-tenants", label: "Tenant Subscriptions", icon: ShieldCheck, path: "/admin/subscriptions/tenants" },
          { id: "sub-plans", label: "Subscription Plans", icon: Layers, path: "/admin/subscriptions/plans" },
        ],
      },
    ];
  }, [adminSubSummary?.pendingVerifications]);

  const effectiveNavGroups =
    navGroups === DEFAULT_NAV_GROUPS
      ? user?.role === "SUPER_ADMIN"
        ? superAdminNavGroups
        : DEFAULT_NAV_GROUPS
      : navGroups;

  // Layout interactive states: match active item from explicit prop, route map, or nav groups
  const currentRouteMeta =
    ROUTE_CONFIG[location.pathname] ||
    (location.pathname.startsWith("/properties") ? ROUTE_CONFIG["/properties"] : undefined) ||
    (location.pathname.startsWith("/enquiries") ? ROUTE_CONFIG["/enquiries"] : undefined) ||
    (location.pathname.startsWith("/admin/listings") ? ROUTE_CONFIG["/admin/listings"] : undefined);
  const matchedItem = currentRouteMeta
    ? currentRouteMeta
    : effectiveNavGroups.flatMap((g) => g.items).find((i) => i.path === location.pathname);

  // Optimistic instantaneous active selection for silky-smooth navbar response
  const [optimisticActiveId, setOptimisticActiveId] = useState<string | null>(null);

  useEffect(() => {
    setOptimisticActiveId(null);
  }, [location.pathname]);

  const activeItem =
    optimisticActiveId ??
    controlledActiveId ??
    (matchedItem
      ? matchedItem.id
      : user?.role === "SUPER_ADMIN"
      ? "platform-tenants"
      : "dashboard");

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
    setOptimisticActiveId(item.id);
    if (onItemSelect) {
      onItemSelect(item.id);
    }
    if (item.path && location.pathname !== item.path) {
      navigate(item.path);
    }
    setIsSidebarOpenMobile(false);
  };

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await dispatch(logoutThunk());
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      setIsLoggingOut(false);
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
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white border-r border-[#D9DED7] shadow-sm transition-all duration-300 ease-in-out lg:static lg:z-auto ${isSidebarCollapsed ? "w-20" : "w-64"
          } ${isSidebarOpenMobile ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
      >
        {/* Brand Header — Premium Official Identity */}
        <div
          className={`flex items-center h-16 border-b border-[#D9DED7] shrink-0 transition-all duration-300 ${isSidebarCollapsed ? "justify-center px-2" : "justify-between px-4"
            }`}
        >
          <div
            onClick={handleBrandClick}
            className="flex items-center gap-3 overflow-hidden cursor-pointer group select-none"
            title={
              isSidebarCollapsed
                ? tenantName && user?.role === "PG_ADMIN"
                  ? `${tenantName} • Residoz Workspace`
                  : "Residoz - Smarter PG Management"
                : undefined
            }
          >
            {/* Premium Logo Tile with Official RZ Emblem */}
            <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-br from-[#F5F1E8] via-white to-[#F5F1E8] border border-[#D9DED7] p-1.5 flex items-center justify-center shadow-2xs group-hover:border-[#28513D]/40 group-hover:shadow-sm group-hover:shadow-[#28513D]/15 group-hover:scale-105 transition-all duration-200 shrink-0">
              <img
                src={logoTransparent}
                alt="Residoz Logo"
                className="w-full h-full object-contain filter drop-shadow-[0_1px_2px_rgba(40,95,73,0.18)]"
              />
            </div>

            {/* Brand Typography & Secondary Workspace Identity */}
            {!isSidebarCollapsed && (
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-[17.5px] text-[#17251D] tracking-tight leading-none group-hover:text-[#28513D] transition-colors">
                    Residoz
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#28513D] opacity-80" />
                </div>
                {tenantName && user?.role === "PG_ADMIN" ? (
                  <div
                    className="flex items-center gap-1 mt-0.5 text-[10.5px] font-bold text-[#28513D] truncate select-none"
                    title={`${tenantName} Workspace`}
                  >
                    <Building2 size={11} className="text-[#28513D]/70 shrink-0" />
                    <span className="truncate max-w-[130px]">{tenantName}</span>
                  </div>
                ) : (
                  <span className="text-[10px] font-semibold tracking-wide text-slate-500 mt-1 truncate">
                    Smarter PG Management
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Mobile close button */}
          {!isSidebarCollapsed && (
            <button
              onClick={() => setIsSidebarOpenMobile(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-[#F5F1E8]/60 lg:hidden cursor-pointer"
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Scrollable Navigation Menu */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4 custom-scrollbar">
          {/* Top Standalone Dashboard Item (Only for PG Admin) */}
          {user?.role === "PG_ADMIN" && (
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
                className={`relative w-full flex items-center transition-[background-color,color,border-color,box-shadow] duration-150 ease-out cursor-pointer select-none ${isSidebarCollapsed ? "justify-center p-2.5 rounded-xl" : "px-3.5 py-2.5 rounded-2xl gap-3"
                  } ${activeItem === "dashboard"
                    ? "text-[#28513D] font-bold bg-[#F5F1E8] border border-[#D9DED7] shadow-2xs"
                    : "border border-transparent text-slate-600 hover:text-[#17251D] hover:bg-[#F5F1E8] font-medium"
                  }`}
              >
                <LayoutGrid
                  size={19}
                  className={`transition-colors duration-150 shrink-0 ${activeItem === "dashboard"
                    ? "text-[#28513D]"
                    : "text-slate-400 group-hover:text-slate-600"
                    }`}
                />
                {!isSidebarCollapsed && (
                  <>
                    <span className="text-[13.5px] truncate flex-1 text-left transition-colors duration-150">
                      Dashboard
                    </span>
                    <span
                      className={`w-2 h-2 rounded-full bg-[#28513D] shrink-0 transition-all duration-200 ${activeItem === "dashboard"
                        ? "opacity-100 scale-100"
                        : "opacity-0 scale-50 pointer-events-none"
                        }`}
                      aria-hidden="true"
                    />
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
                <div className="flex items-center gap-2 px-2 pt-3 pb-1.5 text-[11px] font-bold tracking-wider text-[#28513D]/80 select-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#28513D] shrink-0" />
                  <span className="uppercase">{group.title}</span>
                  <span className="h-px flex-1 bg-[#D9DED7] ml-1" />
                </div>
              ) : (
                <div className="flex justify-center py-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#28513D]/60" />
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
                      className={`relative w-full flex items-center transition-[background-color,color,border-color,box-shadow] duration-150 ease-out cursor-pointer select-none ${isSidebarCollapsed
                        ? "justify-center p-2.5 rounded-xl"
                        : "px-3.5 py-2.5 rounded-2xl gap-3"
                        } ${isActive
                          ? "text-[#28513D] font-bold bg-[#F5F1E8] border border-[#D9DED7] shadow-2xs"
                          : "border border-transparent text-slate-600 hover:text-[#17251D] hover:bg-[#F5F1E8] font-medium"
                        }`}
                    >
                      <IconComponent
                        size={19}
                        className={`transition-colors duration-150 shrink-0 ${isActive
                          ? "text-[#28513D]"
                          : "text-slate-400"
                          }`}
                      />

                      {!isSidebarCollapsed && (
                        <>
                          <span className="text-[13.5px] truncate flex-1 text-left transition-colors duration-150">
                            {item.label}
                          </span>

                          {item.badge !== undefined && (
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F0D8C0]/60 text-[#28513D] border border-[#D9DED7] mr-1">
                              {item.badge}
                            </span>
                          )}

                          <span
                            className={`w-2 h-2 rounded-full bg-[#28513D] shrink-0 ml-auto transition-all duration-200 ${isActive
                              ? "opacity-100 scale-100"
                              : "opacity-0 scale-50 pointer-events-none"
                              }`}
                            aria-hidden="true"
                          />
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
        <div className="p-3 border-t border-[#D9DED7] bg-white shrink-0">
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            title={isSidebarCollapsed ? "Logout" : undefined}
            className={`w-full flex items-center text-slate-600 hover:text-rose-600 hover:bg-rose-50/70 transition-all cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed ${isSidebarCollapsed
              ? "justify-center p-2.5 rounded-xl"
              : "px-3.5 py-2.5 rounded-2xl gap-3 text-[13.5px] font-medium"
              }`}
          >
            {isLoggingOut ? (
              <>
                <Loader2 size={19} className="animate-spin text-rose-600 shrink-0" />
                {!isSidebarCollapsed && <span>Logging out...</span>}
              </>
            ) : (
              <>
                <LogOut size={19} className="text-slate-500 shrink-0" />
                {!isSidebarCollapsed && <span>Logout</span>}
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Layout Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-[#D9DED7] px-4 sm:px-6 flex items-center justify-between gap-3 z-30 shrink-0 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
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
              className="w-9 h-9 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8]/50 flex items-center justify-center text-slate-600 hover:text-[#28513D] transition-colors shadow-2xs shrink-0 cursor-pointer"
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
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#F5F1E8] to-white border border-[#D9DED7] p-1 flex items-center justify-center shadow-2xs">
                <img
                  src={logoTransparent}
                  alt="Residoz"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-black text-base text-[#17251D] tracking-tight">
                Residoz
              </span>
            </div>

            {/* Pill Search Input */}
            <div className="relative flex items-center flex-1 max-w-md rounded-full bg-[#F5F1E8]/40 border border-[#D9DED7] hover:border-[#28513D]/40 focus-within:bg-white focus-within:border-[#28513D] focus-within:ring-2 focus-within:ring-[#28513D]/15 transition-all px-3.5 py-1.5 shadow-2xs">
              <Search size={16} className="text-slate-400 shrink-0 mr-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="w-full bg-transparent text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none"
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
              <div className="hidden xl:flex items-center gap-1.5 text-xs text-slate-400 border-l border-[#D9DED7] pl-3">
                <ChevronRight size={13} className="text-slate-300" />
                <span className="font-semibold text-[#17251D]">{currentLabel}</span>
              </div>
            )}
          </div>

          {/* Right section: Notifications & User profile pill */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* PG Admin Workspace Badge */}
            {tenantName && user?.role === "PG_ADMIN" && (
              <div
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5F1E8] border border-[#D9DED7] text-xs font-bold text-[#28513D] shadow-2xs select-none"
                title={`${tenantName} Workspace`}
              >
                <Building2 size={13} className="text-[#28513D]/80 shrink-0" />
                <span className="truncate max-w-[140px] lg:max-w-[200px]">{tenantName}</span>
                <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500 bg-white px-1.5 py-0.5 rounded border border-[#D9DED7]/70">
                  Workspace
                </span>
              </div>
            )}

            {/* Notifications Dropdown */}
            <div className="relative" ref={notificationsRef}>
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowProfileMenu(false);
                }}
                className="w-9 h-9 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8]/50 flex items-center justify-center text-slate-600 hover:text-[#28513D] transition-colors shadow-2xs relative cursor-pointer"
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
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#D9DED7] rounded-2xl shadow-xl shadow-slate-900/10 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="p-3.5 border-b border-[#D9DED7] flex items-center justify-between bg-[#F5F1E8]/40">
                    <span className="font-bold text-xs text-[#17251D]">Notifications</span>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-[#D9DED7] custom-scrollbar">
                    {notifications.length > 0 ? (
                      notifications.map((item) => (
                        <div
                          key={item.id}
                          className={`p-3 hover:bg-[#F5F1E8]/40 transition cursor-pointer ${item.unread ? "bg-[#F5F1E8]/30" : ""
                            }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-[#17251D] leading-snug">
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
                className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border border-[#D9DED7] bg-white hover:bg-[#F5F1E8]/60 hover:border-[#28513D]/40 transition shadow-2xs cursor-pointer group"
                aria-label="User profile menu"
              >
                <div className="w-7 h-7 rounded-full bg-[#F0D8C0] border border-[#D9DED7] text-[#28513D] font-bold text-xs flex items-center justify-center shrink-0">
                  {userInitial ? userInitial : <UserIcon size={14} className="text-[#28513D]" />}
                </div>
                <ChevronDown
                  size={14}
                  className={`text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${showProfileMenu ? "rotate-180" : ""
                    }`}
                />
              </button>

              {/* User Profile Popover */}
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-[#D9DED7] rounded-2xl shadow-xl shadow-slate-900/10 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="p-4 border-b border-[#D9DED7] bg-gradient-to-b from-[#F5F1E8]/60 to-white">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#F0D8C0] border border-[#D9DED7] text-[#28513D] font-bold text-sm flex items-center justify-center shrink-0 shadow-2xs">
                        {userInitial ? userInitial : <UserIcon size={18} className="text-[#28513D]" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        {userFullName && (
                          <p className="text-xs font-bold text-[#17251D] truncate">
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
                                ? "bg-[#F0D8C0]/60 text-[#28513D] border border-[#D9DED7]"
                                : user.role === "PG_USER"
                                  ? "bg-[#28513D]/10 text-[#28513D] border border-[#28513D]/20"
                                  : "bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7]"
                                }`}
                            >
                              {user.role}
                            </span>
                            {tenantName && user.role === "PG_ADMIN" && (
                              <span
                                className="ml-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#EAF4EF] text-[#28513D] border border-[#C5DCCE] inline-flex items-center gap-1 max-w-[130px] truncate"
                                title={tenantName}
                              >
                                <Building2 size={9} className="shrink-0 text-[#28513D]" />
                                <span className="truncate">{tenantName}</span>
                              </span>
                            )}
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
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#28513D] hover:bg-[#F5F1E8] rounded-xl transition cursor-pointer"
                      >
                        <ShieldAlert size={15} className="text-[#28513D]" />
                        <span>Platform Console</span>
                      </button>
                    ) : user?.role === "PG_USER" ? (
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          navigate("/resident");
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#17251D] hover:bg-[#F5F1E8] rounded-xl transition cursor-pointer"
                      >
                        <BedDouble size={15} className="text-[#28513D]" />
                        <span>Resident Portal</span>
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            navigate("/settings?tab=profile");
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-[#17251D] hover:bg-[#F5F1E8]/70 rounded-xl transition cursor-pointer"
                        >
                          <UserIcon size={15} className="text-slate-500" />
                          <span>Admin Profile</span>
                        </button>
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            navigate("/residents");
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-[#17251D] hover:bg-[#F5F1E8]/70 rounded-xl transition cursor-pointer"
                        >
                          <Users size={15} className="text-slate-500" />
                          <span>Resident Directory</span>
                        </button>
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            navigate("/settings");
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-[#17251D] hover:bg-[#F5F1E8]/70 rounded-xl transition cursor-pointer"
                        >
                          <Settings size={15} className="text-slate-500" />
                          <span>Settings & Profile</span>
                        </button>
                      </>
                    )}
                  </div>

                  <div className="p-2 border-t border-[#D9DED7] bg-[#F5F1E8]/20">
                    <button
                      onClick={handleLogout}
                      disabled={isLoggingOut}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                      {isLoggingOut ? (
                        <>
                          <Loader2 size={15} className="animate-spin text-rose-600 shrink-0" />
                          <span>Signing Out...</span>
                        </>
                      ) : (
                        <>
                          <LogOut size={15} className="shrink-0" />
                          <span>Sign Out</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Global Subscription Status Banners (PG Admin) */}
        {user?.role === "PG_ADMIN" && statusData?.status === "PENDING_VERIFICATION" && (
          <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-md shrink-0 border-b border-blue-500/30">
            <div className="flex items-center gap-3">
              <span className="p-1 rounded-lg bg-white/20">
                <Clock size={15} className="text-white animate-spin shrink-0" />
              </span>
              <span>
                Payment submitted (UTR: <strong className="font-mono bg-white/15 px-2 py-0.5 rounded text-white">{statusData.pendingPayment?.utrNumber || "In Review"}</strong>).
                Verification in progress by Super Admin. Full management access is active.
              </span>
            </div>
            <button
              onClick={() => navigate("/subscription")}
              className="bg-white text-blue-900 hover:bg-blue-50 text-[11px] font-extrabold px-3.5 py-1 rounded-xl transition shrink-0 shadow-xs cursor-pointer"
            >
              View Verification
            </button>
          </div>
        )}

        {user?.role === "PG_ADMIN" && statusData?.status === "EXPIRED" && (
          <div className="bg-gradient-to-r from-amber-600 via-rose-600 to-rose-700 text-white px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-md shrink-0 border-b border-rose-500/30">
            <div className="flex items-center gap-3">
              <span className="p-1 rounded-lg bg-white/20">
                <AlertTriangle size={15} className="text-white shrink-0 animate-pulse" />
              </span>
              <span>
                <strong>Subscription Expired:</strong> Mutating operations are restricted to read-only mode. All existing records, rent ledgers, and data exports remain 100% accessible.
              </span>
            </div>
            <button
              onClick={() => navigate("/subscription")}
              className="bg-white text-rose-900 hover:bg-rose-50 text-[11px] font-extrabold px-3.5 py-1 rounded-xl transition shrink-0 shadow-xs cursor-pointer"
            >
              Renew Access
            </button>
          </div>
        )}

        {/* Global Modals */}
        <BedLimitUpgradeModal />
        <PropertyLimitUpgradeModal />

        {/* Content Area */}
        <main
          ref={mainContentRef}
          className="flex-1 overflow-y-auto bg-[#F5F1E8] px-4 sm:px-6 lg:px-7 py-4 sm:py-5 lg:py-6 custom-scrollbar"
        >
          <div key={location.pathname} className="animate-page-enter min-h-full w-full">
            {children ? children : <Outlet />}
          </div>
        </main>
      </div>

      {/* Full-screen Loading Overlay on Logout */}
      {isLoggingOut && (
        <div className="fixed inset-0 z-50 bg-[#17251D]/30 backdrop-blur-xs flex items-center justify-center animate-in fade-in duration-200">
          <div className="bg-[#FBF9F3] border border-[#D9DED7] rounded-3xl p-6 shadow-2xl flex flex-col items-center gap-3.5 text-center max-w-xs mx-4">
            <div className="w-10 h-10 rounded-full border-3 border-[#D9DED7] border-t-[#28513D] animate-spin" />
            <div>
              <p className="text-sm font-bold text-[#17251D]">Signing out...</p>
              <p className="text-xs text-[#647168] mt-1">Clearing your session securely</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;
