import React, { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Headset, Phone, X } from "lucide-react";

interface LoginSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  reducedMotion?: boolean;
}

const SUPPORT_PHONE_DISPLAY = "+91 7744949305";
const SUPPORT_PHONE_HREF = "tel:+917744949305";

export const LoginSupportModal: React.FC<LoginSupportModalProps> = ({
  isOpen,
  onClose,
  reducedMotion = false,
}) => {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const scrollContainer = document.getElementById("login-scroll-container");
    const prevContainerOverflow = scrollContainer?.style.overflowY ?? "";
    const prevBodyOverflow = document.body.style.overflow;

    if (scrollContainer) {
      scrollContainer.style.overflowY = "hidden";
    }
    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      if (scrollContainer) {
        scrollContainer.style.overflowY = prevContainerOverflow;
      }
      document.body.style.overflow = prevBodyOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-support-title"
          aria-describedby="login-support-subtitle"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
        >
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: reducedMotion ? 0 : 0.2, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-[90vw] max-w-[380px] max-h-[90dvh] overflow-y-auto bg-white rounded-[20px] border border-[#E5EBE7] shadow-[0_20px_50px_rgba(24,57,44,0.16)] p-6 sm:p-7 text-center"
          >
            {/* Top-right Close (X) button */}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close support dialog"
              className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-[#18392C] hover:bg-[#F4F7F5] transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>

            {/* Support Icon inside soft green circular background */}
            <div className="w-14 h-14 rounded-full bg-[#EAF2EC] border border-[#C5E8D3] text-[#087C50] flex items-center justify-center mx-auto">
              <Headset size={26} strokeWidth={2} />
            </div>

            {/* Heading & Subtitle */}
            <h3
              id="login-support-title"
              className="mt-4 text-xl font-bold text-[#18392C] tracking-tight"
            >
              Need a little help?
            </h3>
            <p
              id="login-support-subtitle"
              className="mt-1.5 text-xs sm:text-sm text-[#64748B] leading-relaxed"
            >
              Our support team is here to help you.
            </p>

            {/* Contact Info Card */}
            <div className="mt-5 rounded-2xl bg-[#FAFBF8] border border-[#E5EBE7] px-4 py-3.5 space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#087C50]">
                Residoz Support Team
              </p>
              <p className="text-sm font-medium text-[#475569]">
                Phone:{" "}
                <a
                  href={SUPPORT_PHONE_HREF}
                  className="font-bold text-[#18392C] hover:text-[#087C50] underline decoration-[#087C50]/30 underline-offset-2 transition-colors"
                >
                  {SUPPORT_PHONE_DISPLAY}
                </a>
              </p>
            </div>

            {/* Actions */}
            <div className="mt-5 space-y-2.5">
              <a
                href={SUPPORT_PHONE_HREF}
                className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#087C50] hover:bg-[#06633F] active:bg-[#055234] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-[0_8px_18px_rgba(8,124,80,0.22)] transition-colors"
              >
                <Phone size={16} />
                <span>Call Support</span>
              </a>

              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-transparent hover:bg-[#F4F7F5] text-xs sm:text-sm font-semibold text-[#527163] hover:text-[#18392C] transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LoginSupportModal;
