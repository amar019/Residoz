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
} from "lucide-react";

import heroImg from "../../../assets/Hero1.png";
import logoImg from "../../../assets/Logo.jpeg";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import { loginThunk } from "../authThunks";
import { clearAuthError } from "../authSlice";
import { ResidentRegisterModal } from "../../resident/components/ResidentRegisterModal";

// Custom hook to cleanly strip black background from Logo.jpeg for crisp rendering on white/dark
function useProcessedLogo(src: string) {
  const [processedSrc, setProcessedSrc] = useState<string>(src);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src;
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);

        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // Determine black background luminance threshold
          const maxVal = Math.max(r, g, b);
          if (maxVal < 40) {
            data[i + 3] = Math.round((maxVal / 40) * data[i + 3]);
          }
        }

        ctx.putImageData(imgData, 0, 0);
        setProcessedSrc(canvas.toDataURL("image/png"));
      } catch {
        // Fallback to original image if canvas manipulation is blocked
        setProcessedSrc(src);
      }
    };
  }, [src]);

  return processedSrc;
}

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
  const [showResidentRegisterModal, setShowResidentRegisterModal] = useState(false);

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

  // If already authenticated or on successful login, directly navigate to dashboard, admin, or resident
  useEffect(() => {
    if (isAuthenticated) {
      const destination =
        user?.role === "SUPER_ADMIN"
          ? "/admin"
          : user?.role === "PG_USER"
          ? "/resident"
          : "/dashboard";
      navigate(destination, { replace: true });
    }
  }, [isAuthenticated, user?.role, navigate]);

  if (isAuthenticated) {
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
    let raw = e.target.value;
    // Extract only digits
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

    // Dynamic real-time validation feedback once 10 digits reached or if error already visible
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

      console.log("Login successful:", result.payload.user);
      const destination =
        result.payload.user.role === "SUPER_ADMIN"
          ? "/admin"
          : result.payload.user.role === "PG_USER"
          ? "/resident"
          : "/dashboard";
      navigate(destination, { replace: true });
    }
  };

  return (
    <div className="h-screen w-full flex flex-col lg:flex-row font-sans bg-white selection:bg-emerald-100 selection:text-emerald-900 overflow-hidden">

      {/* ============================================================== */}
      {/* LEFT PANEL — Property Showcase (50% split)                    */}
      {/* ============================================================== */}
      <section
        className="w-full lg:w-1/2 h-56 sm:h-72 lg:h-full flex-shrink-0 relative overflow-hidden bg-slate-950"
        aria-label="Residoz Property Showcase"
      >
        <img
          src={heroImg}
          alt="Residoz Property Showcase"
          className="w-full h-full object-cover object-[70%_center] block select-none"
        />
      </section>

      {/* ============================================================== */}
      {/* RIGHT PANEL — Login Form (50% split, strictly fits viewport)   */}
      {/* ============================================================== */}
      <section className="w-full lg:w-1/2 h-full bg-white flex flex-col justify-between px-6 py-4 sm:px-10 sm:py-6 lg:px-12 lg:py-6 xl:px-16 xl:py-7 overflow-hidden">

        {/* Form Container: Centered vertically and horizontally */}
        <div className="w-full max-w-[390px] mx-auto my-auto">
          {/* Residoz Brand Logo at top of form */}
              <div className="flex items-center gap-3 mb-4 sm:mb-5">
                <img
                  src={logoTransparent}
                  alt="Residoz Logo"
                  className="h-11 sm:h-12 w-auto object-contain"
                />
                <div className="flex flex-col">
                  <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-none">
                    Residoz
                  </span>
                  <span className="text-[11px] font-medium tracking-wide text-slate-500 mt-1">
                    Smarter PG Management
                  </span>
                </div>
              </div>

              {/* Form Title & Subtitle */}
              <div className="mb-4 sm:mb-5">
                <h2 className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight leading-tight">
                  Welcome back
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 font-normal">
                  Sign in to manage your property.
                </p>
              </div>

              {/* API Error Alert */}
              {error && (
                <div
                  className="mb-3.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 animate-in fade-in space-y-1.5"
                  role="alert"
                  id="auth-error-alert"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle size={15} className="text-rose-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1 leading-relaxed text-[11px]">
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

              {/* Main Login Form */}
              <form
                id="login-form"
                name="login"
                method="POST"
                action="#"
                className="space-y-3.5"
                onSubmit={handleSubmit}
                autoComplete="on"
              >
                {/* Mobile Number Input */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-mobile" className="block text-xs font-semibold text-slate-800">
                      Mobile number
                    </label>
                    <span
                      className={`text-[10px] font-medium transition-colors ${
                        mobile.length === 10 && !clientErrors.mobile
                          ? "text-emerald-600 font-semibold"
                          : "text-slate-400"
                      }`}
                    >
                      {mobile.length}/10 digits
                    </span>
                  </div>
                  <div className="relative flex items-center group">
                    {/* Fixed +91 country prefix badge with Phone icon */}
                    <div className="absolute left-3 flex items-center gap-1.5 pointer-events-none select-none z-10">
                      <Phone
                        size={15}
                        className={`transition-colors duration-150 ${
                          clientErrors.mobile
                            ? "text-rose-500"
                            : mobile.length === 10 && !clientErrors.mobile
                            ? "text-emerald-600"
                            : "text-slate-400 group-focus-within:text-emerald-600"
                        }`}
                      />
                      <span className="text-xs font-bold text-slate-700 pl-1 border-r border-slate-200 pr-2">
                        +91
                      </span>
                    </div>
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
                      placeholder="Enter 10-digit number"
                      autoComplete="username"
                      disabled={isLoading}
                      aria-invalid={Boolean(clientErrors.mobile)}
                      aria-describedby={clientErrors.mobile ? "mobile-error" : undefined}
                      className={`w-full h-11 bg-white rounded-xl pl-20 pr-10 text-sm font-medium tracking-wide text-slate-900 placeholder:text-slate-400 placeholder:tracking-normal placeholder:font-normal focus:outline-none transition shadow-2xs disabled:bg-slate-50 ${
                        clientErrors.mobile
                          ? "border border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
                          : mobile.length === 10 && !clientErrors.mobile
                          ? "border border-emerald-500 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15"
                          : "border border-slate-200 hover:border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15"
                      }`}
                    />
                    {/* Visual checkmark badge when 10 valid digits entered */}
                    {mobile.length === 10 && !clientErrors.mobile && (
                      <div className="absolute right-3.5 text-emerald-600 pointer-events-none animate-in fade-in duration-150">
                        <CheckCircle2 size={16} />
                      </div>
                    )}
                  </div>
                  {clientErrors.mobile && (
                    <p id="mobile-error" className="text-[11px] text-rose-600 flex items-center gap-1 mt-0.5 font-medium animate-in fade-in duration-150" role="alert">
                      <AlertCircle size={11} className="flex-shrink-0" /> {clientErrors.mobile}
                    </p>
                  )}
                </div>

                {/* Password Input */}
                <div className="space-y-1">
                  <label htmlFor="login-password" className="block text-xs font-semibold text-slate-800">
                    Password
                  </label>
                  <div className="relative flex items-center">
                    <div className="absolute left-3.5 text-slate-400 pointer-events-none flex items-center justify-center">
                      <Lock size={16} />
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
                      className="w-full h-11 bg-white border border-slate-200 rounded-xl pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition shadow-2xs disabled:bg-slate-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3.5 text-slate-400 hover:text-slate-600 p-1 cursor-pointer transition"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {clientErrors.password && (
                    <p id="password-error" className="text-[11px] text-rose-600 flex items-center gap-1 mt-0.5" role="alert">
                      <AlertCircle size={11} /> {clientErrors.password}
                    </p>
                  )}
                </div>

                {/* Remember Password Checkbox & Forgot Password Link */}
                <div className="flex items-center justify-between pt-0.5">
                  <label
                    htmlFor="remember-password"
                    className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-600 hover:text-slate-900 transition"
                  >
                    <input
                      type="checkbox"
                      id="remember-password"
                      name="remember"
                      checked={rememberPassword}
                      onChange={(e) => setRememberPassword(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
                    />
                    <span className="font-medium">Remember password</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition cursor-pointer"
                    id="forgot-password-link"
                  >
                    Forgot password?
                  </button>
                </div>

                {/* Full-width Emerald Sign In Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  id="login-submit-btn"
                  className="w-full h-11 bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 shadow-xs transition duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-1"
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

              {/* Resident Self-Registration Callout */}
              <div className="pt-3 text-center">
                <button
                  type="button"
                  onClick={() => setShowResidentRegisterModal(true)}
                  className="text-xs text-emerald-700 hover:text-emerald-800 font-semibold hover:underline cursor-pointer inline-flex items-center gap-1.5 transition"
                >
                  <span>New Resident? Register with Tenant Code</span>
                  <ArrowRight size={13} />
                </button>
              </div>

              {/* Security Reassurance Message */}
              <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 pt-3 mt-3 border-t border-slate-100">
                <ShieldCheck size={15} className="text-emerald-600 flex-shrink-0" />
                <span>Secure access to your Residoz account</span>
              </div>
        </div>

        {/* Copyright Footer */}
        <footer className="text-[11px] text-slate-400 text-center py-1 flex-shrink-0">
          © 2026 Residoz. All rights reserved.
        </footer>
      </section>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-modal-title"
          className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl border border-slate-100 space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <KeyRound size={17} />
                </div>
                <h3 id="forgot-modal-title" className="text-base font-bold text-slate-900">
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
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 size={26} />
                </div>
                <h4 className="text-sm font-bold text-slate-900">OTP Code Sent</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  We have dispatched a verification code to{" "}
                  <strong className="text-slate-800">{forgotMobile || mobile || "your mobile"}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotModal(false);
                    setForgotSubmitted(false);
                  }}
                  className="w-full h-10 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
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
                    className="w-full h-11 bg-white border border-slate-200 rounded-xl pl-10 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="flex-1 h-10 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-medium transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setForgotSubmitted(true)}
                    className="flex-1 h-10 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
                  >
                    Send OTP
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Resident Self-Registration Modal */}
      <ResidentRegisterModal
        isOpen={showResidentRegisterModal}
        onClose={() => setShowResidentRegisterModal(false)}
        onSuccess={(regMobile) => {
          setMobile(regMobile);
        }}
      />
    </div>
  );
}
