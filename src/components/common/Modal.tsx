import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ComponentType<{ size?: number; className?: string }> | React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string; // Tailwind class, e.g. "max-w-md", "max-w-lg", "max-w-xl", "max-w-2xl", "max-w-3xl", "max-w-4xl"
  widthStyle?: string; // Custom inline width, e.g. "min(600px, calc(100vw - 32px))"
  maxHeight?: string;
  preventClose?: boolean;
  className?: string;
  contentClassName?: string;
  headerClassName?: string;
  headerExtra?: React.ReactNode;
  hideHeader?: boolean;
  hideCloseButton?: boolean;
  ariaLabelledBy?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon: IconOrElement,
  children,
  footer,
  maxWidth = "max-w-lg",
  widthStyle,
  maxHeight = "calc(100vh - 40px)",
  preventClose = false,
  className = "",
  contentClassName = "",
  headerClassName = "",
  headerExtra,
  hideHeader = false,
  hideCloseButton = false,
  ariaLabelledBy,
}) => {
  // Lock background scroll when modal is active
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !preventClose) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, preventClose, onClose]);

  if (!isOpen) return null;

  const renderIcon = () => {
    if (!IconOrElement) return null;
    if (React.isValidElement(IconOrElement)) {
      return IconOrElement;
    }
    const IconComponent = IconOrElement as React.ComponentType<{ size?: number; className?: string }>;
    return <IconComponent size={18} />;
  };

  const modalNode = (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        backgroundColor: "rgba(15, 23, 42, 0.45)",
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)",
      }}
      className="flex items-center justify-center p-3 sm:p-5 md:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget && !preventClose) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={ariaLabelledBy}
    >
      <div
        className={`relative w-[calc(100vw-32px)] sm:w-full ${maxWidth} bg-white rounded-[20px] shadow-2xl shadow-slate-900/25 border border-slate-100 overflow-hidden flex flex-col my-auto animate-in fade-in zoom-in-95 duration-150 ${className}`}
        style={{
          width: widthStyle,
          maxHeight,
          height: "auto",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        {!hideHeader && (
          <div
            className={`flex items-center justify-between px-6 py-4.5 border-b border-[#D9DED7] bg-white shrink-0 sticky top-0 z-10 ${headerClassName}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {IconOrElement && (
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-[#28513D] border border-emerald-100/60 flex items-center justify-center shrink-0">
                  {renderIcon()}
                </div>
              )}
              <div className="min-w-0">
                {title && (
                  <h2
                    id={ariaLabelledBy}
                    className="text-[17px] font-bold text-[#17251D] tracking-tight truncate leading-tight"
                  >
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 ml-3">
              {headerExtra}
              {!hideCloseButton && (
                <button
                  type="button"
                  onClick={onClose}
                  disabled={preventClose}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                  aria-label="Close dialog"
                >
                  <X size={18} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Content Body */}
        <div className={`flex-1 min-h-0 overflow-y-auto custom-scrollbar ${contentClassName}`}>
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="px-6 py-4 border-t border-[#D9DED7] bg-white flex items-center justify-end gap-3 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
};

export default Modal;

