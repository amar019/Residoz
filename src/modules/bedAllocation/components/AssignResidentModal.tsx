import React, { useState, useEffect, useRef } from "react";
import {
  X,
  BedDouble,
  UserCheck,
  UserPlus,
  Search,
  Calendar,
  AlertCircle,
  Loader2,
  RotateCcw,
  Check,
  Phone,
  Sparkles,
  Copy,
  Info,
} from "lucide-react";
import type { Bed } from "../../../types/roomBed.types";
import type { PgResidentUser } from "../../../types/management.types";
import { createPgUserAPI } from "../../pgAdmin/pgAdminAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import { Modal } from "../../../components/common/Modal";

interface AssignResidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  // Selected Bed & Location details
  selectedBed: Bed | null;
  selectedBedDetails: {
    propertyName: string;
    buildingName: string;
    floorName: string;
    roomNumber: string;
    roomType: string;
  } | null;
  onChangeBed: () => void;
  // Resident state
  users: PgResidentUser[];
  filteredUsers: PgResidentUser[];
  selectedUserId: string;
  setSelectedUserId: (id: string) => void;
  selectedUser: PgResidentUser | null;
  userSearchQuery: string;
  setUserSearchQuery: (query: string) => void;
  showAllocatedUsers: boolean;
  setShowAllocatedUsers: (show: boolean) => void;
  allocatedUserIdSet: Set<string>;
  // Commercial terms state
  rentAmount: number | "";
  setRentAmount: (val: number | "") => void;
  depositAmount: number | "";
  setDepositAmount: (val: number | "") => void;
  maintenanceAmount: number | "";
  setMaintenanceAmount: (val: number | "") => void;
  dueDayOfMonth: number | "";
  setDueDayOfMonth: (day: number | "") => void;
  remarks: string;
  setRemarks: (val: string) => void;
  // Submit state
  onSubmit: (e: React.FormEvent) => void | Promise<void>;
  isSubmitting: boolean;
  formError: string | null;
  setFormError: (err: string | null) => void;
  // Inline resident onboarding callback
  onUserCreated?: (newUser: PgResidentUser) => void;
}

