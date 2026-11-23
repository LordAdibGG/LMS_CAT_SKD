import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { FlashBanner } from '@/components/common/FlashBanner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GuestAuthLayout } from '@/layouts/GuestAuthLayout';

export default function Register() {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        phone: '',
        target_instansi: '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        post(route('register.store'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestAuthLayout
            title="Daftar Akun Siswa"
            subtitle="Mulai akses materi LMS, kuis latihan, dan simulasi ujian CAT CPNS."
        >
            <Head title="Daftar Siswa" />

            <FlashBanner />

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                    <Label htmlFor="name">Nama Lengkap</Label>
                    <Input
                        id="name"
                        type="text"
                        name="name"
                        autoComplete="name"
                        placeholder="Sesuai identitas resmi"
                        value={data.name}
                        error={Boolean(errors.name)}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                    />
                    {errors.name && <p className="text-xs font-medium text-danger">{errors.name}</p>}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="email">Alamat Email</Label>
                    <Input
                        id="email"
                        type="email"
                        name="email"
                        autoComplete="username"
                        placeholder="nama@email.com"
                        value={data.email}
                        error={Boolean(errors.email)}
                        onChange={(e) => setData('email', e.target.value)}
                        required
                    />
                    {errors.email && <p className="text-xs font-medium text-danger">{errors.email}</p>}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="phone">No. HP / WhatsApp</Label>
                        <Input
                            id="phone"
                            type="tel"
                            name="phone"
                            placeholder="08xxxxxxxxxx"
                            value={data.phone}
                            error={Boolean(errors.phone)}
                            onChange={(e) => setData('phone', e.target.value)}
                        />
                        {errors.phone && <p className="text-xs font-medium text-danger">{errors.phone}</p>}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="target_instansi">Target Instansi CPNS</Label>
                        <Input
                            id="target_instansi"
                            type="text"
                            name="target_instansi"
                            placeholder="Contoh: Kemenkeu / BKN"
                            value={data.target_instansi}
                            error={Boolean(errors.target_instansi)}
                            onChange={(e) => setData('target_instansi', e.target.value)}
                        />
                        {errors.target_instansi && (
                            <p className="text-xs font-medium text-danger">{errors.target_instansi}</p>
                        )}
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="password">Kata Sandi</Label>
                    <div className="relative">
                        <Input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            autoComplete="new-password"
                            placeholder="Min. 8 karakter (huruf & angka)"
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

                <div className="space-y-1.5">
                    <Label htmlFor="password_confirmation">Konfirmasi Kata Sandi</Label>
                    <Input
                        id="password_confirmation"
                        type={showPassword ? 'text' : 'password'}
                        name="password_confirmation"
                        autoComplete="new-password"
                        placeholder="Ulangi kata sandi"
                        value={data.password_confirmation}
                        error={Boolean(errors.password_confirmation)}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        required
                    />
                    {errors.password_confirmation && (
                        <p className="text-xs font-medium text-danger">{errors.password_confirmation}</p>
                    )}
                </div>

                <Button type="submit" size="lg" className="mt-2 w-full" disabled={processing}>
                    {processing ? (
                        <>
                            <Loader2 className="size-4 animate-spin" />
                            Mendaftarkan Akun...
                        </>
                    ) : (
                        <>
                            Daftar Sekarang
                            <ArrowRight className="size-4" />
                        </>
                    )}
                </Button>
            </form>

            <p className="mt-6 text-center text-sm text-ink-muted">
                Sudah memiliki akun?{' '}
                <Link href={route('login')} className="font-semibold text-primary hover:underline">
                    Masuk di sini
                </Link>
            </p>
        </GuestAuthLayout>
    );
}
