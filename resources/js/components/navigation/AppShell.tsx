import { Link, router, usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    ChevronLeft,
    ChevronRight,
    Clock,
    Home,
    Lock,
    LogOut,
    type LucideIcon,
    Menu,
    X,
} from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useToast } from '@/components/common/ToastProvider';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { getInitials } from '@/lib/google-links';
import { cn } from '@/lib/utils';
import type { SharedPageProps } from '@/types';

export interface NavItem {
    label: string;
    icon: LucideIcon;
    href?: string;
    activePattern?: string;
    badge?: string | number;
    phaseTag?: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export type ShellTheme = 'admin' | 'teacher' | 'student';

interface AppShellProps {
    theme: ShellTheme;
    roleBadge: string;
    navGroups: NavGroup[];
    pageTitle?: string;
    children: ReactNode;
}

const themeTokens: Record<
    ShellTheme,
    {
        sidebar: string;
        sidebarBorder: string;
        groupTitle: string;
        itemIdle: string;
        itemActive: string;
        itemLocked: string;
        invertedLogo: boolean;
        rolePill: string;
    }
> = {
    admin: {
        sidebar: 'bg-[#0F2942] text-white',
        sidebarBorder: 'border-white/10',
        groupTitle: 'text-white/45',
        itemIdle: 'text-white/75 hover:bg-white/8 hover:text-white',
        itemActive: 'bg-white/14 text-white font-semibold shadow-xs ring-1 ring-[#F4C774]/40',
        itemLocked: 'text-white/40 cursor-not-allowed',
        invertedLogo: true,
        rolePill: 'border-[#F4C774]/30 bg-[#F4C774]/12 text-[#F4C774]',
    },
    teacher: {
        sidebar: 'bg-[#163832] text-white',
        sidebarBorder: 'border-white/10',
        groupTitle: 'text-white/45',
        itemIdle: 'text-white/75 hover:bg-white/8 hover:text-white',
        itemActive: 'bg-white/14 text-white font-semibold shadow-xs ring-1 ring-[#6EE7B7]/35',
        itemLocked: 'text-white/40 cursor-not-allowed',
        invertedLogo: true,
        rolePill: 'border-[#6EE7B7]/30 bg-[#6EE7B7]/12 text-[#A7F3D0]',
    },
    student: {
        sidebar: 'bg-surface text-ink',
        sidebarBorder: 'border-border',
        groupTitle: 'text-ink-subtle',
        itemIdle: 'text-ink-muted hover:bg-surface-subtle hover:text-primary',
        itemActive: 'bg-primary text-white font-semibold shadow-xs',
        itemLocked: 'text-ink-subtle/60 cursor-not-allowed',
        invertedLogo: false,
        rolePill: 'border-primary/15 bg-primary/8 text-primary',
    },
};

function isCurrentPath(currentUrl: string, href?: string, activePattern?: string): boolean {
    if (!href) {
        return false;
    }

    const pathname = currentUrl.split('?')[0];
    if (activePattern) {
        return pathname.startsWith(activePattern);
    }

    try {
        const parsed = new URL(href, window.location.origin);
        return pathname === parsed.pathname;
    } catch {
        return pathname === href;
    }
}

export function AppShell({ theme, roleBadge, navGroups, pageTitle, children }: AppShellProps) {
    const page = usePage<SharedPageProps>();
    const { auth, flash, app } = page.props;
    const { pushToast } = useToast();
    const tokens = themeTokens[theme];

    const [mobileOpen, setMobileOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const lastFlashRef = useRef<string>('');

    useEffect(() => {
        const entries: Array<['success' | 'error' | 'warning' | 'info', string | null | undefined]> = [
            ['success', flash.success],
            ['error', flash.error],
            ['warning', flash.warning],
            ['info', flash.info],
        ];
        const key = entries.map(([k, v]) => `${k}:${v ?? ''}`).join('|');

        if (key !== lastFlashRef.current) {
            lastFlashRef.current = key;
            entries.forEach(([variant, message]) => {
                if (message) {
                    pushToast(variant, message);
                }
            });
        }
    }, [flash.success, flash.error, flash.warning, flash.info, pushToast]);

    const handleLogout = () => {
        router.post(route('logout'));
    };

    const renderNavContent = (isCompact: boolean, onNavigate?: () => void) => (
        <div className="flex h-full flex-col">
            <div className={cn('flex h-16 shrink-0 items-center justify-between border-b px-4', tokens.sidebarBorder)}>
                <Link
                    href={auth.user?.dashboard_url || route('home')}
                    onClick={onNavigate}
                    className="flex min-w-0 items-center gap-2 focus-visible:outline-none"
                >
                    <BrandLogo inverted={tokens.invertedLogo} showTagline={!isCompact} />
                </Link>
                {onNavigate && (
                    <button
                        type="button"
                        onClick={onNavigate}
                        aria-label="Tutup menu navigasi"
                        className={cn(
                            'flex size-9 items-center justify-center rounded-lg transition-colors',
                            tokens.invertedLogo
                                ? 'text-white/75 hover:bg-white/10 hover:text-white'
                                : 'text-ink-muted hover:bg-surface-subtle hover:text-ink',
                        )}
                    >
                        <X className="size-5" />
                    </button>
                )}
            </div>

            {!isCompact && (
                <div className="px-4 pt-4 pb-2">
                    <span
                        className={cn(
                            'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide',
                            tokens.rolePill,
                        )}
                    >
                        {roleBadge}
                    </span>
                </div>
            )}

            <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3" aria-label="Navigasi utama">
                {navGroups.map((group) => (
                    <div key={group.title}>
                        {!isCompact && (
                            <p
                                className={cn(
                                    'mb-1.5 px-2.5 text-[10.5px] font-bold uppercase tracking-[0.12em]',
                                    tokens.groupTitle,
                                )}
                            >
                                {group.title}
                            </p>
                        )}
                        <ul className="space-y-1">
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                const active = isCurrentPath(page.url, item.href, item.activePattern);

                                if (!item.href) {
                                    return (
                                        <li key={item.label}>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <div
                                                        aria-disabled="true"
                                                        className={cn(
                                                            'flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-sm select-none',
                                                            isCompact && 'justify-center px-2',
                                                            tokens.itemLocked,
                                                        )}
                                                    >
                                                        <span className="flex min-w-0 items-center gap-2.5">
                                                            <Icon className="size-4 shrink-0" />
                                                            {!isCompact && (
                                                                <span className="truncate">{item.label}</span>
                                                            )}
                                                        </span>
                                                        {!isCompact && (
                                                            <span className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium opacity-75">
                                                                <Lock className="size-2.5" />
                                                                {item.phaseTag ?? 'Segera'}
                                                            </span>
                                                        )}
                                                    </div>
                                                </TooltipTrigger>
                                                <TooltipContent side="right">
                                                    {item.label} — diimplementasikan pada {item.phaseTag ?? 'fase berikutnya'}
                                                </TooltipContent>
                                            </Tooltip>
                                        </li>
                                    );
                                }

                                const linkEl = (
                                    <Link
                                        href={item.href}
                                        onClick={onNavigate}
                                        aria-current={active ? 'page' : undefined}
                                        className={cn(
                                            'flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-all duration-150',
                                            isCompact && 'justify-center px-2',
                                            active ? tokens.itemActive : tokens.itemIdle,
                                        )}
                                    >
                                        <span className="flex min-w-0 items-center gap-2.5">
                                            <Icon className="size-4 shrink-0" />
                                            {!isCompact && <span className="truncate">{item.label}</span>}
                                        </span>
                                        {!isCompact && item.badge !== undefined && (
                                            <span className="tabular-nums-strict rounded-full bg-accent px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                                                {item.badge}
                                            </span>
                                        )}
                                    </Link>
                                );

                                return (
                                    <li key={item.label}>
                                        {isCompact ? (
                                            <Tooltip>
                                                <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                                                <TooltipContent side="right">{item.label}</TooltipContent>
                                            </Tooltip>
                                        ) : (
                                            linkEl
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>

            <div className={cn('shrink-0 border-t p-3', tokens.sidebarBorder)}>
                <button
                    type="button"
                    onClick={handleLogout}
                    className={cn(
                        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                        isCompact && 'justify-center px-2',
                        tokens.invertedLogo
                            ? 'text-white/75 hover:bg-white/10 hover:text-white'
                            : 'text-ink-muted hover:bg-danger-soft hover:text-danger',
                    )}
                >
                    <LogOut className="size-4 shrink-0" />
                    {!isCompact && <span>Keluar</span>}
                </button>
            </div>
        </div>
    );

    return (
        <div className="flex min-h-screen bg-canvas text-ink">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
            >
                Lewati ke konten utama
            </a>

            {/* Desktop Sidebar */}
            <aside
                className={cn(
                    'sticky top-0 hidden h-screen shrink-0 flex-col border-r transition-[width] duration-200 lg:flex',
                    tokens.sidebar,
                    tokens.sidebarBorder,
                    collapsed ? 'w-[4.5rem]' : 'w-64',
                )}
            >
                {renderNavContent(collapsed)}

                <button
                    type="button"
                    onClick={() => setCollapsed((prev) => !prev)}
                    aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
                    className="absolute top-20 -right-3 z-20 flex size-6 items-center justify-center rounded-full border border-border-strong bg-surface text-ink-muted shadow-xs transition-colors hover:text-primary"
                >
                    {collapsed ? <ChevronRight className="size-3.5" /> : <ChevronLeft className="size-3.5" />}
                </button>
            </aside>

            {/* Mobile Drawer */}
            <AnimatePresence>
                {mobileOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            onClick={() => setMobileOpen(false)}
                            className="fixed inset-0 z-40 bg-primary/50 backdrop-blur-[2px] lg:hidden"
                        />
                        <motion.aside
                            initial={{ x: '-100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '-100%' }}
                            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                            className={cn(
                                'fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] shadow-2xl lg:hidden',
                                tokens.sidebar,
                            )}
                        >
                            {renderNavContent(false, () => setMobileOpen(false))}
                        </motion.aside>
                    </>
                )}
            </AnimatePresence>

            {/* Main Workspace */}
            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            aria-label="Buka menu navigasi"
                            className="flex size-10 items-center justify-center rounded-lg border border-border bg-surface text-ink-muted hover:bg-surface-subtle hover:text-primary lg:hidden"
                        >
                            <Menu className="size-5" />
                        </button>
                        <div className="min-w-0">
                            <p className="truncate font-display text-sm font-bold text-primary sm:text-base">
                                {pageTitle || roleBadge}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="hidden items-center gap-1.5 rounded-lg border border-border bg-canvas px-2.5 py-1 font-mono text-xs text-ink-muted sm:inline-flex">
                            <Clock className="size-3.5 text-primary" />
                            {app.timezone}
                        </span>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button
                                    type="button"
                                    className="flex items-center gap-2.5 rounded-full border border-border bg-surface py-1 pr-3 pl-1 transition-colors hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                >
                                    <Avatar className="size-8">
                                        {auth.user?.avatar_url && (
                                            <AvatarImage src={auth.user.avatar_url} alt={auth.user.name} />
                                        )}
                                        <AvatarFallback>{getInitials(auth.user?.name)}</AvatarFallback>
                                    </Avatar>
                                    <div className="hidden text-left sm:block">
                                        <p className="max-w-36 truncate text-xs font-semibold text-ink">
                                            {auth.user?.name}
                                        </p>
                                        <p className="text-[11px] text-ink-subtle">{auth.user?.role_label}</p>
                                    </div>
                                </button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuLabel>
                                    <p className="truncate text-sm font-semibold text-ink">{auth.user?.name}</p>
                                    <p className="truncate text-xs font-normal text-ink-subtle">{auth.user?.email}</p>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link href={route('home')}>
                                        <Home className="size-4 text-ink-subtle" />
                                        Halaman Utama
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onSelect={handleLogout}
                                    className="text-danger focus:bg-danger-soft focus:text-danger"
                                >
                                    <LogOut className="size-4" />
                                    Keluar dari Akun
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </header>

                <main
                    id="main-content"
                    className="mx-auto w-full max-w-7xl min-w-0 flex-1 overflow-x-clip px-4 py-6 sm:px-6 lg:px-8"
                >
                    <PageTransition>{children}</PageTransition>
                </main>
            </div>
        </div>
    );
}
