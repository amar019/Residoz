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
  Calendar,
  CheckCircle2,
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

  // Dynamic Subscription Ticket details & state handlers
  const ticketPlanName = useMemo(() => {
    if (user?.role === "SUPER_ADMIN") return "Super Admin";
    if (statusData?.currentPlan?.name) return statusData.currentPlan.name;
    if (statusData?.status === "TRIAL") return "45-Day Trial";
    if (statusData?.status === "EXPIRED") return "Expired Plan";
    return "Starter Monthly";
  }, [user?.role, statusData?.currentPlan?.name, statusData?.status]);

  const ticketPlanStatus = useMemo(() => {
    if (user?.role === "SUPER_ADMIN") return "Active";
    switch (statusData?.status) {
      case "ACTIVE":
        return "Active";
      case "TRIAL":
        return "Trial";
      case "PENDING_VERIFICATION":
        return "Pending";
      case "GRACE_PERIOD":
        return "Grace";
      case "EXPIRED":
        return "Expired";
      default:
        return "Active";
    }
  }, [user?.role, statusData?.status]);

  const ticketRenewalDate = useMemo(() => {
    if (user?.role === "SUPER_ADMIN") return "Lifetime";
    const dateStr = statusData?.currentPeriodEnd || statusData?.trialEndDate;
    if (!dateStr) {
      if (statusData?.daysRemaining && statusData.daysRemaining > 0) {
        return `${statusData.daysRemaining} Days`;
      }
      return "Dec 19, 2026";
    }
    try {
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        });
      }
    } catch {
      // fallback
    }
    return "Dec 19, 2026";
  }, [user?.role, statusData?.currentPeriodEnd, statusData?.trialEndDate, statusData?.daysRemaining]);

  const handleTicketClick = () => {
    if (user?.role === "SUPER_ADMIN") {
      navigate("/admin/subscriptions");
    } else {
      navigate("/subscription");
    }
    setIsSidebarOpenMobile(false);
  };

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
        {/* Brand Header — Full Width & Height Mint Identity Banner */}
        <div
          onClick={handleBrandClick}
          className={`h-16 w-full border-b border-[#BEE8C9] bg-gradient-to-r from-[#EDF9F1] via-[#E4F7EB] to-[#D5F5DF] relative overflow-hidden shrink-0 flex items-center select-none cursor-pointer ${isSidebarCollapsed ? "justify-center px-2" : "justify-between px-3.5 sm:px-4"
            }`}
          title="Residoz - Smarter PG Management"
        >
          {/* Subtle Architectural Illustration (Right Side Background, Full Height) */}
          {!isSidebarCollapsed && (
            <svg
              className="absolute right-0 top-0 bottom-0 h-full w-[140px] pointer-events-none select-none z-0 overflow-hidden"
              viewBox="0 0 140 70"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              preserveAspectRatio="xMaxYMid meet"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="brandHillFade" x1="0%" y1="100%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#C9F3D8" stopOpacity="0" />
                  <stop offset="35%" stopColor="#C9F3D8" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#B5ECCB" stopOpacity="0.9" />
                </linearGradient>
                <linearGradient id="brandForeHill" x1="20%" y1="100%" x2="100%" y2="60%">
                  <stop offset="0%" stopColor="#A8E8BE" stopOpacity="0" />
                  <stop offset="40%" stopColor="#A8E8BE" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#96E2AF" stopOpacity="1" />
                </linearGradient>
              </defs>

              {/* Background Hill 1 */}
              <path
                d="M10 70 Q55 42 140 40 L140 70 Z"
                fill="url(#brandHillFade)"
              />

              {/* Secondary Background Building (Left) */}
              <g opacity="0.85">
                <path d="M42 46 L53 43 V70 H42 Z" fill="#66D79D" />
                <path d="M53 43 L60 45 V70 H53 Z" fill="#4ABA82" />
                <rect x="44.5" y="48" width="2.5" height="3" rx="0.6" fill="#F0FAF4" />
                <rect x="48.5" y="47" width="2.5" height="3" rx="0.6" fill="#F0FAF4" />
                <rect x="44.5" y="53" width="2.5" height="3" rx="0.6" fill="#F0FAF4" />
                <rect x="48.5" y="52" width="2.5" height="3" rx="0.6" fill="#F0FAF4" />
              </g>

              {/* Mid Building Wing */}
              <g opacity="0.9">
                <path d="M58 50 L68 47 V70 H58 Z" fill="#58CE92" />
                <path d="M68 47 L74 49 V70 H68 Z" fill="#3EAF75" />
                <rect x="60.5" y="52" width="2.2" height="2.8" rx="0.6" fill="#EDF9F2" />
                <rect x="64" y="51" width="2.2" height="2.8" rx="0.6" fill="#EDF9F2" />
                <rect x="60.5" y="57" width="2.2" height="2.8" rx="0.6" fill="#EDF9F2" />
                <rect x="64" y="56" width="2.2" height="2.8" rx="0.6" fill="#EDF9F2" />
              </g>

              {/* Main Tower (Right Center, Tall Prominent) */}
              <g>
                {/* Tower Roof Cap */}
                <path d="M80 14 L98 9 L112 14 L94 19 Z" fill="#46C987" />
                {/* Left Front Facade */}
                <path d="M80 14 L94 19 V70 H80 Z" fill="#38BA79" />
                {/* Right Perspective Facade */}
                <path d="M94 19 L112 14 V70 H94 Z" fill="#24A163" />

                {/* Windows Left Facade (4 rows of 2) */}
                <rect x="83" y="22" width="3.5" height="4.5" rx="0.8" fill="#E8F8EF" />
                <rect x="88.5" y="23" width="3.5" height="4.5" rx="0.8" fill="#E8F8EF" />
                <rect x="83" y="30" width="3.5" height="4.5" rx="0.8" fill="#E8F8EF" />
                <rect x="88.5" y="31" width="3.5" height="4.5" rx="0.8" fill="#E8F8EF" />
                <rect x="83" y="38" width="3.5" height="4.5" rx="0.8" fill="#E8F8EF" />
                <rect x="88.5" y="39" width="3.5" height="4.5" rx="0.8" fill="#E8F8EF" />
                <rect x="83" y="46" width="3.5" height="4.5" rx="0.8" fill="#E8F8EF" />
                <rect x="88.5" y="47" width="3.5" height="4.5" rx="0.8" fill="#E8F8EF" />

                {/* Windows Right Facade (4 rows of 1 perspective) */}
                <path d="M97 22.5 L106 20 V24 L97 26.5 Z" fill="#BFEFCE" />
                <path d="M97 30.5 L106 28 V32 L97 34.5 Z" fill="#BFEFCE" />
                <path d="M97 38.5 L106 36 V40 L97 42.5 Z" fill="#BFEFCE" />
                <path d="M97 46.5 L106 44 V48 L97 50.5 Z" fill="#BFEFCE" />
              </g>

              {/* Small Right Annex Building */}
              <g>
                <path d="M112 40 L124 37 V70 H112 Z" fill="#40BF7E" />
                <path d="M124 37 L132 39 V70 H124 Z" fill="#2CA867" />
                <rect x="115" y="43" width="3" height="3.5" rx="0.6" fill="#EDF9F2" />
                <rect x="119.5" y="42" width="3" height="3.5" rx="0.6" fill="#EDF9F2" />
                <rect x="115" y="49" width="3" height="3.5" rx="0.6" fill="#EDF9F2" />
                <rect x="119.5" y="48" width="3" height="3.5" rx="0.6" fill="#EDF9F2" />
              </g>

              {/* Foreground Rolling Hill */}
              <path
                d="M28 70 Q70 48 140 52 L140 70 Z"
                fill="url(#brandForeHill)"
              />

              {/* Trees */}
              <g>
                <rect x="36" y="58" width="1.5" height="5" rx="0.5" fill="#207B4D" />
                <ellipse cx="36.75" cy="54" rx="4.5" ry="7" fill="#2FA968" />
              </g>
              <g>
                <rect x="126" y="56" width="1.5" height="6" rx="0.5" fill="#207B4D" />
                <ellipse cx="126.75" cy="51" rx="4" ry="6.5" fill="#42C682" />
              </g>
            </svg>
          )}

          {/* Brand Content (Foreground Layer, No Hover Animations) */}
          <div className="relative z-10 flex items-center gap-3 min-w-0">
            {/* Clean White Rounded-Square Logo Container */}
            <div className="w-10 h-10 rounded-xl bg-white shadow-xs border border-[#BEE8C9]/70 p-1.5 flex items-center justify-center shrink-0">
              <img
                src={logoTransparent}
                alt="Residoz Logo"
                className="w-full h-full object-contain filter drop-shadow-[0_1px_2px_rgba(40,95,73,0.18)]"
              />
            </div>

            {!isSidebarCollapsed && (
              /* Prominent Brand Typography with Green Status Dot */
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-black text-[18.5px] text-[#085A36] tracking-tight leading-none">
                  Residoz
                </span>

              </div>
            )}
          </div>

          {/* Mobile Close Button */}
          {!isSidebarCollapsed && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsSidebarOpenMobile(false);
              }}
              className="relative z-20 p-1.5 rounded-lg text-[#085A36]/70 hover:text-[#085A36] hover:bg-white/60 lg:hidden cursor-pointer shrink-0 ml-1"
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
                className={`group relative w-full flex items-center transition-[background-color,color,border-color,box-shadow] duration-150 ease-out cursor-pointer select-none ${isSidebarCollapsed ? "justify-center p-2.5 rounded-xl" : "px-3.5 py-2.5 rounded-2xl gap-3"
                  } ${activeItem === "dashboard"
                    ? "text-[#087443] font-bold bg-[#E5F8E9] border border-[#BEE8C9] shadow-2xs"
                    : "border border-transparent text-slate-600 hover:text-[#087443] hover:bg-[#E5F8E9]/50 font-medium"
                  }`}
              >
                <LayoutGrid
                  size={19}
                  className={`transition-colors duration-150 shrink-0 ${activeItem === "dashboard"
                    ? "text-[#087443]"
                    : "text-slate-400 group-hover:text-[#087443]"
                    }`}
                />
                {!isSidebarCollapsed && (
                  <>
                    <span className="text-[13.5px] truncate flex-1 text-left transition-colors duration-150">
                      Dashboard
                    </span>
                    <span
                      className={`w-2 h-2 rounded-full bg-[#087443] shrink-0 transition-all duration-200 ${activeItem === "dashboard"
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
                <div className="flex items-center gap-2 px-2 pt-3 pb-1.5 text-[11px] font-bold tracking-wider text-[#087443]/80 select-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#087443] shrink-0" />
                  <span className="uppercase">{group.title}</span>
                  <span className="h-px flex-1 bg-[#D9DED7] ml-1" />
                </div>
              ) : (
                <div className="flex justify-center py-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#087443]/60" />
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
                      className={`group relative w-full flex items-center transition-[background-color,color,border-color,box-shadow] duration-150 ease-out cursor-pointer select-none ${isSidebarCollapsed
                        ? "justify-center p-2.5 rounded-xl"
                        : "px-3.5 py-2.5 rounded-2xl gap-3"
                        } ${isActive
                          ? "text-[#087443] font-bold bg-[#E5F8E9] border border-[#BEE8C9] shadow-2xs"
                          : "border border-transparent text-slate-600 hover:text-[#087443] hover:bg-[#E5F8E9]/50 font-medium"
                        }`}
                    >
                      <IconComponent
                        size={19}
                        className={`transition-colors duration-150 shrink-0 ${isActive
                          ? "text-[#087443]"
                          : "text-slate-400 group-hover:text-[#087443]"
                          }`}
                      />

                      {!isSidebarCollapsed && (
                        <>
                          <span className="text-[13.5px] truncate flex-1 text-left transition-colors duration-150">
                            {item.label}
                          </span>

                          {item.badge !== undefined && (
                            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border mr-1 transition-colors ${isActive
                              ? "bg-white/90 text-[#087443] border-[#BEE8C9]"
                              : "bg-[#E5F8E9] text-[#087443] border-[#BEE8C9]/80"
                              }`}>
                              {item.badge}
                            </span>
                          )}

                          <span
                            className={`w-2 h-2 rounded-full bg-[#087443] shrink-0 ml-auto transition-all duration-200 ${isActive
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

        {/* Bottom Pinned Footer — Subscription Ticket */}
        <div
          className={`border-t border-[#D9DED7] bg-white shrink-0 transition-all duration-300 ${isSidebarCollapsed ? "p-2.5 flex justify-center" : "p-3"
            }`}
        >
          {isSidebarCollapsed ? (
            /* Collapsed Sidebar: Sleek Mini Ticket Badge */
            <div
              onClick={handleTicketClick}
              title={`${ticketPlanName} • ${ticketPlanStatus} (Renewal: ${ticketRenewalDate})\nClick to manage subscription`}
              className="relative w-12 h-14 rounded-xl bg-gradient-to-br from-[#079653] to-[#087443] p-1.5 flex flex-col items-center justify-between cursor-pointer shadow-md hover:scale-105 hover:shadow-lg transition-all group overflow-hidden select-none"
            >
              {/* Die-cut notch cutouts on left and right */}
              <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow-[inset_-0.5px_0_1px_rgba(0,0,0,0.1)]" />
              <div className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow-[inset_0.5px_0_1px_rgba(0,0,0,0.1)]" />

              <span className="text-[8px] font-black uppercase text-white/80 tracking-tighter leading-none mt-0.5">
                PLAN
              </span>
              <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center text-white backdrop-blur-xs">
                <CheckCircle2 size={13} className="text-[#E5F8E9] stroke-[2.5]" />
              </div>
              <span className="text-[7.5px] font-bold text-[#E5F8E9] tracking-tight leading-none mb-0.5 truncate max-w-[36px]">
                {ticketPlanStatus.toUpperCase()}
              </span>
            </div>
          ) : (
            /* Expanded Sidebar: Premium Physical Event Ticket */
            <div
              onClick={handleTicketClick}
              title={`${ticketPlanName} • ${ticketPlanStatus} (Renewal: ${ticketRenewalDate})\nClick to manage subscription`}
              className="relative w-full rounded-2xl bg-white shadow-[0_4px_16px_rgba(7,150,83,0.14)] hover:shadow-[0_8px_22px_rgba(7,150,83,0.22)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 group cursor-pointer select-none overflow-hidden"
            >
              {/* Flex Container for Ticket Halves */}
              <div className="flex items-stretch w-full min-h-[74px]">
                {/* 1. Left Section (Deep Green Gradient) */}
                <div className="relative w-[62%] shrink-0 bg-gradient-to-r from-[#079653] to-[#087443] px-3 py-2.5 flex flex-col justify-between overflow-hidden text-white z-0">
                  {/* Subtle Cozy House / Building Silhouette Watermark */}
                  <svg
                    className="absolute right-0 bottom-0 pointer-events-none select-none w-20 h-16 -mb-0.5 -mr-1"
                    viewBox="0 0 80 64"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    {/* Rolling ground hill */}
                    <path
                      d="M0 64 Q32 50 80 57 L80 64 L0 64 Z"
                      fill="#04562F"
                      opacity="0.85"
                    />
                    {/* Main house body & pitched roof */}
                    <path
                      d="M32 36 L52 18 L72 36 V62 H32 Z"
                      fill="#04562F"
                    />
                    {/* Chimney / extension */}
                    <rect x="63" y="21" width="6" height="11" rx="1" fill="#04562F" />
                    {/* 4 Cozy glowing window panes */}
                    <rect x="42" y="42" width="4.5" height="4.5" rx="1" fill="#1DA163" />
                    <rect x="48.5" y="42" width="4.5" height="4.5" rx="1" fill="#1DA163" />
                    <rect x="42" y="49" width="4.5" height="4.5" rx="1" fill="#1DA163" />
                    <rect x="48.5" y="49" width="4.5" height="4.5" rx="1" fill="#1DA163" />
                  </svg>

                  {/* Header: YOUR PLAN */}
                  <div className="relative z-10 flex flex-col min-w-0">
                    <span className="text-[9.5px] font-black text-white/80 tracking-wider uppercase leading-none">
                      YOUR PLAN
                    </span>
                    <h4
                      className="text-[13.5px] font-black text-white tracking-tight leading-tight truncate mt-1 drop-shadow-xs"
                      title={ticketPlanName}
                    >
                      {ticketPlanName}
                    </h4>
                  </div>

                  {/* Status Pill */}
                  <div className="relative z-10 mt-1.5">
                    {ticketPlanStatus === "Expired" ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10.5px] font-bold shadow-xs">
                        <AlertTriangle size={11} className="stroke-[2.5]" />
                        <span>Expired</span>
                      </span>
                    ) : ticketPlanStatus === "Pending" ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10.5px] font-bold shadow-xs">
                        <Clock size={11} className="stroke-[2.5]" />
                        <span>Pending</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E5F8E9] text-[#087443] text-[10.5px] font-bold shadow-xs">
                        <CheckCircle2 size={11} className="text-[#079653] stroke-[3]" />
                        <span>{ticketPlanStatus}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* 2. Center Joining Seam: Vertical Dashed Line with Semicircular Cutouts */}
                <div
                  className="absolute top-0 bottom-0 left-[62%] -translate-x-1/2 flex flex-col items-center pointer-events-none z-20"
                  style={{ width: "16px" }}
                >
                  {/* Top Semicircular Punch Cutout */}
                  <div className="w-3.5 h-3.5 rounded-full bg-white -mt-2 shadow-[inset_0_-1px_2px_rgba(0,0,0,0.12)] shrink-0" />

                  {/* Vertical Dashed Line */}
                  <div className="flex-1 border-r-2 border-dashed border-[#86D9A4]" />

                  {/* Bottom Semicircular Punch Cutout */}
                  <div className="w-3.5 h-3.5 rounded-full bg-white -mb-2 shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)] shrink-0" />
                </div>

                {/* 3. Right Section (Light Mint Background) */}
                <div className="relative w-[38%] shrink-0 bg-[#E5F8E9] px-2 py-2.5 flex flex-col items-center justify-center text-center select-none z-0">
                  <span className="text-[9.5px] font-black text-[#087443] tracking-widest uppercase leading-none">
                    RENEWAL
                  </span>

                  <div className="flex items-center gap-1 text-[#087443] mt-2">
                    <Calendar size={12} className="text-[#087443] shrink-0 stroke-[2.2]" />
                    <span className="text-[10px] font-bold tracking-tight text-[#087443] whitespace-nowrap">
                      {ticketRenewalDate}
                    </span>
                  </div>
                </div>
              </div>

              {/* 4. Left Scalloped Perforation Die-Cut Edges */}
              <div className="absolute left-0 top-0 bottom-0 -translate-x-1/2 flex flex-col justify-around py-2 pointer-events-none z-20">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-white shadow-[inset_-0.5px_0_1px_rgba(0,0,0,0.08)]"
                  />
                ))}
              </div>

              {/* 5. Right Scalloped Perforation Die-Cut Edges */}
              <div className="absolute right-0 top-0 bottom-0 translate-x-1/2 flex flex-col justify-around py-2 pointer-events-none z-20">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-white shadow-[inset_0.5px_0_1px_rgba(0,0,0,0.08)]"
                  />
                ))}
              </div>
            </div>
          )}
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
