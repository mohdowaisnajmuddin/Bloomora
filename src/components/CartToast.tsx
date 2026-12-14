import { CheckCircle2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';

export function CartToast() {
  const { toastMessage, dismissToast, openDrawer } = useCart();

  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-sm w-[calc(100%-2rem)] sm:w-auto rounded-xl bg-[#100B21]/95 backdrop-blur-md border border-[#9671C7]/45 px-4 py-3 shadow-2xl flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <CheckCircle2 className="w-4 h-4 text-[#E8C6F5] shrink-0" aria-hidden="true" />
        <p className="text-xs sm:text-sm text-white truncate">{toastMessage}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            dismissToast();
            openDrawer();
          }}
          className="text-xs font-medium text-[#E8C6F5] hover:text-white underline underline-offset-2 cursor-pointer"
        >
          View
        </button>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="p-1 text-[#C9BDD9] hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
