import React from "react";
import { Link } from "react-router-dom";
import {
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import logoImg from "../../../../assets/Logo.jpeg";
import { useProcessedLogo } from "../../../../utils/useProcessedLogo";

export const PublicFooter: React.FC = () => {
  const processedLogo = useProcessedLogo(logoImg);

  return (
    <footer className="bg-[#19382A] text-white border-t border-[#19382A] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center">
                <img
                  src={processedLogo}
                  alt="Residoz Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-black tracking-tight text-white font-display">
                  Residoz
                </span>
                <span className="text-[11px] text-gray-300">
                  Premium Stays & Property Operations
                </span>
              </div>
            </Link>

            <p className="text-sm text-gray-300 leading-relaxed max-w-sm">
              Discover verified paying guest (PG) accommodations, co-living hostels,
              and managed resident spaces with direct pricing, real availability,
              and zero middlemen.
            </p>

            <div className="flex items-center gap-3 text-xs text-emerald-200">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>100% Verified Properties & Direct PG Host Connect</span>
            </div>
          </div>

          {/* Explore Links */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold tracking-wider text-emerald-400 uppercase">
              Explore PGs
            </h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li>
                <Link
                  to="/explore"
                  className="hover:text-white transition-colors"
                >
                  All PG Listings
                </Link>
              </li>
              <li>
                <Link
                  to="/explore?pgType=BOYS"
                  className="hover:text-white transition-colors"
                >
                  Boys PG Accommodations
                </Link>
              </li>
              <li>
                <Link
                  to="/explore?pgType=GIRLS"
                  className="hover:text-white transition-colors"
                >
                  Girls PG Accommodations
                </Link>
              </li>
              <li>
                <Link
                  to="/explore?pgType=CO_LIVING"
                  className="hover:text-white transition-colors"
                >
                  Co-Living Spaces
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Tools */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold tracking-wider text-emerald-400 uppercase">
              Resident Tools
            </h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li>
                <Link
                  to="/manage-your-pg"
                  className="hover:text-white transition-colors"
                >
                  Manage Your PG
                </Link>
              </li>
              <li>
                <Link
                  to="/list-your-pg"
                  className="hover:text-white transition-colors text-emerald-300 font-semibold flex items-center gap-1.5"
                >
                  <span>List Your PG for Free</span>
                  <span className="text-[10px] bg-emerald-800 text-white px-1.5 py-0.2 rounded">FREE</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/lookup"
                  className="hover:text-white transition-colors"
                >
                  Verify Property Code
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="hover:text-white transition-colors"
                >
                  PG Manager / Staff Login
                </Link>
              </li>
              <li>
                <Link
                  to="/explore"
                  className="hover:text-white transition-colors"
                >
                  Search by Budget
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Support */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold tracking-wider text-emerald-400 uppercase">
              Support & Helpdesk
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-300">
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate">support@residoz.com</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>+91 98765 43210</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Pune, Maharashtra, India</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 mt-10 border-t border-[#19382A] flex flex-col sm:flex-row items-center justify-between text-xs text-gray-400 gap-4">
          <p>© {new Date().getFullYear()} Residoz. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link to="/explore" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <span>•</span>
            <Link to="/explore" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
            <span>•</span>
            <Link to="/login" className="hover:text-white transition-colors">
              Partner Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
