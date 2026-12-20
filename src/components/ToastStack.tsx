import { useLab } from '../context/LabContext';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export function ToastStack() {
  const { toasts } = useLab();
  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex items-start gap-2.5 rounded-xl bg-[#11100E] text-[#EAE2D3] px-4 py-3 text-sm shadow-lg border border-[#EAE2D3]/18"
        >
          {t.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#D95F24] shrink-0 mt-0.5" />
          ) : t.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#fca5a5] shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-[#D95F24] shrink-0 mt-0.5" />
          )}
          <span className="leading-snug">{t.text}</span>
        </div>
      ))}
    </div>
  );
}
