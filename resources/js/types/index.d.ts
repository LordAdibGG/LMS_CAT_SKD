import type { Config as ZiggyConfig } from 'ziggy-js';

export type UserRole = 'admin' | 'guru' | 'siswa';

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role?: UserRole;
    role_label?: string;
    avatar_url?: string | null;
    is_active?: boolean;
    dashboard_url?: string;
}

export interface FlashMessages {
    success?: string | null;
    error?: string | null;
    warning?: string | null;
    info?: string | null;
}

export interface SharedPageProps {
    app: {
        name: string;
        timezone: string;
        locale: string;
    };
    auth: {
        user: AuthUser | null;
    };
    flash: FlashMessages;
    features: {
        googleOAuth: boolean;
        studentRegistration?: boolean;
    };
    [key: string]: unknown;
}

declare global {
    interface Window {
        Ziggy?: ZiggyConfig;
    }

    function route(
        name?: string,
        params?: Record<string, unknown> | Array<string | number> | string | number,
        absolute?: boolean,
        config?: ZiggyConfig,
    ): string;
}
