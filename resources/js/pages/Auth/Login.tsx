import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { FlashBanner } from '@/components/common/FlashBanner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GuestAuthLayout } from '@/layouts/GuestAuthLayout';
import type { SharedPageProps } from '@/types';

interface LoginProps extends SharedPageProps {
    status?: string | null;
}

export default function Login({ status, features }: LoginProps) {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        post(route('login.store'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestAuthLayout
            title="Masuk ke Akun Anda"
            subtitle="Gunakan akun Admin, Guru, atau Siswa untuk mengakses ruang kerja AbdiPraja."
        >
            <Head title="Masuk" />

            <FlashBanner statusMessage={status} />

            <form onSubmit={handleSubmit} className="space-y-4.5" noValidate>
                <div className="space-y-1.5">
                    <Label htmlFor="email">Alamat Email</Label>
                    <Input
                        id="email"
                        type="email"
                        name="email"
                        autoComplete="username"
                        placeholder="nama@instansi.id"
                        value={data.email}
                        error={Boolean(errors.email)}
                        onChange={(e) => setData('email', e.target.value)}
                        required
                    />
                    {errors.email && <p className="text-xs font-medium text-danger">{errors.email}</p>}
                </div>

                <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="password">Kata Sandi</Label>
                        <Link
                            href={route('password.request')}
                            className="text-xs font-medium text-primary hover:underline"
                        >
                            Lupa kata sandi?
                        </Link>
                    </div>
                    <div className="relative">
                        <Input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            autoComplete="current-password"
                            placeholder="Masukkan kata sandi"
                            value={data.password}
                            error={Boolean(errors.password)}
                            onChange={(e) => setData('password', e.target.value)}
                            className="pr-10"
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                            className="absolute inset-y-0 right-0 flex items-center px-3 text-ink-subtle transition-colors hover:text-ink"
                        >
                            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                    </div>
                    {errors.password && <p className="text-xs font-medium text-danger">{errors.password}</p>}
                </div>

                <div className="flex items-center gap-2.5">
                    <Checkbox
                        id="remember"
                        checked={data.remember}
                        onCheckedChange={(checked) => setData('remember', checked === true)}
                    />
                    <Label htmlFor="remember" className="cursor-pointer text-sm font-normal text-ink-muted">
                        Ingat sesi masuk saya di perangkat ini
                    </Label>
                </div>

                <Button type="submit" size="lg" className="w-full" disabled={processing}>
                    {processing ? (
                        <>
                            <Loader2 className="size-4 animate-spin" />
                            Memverifikasi...
                        </>
                    ) : (
                        <>
                            Masuk
                            <ArrowRight className="size-4" />
                        </>
                    )}
                </Button>
            </form>

            <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase tracking-wider">
                    <span className="bg-surface px-2.5 text-ink-subtle">atau masuk dengan</span>
                </div>
            </div>

            <Button asChild variant="outline" size="lg" className="w-full">
                <a href={route('auth.google.redirect')}>
                    <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                            fill="#4285F4"
                            d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
                        />
                        <path
                            fill="#34A853"
                            d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.09A12 12 0 0 0 12 24Z"
                        />
                        <path
                            fill="#FBBC05"
                            d="M5.29 14.3A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.3V6.61H1.29a12 12 0 0 0 0 10.78l4-3.09Z"
                        />
                        <path
                            fill="#EA4335"
                            d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4 3.09c.94-2.84 3.59-4.95 6.71-4.95Z"
                        />
                    </svg>
                    Lanjutkan dengan Google
                </a>
            </Button>

            {!features.googleOAuth && (
                <p className="mt-2 text-center text-[11px] text-ink-subtle">
                    Integrasi Google OAuth aktif setelah{' '}
                    <code className="rounded bg-surface-subtle px-1 py-0.5 font-mono text-[10px] text-ink">
                        GOOGLE_CLIENT_ID
                    </code>{' '}
                    dikonfigurasi pada berkas{' '}
                    <code className="rounded bg-surface-subtle px-1 py-0.5 font-mono text-[10px] text-ink">
                        .env
                    </code>
                    .
                </p>
            )}

            {features.studentRegistration !== false && (
                <p className="mt-6 text-center text-sm text-ink-muted">
                    Belum memiliki akun peserta?{' '}
                    <Link href={route('register')} className="font-semibold text-primary hover:underline">
                        Daftar sebagai Siswa
                    </Link>
                </p>
            )}
        </GuestAuthLayout>
    );
}
