import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Info,
  Loader2,
  Lock,
  ShieldCheck,
  Trash2,
  User,
} from "lucide-react";
import { SeoHead } from "../../../components/common/SeoHead";
import { useSubmitAccountDeletionRequestMutation } from "../api/publicPgApi";
import type {
  CreateAccountDeletionRequestResponseData,
  DeletionRequestRole,
  DeletionScope,
} from "../../../types/accountDeletion.types";

interface FormErrors {
  fullName?: string;
  mobile?: string;
  propertyOrTenantCode?: string;
  contactEmail?: string;
  confirmed?: string;
}

const formatTimestamp = (value?: string): string => {
  if (!value) return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const DeleteAccountPage: React.FC = () => {
  const [submitRequest, { isLoading }] = useSubmitAccountDeletionRequestMutation();

  const [role, setRole] = useState<DeletionRequestRole>("PG_USER");
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [propertyOrTenantCode, setPropertyOrTenantCode] = useState("");
  const [deletionScope, setDeletionScope] = useState<DeletionScope>("ACCOUNT_ONLY");
  const [contactEmail, setContactEmail] = useState("");
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  // Anti-bot honeypot field (kept hidden from human users)
  const [honeypot, setHoneypot] = useState("");

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] =
    useState<CreateAccountDeletionRequestResponseData | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const handleRoleChange = (nextRole: DeletionRequestRole) => {
    setRole(nextRole);
    // Deletion scope is always ACCOUNT_ONLY for PG_USER
    if (nextRole === "PG_USER") {
      setDeletionScope("ACCOUNT_ONLY");
    }
    setSubmitError(null);
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    const cleanName = fullName.trim();
    const cleanMobile = mobile.replace(/\D/g, "");
    const cleanCode = propertyOrTenantCode.trim();
    const cleanEmail = contactEmail.trim();

    if (!cleanName || cleanName.length < 2) {
      nextErrors.fullName = "Please enter your full name as registered on Residoz.";
    }

    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      nextErrors.mobile = "Enter a valid 10-digit Indian mobile number.";
    }

    if (!cleanCode || cleanCode.length < 3) {
      nextErrors.propertyOrTenantCode =
        role === "PG_USER"
          ? "Enter your PG property code (e.g., GREE7F2)."
          : "Enter your organization tenant code or property code.";
    }

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.contactEmail = "Enter a valid email address or leave this field blank.";
    }

    if (!confirmed) {
      nextErrors.confirmed =
        "Please confirm that you understand this deletion request and verification process.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validate()) return;

    const effectiveScope: DeletionScope =
      role === "PG_USER" ? "ACCOUNT_ONLY" : deletionScope;

    try {
      const response = await submitRequest({
        mobile: mobile.replace(/\D/g, ""),
        fullName: fullName.trim(),
        role,
        propertyOrTenantCode: propertyOrTenantCode.trim().toUpperCase(),
        deletionScope: effectiveScope,
        contactEmail: contactEmail.trim() || undefined,
        reason: reason.trim() || undefined,
        confirmed: true,
        honeypot,
      }).unwrap();

      const data = response?.data;
      setSubmissionResult({
        referenceId: data?.referenceId || "SUBMITTED",
        status: data?.status || "PENDING",
        submittedAt: data?.submittedAt || new Date().toISOString(),
      });

      const scrollContainer = document.getElementById("public-scroll-container");
      scrollContainer?.scrollTo({ top: 0, behavior: "smooth" });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: unknown) {
      const rtkErr = err as {
        status?: number;
        data?: {
          message?: string;
          error?: { message?: string; details?: Array<{ message?: string; field?: string }> };
        };
      };

      if (rtkErr?.status === 429) {
        setSubmitError(
          "Too many deletion requests submitted from this network. Please wait a while before trying again.",
        );
        return;
      }

      const detailMsg = Array.isArray(rtkErr?.data?.error?.details)
        ? rtkErr.data.error.details
            .map((d) => (d.field ? `${d.field}: ${d.message}` : d.message))
            .filter(Boolean)
            .join(", ")
        : null;

      setSubmitError(
        detailMsg ||
          rtkErr?.data?.message ||
          rtkErr?.data?.error?.message ||
          "Could not submit your request right now. Please check your details and try again.",
      );
    }
  };

  const handleCopyReference = async () => {
    if (!submissionResult?.referenceId) return;
    try {
      await navigator.clipboard.writeText(submissionResult.referenceId);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleReset = () => {
    setSubmissionResult(null);
    setRole("PG_USER");
    setFullName("");
    setMobile("");
    setPropertyOrTenantCode("");
    setDeletionScope("ACCOUNT_ONLY");
    setContactEmail("");
    setReason("");
    setConfirmed(false);
    setHoneypot("");
    setErrors({});
    setSubmitError(null);
  };

  return (
    <div className="w-full bg-[#FDFCF8] text-[#17251D]">
      <SeoHead
        title="Request Account Deletion | Residoz"
        description="Submit a verified account and personal data deletion request to Residoz in accordance with India's Digital Personal Data Protection Act, 2023."
        canonicalPath="/delete-account"
      />

      {/* Hero Banner */}
      <section className="bg-gradient-to-b from-[#19382A] to-[#204534] text-white border-b border-[#19382A]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-emerald-100/80 mb-5"
          >
            <Link to="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
            <Link to="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
            <span className="text-white font-medium" aria-current="page">
              Delete Account
            </span>
          </nav>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-emerald-100 text-xs font-medium mb-4">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
            <span>DPDP Act, 2023 • Right to Erasure</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight font-display text-white">
            Request Account Deletion
          </h1>
          <p className="mt-3 text-sm sm:text-base text-emerald-50/90 leading-relaxed max-w-2xl">
            Residents and PG owners/administrators can request deletion of their
            Residoz account and personal data without signing in. Every request
            is manually verified before processing to protect against unauthorized
            deletion.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {submissionResult ? (
          <div className="max-w-2xl mx-auto rounded-3xl border border-[#D9DED7] bg-white shadow-[0_4px_24px_rgba(37,52,73,0.06)] p-6 sm:p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#E8EEE7] border border-[#C5D3C7] text-[#28513D] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            </div>

            <h2 className="mt-5 text-2xl font-bold text-[#17251D] font-display">
              Deletion Request Received
            </h2>
            <p className="mt-2.5 text-sm text-[#4F5D54] leading-relaxed max-w-lg mx-auto">
              Your request has been logged for review. For your privacy and
              security, we display this same confirmation whether or not a
              matching account exists in our system.
            </p>

            {/* Reference Summary Card */}
            <div className="mt-6 rounded-2xl border border-[#D9DED7] bg-[#FBF9F3] p-5 text-left space-y-3.5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6960]">
                    Reference ID
                  </p>
                  <p className="mt-0.5 text-base font-mono font-bold text-[#19382A] break-all">
                    {submissionResult.referenceId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyReference}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#E8EEE7]/60 text-xs font-semibold text-[#17251D] transition-colors cursor-pointer"
                >
                  {copiedRef ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#28513D]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#4F5D54]" aria-hidden="true" />
                      <span>Copy ID</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E5EBE7] text-xs">
                <div>
                  <span className="text-[#5C6960] block">Current Status</span>
                  <span className="mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FDF3E2] border border-[#E9D1A1] text-[#846431] font-semibold">
                    {submissionResult.status}
                  </span>
                </div>
                <div>
                  <span className="text-[#5C6960] block">Submitted On</span>
                  <span className="mt-1 block font-semibold text-[#17251D]">
                    {formatTimestamp(submissionResult.submittedAt)}
                  </span>
                </div>
              </div>
            </div>

            {/* Next Steps */}
            <div className="mt-6 rounded-2xl border border-[#C8DCEB] bg-[#EAF2FA]/70 p-4 text-left flex items-start gap-3">
              <Info className="w-4 h-4 text-[#2B5B84] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs sm:text-[13px] text-[#1F3F5B] leading-relaxed space-y-1">
                <p className="font-semibold">What happens next?</p>
                <p>
                  Save your Reference ID. If a matching account exists, our team
                  will verify ownership, check for active bed allocations or
                  pending financial/deposit obligations, and process eligible
                  data erasure. For urgent queries, email{" "}
                  <a
                    href={`mailto:support@residoz.com?subject=${encodeURIComponent(
                      `Account Deletion Request ${submissionResult.referenceId}`,
                    )}`}
                    className="font-semibold underline"
                  >
                    support@residoz.com
                  </a>{" "}
                  with your Reference ID.
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-sm font-semibold transition-colors"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back to Home</span>
              </Link>
              <button
                type="button"
                onClick={handleReset}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-sm font-semibold text-[#17251D] transition-colors cursor-pointer"
              >
                <span>Submit Another Request</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8 items-start">
            {/* Deletion Request Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-3xl border border-[#D9DED7] bg-white shadow-[0_2px_16px_rgba(37,52,73,0.04)] p-5 sm:p-8 space-y-6"
            >
              <div>
                <h2 className="text-xl font-bold text-[#17251D] font-display">
                  Account Deletion Request Form
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#4F5D54]">
                  Fields marked with <span className="text-[#A64A42]">*</span> are required.
                </p>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#E5B8B3] bg-[#F3E3DE] p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-[#7D2F28]"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Hidden Honeypot Field (Do not remove — spam protection) */}
              <div
                aria-hidden="true"
                className="absolute -left-[9999px] w-px h-px overflow-hidden opacity-0 pointer-events-none"
              >
                <label htmlFor="residoz-website-field">Website</label>
                <input
                  id="residoz-website-field"
                  type="text"
                  name="honeypot"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {/* 1. Role Selection */}
              <fieldset className="space-y-2.5">
                <legend className="text-xs font-bold uppercase tracking-wider text-[#253449]">
                  Account Type <span className="text-[#A64A42]">*</span>
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleRoleChange("PG_USER")}
                    aria-pressed={role === "PG_USER"}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#28513D] ${
                      role === "PG_USER"
                        ? "border-[#28513D] bg-[#E8EEE7]/60 shadow-2xs"
                        : "border-[#D9DED7] bg-white hover:bg-[#F5F1E8]/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          role === "PG_USER"
                            ? "bg-[#28513D] text-white"
                            : "bg-[#F0F2EE] text-[#4F5D54]"
                        }`}
                      >
                        <User className="w-4 h-4" aria-hidden="true" />
                      </span>
                      {role === "PG_USER" && (
                        <CheckCircle2 className="w-4 h-4 text-[#28513D]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-2.5 text-sm font-bold text-[#17251D]">
                      Resident / Tenant
                    </p>
                    <p className="mt-0.5 text-xs text-[#5C6960]">
                      Delete your resident profile &amp; stay account (`PG_USER`)
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRoleChange("PG_ADMIN")}
                    aria-pressed={role === "PG_ADMIN"}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#28513D] ${
                      role === "PG_ADMIN"
                        ? "border-[#28513D] bg-[#E8EEE7]/60 shadow-2xs"
                        : "border-[#D9DED7] bg-white hover:bg-[#F5F1E8]/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          role === "PG_ADMIN"
                            ? "bg-[#28513D] text-white"
                            : "bg-[#F0F2EE] text-[#4F5D54]"
                        }`}
                      >
                        <Building2 className="w-4 h-4" aria-hidden="true" />
                      </span>
                      {role === "PG_ADMIN" && (
                        <CheckCircle2 className="w-4 h-4 text-[#28513D]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-2.5 text-sm font-bold text-[#17251D]">
                      PG Owner / Admin
                    </p>
                    <p className="mt-0.5 text-xs text-[#5C6960]">
                      Delete admin login or entire organization (`PG_ADMIN`)
                    </p>
                  </button>
                </div>
              </fieldset>

              {/* 2. Identity Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="del-fullName"
                    className="block text-xs font-semibold text-[#253449] mb-1.5"
                  >
                    Full Name <span className="text-[#A64A42]">*</span>
                  </label>
                  <input
                    id="del-fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                    }}
                    placeholder="e.g., Rahul Sharma"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white text-[#17251D] placeholder:text-[#8E9B92] focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition-colors ${
                      errors.fullName ? "border-[#A64A42]" : "border-[#D9DED7]"
                    }`}
                  />
                  {errors.fullName && (
                    <p className="mt-1 text-xs text-[#A64A42]">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="del-mobile"
                    className="block text-xs font-semibold text-[#253449] mb-1.5"
                  >
                    Registered Mobile Number <span className="text-[#A64A42]">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3.5 text-xs font-semibold text-[#5C6960]">
                      +91
                    </span>
                    <input
                      id="del-mobile"
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      value={mobile}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                        setMobile(digits);
                        if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: undefined }));
                      }}
                      placeholder="10-digit mobile number"
                      className={`w-full pl-11 pr-3.5 py-2.5 rounded-xl border text-sm font-mono bg-white text-[#17251D] placeholder:text-[#8E9B92] placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition-colors ${
                        errors.mobile ? "border-[#A64A42]" : "border-[#D9DED7]"
                      }`}
                    />
                  </div>
                  {errors.mobile && (
                    <p className="mt-1 text-xs text-[#A64A42]">{errors.mobile}</p>
                  )}
                </div>
              </div>

              {/* 3. Property / Tenant Code + Contact Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="del-code"
                    className="block text-xs font-semibold text-[#253449] mb-1.5"
                  >
                    {role === "PG_USER" ? "PG Property Code" : "Tenant / Property Code"}{" "}
                    <span className="text-[#A64A42]">*</span>
                  </label>
                  <input
                    id="del-code"
                    type="text"
                    required
                    value={propertyOrTenantCode}
                    onChange={(e) => {
                      setPropertyOrTenantCode(e.target.value.toUpperCase());
                      if (errors.propertyOrTenantCode) {
                        setErrors((prev) => ({
                          ...prev,
                          propertyOrTenantCode: undefined,
                        }));
                      }
                    }}
                    placeholder="e.g., GREE7F2"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono uppercase bg-white text-[#17251D] placeholder:text-[#8E9B92] placeholder:normal-case placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition-colors ${
                      errors.propertyOrTenantCode ? "border-[#A64A42]" : "border-[#D9DED7]"
                    }`}
                  />
                  {errors.propertyOrTenantCode ? (
                    <p className="mt-1 text-xs text-[#A64A42]">
                      {errors.propertyOrTenantCode}
                    </p>
                  ) : (
                    <p className="mt-1 text-[11px] text-[#5C6960]">
                      Helps verify your identity against the right PG workspace.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="del-email"
                    className="block text-xs font-semibold text-[#253449] mb-1.5"
                  >
                    Contact Email <span className="text-[#5C6960] font-normal">(Optional)</span>
                  </label>
                  <input
                    id="del-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => {
                      setContactEmail(e.target.value);
                      if (errors.contactEmail) {
                        setErrors((prev) => ({ ...prev, contactEmail: undefined }));
                      }
                    }}
                    placeholder="you@example.com"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white text-[#17251D] placeholder:text-[#8E9B92] focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition-colors ${
                      errors.contactEmail ? "border-[#A64A42]" : "border-[#D9DED7]"
                    }`}
                  />
                  {errors.contactEmail ? (
                    <p className="mt-1 text-xs text-[#A64A42]">{errors.contactEmail}</p>
                  ) : (
                    <p className="mt-1 text-[11px] text-[#5C6960]">
                      Used only for status updates on this deletion request.
                    </p>
                  )}
                </div>
              </div>

              {/* 4. Deletion Scope */}
              <div className="space-y-2.5">
                <span className="block text-xs font-bold uppercase tracking-wider text-[#253449]">
                  Deletion Scope
                </span>

                {role === "PG_USER" ? (
                  <div className="rounded-xl border border-[#D9DED7] bg-[#F5F1E8]/70 px-4 py-3 flex items-start gap-2.5">
                    <Lock className="w-4 h-4 text-[#28513D] shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="text-xs text-[#2F3D34] leading-relaxed">
                      <span className="font-semibold text-[#17251D]">
                        Account Only (ACCOUNT_ONLY)
                      </span>{" "}
                      — Resident requests apply strictly to your personal account
                      and profile data. Organization-level property records are
                      not affected.
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label
                        className={`flex items-start gap-2.5 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                          deletionScope === "ACCOUNT_ONLY"
                            ? "border-[#28513D] bg-[#E8EEE7]/50"
                            : "border-[#D9DED7] bg-white hover:bg-[#F5F1E8]/60"
                        }`}
                      >
                        <input
                          type="radio"
                          name="deletionScope"
                          value="ACCOUNT_ONLY"
                          checked={deletionScope === "ACCOUNT_ONLY"}
                          onChange={() => setDeletionScope("ACCOUNT_ONLY")}
                          className="mt-0.5 accent-[#28513D]"
                        />
                        <div>
                          <p className="text-xs font-bold text-[#17251D]">
                            Admin Account Only
                          </p>
                          <p className="text-[11px] text-[#5C6960] mt-0.5">
                            Remove only your PG Admin login &amp; personal profile.
                          </p>
                        </div>
                      </label>

                      <label
                        className={`flex items-start gap-2.5 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                          deletionScope === "ENTIRE_ORGANIZATION"
                            ? "border-[#A64A42] bg-[#F3E3DE]/60"
                            : "border-[#D9DED7] bg-white hover:bg-[#F5F1E8]/60"
                        }`}
                      >
                        <input
                          type="radio"
                          name="deletionScope"
                          value="ENTIRE_ORGANIZATION"
                          checked={deletionScope === "ENTIRE_ORGANIZATION"}
                          onChange={() => setDeletionScope("ENTIRE_ORGANIZATION")}
                          className="mt-0.5 accent-[#A64A42]"
                        />
                        <div>
                          <p className="text-xs font-bold text-[#17251D]">
                            Entire PG Organization
                          </p>
                          <p className="text-[11px] text-[#5C6960] mt-0.5">
                            Request closure of the full tenant workspace &amp; properties.
                          </p>
                        </div>
                      </label>
                    </div>

                    {deletionScope === "ENTIRE_ORGANIZATION" && (
                      <div className="rounded-xl border border-[#E5B8B3] bg-[#F3E3DE]/70 p-3.5 flex items-start gap-2.5 text-xs text-[#7D2F28] leading-relaxed">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          Closing an entire organization affects all properties,
                          rooms, beds, and staff access linked to your tenant
                          code. Active resident stays and statutory financial
                          records must be settled or retained as required by law
                          before completion.
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 5. Reason (Optional) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="del-reason"
                    className="block text-xs font-semibold text-[#253449]"
                  >
                    Reason for Deletion{" "}
                    <span className="text-[#5C6960] font-normal">(Optional)</span>
                  </label>
                  <span className="text-[11px] font-mono text-[#5C6960]">
                    {reason.length}/500
                  </span>
                </div>
                <textarea
                  id="del-reason"
                  rows={3}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g., Moving out of city, no longer operating PG..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-sm bg-white text-[#17251D] placeholder:text-[#8E9B92] focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition-colors resize-none"
                />
              </div>

              {/* 6. Confirmation Checkbox */}
              <div className="rounded-2xl border border-[#D9DED7] bg-[#FBF9F3] p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    id="del-confirmed"
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => {
                      setConfirmed(e.target.checked);
                      if (errors.confirmed) {
                        setErrors((prev) => ({ ...prev, confirmed: undefined }));
                      }
                    }}
                    className="mt-1 w-4 h-4 rounded border-[#C2C8C0] accent-[#28513D] shrink-0"
                  />
                  <span className="text-xs sm:text-[13px] text-[#2F3D34] leading-relaxed">
                    I confirm that I am requesting deletion of the account
                    described above and understand that Residoz may verify my
                    identity before erasure. Certain financial, tax, and audit
                    records may be retained where required under applicable
                    Indian law. See our{" "}
                    <Link
                      to="/privacy-policy"
                      className="font-semibold text-[#28513D] hover:text-[#19382A] underline decoration-[#28513D]/40 underline-offset-2"
                    >
                      Privacy Policy
                    </Link>
                    . <span className="text-[#A64A42]">*</span>
                  </span>
                </label>
                {errors.confirmed && (
                  <p className="mt-2 pl-7 text-xs text-[#A64A42]">{errors.confirmed}</p>
                )}
              </div>

              {/* Submit Action */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <Link
                  to="/privacy-policy#your-rights"
                  className="text-xs font-semibold text-[#4F5D54] hover:text-[#28513D] transition-colors"
                >
                  Review your DPDP privacy rights
                </Link>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#A64A42] hover:bg-[#8E3C35] disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Submitting Request...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>Submit Deletion Request</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Right Sidebar: Helpful Context */}
            <aside className="space-y-4 lg:sticky lg:top-28">
              <div className="rounded-2xl border border-[#D9DED7] bg-white p-5 space-y-3">
                <h3 className="text-sm font-bold text-[#253449]">
                  How Verification Works
                </h3>
                <ol className="space-y-2.5 text-xs text-[#4F5D54] leading-relaxed list-decimal pl-4 marker:font-semibold marker:text-[#28513D]">
                  <li>
                    Submit this form with your registered mobile number and PG
                    property or tenant code.
                  </li>
                  <li>
                    Save the generated Reference ID shown on the confirmation
                    screen.
                  </li>
                  <li>
                    Our Super Admin team verifies account ownership and checks
                    for active bed allocations or pending dues.
                  </li>
                  <li>
                    Once verified, eligible personal data is removed and the
                    request status is updated to Completed.
                  </li>
                </ol>
              </div>

              <div className="rounded-2xl border border-[#E9D1A1] bg-[#FDF3E2]/70 p-5 space-y-2">
                <p className="text-xs font-bold text-[#6D4D14] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#9A6B27]" aria-hidden="true" />
                  <span>Before You Request Deletion</span>
                </p>
                <ul className="space-y-1.5 pl-4 list-disc text-xs text-[#5C4115] leading-relaxed">
                  <li>
                    Residents with an active bed allocation should settle dues
                    and security deposit refunds with their PG operator first.
                  </li>
                  <li>
                    Accounting receipts and payment reversal trails may be
                    retained where legally required under Indian tax/audit laws.
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-[#D9DED7] bg-[#FBF9F3] p-5 space-y-1.5 text-xs text-[#4F5D54]">
                <p className="font-semibold text-[#17251D]">Need help?</p>
                <p>
                  Email{" "}
                  <a
                    href="mailto:support@residoz.com"
                    className="font-semibold text-[#28513D] hover:underline"
                  >
                    support@residoz.com
                  </a>{" "}
                  if you do not remember your property code.
                </p>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};

export default DeleteAccountPage;
