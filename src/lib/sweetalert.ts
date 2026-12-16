import Swal from "sweetalert2";
import { lightTheme } from "../constants/theme";

/**
 * Custom Residoz Toast Mixin
 * Provides non-intrusive top-right alerts with brand typography and styling.
 */
export const Toast = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timer: 3500,
  timerProgressBar: true,
  didOpen: (toast) => {
    toast.onmouseenter = Swal.stopTimer;
    toast.onmouseleave = Swal.resumeTimer;
  },
  customClass: {
    popup: "rounded-2xl shadow-xl border border-[#D9DED7] font-sans text-xs bg-[#FBF9F3] text-[#17251D]",
  },
});

/**
 * Display a top-end success toast
 */
export const showToastSuccess = (title: string, text?: string) => {
  return Toast.fire({
    icon: "success",
    title,
    text,
    iconColor: lightTheme.primary,
  });
};

/**
 * Display a top-end error toast
 */
export const showToastError = (title: string, text?: string) => {
  return Toast.fire({
    icon: "error",
    title,
    text,
    iconColor: lightTheme.danger,
  });
};

/**
 * Display a top-end info toast
 */
export const showToastInfo = (title: string, text?: string) => {
  return Toast.fire({
    icon: "info",
    title,
    text,
    iconColor: lightTheme.primary,
  });
};

/**
 * Display a prominent SweetAlert2 success modal
 */
export const showSuccessAlert = (title: string, htmlOrText?: string) => {
  return Swal.fire({
    icon: "success",
    title,
    html: htmlOrText,
    confirmButtonText: "Great, Got It",
    confirmButtonColor: lightTheme.primary, // Residoz Primary Deep Fern
    iconColor: lightTheme.primary,
    customClass: {
      popup: "rounded-3xl border border-[#D9DED7] font-sans p-6 bg-[#FBF9F3]",
      title: "text-lg font-bold text-[#17251D]",
      htmlContainer: "text-xs text-[#647168]",
      confirmButton: "px-5 py-2.5 rounded-xl font-bold text-xs text-[#FDFCF8] shadow-md shadow-[#28513D]/20 hover:brightness-110",
    },
  });
};

/**
 * Display a prominent SweetAlert2 error modal
 */
export const showErrorAlert = (title: string, htmlOrText?: string) => {
  return Swal.fire({
    icon: "error",
    title,
    html: htmlOrText || "An unexpected error occurred. Please try again.",
    confirmButtonText: "Dismiss",
    confirmButtonColor: lightTheme.danger, // Residoz Muted Terracotta
    iconColor: lightTheme.danger,
    customClass: {
      popup: "rounded-3xl border border-[#D9DED7] font-sans p-6 bg-[#FBF9F3]",
      title: "text-lg font-bold text-[#17251D]",
      htmlContainer: "text-xs text-[#647168]",
      confirmButton: "px-5 py-2.5 rounded-xl font-bold text-xs text-[#FDFCF8] shadow-md shadow-[#A64A42]/20",
    },
  });
};

/**
 * Display a SweetAlert2 confirmation dialog
 * Returns true if confirmed, false otherwise.
 */
export const showConfirmDialog = async ({
  title,
  text,
  confirmButtonText = "Yes, proceed",
  cancelButtonText = "Cancel",
  isDestructive = false,
}: {
  title: string;
  text?: string;
  confirmButtonText?: string;
  cancelButtonText?: string;
  isDestructive?: boolean;
}): Promise<boolean> => {
  const result = await Swal.fire({
    title,
    text,
    icon: isDestructive ? "warning" : "question",
    showCancelButton: true,
    confirmButtonColor: isDestructive ? lightTheme.danger : lightTheme.primary,
    cancelButtonColor: lightTheme.text2,
    confirmButtonText,
    cancelButtonText,
    reverseButtons: true,
    focusCancel: isDestructive,
    iconColor: isDestructive ? lightTheme.danger : lightTheme.primary,
    customClass: {
      popup: "rounded-3xl border border-[#D9DED7] font-sans p-6 bg-[#FBF9F3]",
      title: "text-base font-bold text-[#17251D]",
      htmlContainer: "text-xs text-[#647168]",
      confirmButton:
        "px-5 py-2.5 rounded-xl font-bold text-xs text-[#FDFCF8] shadow-md" +
        (isDestructive ? " shadow-[#A64A42]/20" : " shadow-[#28513D]/20"),
      cancelButton: "px-4 py-2.5 rounded-xl font-semibold text-xs border border-[#D9DED7] text-[#17251D] bg-[#FBF9F3] hover:bg-[#F5F1E8]",
    },
  });

  return result.isConfirmed;
};

export default Swal;
