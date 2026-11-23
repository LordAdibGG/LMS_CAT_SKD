import './bootstrap';
import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { MotionConfig } from 'framer-motion';
import type { ComponentType } from 'react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ToastProvider } from '@/components/common/ToastProvider';
import { TooltipProvider } from '@/components/ui/tooltip';

interface PageModule {
    default: ComponentType<Record<string, unknown>>;
}

const appName = import.meta.env.VITE_APP_NAME || 'AbdiPraja';
const pages = import.meta.glob<PageModule>('./pages/**/*.tsx');

createInertiaApp({
    title: (title) => (title ? `${title} — ${appName}` : `${appName} — Platform LMS & CAT CPNS Online`),
    resolve: async (name) => {
        const loader = pages[`./pages/${name}.tsx`];

        if (!loader) {
            throw new Error(`Inertia page not found: ./pages/${name}.tsx`);
        }

        const mod = await loader();
        return mod.default;
    },
    setup({ el, App, props }) {
        createRoot(el).render(
            <StrictMode>
                <MotionConfig reducedMotion="user">
                    <TooltipProvider delayDuration={200}>
                        <ToastProvider>
                            <App {...props} />
                        </ToastProvider>
                    </TooltipProvider>
                </MotionConfig>
            </StrictMode>,
        );
    },
    progress: {
        color: '#B83B2A',
        showSpinner: false,
    },
});
