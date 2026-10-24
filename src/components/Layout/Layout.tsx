import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import {
  LayoutGrid,
  Users,
  BedDouble,
  CreditCard,
  Receipt,
  Wallet,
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

  // Layout interactive states
  const matchedItem = effectiveNavGroups.flatMap((g) => g.items).find((i) => i.path === location.pathname);
  const [internalActiveItem, setInternalActiveItem] = useState<string>("properties");
  const activeItem = controlledActiveId ?? (matchedItem ? matchedItem.id : internalActiveItem);

  const [isSidebarOpenMobile, setIsSidebarOpenMobile] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Dropdown states
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [showProfileMenu, setShowProfileMenu] = useState<boolean>(false);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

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
    setInternalActiveItem(item.id);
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
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white border-r border-slate-200/90 shadow-sm transition-all duration-300 ease-in-out lg:static lg:z-auto ${isSidebarCollapsed ? "w-20" : "w-64"
          } ${isSidebarOpenMobile ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-md shadow-orange-500/20 shrink-0">
              <Building2 size={20} />
            </div>
            {!isSidebarCollapsed && (
              <span className="font-extrabold text-[17px] text-slate-900 tracking-tight leading-none">
                Residoz
              </span>
            )}
          </div>

          {/* Mobile close button */}
          <button
            onClick={() => setIsSidebarOpenMobile(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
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
                className={`w-full flex items-center transition-all cursor-pointer ${isSidebarCollapsed ? "justify-center p-2.5 rounded-xl" : "px-3.5 py-2.5 rounded-2xl gap-3"
                  } ${activeItem === "dashboard"
                    ? "text-orange-600 font-semibold bg-orange-50/70 border border-orange-500 shadow-[0_2px_8px_rgba(249,115,22,0.08)]"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/60 font-medium"
                  }`}
              >
                <LayoutGrid
                  size={19}
                  className={
                    activeItem === "dashboard"
                      ? "text-orange-600 shrink-0"
                      : "text-slate-500 shrink-0"
                  }
                />
                {!isSidebarCollapsed && (
                  <>
                    <span className="text-[13.5px] truncate flex-1 text-left">
                      Dashboard
                    </span>
                    {activeItem === "dashboard" && (
                      <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0" />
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
                <div className="flex items-center gap-2 px-2 pt-3 pb-1.5 text-[11px] font-bold tracking-wider text-orange-600 select-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-600 shrink-0" />
                  <span className="uppercase">{group.title}</span>
                  <span className="h-px flex-1 bg-slate-200/80 ml-1" />
                </div>
              ) : (
                <div className="flex justify-center py-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500/60" />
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
                      className={`w-full flex items-center transition-all cursor-pointer ${isSidebarCollapsed
                        ? "justify-center p-2.5 rounded-xl"
                        : "px-3.5 py-2.5 rounded-2xl gap-3"
                        } ${isActive
                          ? "text-orange-600 font-semibold bg-orange-50/70 border border-orange-500 shadow-[0_2px_8px_rgba(249,115,22,0.08)]"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/60 font-medium"
                        }`}
                    >
                      <IconComponent
                        size={19}
                        className={
                          isActive
                            ? "text-orange-600 shrink-0"
                            : "text-slate-500 shrink-0"
                        }
                      />

                      {!isSidebarCollapsed && (
                        <>
                          <span className="text-[13.5px] truncate flex-1 text-left">
                            {item.label}
                          </span>

                          {item.badge !== undefined && (
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 mr-1">
                              {item.badge}
                            </span>
                          )}

                          {isActive && (
                            <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0 ml-auto" />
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
        <div className="p-3 border-t border-slate-100 bg-white shrink-0">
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
        <header className="h-16 bg-white border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between gap-3 z-30 shrink-0 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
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
              className="w-9 h-9 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 hover:border-slate-300 flex items-center justify-center text-slate-600 hover:text-slate-900 transition-colors shadow-2xs shrink-0 cursor-pointer"
              aria-label="Toggle Navigation"
              title="Toggle Menu"
            >
              <Menu size={18} />
            </button>

            {/* Pill Search Input */}
            <div className="relative flex items-center flex-1 max-w-md rounded-full bg-slate-50/80 border border-slate-200/90 hover:border-slate-300 focus-within:bg-white focus-within:border-orange-400 focus-within:ring-3 focus-within:ring-orange-500/10 transition-all px-3.5 py-1.5 shadow-2xs">
              <Search size={16} className="text-slate-400 shrink-0 mr-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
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
              <div className="hidden xl:flex items-center gap-1.5 text-xs text-slate-400 border-l border-slate-200 pl-3">
                <ChevronRight size={13} className="text-slate-300" />
                <span className="font-semibold text-slate-700">{currentLabel}</span>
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
                className="w-9 h-9 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 hover:border-slate-300 flex items-center justify-center text-slate-600 hover:text-slate-900 transition-colors shadow-2xs relative cursor-pointer"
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
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200/90 rounded-2xl shadow-xl shadow-slate-900/10 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="p-3.5 border-b border-slate-100 flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">Notifications</span>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 custom-scrollbar">
                    {notifications.length > 0 ? (
                      notifications.map((item) => (
                        <div
                          key={item.id}
                          className={`p-3 hover:bg-slate-50 transition cursor-pointer ${item.unread ? "bg-orange-50/20" : ""
                            }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-800 leading-snug">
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
                className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50/80 hover:border-slate-300 transition shadow-2xs cursor-pointer group"
                aria-label="User profile menu"
              >
                <div className="w-7 h-7 rounded-full bg-orange-100 border border-orange-200 text-orange-700 font-bold text-xs flex items-center justify-center shrink-0">
                  {userInitial ? userInitial : <UserIcon size={14} className="text-orange-700" />}
                </div>
                <ChevronDown
                  size={14}
                  className={`text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${showProfileMenu ? "rotate-180" : ""
                    }`}
                />
              </button>

              {/* User Profile Popover */}
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200/90 rounded-2xl shadow-xl shadow-slate-900/10 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="p-4 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-orange-100 border border-orange-200 text-orange-700 font-bold text-sm flex items-center justify-center shrink-0 shadow-2xs">
                        {userInitial ? userInitial : <UserIcon size={18} className="text-orange-700" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        {userFullName && (
                          <p className="text-xs font-bold text-slate-900 truncate">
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
                                ? "bg-orange-50 text-orange-700 border border-orange-200"
                                : user.role === "PG_USER"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-orange-50 text-orange-700 border border-orange-200/70"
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
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-50 rounded-xl transition cursor-pointer"
                      >
                        <ShieldAlert size={15} className="text-orange-600" />
                        <span>Platform Console</span>
                      </button>
                    ) : user?.role === "PG_USER" ? (
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          navigate("/resident");
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100/70 rounded-xl transition cursor-pointer"
                      >
                        <BedDouble size={15} className="text-slate-500" />
                        <span>Resident Portal</span>
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            navigate("/settings?tab=profile");
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100/70 rounded-xl transition cursor-pointer"
                        >
                          <UserIcon size={15} className="text-slate-500" />
                          <span>Admin Profile</span>
                        </button>
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            navigate("/residents");
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100/70 rounded-xl transition cursor-pointer"
                        >
                          <Users size={15} className="text-slate-500" />
                          <span>Resident Directory</span>
                        </button>
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            navigate("/settings");
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100/70 rounded-xl transition cursor-pointer"
                        >
                          <Settings size={15} className="text-slate-500" />
                          <span>Settings & Profile</span>
                        </button>
                      </>
                    )}
                  </div>

                  <div className="p-2 border-t border-slate-100 bg-slate-50">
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
        <main className="flex-1 overflow-y-auto bg-slate-50/70 p-4 sm:p-6 lg:p-8 custom-scrollbar">
          {children ? children : <Outlet />}
        </main>
      </div>
    </div>
  );
};

export default Layout;
