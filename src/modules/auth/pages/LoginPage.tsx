import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  X,
  CheckCircle2,
  KeyRound,
  Building2,
  Users,
  IndianRupee,
  ChevronDown,
} from "lucide-react";

import heroImg from "../../../assets/Hero1.png";
import logoImg from "../../../assets/Logo.jpeg";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import { loginThunk } from "../authThunks";
import { clearAuth, clearAuthError } from "../authSlice";
import { showErrorAlert } from "../../../lib/sweetalert";
import { useProcessedLogo } from "../../../utils/useProcessedLogo";

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const logoTransparent = useProcessedLogo(logoImg);

  const { isLoading, error, isAuthenticated, user } =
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
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [forgotMobile, setForgotMobile] = useState("");

  // Pre-fill remembered credentials on mount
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

  // Clear global redux error when inputs change
  useEffect(() => {
    if (error) {
      dispatch(clearAuthError());
    }
  }, [mobile, password]);

  // If already authenticated or on successful login, navigate to appropriate dashboard
  useEffect(() => {
    if (isAuthenticated) {
      if (user?.role === "SUPER_ADMIN") {
        navigate("/admin", { replace: true });
      } else if (user?.role === "PG_ADMIN") {
        navigate("/dashboard", { replace: true });
      } else {
        dispatch(clearAuth());
      }
    }
  }, [isAuthenticated, user?.role, navigate, dispatch]);

  if (isAuthenticated && (user?.role === "SUPER_ADMIN" || user?.role === "PG_ADMIN")) {
    return null;
  }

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

  // Form validation on submit
  const validateForm = (): boolean => {
    const mobileErr = getMobileValidationError(mobile);
    const passwordErr = getPasswordValidationError(password);

    setClientErrors({
      mobile: mobileErr,
      password: passwordErr,
    });

    return !mobileErr && !passwordErr;
  };

  // Strictly enforce entry of only 10 digits
  const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    let digits = raw.replace(/\D/g, "");

    // If user pasted with 91 country code prefix (e.g. 12 digits starting with 91)
    if (digits.length === 12 && digits.startsWith("91")) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith("0")) {
      // If user pasted with leading 0
      digits = digits.slice(1);
    }

    // Hard limit to exactly 10 digits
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

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validateForm()) return;

    // Send normalized E.164 format (+91XXXXXXXXXX) to API
    const apiMobile = `+91${mobile.trim()}`;

    const result = await dispatch(
      loginThunk({
        mobile: apiMobile,
        password,
      }),
    );

    if (loginThunk.fulfilled.match(result)) {
      const userRole = result.payload.user?.role;
      if (userRole !== "SUPER_ADMIN" && userRole !== "PG_ADMIN") {
        dispatch(clearAuth());
        showErrorAlert("Access Denied", "This login is only for PG Admins.");
        return;
      }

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
      navigate(destination, { replace: true });
    } else if (loginThunk.rejected.match(result)) {
      const errMsg = result.payload || error || "";
      if (
        errMsg.includes("Access Denied") ||
        errMsg.includes("PG Admins") ||
        errMsg.includes("PG Administrators")
      ) {
        showErrorAlert("Access Denied", "This login is only for PG Admins.");
      }
    }
  };

  return (
    <div className="h-screen w-full flex flex-col lg:flex-row font-sans bg-[#FAF7F2] selection:bg-[#285F49]/20 selection:text-[#285F49] overflow-x-hidden overflow-y-auto lg:overflow-hidden">
      {/* ============================================================== */}
      {/* LEFT SECTION (approx. 56% width on desktop)                     */}
      {/* Premium Property Showcase - Natural, Crisp & Breathable        */}
      {/* ============================================================== */}
      <section
        className="w-full lg:w-[56%] xl:w-[57%] h-auto lg:h-full relative shrink-0 flex flex-col justify-between p-6 sm:p-10 lg:p-12 xl:p-14 pb-10 sm:pb-12 lg:pb-14 xl:pb-16 overflow-hidden text-white"
        aria-label="Residoz Property Showcase"
      >
        {/* Full-bleed background property hero image - completely direct, natural and crystal clear */}
        <img
          src={heroImg}
          alt="Luxury Residential Property"
          className="absolute inset-0 w-full h-full object-cover object-[75%_center] select-none"
        />

        {/* Subtle dark gradient restricted strictly behind the text region for sharp contrast against illuminated areas */}
        <div className="absolute inset-y-0 left-0 w-full sm:w-[56%] lg:w-[48%] bg-gradient-to-r from-black/65 via-black/35 via-70% to-transparent pointer-events-none" />

        {/* LEFT TOP: Residoz Brand Logo & Tagline */}
        <header className="relative z-10 flex items-center gap-3">
          <img
            src={logoTransparent}
            alt="Residoz Logo"
            className="h-10 sm:h-11 w-auto object-contain drop-shadow-md"
          />
          <div className="flex flex-col">
            <span className="text-2xl sm:text-[26px] font-black tracking-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] leading-none">
              Residoz
            </span>
            <span className="text-[11px] font-semibold tracking-wide text-emerald-300 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] mt-1">
              Smarter PG Management
            </span>
          </div>
        </header>

        {/* LEFT CENTER: Main Headline, Description & 4 Feature Highlights */}
        <div className="relative z-10 my-8 sm:my-10 lg:my-auto max-w-[460px]">
          {/* Main Headline with generous breathing room and adjusted scale */}
          <h1 className="text-2xl sm:text-3xl lg:text-[34px] xl:text-[38px] font-black tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] leading-[1.18]">
            Simplify Your{" "}
            <span className="text-[#34d399] drop-shadow-[0_2px_12px_rgba(52,211,153,0.45)] inline-block">
              PG Management
            </span>
          </h1>

          {/* Description with enhanced legibility */}
          <p className="text-white/95 text-sm sm:text-base font-normal mt-3 mb-6 sm:mb-7 leading-relaxed drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
            Manage properties, residents, rooms and finances — all in one place.
          </p>

          {/* 4 Feature Highlights */}
          <div className="space-y-3.5">
            {/* Feature 1: Property Management */}
            <div className="flex items-center gap-3.5 group">
              <div className="w-10 h-10 rounded-xl bg-white/[0.12] backdrop-blur-md border border-white/[0.22] flex items-center justify-center text-emerald-300 shrink-0 shadow-sm transition-colors group-hover:bg-white/[0.20] group-hover:border-emerald-400/50">
                <Building2 size={19} strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                  Property Management
                </h3>
                <p className="text-xs text-slate-200/90 font-medium mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                  Manage your PG properties easily.
                </p>
              </div>
            </div>

            {/* Feature 2: Resident Tracking */}
            <div className="flex items-center gap-3.5 group">
              <div className="w-10 h-10 rounded-xl bg-white/[0.12] backdrop-blur-md border border-white/[0.22] flex items-center justify-center text-emerald-300 shrink-0 shadow-sm transition-colors group-hover:bg-white/[0.20] group-hover:border-emerald-400/50">
                <Users size={19} strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                  Resident Tracking
                </h3>
                <p className="text-xs text-slate-200/90 font-medium mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                  Keep your residents organized.
                </p>
              </div>
            </div>

            {/* Feature 3: Rent & Deposits */}
            <div className="flex items-center gap-3.5 group">
              <div className="w-10 h-10 rounded-xl bg-white/[0.12] backdrop-blur-md border border-white/[0.22] flex items-center justify-center text-emerald-300 shrink-0 shadow-sm transition-colors group-hover:bg-white/[0.20] group-hover:border-emerald-400/50">
                <IndianRupee size={19} strokeWidth={2.4} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                  Rent & Deposits
                </h3>
                <p className="text-xs text-slate-200/90 font-medium mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                  Track collections and payments.
                </p>
              </div>
            </div>

            {/* Feature 4: Secure & Reliable */}
            <div className="flex items-center gap-3.5 group">
              <div className="w-10 h-10 rounded-xl bg-white/[0.12] backdrop-blur-md border border-white/[0.22] flex items-center justify-center text-emerald-300 shrink-0 shadow-sm transition-colors group-hover:bg-white/[0.20] group-hover:border-emerald-400/50">
                <ShieldCheck size={19} strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                  Secure & Reliable
                </h3>
                <p className="text-xs text-slate-200/90 font-medium mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                  Your data stays protected.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* LEFT BOTTOM: Copyright Notice with ample bottom breathing room */}
        <footer className="relative z-10 pt-6 pb-2 text-xs text-white/75 font-normal drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
          © 2026 Residoz. All rights reserved.
        </footer>
      </section>

      {/* ============================================================== */}
      {/* RIGHT SECTION (approx. 44% width on desktop)                    */}
      {/* Warm Off-White Canvas with Centered Premium White Login Card   */}
      {/* ============================================================== */}
      <section
        className="w-full lg:w-[44%] xl:w-[43%] min-h-full flex-1 bg-[#FAF7F2] relative flex flex-col justify-center items-center p-6 sm:p-10 lg:p-8 xl:p-12 overflow-hidden"
        aria-label="Admin Sign In"
      >
        {/* Subtle Decorative Botanical Leaf Watermark in Bottom-Right Corner */}
        <svg
          className="absolute -bottom-8 -right-8 w-48 h-48 sm:w-60 sm:h-60 text-[#285F49]/[0.07] pointer-events-none select-none"
          viewBox="0 0 200 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M170 200C170 140 120 90 60 90C60 150 110 200 170 200Z"
            fill="currentColor"
          />
          <path
            d="M200 160C200 110 160 70 110 70C110 120 150 160 200 160Z"
            fill="currentColor"
            fillOpacity="0.75"
          />
          <path
            d="M130 190C130 155 100 125 65 125C65 160 95 190 130 190Z"
            fill="currentColor"
            fillOpacity="0.5"
          />
        </svg>

        {/* Centered Premium White Login Card */}
        <div className="w-full max-w-[420px] bg-white rounded-3xl p-7 sm:p-9 border border-[#EDE5DC] shadow-[0_12px_40px_-10px_rgba(0,0,0,0.06),0_4px_16px_rgba(0,0,0,0.02)] relative z-10 my-auto">
          {/* Card Top Brand Logo */}
          <div className="flex items-center gap-3">
            <img
              src={logoTransparent}
              alt="Residoz Logo"
              className="h-10 sm:h-11 w-auto object-contain"
            />
            <div className="flex flex-col">
              <span className="text-2xl sm:text-[25px] font-black tracking-tight text-[#111827] leading-none">
                Residoz
              </span>
              <span className="text-[11px] font-medium tracking-wide text-slate-500 mt-1">
                Smarter PG Management
              </span>
            </div>
          </div>

          {/* Heading & Subtitle */}
          <div className="mt-5 mb-5">
            <h2 className="text-2xl sm:text-[25px] font-black text-[#111827] tracking-tight leading-tight">
              Welcome back
            </h2>
            <p className="text-xs text-slate-500 mt-1 font-normal">
              Sign in to your PG admin account to continue.
            </p>
          </div>

          {/* API Error Notification */}
          {error && (
            <div
              className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 animate-in fade-in space-y-1"
              role="alert"
              id="auth-error-alert"
            >
              <div className="flex items-start gap-2">
                <AlertCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1 text-[11px] leading-relaxed">
                  <strong className="block font-semibold text-rose-900">
                    Authentication Notice
                  </strong>
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => dispatch(clearAuthError())}
                  className="text-rose-500 hover:text-rose-800 p-0.5 cursor-pointer"
                  aria-label="Dismiss error"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Login Form */}
          <form
            id="login-form"
            name="login"
            method="POST"
            action="#"
            className="space-y-3.5"
            onSubmit={handleSubmit}
            autoComplete="on"
          >
            {/* Mobile Number Field */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-mobile"
                  className="block text-xs font-bold text-slate-700"
                >
                  Mobile number
                </label>
                <span
                  className={`text-[10px] font-medium transition-colors ${mobile.length === 10 && !clientErrors.mobile
                      ? "text-[#285F49] font-bold"
                      : "text-slate-400"
                    }`}
                >
                  {mobile.length}/10 digits
                </span>
              </div>

              {/* Combined Country Code Selector + 10-Digit Mobile Input */}
              <div
                className={`flex items-center rounded-xl bg-white transition shadow-2xs border ${clientErrors.mobile
                    ? "border-rose-300 ring-2 ring-rose-500/15"
                    : mobile.length === 10 && !clientErrors.mobile
                      ? "border-[#285F49] ring-2 ring-[#285F49]/15"
                      : "border-[#E8E0D8] hover:border-slate-300 focus-within:border-[#285F49] focus-within:ring-2 focus-within:ring-[#285F49]/15"
                  }`}
              >
                {/* Country Code Pill (+91) */}
                <div className="flex items-center gap-1.5 px-3 py-2.5 bg-[#FAF7F2] border-r border-[#E8E0D8] text-xs font-bold text-slate-700 select-none shrink-0 rounded-l-xl">
                  <Phone size={13} className="text-slate-500" />
                  <span>+91</span>
                  <ChevronDown size={11} className="text-slate-400" />
                </div>

                {/* Actual Mobile Input */}
                <input
                  id="login-mobile"
                  name="username"
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={10}
                  value={mobile}
                  onChange={handleMobileChange}
                  onBlur={handleMobileBlur}
                  placeholder="Enter 10 digit mobile number"
                  autoComplete="username"
                  disabled={isLoading}
                  aria-invalid={Boolean(clientErrors.mobile)}
                  aria-describedby={clientErrors.mobile ? "mobile-error" : undefined}
                  className="w-full h-11 px-3 text-xs sm:text-sm font-medium tracking-wide text-[#111827] placeholder:text-slate-400 placeholder:tracking-normal placeholder:font-normal focus:outline-none bg-transparent rounded-r-xl disabled:bg-slate-50"
                />

                {/* Valid checkmark indicator */}
                {mobile.length === 10 && !clientErrors.mobile && (
                  <div className="pr-3 text-[#285F49] pointer-events-none animate-in fade-in duration-150 shrink-0">
                    <CheckCircle2 size={16} />
                  </div>
                )}
              </div>

              {clientErrors.mobile && (
                <p
                  id="mobile-error"
                  className="text-[11px] text-rose-600 flex items-center gap-1 mt-0.5 font-medium animate-in fade-in duration-150"
                  role="alert"
                >
                  <AlertCircle size={11} className="shrink-0" /> {clientErrors.mobile}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div className="space-y-1">
              <label
                htmlFor="login-password"
                className="block text-xs font-bold text-slate-700"
              >
                Password
              </label>

              <div
                className={`relative flex items-center rounded-xl bg-white transition shadow-2xs border ${clientErrors.password
                    ? "border-rose-300 ring-2 ring-rose-500/15"
                    : "border-[#E8E0D8] hover:border-slate-300 focus-within:border-[#285F49] focus-within:ring-2 focus-within:ring-[#285F49]/15"
                  }`}
              >
                <div className="absolute left-3.5 text-slate-400 pointer-events-none flex items-center justify-center">
                  <Lock size={15} />
                </div>
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (clientErrors.password) {
                      setClientErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  disabled={isLoading}
                  aria-invalid={Boolean(clientErrors.password)}
                  aria-describedby={clientErrors.password ? "password-error" : undefined}
                  className="w-full h-11 pl-10 pr-10 text-xs sm:text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none bg-transparent rounded-xl disabled:bg-slate-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 p-1 cursor-pointer transition"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {clientErrors.password && (
                <p
                  id="password-error"
                  className="text-[11px] text-rose-600 flex items-center gap-1 mt-0.5"
                  role="alert"
                >
                  <AlertCircle size={11} /> {clientErrors.password}
                </p>
              )}
            </div>

            {/* Remember Password Checkbox & Forgot Password Link */}
            <div className="flex items-center justify-between pt-0.5">
              <label
                htmlFor="remember-password"
                className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-600 hover:text-[#111827] transition"
              >
                <input
                  type="checkbox"
                  id="remember-password"
                  name="remember"
                  checked={rememberPassword}
                  onChange={(e) => setRememberPassword(e.target.checked)}
                  className="w-4 h-4 rounded border-[#E8E0D8] text-[#285F49] focus:ring-[#285F49] cursor-pointer accent-[#285F49]"
                />
                <span className="font-medium text-slate-700">Remember password</span>
              </label>

              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-xs font-semibold text-[#285F49] hover:underline transition cursor-pointer"
                id="forgot-password-link"
              >
                Forgot password?
              </button>
            </div>

            {/* Full-width Forest-Green Sign In Button */}
            <button
              type="submit"
              disabled={isLoading}
              id="login-submit-btn"
              className="w-full h-11 bg-[#20513D] hover:bg-[#184030] active:bg-[#123125] text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-md shadow-[#20513D]/25 transition duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-2"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* OR Divider */}
          <div className="relative my-4 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#EDE5DC]" />
            </div>
            <div className="relative bg-white px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 select-none">
              OR
            </div>
          </div>

          {/* Security Guarantee Banner */}
          <div className="rounded-2xl bg-[#EEF7F2] border border-[#D5EADB] p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-100/70 text-[#20513D] flex items-center justify-center shrink-0">
              <ShieldCheck size={18} strokeWidth={2.2} />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold text-slate-800 leading-tight">
                Secure access to your Residoz account
              </p>
              <p className="text-[11px] text-slate-500 font-normal mt-0.5">
                Your data is protected and encrypted
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-modal-title"
          className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-[#E8E0D8] space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#FAF7F2] text-[#285F49] border border-[#E8E0D8] flex items-center justify-center">
                  <KeyRound size={17} />
                </div>
                <h3 id="forgot-modal-title" className="text-base font-bold text-[#111827]">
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
                <div className="w-12 h-12 rounded-full bg-[#FAF7F2] text-[#285F49] flex items-center justify-center mx-auto border border-[#E8E0D8]">
                  <CheckCircle2 size={26} />
                </div>
                <h4 className="text-sm font-bold text-[#111827]">OTP Code Sent</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  We have dispatched a verification code to{" "}
                  <strong className="text-[#111827]">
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
                  className="w-full h-10 bg-[#20513D] hover:bg-[#184030] text-white rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                  Return to Login
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-slate-500 leading-relaxed">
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
                    className="w-full h-11 bg-white border border-[#E8E0D8] rounded-xl pl-10 pr-3 text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="flex-1 h-10 bg-[#FAF7F2] hover:bg-[#EDE5DC] text-[#111827] border border-[#E8E0D8] rounded-xl text-xs font-medium transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setForgotSubmitted(true)}
                    className="flex-1 h-10 bg-[#20513D] hover:bg-[#184030] text-white rounded-xl text-xs font-semibold transition cursor-pointer shadow-sm shadow-[#20513D]/20"
                  >
                    Send OTP
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
