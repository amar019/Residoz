import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, ArrowRight, KeyRound, CheckCircle } from "lucide-react";

export const QuickCodeLookupCta: React.FC = () => {
  const [code, setCode] = useState("");
  const navigate = useNavigate();

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim()) {
      navigate(`/lookup?code=${encodeURIComponent(code.trim().toUpperCase())}`);
    }
  };

  return (
    <section className="py-12 bg-[#F5F1E8] border-y border-[#D9DED7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#19382A] text-white rounded-3xl p-8 sm:p-12 shadow-xl relative overflow-hidden flex flex-col lg:flex-row items-center justify-between gap-8">
          {/* Decorative glow */}
          <div className="absolute -top-16 -right-16 w-64 h-64 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />

          {/* Left copy */}
          <div className="space-y-3 max-w-xl text-center lg:text-left z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <KeyRound className="w-3.5 h-3.5" />
              <span>Resident Onboarding Verification</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight font-display text-white">
              Joining a PG? Verify Your Property Code
            </h2>
            <p className="text-sm text-gray-300 leading-relaxed">
              If your PG manager provided an invitation code (e.g. <span className="text-emerald-400 font-mono font-bold">GREE7F2</span>), verify safe property details and tenant organization before completing your registration.
            </p>
          </div>

          {/* Right form widget */}
          <div className="w-full lg:w-auto z-10">
            <form
              onSubmit={handleLookup}
              className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/20 flex flex-col sm:flex-row items-center gap-2 max-w-md mx-auto"
            >
              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Enter Code (e.g. GREE7F2)"
                  maxLength={16}
                  className="w-full px-4 py-3 bg-white text-gray-900 rounded-xl text-sm font-bold uppercase tracking-wider placeholder-gray-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-400"
                />
              </div>
              <button
                type="submit"
                disabled={!code.trim()}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-gray-950 text-sm font-black transition-all flex items-center justify-center gap-2 active:scale-95"
              >
                <span>Verify</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
            <div className="mt-3 flex items-center justify-center lg:justify-start gap-4 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                Active property check
              </span>
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Zero auth required
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