const getOrdinalSuffix = (day: number) => {
  if (day >= 11 && day <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
};

const toIsoDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDisplayDdMmYyyy = (isoDate: string): string => {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return "dd/mm/yyyy";
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
};

export const AssignResidentModal: React.FC<AssignResidentModalProps> = ({
  isOpen,
  onClose,
  selectedBed,
  selectedBedDetails,
  onChangeBed,
  filteredUsers,
  selectedUserId,
  setSelectedUserId,
  selectedUser,
  userSearchQuery,
  setUserSearchQuery,
  showAllocatedUsers,
  setShowAllocatedUsers,
  allocatedUserIdSet,
  rentAmount,
  setRentAmount,
  depositAmount,
  setDepositAmount,
  maintenanceAmount,
  setMaintenanceAmount,
  dueDayOfMonth,
  setDueDayOfMonth,
  remarks,
  setRemarks,
  onSubmit,
  isSubmitting,
  formError,
  setFormError,
  onUserCreated,
}) => {
  const [selectedDueDate, setSelectedDueDate] = useState<string>(() => toIsoDateString(new Date()));
  const dueDateInputRef = useRef<HTMLInputElement>(null);
  const [isChangingResident, setIsChangingResident] = useState(false);

  // Quick Onboard inline state
  const [isQuickOnboardOpen, setIsQuickOnboardOpen] = useState(false);
  const [quickFirstName, setQuickFirstName] = useState("");
  const [quickLastName, setQuickLastName] = useState("");
  const [quickMobile, setQuickMobile] = useState("");
  const [quickGender, setQuickGender] = useState<"MALE" | "FEMALE" | "OTHER">("MALE");
  const [isQuickSubmitting, setIsQuickSubmitting] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  // Auto-generated credentials display state
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    mobile: string;
    plainPassword: string;
    whatsAppShareLink?: string;
  } | null>(null);
  const [isCopiedQuickPass, setIsCopiedQuickPass] = useState(false);

  const handleCopyQuickPassword = async () => {
    if (!createdCredentials?.plainPassword) return;
    try {
      await navigator.clipboard.writeText(createdCredentials.plainPassword);
      setIsCopiedQuickPass(true);
      setTimeout(() => setIsCopiedQuickPass(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleQuickOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickError(null);

    const rawDigits = quickMobile.replace(/\D/g, "");
    if (!quickFirstName.trim()) {
      setQuickError("First name is required.");
      return;
    }
    if (rawDigits.length !== 10) {
      setQuickError("Mobile number must be exactly 10 digits.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(rawDigits)) {
      setQuickError("Mobile number must be a valid 10-digit number starting with 6, 7, 8, or 9.");
      return;
    }

    setIsQuickSubmitting(true);
    try {
      const payload = {
        mobile: `+91${rawDigits}`,
        firstName: quickFirstName.trim(),
        lastName: quickLastName.trim(),
        gender: quickGender,
        joiningDate: new Date().toISOString().split("T")[0],
      };

      const res = await createPgUserAPI(payload);
      if (res.success && res.data) {
        const u = res.data.user || (res.data as any);
        const p = res.data.profile;
        const newUser: PgResidentUser = {
          _id: u._id,
          mobile: u.mobile,
          role: u.role || "PG_USER",
          status: u.status || "ACTIVE",
          tenantId: u.tenantId,
          profile: p || {
            firstName: quickFirstName.trim(),
            lastName: quickLastName.trim(),
            gender: quickGender,
          },
          createdAt: u.createdAt || new Date().toISOString(),
          updatedAt: u.updatedAt || new Date().toISOString(),
        };

        onUserCreated?.(newUser);
        setSelectedUserId(newUser._id);
        setIsChangingResident(false);
        setIsQuickOnboardOpen(false);

        const plainPassword = res.data.credentials?.plainPassword || "";
        const whatsAppShareLink = res.data.credentials?.whatsAppShareLink || "";

        setCreatedCredentials({
          name: `${quickFirstName.trim()} ${quickLastName.trim()}`.trim(),
          mobile: u.mobile,
          plainPassword,
          whatsAppShareLink,
        });

        // Reset quick form fields
        setQuickFirstName("");
        setQuickLastName("");
        setQuickMobile("");
        setQuickError(null);
      } else {
        setQuickError(res.message || "Failed to onboard resident.");
      }
    } catch (err: any) {
      if (err.response?.data?.code === "RESIDENT_CURRENTLY_OCCUPIED") {
        setQuickError(
          err.response?.data?.message ||
          "Resident is currently occupying a bed in another PG. They must be vacated by their previous PG first."
        );
      } else {
        const msg = extractApiErrorMessage(err, "Failed to onboard resident.");
        setQuickError(msg);
      }
    } finally {
      setIsQuickSubmitting(false);
    }
  };

  const [localSubmitting, setLocalSubmitting] = useState(false);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isSubmitting && !localSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, localSubmitting, onClose]);

  // Reset modal transient states and default Rent Due Day to today when opened
  useEffect(() => {
    if (isOpen) {
      const today = new Date();
      setIsChangingResident(false);
      setSelectedDueDate(toIsoDateString(today));
      setDueDayOfMonth(today.getDate());
    } else {
      setLocalSubmitting(false);
    }
  }, [isOpen, setDueDayOfMonth]);

  if (!isOpen || !selectedBed) return null;

  // Validation flag for primary action
  const isFormValid =
    Boolean(selectedUserId) &&
    rentAmount !== "" &&
    Number(rentAmount) > 0 &&
    depositAmount !== "" &&
    Number(depositAmount) >= 0 &&
    (maintenanceAmount === "" || Number(maintenanceAmount) >= 0) &&
    dueDayOfMonth !== "" &&
    Number(dueDayOfMonth) >= 1 &&
    Number(dueDayOfMonth) <= 31;

  const isBusy = isSubmitting || localSubmitting;
  const hasDueDay =
    dueDayOfMonth !== "" &&
    Number(dueDayOfMonth) >= 1 &&
    Number(dueDayOfMonth) <= 31;

  const inputClass =
    "w-full h-10 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition";
  const numberInputClass = `${inputClass} pl-7 pr-3 font-semibold tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`;
  const compactInputClass =
    "w-full h-9 px-3 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition";

  const handleConfirmClick = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy || !isFormValid) return;
    setLocalSubmitting(true);
    try {
      await onSubmit(e);
    } finally {
      setLocalSubmitting(false);
    }
  };

  const modalFooter = (
    <div className="w-full flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={onClose}
        disabled={isBusy}
        className="h-10 px-4 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#FAF8F4] text-slate-700 text-xs font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Cancel
      </button>

      <button
        type="button"
        onClick={handleConfirmClick}
        disabled={isBusy || !isFormValid}
        className={`h-10 px-5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
          isFormValid && !isBusy
            ? "bg-[#28513D] hover:bg-[#19382A] text-white shadow-xs cursor-pointer"
            : "bg-slate-200 text-slate-400 cursor-not-allowed"
        }`}
      >
        {isBusy ? (
          <>
            <Loader2 size={14} className="animate-spin" />
            <span>Assigning Bed...</span>
          </>
        ) : (
          <>
            <UserCheck size={14} />
            <span>Assign Bed</span>
          </>
        )}
      </button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Assign Resident"
      subtitle="Allocate bed and set agreed rent & deposit amounts. No payment is collected here."
      icon={UserCheck}
      maxWidth="max-w-2xl"
      preventClose={isBusy}
      footer={modalFooter}
    >
      <div className="p-5 sm:p-6 space-y-5">
        {/* Error Banner */}
        {formError && (
          <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-2 animate-in fade-in duration-150">
            <div className="flex items-center gap-2 font-medium">
              <AlertCircle size={15} className="text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
            <button
              type="button"
              onClick={() => setFormError(null)}
              className="p-1 text-rose-600 hover:text-rose-800 cursor-pointer"
              aria-label="Dismiss error"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Selected Bed Strip */}
        <div className="px-3.5 py-3 rounded-xl bg-[#FAF8F4] border border-[#E5E0D5] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#28513D] text-white flex items-center justify-center shrink-0">
              <BedDouble size={17} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-[#17251D] text-sm leading-tight">
                  {selectedBed.bedNumber}
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-xs font-semibold text-slate-700">
                  Room {selectedBedDetails?.roomNumber || ""}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white text-[#28513D] border border-[#E2DDD0]">
                  {selectedBedDetails?.roomType || "Standard"}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {[
                  selectedBedDetails?.floorName,
                  selectedBedDetails?.buildingName,
                  selectedBedDetails?.propertyName,
                ]
                  .filter(Boolean)
                  .join(" › ")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onChangeBed}
            disabled={isBusy}
            className="h-8 px-3 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-[#28513D] text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Return to room layout to choose another bed"
          >
            <RotateCcw size={12} />
            <span>Change Bed</span>
          </button>
        </div>

        {/* Section 1: Resident */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="text-[11px] font-bold text-[#17251D] uppercase tracking-wider flex items-center gap-1">
              <span>Resident</span>
              <span className="text-rose-500">*</span>
            </label>

            <div className="flex items-center gap-3">
              <label className="text-[11px] text-slate-500 flex items-center gap-1.5 cursor-pointer select-none hover:text-slate-800 transition">
                <input
                  type="checkbox"
                  checked={showAllocatedUsers}
                  onChange={(e) => setShowAllocatedUsers(e.target.checked)}
                  className="rounded border-[#C5CCC3] text-[#28513D] focus:ring-[#28513D] cursor-pointer"
                />
                <span>Show assigned</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setIsQuickOnboardOpen(!isQuickOnboardOpen);
                  setQuickError(null);
                }}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer border ${
                  isQuickOnboardOpen
                    ? "bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200"
                    : "bg-[#FAF8F4] border-[#D9DED7] text-[#28513D] hover:bg-[#EAF4EF] hover:border-[#B8D8C6]"
                }`}
              >
                {isQuickOnboardOpen ? <X size={12} /> : <UserPlus size={12} />}
                <span>{isQuickOnboardOpen ? "Close" : "Quick Onboard"}</span>
              </button>
            </div>
          </div>

          {/* Inline Quick Onboard Form */}
          {isQuickOnboardOpen && (
            <form
              onSubmit={handleQuickOnboardSubmit}
              className="p-4 rounded-xl bg-[#FAF8F4] border border-[#D9DED7] space-y-3 animate-in fade-in duration-150"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-[#17251D] flex items-center gap-1.5">
                  <UserPlus size={14} className="text-[#28513D]" />
                  <span>Quick Onboard Walk-in Resident</span>
                </span>
                <span className="text-[10px] text-[#28513D] bg-white px-2 py-0.5 rounded-full border border-[#E2DDD0] font-semibold">
                  Auto-generates credentials
                </span>
              </div>

              {quickError && (
                <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center gap-1.5 font-medium">
                  <AlertCircle size={13} className="shrink-0" />
                  <span>{quickError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">
                    First Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Rahul"
                    value={quickFirstName}
                    onChange={(e) => setQuickFirstName(e.target.value)}
                    required
                    className={compactInputClass}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">Last Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Sharma"
                    value={quickLastName}
                    onChange={(e) => setQuickLastName(e.target.value)}
                    className={compactInputClass}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">
                    10-digit Mobile <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    placeholder="9876543210"
                    value={quickMobile}
                    onChange={(e) => setQuickMobile(e.target.value.replace(/\D/g, ""))}
                    required
                    className={`${compactInputClass} font-mono`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">Gender</label>
                  <select
                    value={quickGender}
                    onChange={(e) => setQuickGender(e.target.value as any)}
                    className={compactInputClass}
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <Sparkles size={12} className="text-[#28513D] shrink-0" />
                <span>A secure password &amp; WhatsApp invite link will be created automatically.</span>
              </p>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsQuickOnboardOpen(false)}
                  className="h-9 px-4 rounded-xl bg-white border border-[#D9DED7] hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isQuickSubmitting}
                  className="h-9 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isQuickSubmitting ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Onboarding...</span>
                    </>
                  ) : (
                    <>
                      <Check size={12} strokeWidth={3} />
                      <span>Save &amp; Select Resident</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Selected Resident Card */}
          {selectedUser && !isChangingResident ? (
            <div className="space-y-2.5">
              <div className="px-3.5 py-3 rounded-xl bg-[#EAF4EF]/55 border border-[#B8D8C6] flex items-center justify-between gap-3 animate-in fade-in duration-150">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#28513D] text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {selectedUser.profile?.firstName?.[0] ||
                      formatPhoneDisplay(selectedUser.mobile)[0] ||
                      "U"}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-[#17251D] text-xs">
                        {selectedUser.profile?.firstName
                          ? `${selectedUser.profile.firstName} ${selectedUser.profile.lastName || ""}`.trim()
                          : "Resident Profile"}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-white text-[#28513D] border border-[#D9DED7]">
                        {selectedUser.status}
                      </span>
                      {(selectedUser.propertyCode || selectedUser.profile?.propertyCode) && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-white text-slate-600 border border-[#D9DED7]">
                          {selectedUser.propertyCode || selectedUser.profile?.propertyCode}
                        </span>
                      )}
                      {allocatedUserIdSet.has(String(selectedUser._id)) && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                          Assigned elsewhere
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 font-mono mt-0.5">
                      <Phone size={11} className="text-slate-400" />
                      <span>{formatPhoneDisplay(selectedUser.mobile)}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsChangingResident(true)}
                  className="h-8 px-3 rounded-lg text-[11px] font-semibold text-[#28513D] bg-white hover:bg-[#FAF8F4] border border-[#B8D8C6] transition cursor-pointer shrink-0"
                >
                  Change
                </button>
              </div>

              {/* Newly Created Resident Credentials & WhatsApp Share Banner */}
              {createdCredentials && (
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-2 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-emerald-900 font-semibold">
                      <Sparkles size={13} className="text-emerald-700 shrink-0" />
                      <span>Auto-Generated Credentials Ready</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyQuickPassword}
                      className="h-7 px-2.5 rounded-lg text-[10px] font-semibold bg-white text-[#28513D] border border-emerald-200 hover:bg-emerald-50 flex items-center gap-1 transition cursor-pointer"
                    >
                      {isCopiedQuickPass ? <Check size={10} strokeWidth={3} /> : <Copy size={10} />}
                      <span>{isCopiedQuickPass ? "Copied" : "Copy Password"}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[11px] bg-white px-3 py-1.5 rounded-lg border border-emerald-100">
                    <span className="text-slate-500">Password</span>
                    <span className="font-mono font-bold text-[#17251D] tracking-wide select-all">
                      {createdCredentials.plainPassword}
                    </span>
                  </div>

                  {createdCredentials.whatsAppShareLink && (
                    <a
                      href={createdCredentials.whatsAppShareLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-9 rounded-lg bg-[#25D366] hover:bg-[#20ba59] text-white font-semibold text-[11px] flex items-center justify-center gap-1.5 transition select-none"
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.711 1.457h.004c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                      </svg>
                      <span>Share Credentials on WhatsApp</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Searchable Resident Selector */
            <div className="space-y-2">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Search residents by name or mobile..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  autoFocus={isChangingResident}
                  className={`${inputClass} pl-9 pr-8`}
                />
                {userSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setUserSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="border border-[#E2DDD0] rounded-xl bg-white overflow-hidden">
                <div className="max-h-40 overflow-y-auto divide-y divide-[#EFECE4] custom-scrollbar">
                  {filteredUsers.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400">
                      No eligible residents found matching &quot;{userSearchQuery}&quot;
                    </div>
                  ) : (
                    filteredUsers.map((u) => {
                      const fullName = u.profile?.firstName
                        ? `${u.profile.firstName} ${u.profile.lastName || ""}`.trim()
                        : "Resident Profile";
                      const isSelected = u._id === selectedUserId;
                      const isAlloc = allocatedUserIdSet.has(String(u._id));
                      const bedNum = u.currentAllocation?.bed?.bedNumber;
                      const roomNum = u.currentAllocation?.room?.roomNumber;

                      return (
                        <button
                          key={u._id}
                          type="button"
                          onClick={() => {
                            setSelectedUserId(u._id);
                            setIsChangingResident(false);
                          }}
                          className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                            isSelected
                              ? "bg-[#EAF4EF] text-[#28513D]"
                              : "hover:bg-[#FAF8F4] text-slate-700"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${
                                isSelected
                                  ? "bg-[#28513D] text-white"
                                  : "bg-[#F2EFE7] text-[#28513D]"
                              }`}
                            >
                              {u.profile?.firstName?.[0] || formatPhoneDisplay(u.mobile)[0] || "U"}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 truncate text-xs">
                                <span className="font-semibold truncate">{fullName}</span>
                                {(u.propertyCode || u.profile?.propertyCode) && (
                                  <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-[#FAF8F4] text-slate-600 border border-[#E2DDD0] shrink-0">
                                    {u.propertyCode || u.profile?.propertyCode}
                                  </span>
                                )}
                                {isAlloc && (
                                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                                    {bedNum ? `Assigned: ${bedNum} (Rm ${roomNum || ""})` : "Assigned"}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-500 font-mono block">
                                {formatPhoneDisplay(u.mobile)}
                              </span>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {isSelected ? (
                              <div className="w-5 h-5 rounded-full bg-[#28513D] text-white flex items-center justify-center">
                                <Check size={11} strokeWidth={3} />
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400 font-medium">
                                Select
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {isChangingResident && selectedUser && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setIsChangingResident(false)}
                    className="text-[11px] text-slate-500 hover:text-[#17251D] font-medium cursor-pointer"
                  >
                    Keep current:{" "}
                    <b>{selectedUser.profile?.firstName || formatPhoneDisplay(selectedUser.mobile)}</b>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Section 2: Agreed Rent & Deposit Plan */}
        <div className="space-y-4 pt-5 border-t border-[#EAE5D9]">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-[11px] font-bold text-[#17251D] uppercase tracking-wider">
                Agreed Rent &amp; Deposit Plan
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F5F1E8] text-[#28513D] border border-[#E2DDD0]">
                No money collected now
              </span>
            </div>

            <div className="px-3 py-2 rounded-xl bg-[#FAF8F4] border border-[#E5E0D5] text-slate-600 text-[11px] flex items-start gap-2">
              <Info size={14} className="text-[#28513D] shrink-0 mt-0.5" />
              <span className="leading-snug">
                <b className="text-[#17251D]">Setup only —</b> You are setting the resident&apos;s agreed rent and deposit. No rent payment is recorded until you mark it paid in <b className="text-[#17251D]">Rent &amp; Collections</b>.
              </span>
            </div>
          </div>

          {/* Row 1: Balanced 3-Column Money Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Monthly Rent */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#17251D] block">
                Monthly Rent (₹ / month) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-xs">
                  ₹
                </span>
                <input
                  type="number"
                  min={1}
                  placeholder="e.g. 8500"
                  value={rentAmount}
                  onChange={(e) =>
                    setRentAmount(e.target.value === "" ? "" : Number(e.target.value))
                  }
                  required
                  className={numberInputClass}
                />
              </div>
            </div>

            {/* Security Deposit */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#17251D] block">
                Security Deposit (₹) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-xs">
                  ₹
                </span>
                <input
                  type="number"
                  min={0}
                  placeholder="e.g. 10000"
                  value={depositAmount}
                  onChange={(e) =>
                    setDepositAmount(e.target.value === "" ? "" : Number(e.target.value))
                  }
                  required
                  className={numberInputClass}
                />
              </div>
            </div>

            {/* Monthly Maintenance */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <label className="text-xs font-semibold text-[#17251D]">
                  Monthly Maintenance (₹)
                </label>
                <span className="text-[10px] text-slate-400">Optional</span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-xs">
                  ₹
                </span>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={maintenanceAmount}
                  onChange={(e) =>
                    setMaintenanceAmount(e.target.value === "" ? "" : Number(e.target.value))
                  }
                  className={numberInputClass}
                />
              </div>
            </div>
          </div>

          {/* Row 2: Rent Due Day (dd/mm/yyyy Calendar Date Picker) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="rent-due-date-picker"
                  className="text-xs font-semibold text-[#17251D]"
                >
                  Rent Due Day <span className="text-rose-500">*</span>
                </label>

                {hasDueDay ? (
                  <span className="text-[10.5px] font-semibold text-[#28513D] bg-[#EAF4EF] border border-[#B8D8C6] px-2 py-0.5 rounded-full">
                    {getOrdinalSuffix(Number(dueDayOfMonth))} of month
                  </span>
                ) : (
                  <span className="text-[10.5px] font-medium text-rose-600">
                    Required
                  </span>
                )}
              </div>

              <div
                onClick={() => {
                  const el = dueDateInputRef.current;
                  if (!el) return;
                  if (typeof el.showPicker === "function") {
                    try {
                      el.showPicker();
                    } catch {
                      el.focus();
                    }
                  } else {
                    el.focus();
                  }
                }}
                className="relative flex items-center justify-between w-full h-10 px-3.5 rounded-xl border border-[#D9DED7] bg-white hover:border-[#28513D]/60 focus-within:ring-2 focus-within:ring-[#28513D]/15 focus-within:border-[#28513D] transition cursor-pointer"
              >
                <span className="text-xs font-semibold text-[#17251D] tabular-nums tracking-wide">
                  {formatDisplayDdMmYyyy(selectedDueDate)}
                </span>
                <Calendar size={15} className="text-[#28513D] shrink-0" />
                <input
                  ref={dueDateInputRef}
                  id="rent-due-date-picker"
                  type="date"
                  value={selectedDueDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedDueDate(val);
                    if (val) {
                      const dayNum = Number(val.split("-")[2]);
                      if (!Number.isNaN(dayNum) && dayNum >= 1 && dayNum <= 31) {
                        setDueDayOfMonth(dayNum);
                      }
                    } else {
                      setDueDayOfMonth("");
                    }
                  }}
                  required
                  aria-label="Rent Due Day"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>

              {hasDueDay && (
                <p className="text-[10.5px] text-slate-500">
                  Recurs on the {getOrdinalSuffix(Number(dueDayOfMonth))} of every month.
                </p>
              )}
            </div>

            {/* Remarks / Notes */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#17251D]">Remarks / Notes</label>
                <span className="text-[10px] text-slate-400">Optional</span>
              </div>
              <input
                type="text"
                placeholder="e.g. Keys handed over, corner bed requested"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className={`${inputClass} px-3.5`}
              />
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
