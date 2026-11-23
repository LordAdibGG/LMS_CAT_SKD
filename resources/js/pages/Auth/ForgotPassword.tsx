import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Loader2, Mail } from 'lucide-react';
import type { FormEvent } from 'react';
import { FlashBanner } from '@/components/common/FlashBanner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GuestAuthLayout } from '@/layouts/GuestAuthLayout';

interface ForgotPasswordProps {
    status?: string | null;
}

export default function ForgotPassword({ status }: ForgotPasswordProps) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        post(route('password.email'));
    };

    return (
        <GuestAuthLayout
            title="Lupa Kata Sandi"
            subtitle="Masukkan email terdaftar Anda untuk menerima tautan pemulihan kata sandi."
        >
            <Head title="Lupa Kata Sandi" />

            <FlashBanner statusMessage={status} />

            <form onSubmit={handleSubmit} className="space-y-4.5" noValidate>
                <div className="space-y-1.5">
                    <Label htmlFor="email">Alamat Email Terdaftar</Label>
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

                <Button type="submit" size="lg" className="w-full" disabled={processing}>
                    {processing ? (
                        <>
                            <Loader2 className="size-4 animate-spin" />
                            Mengirim Tautan...
                        </>
                    ) : (
                        <>
                            <Mail className="size-4" />
                            Kirim Tautan Atur Ulang
                        </>
                    )}
                </Button>
            </form>

            <div className="mt-6 text-center">
                <Link
                    href={route('login')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                >
                    <ArrowLeft className="size-4" />
                    Kembali ke halaman Masuk
                </Link>
            </div>
        </GuestAuthLayout>
    );
}
