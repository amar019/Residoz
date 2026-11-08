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
  Calendar,
  Sparkles,
} from "lucide-react";
import type { ResidentRegisterDTO } from "../../../types/resident.types";
import { registerResidentAPI } from "../residentAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showSuccessAlert } from "../../../lib/sweetalert";
import Swal from "sweetalert2";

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
  // Preferred flow: propertyCode. Legacy fallback: tenantCode. Exactly one must be sent.
  const [codeType, setCodeType] = useState<"propertyCode" | "tenantCode">("propertyCode");
  const [codeValue, setCodeValue] = useState<string>("");
  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName] = useState<string>("");
  const [mobile, setMobile] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [joiningDate, setJoiningDate] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanCode = codeValue.trim().toUpperCase();
    const rawMobile = mobile.trim().replace(/\D/g, "");
    const cleanMobile = rawMobile.length === 10 ? `+91${rawMobile}` : rawMobile.startsWith("91") && rawMobile.length === 12 ? `+${rawMobile}` : `+91${rawMobile}`;

    if (!cleanCode) {
      setErrorMessage(
        codeType === "propertyCode"
          ? "Please enter your Property Code (e.g. GREE7F2) provided by your PG manager."
          : "Please enter your PG's Tenant Code (e.g. PG001)."
      );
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
    if (rawMobile.length < 10) {
      setErrorMessage("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }

    // Exactly one of propertyCode or tenantCode must be provided
    const payload: ResidentRegisterDTO = {
      ...(codeType === "propertyCode"
        ? { propertyCode: cleanCode }
        : { tenantCode: cleanCode }),
      mobile: cleanMobile,
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      ...(joiningDate ? { joiningDate } : {}),
    };

    setIsSubmitting(true);
    try {
      const res = await registerResidentAPI(payload);
      if (res.success) {
        const propertyCode = res.data?.property?.code;
        const tenantName = res.data?.tenant?.name || cleanCode;
        const registeredDate = res.data?.profile?.joiningDate
          ? new Date(res.data.profile.joiningDate).toLocaleDateString("en-IN")
          : joiningDate || "Today";

        showSuccessAlert(
          "Registration Successful!",
          `<div class="text-left space-y-2 mt-2">
            <p class="text-slate-800">Welcome, <strong>${firstName} ${lastName}</strong>!</p>
            ${
              propertyCode
                ? `<p class="text-slate-600 text-xs">Directly enrolled to Property Code: <strong class="text-[#28513D] font-mono">${propertyCode}</strong></p>`
                : `<p class="text-slate-600 text-xs">Linked to organization: <strong>${tenantName}</strong></p>`
            }
            <p class="text-slate-600 text-xs">Joining Date: <strong>${registeredDate}</strong></p>
            <p class="text-xs text-emerald-700 font-semibold mt-2">You can now sign in using your mobile number and password.</p>
          </div>`
        );
        onSuccess(cleanMobile);
        onClose();
      } else {
        setErrorMessage(res.message || "Resident registration failed.");
      }
    } catch (err: any) {
      const errorCode = err?.response?.data?.error?.code || err?.response?.data?.code;
      if (errorCode === "RESIDENT_CURRENTLY_OCCUPIED") {
        Swal.fire({
          icon: "warning",
          title: "Previous Stay Still Active",
          text: "Our records show you are currently assigned to an active bed at your previous PG. Please contact your previous PG admin to complete checkout and release your bed before registering for a new property.",
          confirmButtonText: "I Understand",
          confirmButtonColor: "#28513D",
          customClass: {
            popup: "rounded-3xl border border-[#D9DED7] p-6 bg-white font-sans",
            title: "text-lg font-bold text-slate-900",
            htmlContainer: "text-xs text-slate-600",
            confirmButton: "px-5 py-2.5 rounded-xl font-bold text-xs shadow-md shadow-[#28513D]/20",
          },
        });
        setErrorMessage("Previous stay still active at another PG.");
        return;
      }
      const msg = extractApiErrorMessage(err, "Failed to register resident account");
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-[#D9DED7] max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 bg-[#28513D] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center text-white shadow-xs">
              <User size={22} />
            </div>
            <div>
              <h2 className="text-base font-bold">New Resident Registration</h2>
              <p className="text-xs text-[#F0D8C0]">
                Create your resident profile to access the portal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl hover:bg-white/20 text-white/90 hover:text-white transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto custom-scrollbar">
          {/* Mode Selector: Property Code (Preferred) vs Tenant Code (Fallback) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Enrollment Code Type
              </label>
              <span className="text-[10px] font-bold text-[#28513D] bg-[#EAF4EF] px-2 py-0.5 rounded-full flex items-center gap-1">
                <Sparkles size={10} />
                <span>Preferred: Property Code</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F5F1E8] rounded-xl border border-[#D9DED7]">
              <button
                type="button"
                onClick={() => {
                  setCodeType("propertyCode");
                  setCodeValue("");
                }}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  codeType === "propertyCode"
                    ? "bg-[#28513D] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Property Code
              </button>
              <button
                type="button"
                onClick={() => {
                  setCodeType("tenantCode");
                  setCodeValue("");
                }}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  codeType === "tenantCode"
                    ? "bg-[#28513D] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Tenant Code (Legacy)
              </button>
            </div>
          </div>

          {/* Context Note */}
          <div className="p-3 bg-[#F5F1E8] border border-[#D9DED7] rounded-2xl flex items-start gap-2.5 text-xs text-[#17251D]">
            <ShieldCheck size={16} className="text-[#28513D] shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-[#17251D]">
                {codeType === "propertyCode" ? "Exact Property Association" : "Organization Association"}
              </p>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                {codeType === "propertyCode"
                  ? "Enter the unique Property Code (e.g. GREE7F2) provided by your PG. Residoz will automatically link your account to your exact building."
                  : "Enter your PG organization's Tenant Code (e.g. PG001). Specific property assignment will be handled at bed allocation."}
              </p>
            </div>
          </div>

          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle size={16} className="text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Code Input */}
          <div>
            <label className="block text-xs font-bold text-[#17251D] uppercase tracking-wider mb-1">
              {codeType === "propertyCode" ? "Property Code" : "Tenant Code"} *
            </label>
            <div className="relative">
              <Building2 className="absolute left-3.5 top-3 text-slate-400" size={15} />
              <input
                type="text"
                value={codeValue}
                onChange={(e) => setCodeValue(e.target.value.toUpperCase())}
                required
                placeholder={codeType === "propertyCode" ? "e.g. GREE7F2" : "e.g. PG001"}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs font-mono font-bold text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] uppercase"
              />
            </div>
          </div>

          {/* First Name & Last Name */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#17251D] uppercase tracking-wider mb-1">
                First Name *
              </label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                placeholder="e.g. Rahul"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs font-semibold text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17251D] uppercase tracking-wider mb-1">
                Last Name *
              </label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                placeholder="e.g. Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs font-semibold text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D]"
              />
            </div>
          </div>

          {/* Mobile Number */}
          <div>
            <label className="block text-xs font-bold text-[#17251D] uppercase tracking-wider mb-1">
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
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs font-semibold text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D]"
              />
            </div>
          </div>

          {/* Joining Date (Optional) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-[#17251D] uppercase tracking-wider">
                Joining Date
              </label>
              <span className="text-[10px] text-slate-400">Optional (Defaults to today)</span>
            </div>
            <div className="relative">
              <Calendar className="absolute left-3.5 top-3 text-slate-400" size={15} />
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D]"
              />
            </div>
          </div>

          {/* Set Password */}
          <div>
            <label className="block text-xs font-bold text-[#17251D] uppercase tracking-wider mb-1">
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
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#D9DED7] text-xs font-semibold text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D]"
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

          {/* Submit Action */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 bg-[#28513D] hover:bg-[#19382A] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-md shadow-[#28513D]/20 transition cursor-pointer disabled:opacity-50"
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
