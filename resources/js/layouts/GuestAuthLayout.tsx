import { Link } from '@inertiajs/react';
import { CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { FadeIn } from '@/components/motion/MotionPrimitives';

interface GuestAuthLayoutProps {
    title: string;
    subtitle: string;
    children: ReactNode;
}

export function GuestAuthLayout({ title, subtitle, children }: GuestAuthLayoutProps) {
    return (
        <div className="grid min-h-screen bg-canvas lg:grid-cols-12">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
            >
                Lewati ke formulir utama
            </a>

            {/* Left Institutional Panel (Desktop) */}
            <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary px-10 py-10 text-white lg:col-span-5 lg:flex xl:px-14">
                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.07]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
                        backgroundSize: '36px 36px',
                    }}
                />

                <div className="relative z-10">
                    <Link href={route('home')} className="inline-flex">
                        <BrandLogo inverted showTagline />
                    </Link>

                    <div className="mt-14 max-w-md">
                        <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-[#F4C774]">
                            LMS & Simulasi CAT SKD CPNS
                        </span>
                        <h2 className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-tight text-white">
                            Belajar terarah, berlatih dengan standar ujian nasional.
                        </h2>
                        <p className="mt-4 text-sm leading-relaxed text-white/75">
                            Satu akun terpadu untuk mengakses materi, modul PDF, video ajar, tugas bimbingan, dan
                            simulasi CAT berdurasi server (TWK 35 • TIU 35 • TKP 45).
                        </p>

                        <ul className="mt-8 space-y-3.5 text-sm text-white/85">
                            <li className="flex items-start gap-3">
                                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#F4C774]" />
                                <span>Penyimpanan jawaban otomatis & pemulihan sesi tanpa kehilangan progres</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <Clock className="mt-0.5 size-4 shrink-0 text-[#F4C774]" />
                                <span>Timer countdown tersinkronisasi server zona waktu Asia/Jakarta (WIB)</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#F4C774]" />
                                <span>Otorisasi peran ketat untuk Administrator, Guru, dan Peserta</span>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="relative z-10 border-t border-white/12 pt-6 text-xs text-white/60">
                    &copy; {new Date().getFullYear()} AbdiPraja. Sistem Persiapan & Evaluasi CAT CPNS Online.
                </div>
            </aside>

            {/* Right Form Workspace */}
            <main
                id="main-content"
                className="flex min-w-0 flex-col justify-between overflow-x-clip px-3.5 py-7 sm:px-8 sm:py-8 lg:col-span-7 lg:px-14 lg:py-12"
            >
                <div className="flex items-center justify-between gap-2 lg:justify-end">
                    <Link href={route('home')} className="min-w-0 shrink lg:hidden">
                        <BrandLogo />
                    </Link>
                    <Link
                        href={route('home')}
                        className="shrink-0 text-xs font-medium text-ink-muted transition-colors hover:text-primary"
                    >
                        Kembali ke Beranda
                    </Link>
                </div>

                <div className="mx-auto my-8 w-full max-w-md min-w-0">
                    <FadeIn>
                        <div className="mb-6">
                            <h1 className="font-display text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">
                                {title}
                            </h1>
                            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{subtitle}</p>
                        </div>

                        <div className="rounded-2xl border border-border bg-surface p-4.5 shadow-[0_8px_28px_-14px_rgba(15,41,66,0.12)] sm:p-7">
                            {children}
                        </div>
                    </FadeIn>
                </div>

                <p className="text-center text-xs text-ink-subtle lg:text-left">
                    Keamanan akun dilindungi enkripsi kata sandi, proteksi CSRF, dan pembatasan percobaan masuk.
                </p>
            </main>
        </div>
    );
}
