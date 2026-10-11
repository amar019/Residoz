import { useNavigate } from "react-router-dom";
import { Building2, LogOut, ShieldAlert } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import { logoutThunk } from "../../auth/authThunks";
import SuperAdminSection from "../components/SuperAdminSection";

export default function SuperAdminPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { user, profile } = useAppSelector((state) => state.auth);

  const handleLogout = async () => {
    await dispatch(logoutThunk());
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Dedicated Platform Owner Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 bg-slate-900/80 border border-slate-800 rounded-3xl backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/25">
              <ShieldAlert size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-white leading-tight">
                  Residoz Platform Console
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  SUPER_ADMIN
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {profile?.firstName ? `Platform Owner: ${profile.firstName} ${profile.lastName || ""}` : "System Administration"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate("/dashboard")}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
              title="Go to PG Management View"
            >
              <Building2 size={14} /> PG View
            </button>
            <button
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl bg-rose-950/40 hover:bg-rose-900/50 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <LogOut size={14} /> Sign out
            </button>
          </div>
        </header>

        {/* Super Admin Management Console */}
        <main>
          <SuperAdminSection />
        </main>
      </div>
    </div>
  );
}
