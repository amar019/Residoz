import React from "react";
import { ShieldAlert, Phone, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const SuspensionNoticeScreen: React.FC = () => {
  const navigate = useNavigate();

  const handleBackToLogin = () => {
    localStorage.removeItem("residoz_access_token");
    localStorage.removeItem("residoz_refresh_token");
    localStorage.removeItem("residoz_user");
    localStorage.removeItem("residoz_profile");
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-xl border border-rose-200 max-w-md w-full p-8 text-center space-y-6">
        {/* Amber/Rose Icon */}
        <div className="w-20 h-20 rounded-3xl bg-rose-50 border-2 border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
          <ShieldAlert size={44} />
        </div>

        {/* Heading */}
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-slate-900">
            Account Access Restricted
          </h1>
          <p className="text-xs font-semibold text-rose-600 uppercase tracking-widest">
            Status: Suspended (Code: ACCOUNT_SUSPENDED)
          </p>
        </div>

        {/* Message */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed text-left space-y-2">
          <p>
            Your resident account has been temporarily restricted by PG management.
          </p>
          <p className="text-slate-500">
            Please contact your PG office or property caretaker to resolve any pending rent dues, deposit settlements, or compliance issues.
          </p>
        </div>

        {/* Contact Advisory Box */}
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3 text-left">
          <Phone size={18} className="text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong className="block text-amber-950 font-bold">Need assistance?</strong>
            <span>
              Reach out directly to your PG manager's registered mobile number or visit the front office desk.
            </span>
          </div>
        </div>

        {/* Action Button */}
        <div>
          <button
            onClick={handleBackToLogin}
            className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all"
          >
            <LogOut size={15} />
            <span>Return to Login</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SuspensionNoticeScreen;
