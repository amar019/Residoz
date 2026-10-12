import React, { useState } from "react";
import {
  X,
  User,
  Phone,
  Lock,
  Building2,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import type { ResidentRegisterDTO } from "../../../types/resident.types";
import { registerResidentAPI } from "../residentAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showSuccessAlert } from "../../../lib/sweetalert";

interface ResidentRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (registeredMobile: string) => void;
}

export const ResidentRegisterModal: React.FC<ResidentRegisterModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [tenantCode, setTenantCode] = useState<string>("");
  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName] = useState<string>("");
  const [mobile, setMobile] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanCode = tenantCode.trim().toUpperCase();
    const cleanMobile = mobile.trim().replace(/\D/g, "");

    if (!cleanCode) {
      setErrorMessage("Please enter your PG's Tenant Code provided by your manager.");
      return;
    }
    if (!firstName.trim()) {
      setErrorMessage("First name is required.");
      return;
    }
    if (!lastName.trim()) {
      setErrorMessage("Last name is required.");
      return;
    }
    if (cleanMobile.length < 10) {
      setErrorMessage("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }

    const payload: ResidentRegisterDTO = {
      tenantCode: cleanCode,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      mobile: cleanMobile,
      password,
    };

    setIsSubmitting(true);
    try {
      const res = await registerResidentAPI(payload);
      if (res.success) {
        const tenantName = res.data?.tenant?.name || cleanCode;
        showSuccessAlert(
          "Registration Successful!",
          `<div class="text-left space-y-2 mt-2">
            <p class="text-slate-800">Welcome, <strong>${firstName} ${lastName}</strong>!</p>
            <p class="text-slate-600 text-xs">Your resident account has been linked to <strong>${tenantName}</strong>.</p>
            <p class="text-xs text-emerald-700 font-semibold mt-2">You can now sign in using your mobile number and password.</p>
          </div>`
        );
        onSuccess(cleanMobile);
        onClose();
      } else {
        setErrorMessage(res.message || "Resident registration failed.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to register resident account");
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-xs">
              <User size={22} />
            </div>
            <div>
              <h2 className="text-base font-bold">New Resident Registration</h2>
              <p className="text-xs text-orange-100">
                Create your resident profile to access the portal
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl hover:bg-white/20 text-white/90 hover:text-white transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Tenant Context Note */}
          <div className="p-3 bg-orange-50/80 border border-orange-200/90 rounded-2xl flex items-start gap-2.5 text-xs text-slate-800">
            <ShieldCheck size={16} className="text-orange-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-slate-900">Tenant Code Attachment</p>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Enter the unique code provided by your PG manager (e.g., PG-DELHI-01) to link your account to your accommodation.
              </p>
            </div>
          </div>

          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle size={16} className="text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Tenant Code */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Tenant Code *
            </label>
            <div className="relative">
              <Building2 className="absolute left-3.5 top-3 text-slate-400" size={15} />
              <input
                type="text"
                value={tenantCode}
                onChange={(e) => setTenantCode(e.target.value.toUpperCase())}
                required
                placeholder="e.g. PG-RESIDOZ-01"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 uppercase"
              />
            </div>
          </div>

          {/* First Name & Last Name */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                First Name *
              </label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                placeholder="e.g. John"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Last Name *
              </label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                placeholder="e.g. Doe"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>
          </div>

          {/* Mobile Number */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Mobile Number (Login ID) *
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-3 text-slate-400" size={15} />
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                required
                placeholder="10-digit mobile number"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Set Password *
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 text-slate-400" size={15} />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="At least 6 characters"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {/* Submit Actions */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-md shadow-orange-600/20 transition cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Registering Account...</span>
                </>
              ) : (
                <>
                  <span>Create Resident Account</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
