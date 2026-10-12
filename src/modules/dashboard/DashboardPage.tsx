import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Users,
  Building2,
} from "lucide-react";

import UserProfileSection from "../profile/components/UserProfileSection";
import PgAdminSection from "../pgAdmin/components/PgAdminSection";

type DashboardTab = "pgAdmin" | "profile";

export default function DashboardPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<DashboardTab>("pgAdmin");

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
            <span>PG Management</span>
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
            <span>Profile & Account</span>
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
      </main>
    </div>
  );
}
