import { usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SharedPageProps } from '@/types';

type FlashType = 'success' | 'error' | 'warning' | 'info';

const styles: Record<FlashType, { wrapper: string; icon: typeof CheckCircle2 }> = {
    success: {
        wrapper: 'border-emerald/25 bg-emerald-soft text-emerald',
        icon: CheckCircle2,
    },
    error: {
        wrapper: 'border-danger/25 bg-danger-soft text-danger',
        icon: XCircle,
    },
    warning: {
        wrapper: 'border-gold/30 bg-gold-soft text-[#8A5D12]',
        icon: AlertTriangle,
    },
    info: {
        wrapper: 'border-primary/20 bg-primary/8 text-primary',
        icon: Info,
    },
};

export function FlashBanner({ statusMessage }: { statusMessage?: string | null }) {
    const { flash } = usePage<SharedPageProps>().props;
    const [dismissedKey, setDismissedKey] = useState<string | null>(null);

    const active: { type: FlashType; message: string } | null = flash.error
        ? { type: 'error', message: flash.error }
        : flash.warning
          ? { type: 'warning', message: flash.warning }
          : flash.success
            ? { type: 'success', message: flash.success }
            : flash.info
              ? { type: 'info', message: flash.info }
              : statusMessage
                ? { type: 'success', message: statusMessage }
                : null;

    const currentKey = active ? `${active.type}:${active.message}` : null;

    useEffect(() => {
        setDismissedKey(null);
    }, [currentKey]);

    const visible = Boolean(active && currentKey !== dismissedKey);

    return (
        <AnimatePresence>
            {visible && active && (
                <motion.div
                    key={currentKey}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22 }}
                    role="alert"
                    className={`mb-5 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm ${styles[active.type].wrapper}`}
                >
                    {(() => {
                        const Icon = styles[active.type].icon;
                        return <Icon className="mt-0.5 size-4 shrink-0" />;
                    })()}
                    <p className="flex-1 leading-relaxed font-medium">{active.message}</p>
                    <button
                        type="button"
                        onClick={() => setDismissedKey(currentKey)}
                        aria-label="Tutup pemberitahuan"
                        className="rounded-md p-0.5 opacity-70 transition-opacity hover:opacity-100"
                    >
                        <X className="size-4" />
                    </button>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
