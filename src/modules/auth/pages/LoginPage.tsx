import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  X,
  CheckCircle2,
  KeyRound,
  Phone,
  ChevronDown,
  Shield,
  Headset,
} from "lucide-react";

import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import { loginThunk } from "../authThunks";
import { clearAuth, clearAuthError } from "../authSlice";
import { showErrorAlert } from "../../../lib/sweetalert";
import { MagicalDoor, type AnimationState } from "../components/MagicalDoor";
import { LoginSupportModal } from "../components/LoginSupportModal";
import logoImg from "../../../assets/logo.png";
import { SeoHead } from "../../../components/common/SeoHead";

/**
 * High-definition Indian Tricolor Flag with Ashoka Chakra
 */
function IndiaFlag() {
  return (
    <svg
      className="w-5 h-3.5 rounded-[2px] shadow-2xs overflow-hidden shrink-0 border border-slate-200/60"
      viewBox="0 0 30 20"
      aria-hidden="true"
    >
      <rect width="30" height="6.67" fill="#FF9933" />
      <rect y="6.67" width="30" height="6.67" fill="#FFFFFF" />
      <rect y="13.33" width="30" height="6.67" fill="#138808" />
      <circle cx="15" cy="10" r="2.2" stroke="#000080" strokeWidth="0.6" fill="none" />
      <circle cx="15" cy="10" r="0.6" fill="#000080" />
    </svg>
  );
}

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { error: reduxError } =
    useAppSelector((state) => state.auth);

  // Form states
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberPassword, setRememberPassword] = useState<boolean>(() => {
    try {
      return localStorage.getItem("residoz_remember_me") !== "false";
    } catch {
      return true;
    }
  });

  const [clientErrors, setClientErrors] = useState<{ mobile?: string; password?: string }>({});
  const [localError, setLocalError] = useState<string | null>(null);

  // Forgot password modal
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [forgotMobile, setForgotMobile] = useState("");
  const [showSupportModal, setShowSupportModal] = useState(false);

  // Animation Stage Management
  const [animationState, setAnimationState] = useState<AnimationState>("idle");
  const [reducedMotion, setReducedMotion] = useState(false);

  // Timers cleanup ref
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearAllTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, []);

  // Check reduced-motion preference
  useEffect(() => {
    try {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      setReducedMotion(mediaQuery.matches);

      const handleChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    } catch {
      // Ignore in older environments
    }
  }, []);

  // Pre-fill remembered credentials on initial mount
  useEffect(() => {
    try {
      const isRemembered = localStorage.getItem("residoz_remember_me");
      if (isRemembered !== "false") {
        const savedMobile = localStorage.getItem("residoz_remember_mobile");
        const savedPassword = localStorage.getItem("residoz_remember_password");
        if (savedMobile) setMobile(savedMobile);
        if (savedPassword) setPassword(savedPassword);
      }
    } catch {
      // Ignore localStorage access restrictions
    }
  }, []);

  // Clear errors when typing
  useEffect(() => {
    if (reduxError) {
      dispatch(clearAuthError());
    }
    if (localError) {
      setLocalError(null);
    }
  }, [mobile, password]);

  // Strict 10-digit mobile number validation
  const getMobileValidationError = (value: string): string | undefined => {
    const trimmed = value.trim();
    if (!trimmed) {
      return "Mobile number is required.";
    }
    if (!/^\d+$/.test(trimmed)) {
      return "Mobile number can only contain digits.";
    }
    if (trimmed.length < 10) {
      return `Enter complete 10-digit number (${trimmed.length}/10 digits).`;
    }
    if (trimmed.length > 10) {
      return "Mobile number cannot exceed 10 digits.";
    }
    if (!/^[6-9]/.test(trimmed)) {
      return "Indian mobile number must begin with 6, 7, 8, or 9.";
    }
    return undefined;
  };

  const getPasswordValidationError = (value: string): string | undefined => {
    if (!value) {
      return "Password is required.";
    }
    if (value.length < 6) {
      return "Password must be at least 6 characters.";
    }
    return undefined;
  };

  const validateForm = (): boolean => {
    const mobileErr = getMobileValidationError(mobile);
    const passwordErr = getPasswordValidationError(password);

    setClientErrors({
      mobile: mobileErr,
      password: passwordErr,
    });

    return !mobileErr && !passwordErr;
  };

  const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    let digits = raw.replace(/\D/g, "");

    if (digits.length === 12 && digits.startsWith("91")) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith("0")) {
      digits = digits.slice(1);
    }

    digits = digits.slice(0, 10);
    setMobile(digits);

    if (clientErrors.mobile || digits.length === 10) {
      const err = getMobileValidationError(digits);
      setClientErrors((prev) => ({ ...prev, mobile: err }));
    }
  };

  const handleMobileBlur = () => {
    if (mobile.length > 0) {
      const err = getMobileValidationError(mobile);
      setClientErrors((prev) => ({ ...prev, mobile: err }));
    }
  };

  // =========================================================================
  // AUTHENTICATION & ANIMATION SEQUENCE (Steps 1 to 5)
  // =========================================================================
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Prevent multiple submissions during processing
    if (animationState !== "idle") return;

    if (!validateForm()) return;

    // STEP 2: Authentication in progress
    setAnimationState("authenticating");
    setLocalError(null);

    const apiMobile = `+91${mobile.trim()}`;

    try {
      const result = await dispatch(
        loginThunk({
          mobile: apiMobile,
          password,
        })
      );

      // FAILED LOGIN BEHAVIOUR (Section 3)
      if (loginThunk.rejected.match(result)) {
        // Door remains completely closed. No animation triggered.
        setAnimationState("idle");
        const errMsg =
          result.payload ||
          reduxError ||
          "Incorrect mobile number or password. Please try again.";

        if (
          errMsg.includes("Access Denied") ||
          errMsg.includes("PG Admins") ||
          errMsg.includes("PG Administrators")
        ) {
          showErrorAlert("Access Denied", "This login is only for PG Admins.");
          setLocalError("Access Denied: This login is only for PG Admins.");
        } else {
          setLocalError(errMsg);
        }
        return;
      }

      // SUCCESSFUL LOGIN (Section 2 - Steps 3, 4, 5)
      if (loginThunk.fulfilled.match(result)) {
        const userRole = result.payload.user?.role;
        if (userRole !== "SUPER_ADMIN" && userRole !== "PG_ADMIN") {
          setAnimationState("idle");
          dispatch(clearAuth());
          showErrorAlert("Access Denied", "This login is only for PG Admins.");
          setLocalError("This portal is only accessible to PG Administrators.");
          return;
        }

        // Save credentials if Remember is checked
        try {
          if (rememberPassword) {
            localStorage.setItem("residoz_remember_mobile", mobile.trim());
            localStorage.setItem("residoz_remember_password", password);
            localStorage.setItem("residoz_remember_me", "true");
          } else {
            localStorage.removeItem("residoz_remember_mobile");
            localStorage.removeItem("residoz_remember_password");
            localStorage.setItem("residoz_remember_me", "false");
          }
        } catch {
          // Ignore localStorage errors
        }

        const destination = userRole === "SUPER_ADMIN" ? "/admin" : "/dashboard";

        // Successful Login -> Just open the door smoothly (No camera zoom or room entering)
        setAnimationState("door-opening");

        // Allow the user to enjoy the smooth door opening animation, then navigate to dashboard
        const navTimer = setTimeout(() => {
          setAnimationState("completed");
          navigate(destination, { replace: true });
        }, 1500);

        timersRef.current.push(navTimer);
      }
    } catch {
      setAnimationState("idle");
      setLocalError("An unexpected error occurred during login. Please try again.");
    }
  };

  const isFormDisabled = animationState !== "idle";
  const activeError = localError || reduxError;

  return (
    <div
      id="login-scroll-container"
      className="h-full w-full overflow-y-auto overflow-x-hidden bg-[#FAFBF8] text-[#18392C] font-sans custom-scrollbar selection:bg-[#087C48]/20 selection:text-[#087C48]"
    >
      <SeoHead
        title="Partner & Admin Login | Residoz"
        description="Sign in to your Residoz PG management dashboard."
        noindex
      />
      <div className="relative min-h-full w-full overflow-x-hidden flex flex-col justify-between">
        {/* ============================================================== */}
        {/* SOFT FLOWING ORGANIC BACKGROUND ACCENTS (Reference Match)      */}
        {/* ============================================================== */}
        {/* Top-Left Organic Curved Mint Shape */}
        <div
          className="absolute -top-24 -left-24 w-[600px] h-[600px] rounded-full pointer-events-none"
          style={{
            background:
              "radial-gradient(circle, rgba(231, 246, 235, 0.95) 0%, rgba(231, 246, 235, 0.4) 60%, transparent 100%)",
            filter: "blur(50px)",
          }}
        />

        {/* Translucent Modern PG Architectural Skyline on Right Background */}
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[380px] lg:w-[460px] h-[520px] pointer-events-none select-none opacity-40 z-0">
          <svg viewBox="0 0 400 480" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full text-[#9AD6B9]">
            {/* Soft Hill Backdrop */}
            <path d="M80 480C160 380 300 340 400 360V480H80Z" fill="currentColor" fillOpacity="0.22" />
            {/* Main PG Co-living Building */}
            <rect x="260" y="150" width="125" height="320" rx="3" fill="currentColor" fillOpacity="0.38" />
            <rect x="255" y="142" width="135" height="8" rx="2" fill="currentColor" fillOpacity="0.55" />
            {/* Building Windows */}
            <g fill="#FFFFFF" fillOpacity="0.75">
              <rect x="278" y="170" width="16" height="22" rx="2" />
              <rect x="308" y="170" width="16" height="22" rx="2" />
              <rect x="338" y="170" width="16" height="22" rx="2" />
              <rect x="278" y="206" width="16" height="22" rx="2" />
              <rect x="308" y="206" width="16" height="22" rx="2" />
              <rect x="338" y="206" width="16" height="22" rx="2" />
              <rect x="278" y="242" width="16" height="22" rx="2" />
              <rect x="308" y="242" width="16" height="22" rx="2" />
              <rect x="338" y="242" width="16" height="22" rx="2" />
              <rect x="278" y="278" width="16" height="22" rx="2" />
              <rect x="308" y="278" width="16" height="22" rx="2" />
              <rect x="338" y="278" width="16" height="22" rx="2" />
            </g>
            {/* Soft Trees */}
            <circle cx="230" cy="400" r="30" fill="currentColor" fillOpacity="0.55" />
            <circle cx="210" cy="430" r="26" fill="currentColor" fillOpacity="0.45" />
            <circle cx="390" cy="410" r="34" fill="currentColor" fillOpacity="0.55" />
          </svg>
        </div>

        {/* Foreground Tropical Plant Leaves Peeking at Bottom Left */}
        <div className="absolute -bottom-10 -left-12 w-48 sm:w-60 h-48 sm:h-60 pointer-events-none select-none z-20">
          <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <path d="M-20 220C20 160 60 120 120 110C90 140 70 180 50 230Z" fill="#087C48" fillOpacity="0.8" />
            <path d="M-10 240C40 180 100 150 170 140C130 170 100 210 70 250Z" fill="#0E985B" fillOpacity="0.65" />
            <path d="M30 250C70 200 130 180 190 175C155 200 125 230 100 270Z" fill="#28B073" fillOpacity="0.5" />
          </svg>
        </div>

        {/* ============================================================== */}
        {/* SCENE CONTAINER (Clean layout without zooming/entering)       */}
        {/* ============================================================== */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-10 lg:px-14 py-6 sm:py-8 lg:py-12 flex flex-col justify-center relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 sm:gap-12 lg:gap-8 items-center lg:min-h-[580px]">
            {/* ============================================================== */}
            {/* LEFT COLUMN: RESIDOZ LOGIN FORM (Reference image match)        */}
            {/* ============================================================== */}
            <section
              className="lg:col-span-6 xl:col-span-5 max-w-[450px] w-full mx-auto lg:mx-0 flex flex-col justify-center"
              aria-label="Residoz Administrator Sign In"
            >
              {/* BRAND HEADER: Squircle with Original Logo + Residoz • Smart PG Management */}
              <header className="mb-5 sm:mb-8 flex items-center gap-3.5 sm:gap-4">
                {/* Squircle Card Container with Original Residoz Logo */}
                <div className="w-14 h-14 sm:w-[78px] sm:h-[78px] rounded-[18px] sm:rounded-[24px] bg-white border border-[#E1EBE4] shadow-[0_10px_24px_-6px_rgba(8,124,72,0.14),0_4px_10px_-2px_rgba(0,0,0,0.03)] p-2 sm:p-3 flex items-center justify-center shrink-0">
                  <img
                    src={logoImg}
                    alt="Residoz Original Logo"
                    className="w-full h-full object-contain"
                  />
                </div>

                {/* Brand Text */}
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-[24px] sm:text-[32px] font-black tracking-tight text-[#17251D] leading-none">
                      Residoz
                    </span>

                  </div>
                  <span className="text-xs sm:text-[14px] font-medium tracking-wide text-[#3E5C4E] mt-1 sm:mt-1.5">
                    Smart PG Management
                  </span>
                </div>
              </header>

              {/* HEADLINE & SUBTITLE */}
              <div className="mb-5 sm:mb-7">
                <h1 className="text-[28px] sm:text-[40px] font-black tracking-tight leading-[1.15] text-[#17251D] flex items-baseline gap-2 flex-wrap">
                  <span>Welcome</span>
                  <span className="relative inline-block text-[#087C48]">
                    Back
                    {/* Curved Emerald Underline Swoosh */}
                    <svg
                      className="absolute -bottom-2 left-0 w-full h-3 text-[#087C48] overflow-visible"
                      viewBox="0 0 90 12"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M2 9C26 2 64 2 88 9"
                        stroke="currentColor"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h1>
                <p className="text-sm sm:text-[15px] font-normal text-[#527163] mt-3">
                  Your smarter PG journey starts here.
                </p>
              </div>

              {/* ERROR NOTIFICATION (Clean, dismissal banner) */}
              <AnimatePresence>
                {activeError && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                    className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 shadow-2xs"
                    role="alert"
                  >
                    <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                    <div className="flex-1 leading-relaxed">
                      <strong className="block font-semibold text-rose-900">
                        Sign In Notice
                      </strong>
                      <span>{activeError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setLocalError(null);
                        dispatch(clearAuthError());
                      }}
                      className="text-rose-500 hover:text-rose-800 p-0.5 cursor-pointer"
                      aria-label="Dismiss error"
                    >
                      <X size={15} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* SIGN IN FORM (Pill input style matching reference image) */}
              <form
                id="residoz-login-form"
                onSubmit={handleSubmit}
                className="space-y-4"
                noValidate
              >
                {/* MOBILE NUMBER INPUT (Clean white pill container) */}
                <div className="space-y-1">
                  <div
                    className={`h-[52px] w-full rounded-full bg-white border flex items-center px-4 transition-all shadow-2xs ${clientErrors.mobile
                      ? "border-rose-400 ring-2 ring-rose-500/15"
                      : "border-[#DDE4E0] hover:border-[#BED0C5] focus-within:border-[#087C48] focus-within:ring-2 focus-within:ring-[#087C48]/15"
                      }`}
                  >
                    {/* Flag & Country Code */}
                    <div className="flex items-center gap-1.5 shrink-0 select-none pr-3 border-r border-[#E5EAE7]">
                      <IndiaFlag />
                      <span className="text-xs sm:text-sm font-semibold text-[#18392C]">
                        +91
                      </span>
                      <ChevronDown size={13} className="text-[#849C90]" />
                    </div>

                    {/* Input Field */}
                    <input
                      id="mobile"
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={10}
                      value={mobile}
                      onChange={handleMobileChange}
                      onBlur={handleMobileBlur}
                      placeholder="Mobile Number"
                      disabled={isFormDisabled}
                      autoComplete="username"
                      className="flex-1 h-full pl-3.5 pr-2 bg-transparent text-base sm:text-sm font-medium text-[#18392C] placeholder:text-[#8EA59A] placeholder:font-normal focus:outline-none disabled:text-slate-400 min-w-0"
                    />

                    {/* 10-Digit valid checkmark */}
                    {mobile.length === 10 && !clientErrors.mobile && (
                      <div className="text-[#087C48] shrink-0 animate-in fade-in">
                        <CheckCircle2 size={16} />
                      </div>
                    )}
                  </div>

                  {clientErrors.mobile && (
                    <p className="text-[11px] text-rose-600 font-medium px-3 flex items-center gap-1 mt-1">
                      <AlertCircle size={11} className="shrink-0" />
                      {clientErrors.mobile}
                    </p>
                  )}
                </div>

                {/* PASSWORD INPUT (Clean white pill container) */}
                <div className="space-y-1">
                  <div
                    className={`h-[52px] w-full rounded-full bg-white border flex items-center px-4 transition-all shadow-2xs ${clientErrors.password
                      ? "border-rose-400 ring-2 ring-rose-500/15"
                      : "border-[#DDE4E0] hover:border-[#BED0C5] focus-within:border-[#087C48] focus-within:ring-2 focus-within:ring-[#087C48]/15"
                      }`}
                  >
                    <Lock size={17} className="text-[#718E80] shrink-0 mr-3" />

                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (clientErrors.password) {
                          setClientErrors((prev) => ({ ...prev, password: undefined }));
                        }
                      }}
                      placeholder="Password"
                      disabled={isFormDisabled}
                      autoComplete="current-password"
                      className="flex-1 h-full bg-transparent text-base sm:text-sm font-medium text-[#18392C] placeholder:text-[#8EA59A] placeholder:font-normal focus:outline-none disabled:text-slate-400 min-w-0"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      disabled={isFormDisabled}
                      className="text-[#718E80] hover:text-[#18392C] p-1 transition cursor-pointer"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>

                  {clientErrors.password && (
                    <p className="text-[11px] text-rose-600 font-medium px-3 flex items-center gap-1 mt-1">
                      <AlertCircle size={11} className="shrink-0" />
                      {clientErrors.password}
                    </p>
                  )}
                </div>

                {/* REMEMBER PASSWORD & FORGOT PASSWORD */}
                <div className="flex items-center justify-between flex-wrap gap-2 px-1 pt-1">
                  <label
                    htmlFor="remember-password"
                    className="flex items-center gap-2.5 cursor-pointer select-none group"
                  >
                    <input
                      type="checkbox"
                      id="remember-password"
                      checked={rememberPassword}
                      onChange={(e) => setRememberPassword(e.target.checked)}
                      disabled={isFormDisabled}
                      className="w-4 h-4 rounded-[4px] border-[#CBD8D1] text-[#087C48] focus:ring-[#087C48] accent-[#087C48] cursor-pointer"
                    />
                    <span className="text-xs sm:text-[13px] font-medium text-[#385346] group-hover:text-[#18392C] transition">
                      Remember password
                    </span>
                  </label>
                </div>

                {/* SIGN IN BUTTON (Brand Emerald #087C48 Pill with Arrow) */}
                <button
                  type="submit"
                  id="sign-in-button"
                  disabled={isFormDisabled}
                  className="w-full h-[52px] rounded-full bg-[#087C48] hover:bg-[#06643A] active:bg-[#055330] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(8,124,72,0.28)] transition-all duration-200 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed mt-3 group"
                >
                  {animationState === "authenticating" ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight
                        size={18}
                        className="transition-transform group-hover:translate-x-1"
                      />
                    </>
                  )}
                </button>

                {/* SECURITY TRUST BADGE (Shield checkmark matching reference image) */}
                <div className="pt-3 flex items-center justify-center gap-2 text-xs font-semibold text-[#18392C]">
                  <div className="w-4 h-4 rounded-full bg-[#E7F6EB] text-[#087C48] flex items-center justify-center shrink-0 border border-[#C5E8D3]">
                    <Shield size={11} className="fill-[#087C48]/20 stroke-[#087C48]" strokeWidth={2.5} />
                  </div>
                  <span className="text-[#385346]">Your account is secure</span>
                </div>

                {/* SUPPORT ENTRY POINT */}
                <div className="pt-0.5 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowSupportModal(true)}
                    disabled={isFormDisabled}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-full text-xs font-medium text-[#087C50] hover:text-[#06633F] hover:bg-[#E7F6EB]/70 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Headset size={14} className="shrink-0" />
                    <span>Need help signing in?</span>
                  </button>
                </div>
              </form>
            </section>

            {/* ============================================================== */}
            {/* RIGHT COLUMN: THE MAGICAL ARCHED ENTRANCE DOOR                 */}
            {/* ============================================================== */}
            <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col items-center justify-center relative">
              {/* FLOATING SLOGAN: "A better way to manage your PG." */}
              <div className="mb-4 lg:mb-0 lg:absolute lg:-top-6 lg:right-2 z-30 pointer-events-none select-none text-center lg:text-right">
                <div className="relative inline-block">
                  <span
                    className="block text-xl sm:text-2xl lg:text-[28px] font-bold text-[#18392C] leading-snug tracking-wide"
                    style={{
                      fontFamily: "'Caveat', cursive, sans-serif",
                    }}
                  >
                    A better way{" "}
                    <br className="hidden lg:inline" />
                    to manage{" "}
                    <br className="hidden lg:inline" />
                    your PG.
                  </span>

                  {/* Curved Emerald Decorative Underline Swoosh */}
                  <svg
                    className="w-24 sm:w-28 h-4 mt-0.5 text-[#087C48] mx-auto lg:ml-auto lg:mr-0"
                    viewBox="0 0 100 15"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M2 12C28 2 72 2 98 12"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              {/* THE MAGICAL ARCHED ENTRANCE DOOR COMPONENT */}
              <MagicalDoor
                animationState={animationState}
                reducedMotion={reducedMotion}
              />
            </div>
          </div>
        </main>

        {/* ============================================================== */}
        {/* FOOTER: "© 2026 Residoz. All rights reserved."                */}
        {/* ============================================================== */}
        <footer className="w-full py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs text-[#527163] relative z-20 select-none">
          © 2026 Residoz. All rights reserved.
        </footer>

        {/* ============================================================== */}
        {/* FORGOT PASSWORD MODAL (Preserved for full functionality)        */}
        {/* ============================================================== */}
        {showForgotModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="forgot-modal-title"
            className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          >
            <div className="w-full max-w-sm bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-[#D9DED7] space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#E7F6EB] text-[#087C48] flex items-center justify-center">
                    <KeyRound size={18} />
                  </div>
                  <h3 id="forgot-modal-title" className="text-base font-bold text-[#18392C]">
                    Reset Password
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotModal(false);
                    setForgotSubmitted(false);
                  }}
                  className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              </div>

              {forgotSubmitted ? (
                <div className="text-center py-4 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-[#E7F6EB] text-[#087C48] flex items-center justify-center mx-auto">
                    <CheckCircle2 size={26} />
                  </div>
                  <h4 className="text-sm font-bold text-[#18392C]">OTP Code Sent</h4>
                  <p className="text-xs text-[#527163] leading-relaxed">
                    We have dispatched a verification code to{" "}
                    <strong className="text-[#18392C]">
                      {forgotMobile || mobile || "your mobile"}
                    </strong>
                    .
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotModal(false);
                      setForgotSubmitted(false);
                    }}
                    className="w-full h-11 bg-[#087C48] hover:bg-[#06643A] text-white rounded-xl text-xs font-semibold transition cursor-pointer"
                  >
                    Return to Login
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-[#527163] leading-relaxed">
                    Enter your registered mobile number below to receive an SMS verification code.
                  </p>

                  <div className="relative flex items-center">
                    <div className="absolute left-3.5 text-slate-400 pointer-events-none">
                      <Phone size={16} />
                    </div>
                    <input
                      type="tel"
                      value={forgotMobile || mobile}
                      onChange={(e) => setForgotMobile(e.target.value)}
                      placeholder="Enter your mobile number"
                      className="w-full h-11 bg-white border border-[#D9DED7] rounded-xl pl-10 pr-3 text-base sm:text-xs text-[#18392C] placeholder:text-slate-400 focus:outline-none focus:border-[#087C48] focus:ring-2 focus:ring-[#087C48]/15"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowForgotModal(false)}
                      className="flex-1 h-11 bg-[#F5F1E8] hover:bg-[#EDE8DA] text-[#18392C] border border-[#D9DED7] rounded-xl text-xs font-semibold transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => setForgotSubmitted(true)}
                      className="flex-1 h-11 bg-[#087C48] hover:bg-[#06643A] text-white rounded-xl text-xs font-semibold transition cursor-pointer shadow-sm shadow-[#087C48]/20"
                    >
                      Send OTP
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        {/* ============================================================== */}
        {/* CUSTOMER SUPPORT MODAL                                         */}
        {/* ============================================================== */}
        <LoginSupportModal
          isOpen={showSupportModal}
          onClose={() => setShowSupportModal(false)}
          reducedMotion={reducedMotion}
        />
      </div>
    </div>
  );
}
