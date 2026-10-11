import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  RefreshCw,
  CheckCircle,
  Copy,
  Key,
  User,
  Users,
  LogOut,
  ShieldAlert,
  Building2,
} from "lucide-react";

import { useAppDispatch, useAppSelector } from "../../Redux/store";
import { logoutThunk, logoutAllThunk } from "../auth/authThunks";
import { refreshAPI } from "../auth/authAPI";

import UserProfileSection from "../profile/components/UserProfileSection";
import PgAdminSection from "../pgAdmin/components/PgAdminSection";

type DashboardTab = "pgAdmin" | "profile" | "tokens";

export default function DashboardPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { accessToken, refreshToken } = useAppSelector(
    (state) => state.auth,
  );

  const [activeTab, setActiveTab] = useState<DashboardTab>("pgAdmin");

  const [refreshStatus, setRefreshStatus] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleRefreshToken = async () => {
    setIsRefreshing(true);
    setRefreshStatus(null);
    try {
      const storedRefresh =
        localStorage.getItem("residoz_refresh_token") || refreshToken || undefined;
      const res = await refreshAPI(storedRefresh);
      if (res.success && res.data) {
        localStorage.setItem("residoz_access_token", res.data.accessToken);
        localStorage.setItem("residoz_refresh_token", res.data.refreshToken);
        setRefreshStatus("Tokens rotated & refreshed successfully! ✓");
      } else {
        setRefreshStatus(res.message || "Token refresh failed");
      }
    } catch (err: unknown) {
      setRefreshStatus("Error calling /api/auth/refresh");
      console.error(err);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleLogout = async () => {
    await dispatch(logoutThunk());
    navigate("/login", { replace: true });
  };

  const handleLogoutAll = async () => {
    await dispatch(logoutAllThunk());
    navigate("/login", { replace: true });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Tab Navigation Menu */}
      <nav
        className="flex flex-wrap items-center justify-between gap-2 bg-white p-2 rounded-2xl border border-slate-200/90 shadow-2xs"
        aria-label="Dashboard views"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab("pgAdmin")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === "pgAdmin"
                ? "bg-orange-600 text-white shadow-xs shadow-orange-600/20"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
            }`}
          >
            <Users size={15} />
            <span>PG Management (/api/pg)</span>
          </button>

          <button
            onClick={() => setActiveTab("profile")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === "profile"
                ? "bg-orange-600 text-white shadow-xs shadow-orange-600/20"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
            }`}
          >
            <User size={15} />
            <span>Profile & Account (/api/users & /api/tenants)</span>
          </button>

          <button
            onClick={() => setActiveTab("tokens")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === "tokens"
                ? "bg-slate-800 text-white"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
            }`}
          >
            <Key size={15} />
            <span>Tokens & Session</span>
          </button>
        </div>

        <button
          onClick={() => navigate("/properties")}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-orange-700 bg-orange-50 hover:bg-orange-100/80 border border-orange-200/80 transition cursor-pointer"
        >
          <Building2 size={15} />
          <span>Property Portfolio →</span>
        </button>
      </nav>

        {/* Tab Content Panels */}
        <main>
          {activeTab === "pgAdmin" && <PgAdminSection />}

          {activeTab === "profile" && <UserProfileSection />}

          {activeTab === "tokens" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Auth API Testing Matrix */}
              <section className="p-6 sm:p-8 bg-slate-900/70 border border-slate-800 rounded-3xl space-y-5 backdrop-blur-xl">
                <div>
                  <h3 className="text-base font-bold text-white">
                    Authentication Endpoints & Session Management
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Rotate access tokens, test logout, or revoke sessions.
                  </p>
                </div>

                {refreshStatus && (
                  <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-indigo-300 text-xs">
                    {refreshStatus}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* POST /api/auth/refresh */}
                  <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800/80 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-indigo-400">
                        <RefreshCw size={16} />
                        <h4 className="text-xs font-bold text-white">POST /api/auth/refresh</h4>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Rotate tokens & obtain new accessToken & refreshToken pair.
                      </p>
                    </div>
                    <button
                      onClick={handleRefreshToken}
                      disabled={isRefreshing}
                      className="w-full h-9 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <RefreshCw size={13} className={isRefreshing ? "animate-spin" : ""} />
                      {isRefreshing ? "Rotating..." : "Rotate & Refresh"}
                    </button>
                  </div>

                  {/* POST /api/auth/logout */}
                  <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800/80 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-amber-400">
                        <LogOut size={16} />
                        <h4 className="text-xs font-bold text-white">POST /api/auth/logout</h4>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Revoke current session and clear auth tokens.
                      </p>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="w-full h-9 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <LogOut size={13} /> Revoke Current Session
                    </button>
                  </div>

                  {/* POST /api/auth/logout-all */}
                  <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800/80 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-rose-400">
                        <ShieldAlert size={16} />
                        <h4 className="text-xs font-bold text-white">POST /api/auth/logout-all</h4>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Revoke all active sessions on all devices.
                      </p>
                    </div>
                    <button
                      onClick={handleLogoutAll}
                      className="w-full h-9 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <ShieldAlert size={13} /> Revoke All Sessions
                    </button>
                  </div>
                </div>
              </section>

              {/* Token Inspection Panel */}
              <section className="p-5 bg-slate-900/50 border border-slate-800/70 rounded-2xl space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                  <Key size={14} className="text-indigo-400" />
                  <span>Active Session Tokens (Attached as Bearer Header)</span>
                </div>

                <div className="space-y-2">
                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60 flex items-center justify-between text-xs font-mono">
                    <div className="truncate mr-3">
                      <span className="text-[10px] text-slate-500 uppercase block font-sans">
                        Access Token
                      </span>
                      <span className="text-slate-300 truncate block">
                        {accessToken ||
                          localStorage.getItem("residoz_access_token") ||
                          "No active token"}
                      </span>
                    </div>
                    <button
                      onClick={() =>
                        handleCopy(
                          accessToken ||
                            localStorage.getItem("residoz_access_token") ||
                            "token",
                          "access",
                        )
                      }
                      className="text-slate-400 hover:text-slate-200 flex items-center gap-1 text-[11px] font-sans cursor-pointer flex-shrink-0"
                    >
                      {copiedKey === "access" ? (
                        <CheckCircle size={13} className="text-emerald-400" />
                      ) : (
                        <Copy size={13} />
                      )}
                      <span>{copiedKey === "access" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60 flex items-center justify-between text-xs font-mono">
                    <div className="truncate mr-3">
                      <span className="text-[10px] text-slate-500 uppercase block font-sans">
                        Refresh Token
                      </span>
                      <span className="text-slate-300 truncate block">
                        {refreshToken ||
                          localStorage.getItem("residoz_refresh_token") ||
                          "No active token"}
                      </span>
                    </div>
                    <button
                      onClick={() =>
                        handleCopy(
                          refreshToken ||
                            localStorage.getItem("residoz_refresh_token") ||
                            "refresh",
                          "refresh",
                        )
                      }
                      className="text-slate-400 hover:text-slate-200 flex items-center gap-1 text-[11px] font-sans cursor-pointer flex-shrink-0"
                    >
                      {copiedKey === "refresh" ? (
                        <CheckCircle size={13} className="text-emerald-400" />
                      ) : (
                        <Copy size={13} />
                      )}
                      <span>{copiedKey === "refresh" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>
  );
}
