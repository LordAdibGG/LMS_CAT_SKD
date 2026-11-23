import { Head, useForm } from '@inertiajs/react';
import { KeyRound, Loader2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { FlashBanner } from '@/components/common/FlashBanner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GuestAuthLayout } from '@/layouts/GuestAuthLayout';

interface ResetPasswordProps {
    token: string;
    email: string;
}

export default function ResetPassword({ token, email }: ResetPasswordProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        token,
        email,
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        post(route('password.store'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestAuthLayout
            title="Atur Ulang Kata Sandi"
            subtitle="Buat kata sandi baru yang kuat untuk mengamankan akun AbdiPraja Anda."
        >
            <Head title="Atur Ulang Kata Sandi" />

            <FlashBanner />

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="space-y-1.5">
                    <Label htmlFor="email">Alamat Email</Label>
                    <Input
                        id="email"
                        type="email"
                        name="email"
                        autoComplete="username"
                        value={data.email}
                        error={Boolean(errors.email)}
                        onChange={(e) => setData('email', e.target.value)}
                        required
                    />
                    {errors.email && <p className="text-xs font-medium text-danger">{errors.email}</p>}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="password">Kata Sandi Baru</Label>
                    <Input
                        id="password"
                        type="password"
                        name="password"
                        autoComplete="new-password"
                        placeholder="Min. 8 karakter (huruf & angka)"
                        value={data.password}
                        error={Boolean(errors.password)}
                        onChange={(e) => setData('password', e.target.value)}
                        required
                    />
                    {errors.password && <p className="text-xs font-medium text-danger">{errors.password}</p>}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="password_confirmation">Konfirmasi Kata Sandi Baru</Label>
                    <Input
                        id="password_confirmation"
                        type="password"
                        name="password_confirmation"
                        autoComplete="new-password"
                        value={data.password_confirmation}
                        error={Boolean(errors.password_confirmation)}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        required
                    />
                    {errors.password_confirmation && (
                        <p className="text-xs font-medium text-danger">{errors.password_confirmation}</p>
                    )}
                </div>

                <Button type="submit" size="lg" className="w-full" disabled={processing}>
                    {processing ? (
                        <>
                            <Loader2 className="size-4 animate-spin" />
                            Menyimpan...
                        </>
                    ) : (
                        <>
                            <KeyRound className="size-4" />
                            Simpan Kata Sandi Baru
                        </>
                    )}
                </Button>
            </form>
        </GuestAuthLayout>
    );
}
