import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Info, X } from 'lucide-react';
import { useLab } from '../context/LabContext';
import { CheckmarkDraw } from './ui/CraftInteractions';

/**
 * Toast stack: notifications compress into a layered pile and expand smoothly on hover/tap.
 */
export function ToastStack() {
  const { toasts, dismissToast } = useLab();
  const [expanded, setExpanded] = useState(false);

  if (!toasts.length) return null;

  const reversed = [...toasts].reverse(); // newest first (front of stack)

  return (
    <div
      className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-3 right-3 sm:left-auto sm:right-5 sm:bottom-20 z-50 sm:w-[min(350px,calc(100vw-2rem))] pointer-events-none"
      role="status"
      aria-live="polite"
      onPointerEnter={() => setExpanded(true)}
      onPointerLeave={() => setExpanded(false)}
    >
      <div
        className="relative flex flex-col-reverse"
        style={{
          minHeight: expanded ? reversed.length * 68 : 66 + Math.min(2, reversed.length - 1) * 10,
        }}
      >
        <AnimatePresence initial={false}>
          {reversed.map((t, stackIdx) => {
            const collapsedOffset = Math.min(2, stackIdx) * 10;
            const collapsedScale = 1 - Math.min(2, stackIdx) * 0.055;
            const expandedOffset = stackIdx * 66;
            const y = expanded ? -expandedOffset : -collapsedOffset;
            const scale = expanded ? 1 : collapsedScale;
            const opacity = expanded ? 1 : stackIdx > 2 ? 0 : 1 - stackIdx * 0.16;

            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.92 }}
                animate={{ opacity, y, scale }}
                exit={{ opacity: 0, scale: 0.88, y: 16 }}
                transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                style={{ zIndex: reversed.length - stackIdx }}
                onClick={() => setExpanded((v) => !v)}
                className="pointer-events-auto absolute bottom-0 right-0 left-0 flex items-start gap-2.5 rounded-xl border border-[#EAE2D3]/18 bg-[#11100E] px-4 py-3 text-sm text-[#EAE2D3] shadow-2xl cursor-pointer"
              >
                {t.tone === 'success' ? (
                  <CheckmarkDraw size={18} color="#D95F24" strokeWidth={2.2} className="mt-0.5 shrink-0" />
                ) : t.tone === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-[#fca5a5] shrink-0 mt-0.5" />
                ) : (
                  <Info className="w-4 h-4 text-[#D95F24] shrink-0 mt-0.5" />
                )}
                <span className="flex-1 leading-snug text-[13px]">{t.text}</span>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={(e) => {
                    e.stopPropagation();
                    dismissToast(t.id);
                  }}
                  className="shrink-0 rounded-full p-0.5 text-[#C9C1B4]/70 transition hover:bg-[#24211C] hover:text-[#F5F1E8] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
