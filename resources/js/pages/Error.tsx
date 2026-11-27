import { Head, Link, usePage } from '@inertiajs/react';
import { AlertTriangle, ArrowLeft, Home, Lock, RefreshCw, SearchX, ServerCrash } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { Button } from '@/components/ui/button';
import type { SharedPageProps } from '@/types';

interface ErrorPageProps extends SharedPageProps {
    status: number;
}

const errorMeta: Record<
    number,
    {
        title: string;
        heading: string;
        description: string;
        icon: typeof SearchX;
    }
> = {
    403: {
        title: 'Akses Dibatasi (403)',
        heading: 'Anda Tidak Memiliki Hak Akses ke Halaman Ini',
        description:
            'Halaman atau tindakan yang Anda tuju dikhususkan untuk peran pengguna yang berbeda sesuai kebijakan keamanan RBAC AbdiPraja.',
        icon: Lock,
    },
    404: {
        title: 'Halaman Tidak Ditemukan (404)',
        heading: 'Halaman atau Sumber Daya Tidak Ditemukan',
        description:
            'Tautan yang Anda buka mungkin telah dipindahkan, dihapus, atau alamat URL yang dimasukkan kurang tepat.',
        icon: SearchX,
    },
    429: {
        title: 'Terlalu Banyak Permintaan (429)',
        heading: 'Permintaan Sementara Dibatasi',
        description:
            'Sistem mendeteksi terlalu banyak permintaan dalam waktu singkat. Harap tunggu beberapa detik lalu coba kembali.',
        icon: AlertTriangle,
    },
    500: {
        title: 'Gangguan Server (500)',
        heading: 'Terjadi Kendala Teknis pada Server',
        description:
            'Tim sistem telah mencatat kendala ini. Silakan muat ulang halaman atau kembali ke ruang kerja Anda.',
        icon: ServerCrash,
    },
    503: {
        title: 'Pemeliharaan Sistem (503)',
        heading: 'Layanan Sedang Dalam Pemeliharaan Terjadwal',
        description:
            'Kami sedang melakukan pembaruan singkat untuk menjaga keandalan sistem LMS dan CAT. Silakan coba kembali sesaat lagi.',
        icon: RefreshCw,
    },
};

export default function ErrorPage({ status }: ErrorPageProps) {
    const { auth } = usePage<SharedPageProps>().props;
    const meta = errorMeta[status] ?? {
        title: `Kendala Sistem (${status})`,
        heading: 'Permintaan Tidak Dapat Diproses',
        description: 'Silakan kembali ke halaman utama atau muat ulang halaman Anda.',
        icon: AlertTriangle,
    };
    const Icon = meta.icon;
    const primaryHref = auth?.user?.dashboard_url || '/';
    const primaryLabel = auth?.user ? 'Kembali ke Dashboard' : 'Kembali ke Beranda';

    return (
        <>
            <Head title={meta.title} />

            <div className="flex min-h-screen flex-col justify-between bg-canvas text-ink">
                <header className="border-b border-border bg-surface/90">
                    <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
                        <Link href="/">
                            <BrandLogo showTagline />
                        </Link>
                        <span className="rounded-full border border-border bg-canvas px-3 py-1 font-mono text-xs font-semibold text-ink-muted">
                            HTTP {status}
                        </span>
                    </div>
                </header>

                <main id="main-content" className="mx-auto flex max-w-xl flex-col items-center px-4 py-16 text-center">
                    <div className="flex size-16 items-center justify-center rounded-2xl border border-primary/15 bg-primary/8 text-primary">
                        <Icon className="size-8" />
                    </div>

                    <p className="mt-5 font-mono text-xs font-bold tracking-[0.14em] text-accent uppercase">
                        Kode Status {status}
                    </p>
                    <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">
                        {meta.heading}
                    </h1>
                    <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">{meta.description}</p>

                    <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                        <Button asChild size="lg">
                            <Link href={primaryHref}>
                                <Home className="size-4" />
                                {primaryLabel}
                            </Link>
                        </Button>
                        <Button
                            type="button"
                            size="lg"
                            variant="outline"
                            onClick={() => window.history.back()}
                        >
                            <ArrowLeft className="size-4" />
                            Halaman Sebelumnya
                        </Button>
                    </div>
                </main>

                <footer className="border-t border-border bg-surface py-5 text-center text-xs text-ink-subtle">
                    AbdiPraja — Platform Pembelajaran LMS & Simulasi CAT CPNS Online
                </footer>
            </div>
        </>
    );
}
