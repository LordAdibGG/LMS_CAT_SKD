import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { createContext, type ReactNode, useCallback, useContext, useState } from 'react';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
    id: string;
    variant: ToastVariant;
    message: string;
}

interface ToastContextValue {
    pushToast: (variant: ToastVariant, message: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
    pushToast: () => {},
});

const variantStyles: Record<ToastVariant, { box: string; icon: typeof CheckCircle2 }> = {
    success: {
        box: 'border-emerald/25 bg-surface text-ink',
        icon: CheckCircle2,
    },
    error: {
        box: 'border-danger/30 bg-surface text-ink',
        icon: XCircle,
    },
    warning: {
        box: 'border-gold/35 bg-surface text-ink',
        icon: AlertTriangle,
    },
    info: {
        box: 'border-primary/20 bg-surface text-ink',
        icon: Info,
    },
};

const iconColors: Record<ToastVariant, string> = {
    success: 'text-emerald',
    error: 'text-danger',
    warning: 'text-gold',
    info: 'text-primary',
};

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    const removeToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const pushToast = useCallback(
        (variant: ToastVariant, message: string) => {
            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            setToasts((prev) => [...prev.slice(-3), { id, variant, message }]);
            window.setTimeout(() => removeToast(id), 4800);
        },
        [removeToast],
    );

    return (
        <ToastContext.Provider value={{ pushToast }}>
            {children}

            <div
                aria-live="polite"
                className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5 sm:top-20 sm:bottom-auto"
            >
                <AnimatePresence initial={false}>
                    {toasts.map((toast) => {
                        const Icon = variantStyles[toast.variant].icon;
                        return (
                            <motion.div
                                key={toast.id}
                                layout
                                initial={{ opacity: 0, y: -12, scale: 0.96 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, x: 24, scale: 0.96 }}
                                transition={{ duration: 0.22 }}
                                className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-[0_12px_32px_-8px_rgba(15,41,66,0.2)] ${variantStyles[toast.variant].box}`}
                            >
                                <Icon className={`mt-0.5 size-4.5 shrink-0 ${iconColors[toast.variant]}`} />
                                <p className="flex-1 text-sm leading-snug font-medium text-ink">{toast.message}</p>
                                <button
                                    type="button"
                                    onClick={() => removeToast(toast.id)}
                                    aria-label="Tutup notifikasi"
                                    className="rounded-md p-0.5 text-ink-subtle hover:bg-surface-subtle hover:text-ink"
                                >
                                    <X className="size-4" />
                                </button>
                            </motion.div>
                        );
                    })}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    return useContext(ToastContext);
}
