import React from 'react';

export interface ToastItem {
  id: string;
  icon: string;
  title: string;
  subtitle?: string;
  animation?: 'from-top' | 'from-left' | 'from-right';
}

interface ToastZoneProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastZone: React.FC<ToastZoneProps> = ({ toasts, onDismiss }) => {
  return (
    <div className="fixed top-2 inset-x-0 z-[700] flex flex-col items-center gap-2 px-3 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          onClick={() => onDismiss(t.id)}
          className="pointer-events-auto w-[min(380px,94vw)] flex items-center gap-3 p-3 rounded-xl backdrop-blur-xl bg-[#13101E]/95 border border-[#A855F7]/40 shadow-[0_16px_38px_rgba(88,28,135,0.45)] cursor-pointer select-none transition-transform active:scale-98 animate-fade-up"
        >
          <span className="text-xl flex-shrink-0">{t.icon}</span>
          <div className="flex-1 min-w-0">
            <b className="block text-xs sm:text-sm font-bold text-[#F5F3FF] tracking-wide truncate">
              {t.title}
            </b>
            {t.subtitle && (
              <span className="block text-[11px] text-[#C084FC] mt-0.5 leading-snug">
                {t.subtitle}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
