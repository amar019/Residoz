import Swal from "sweetalert2";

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
    popup: "rounded-2xl shadow-xl border border-[#E8E0D8] font-sans text-xs bg-white text-[#111827]",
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
    iconColor: "#285F49",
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
    iconColor: "#e11d48",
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
    iconColor: "#285F49",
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
    confirmButtonColor: "#285F49", // FlatX Primary Green
    iconColor: "#285F49",
    customClass: {
      popup: "rounded-3xl border border-[#E8E0D8] font-sans p-6 bg-white",
      title: "text-lg font-bold text-[#111827]",
      htmlContainer: "text-xs text-slate-600",
      confirmButton: "px-5 py-2.5 rounded-xl font-bold text-xs shadow-md shadow-[#285F49]/20 hover:brightness-110",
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
    confirmButtonColor: "#e11d48", // Rose 600
    iconColor: "#f43f5e",
    customClass: {
      popup: "rounded-3xl border border-[#E8E0D8] font-sans p-6 bg-white",
      title: "text-lg font-bold text-[#111827]",
      htmlContainer: "text-xs text-slate-600",
      confirmButton: "px-5 py-2.5 rounded-xl font-bold text-xs shadow-md shadow-rose-600/20",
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
    confirmButtonColor: isDestructive ? "#e11d48" : "#285F49",
    cancelButtonColor: "#64748b",
    confirmButtonText,
    cancelButtonText,
    reverseButtons: true,
    focusCancel: isDestructive,
    iconColor: isDestructive ? "#f43f5e" : "#285F49",
    customClass: {
      popup: "rounded-3xl border border-[#E8E0D8] font-sans p-6 bg-white",
      title: "text-base font-bold text-[#111827]",
      htmlContainer: "text-xs text-slate-600",
      confirmButton:
        "px-5 py-2.5 rounded-xl font-bold text-xs shadow-md" +
        (isDestructive ? " shadow-rose-600/20" : " shadow-[#285F49]/20"),
      cancelButton: "px-4 py-2.5 rounded-xl font-semibold text-xs border border-[#E8E0D8] text-slate-700 bg-white hover:bg-slate-50",
    },
  });

  return result.isConfirmed;
};

export default Swal;
