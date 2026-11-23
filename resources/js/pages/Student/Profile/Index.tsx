import { Head, router, useForm } from '@inertiajs/react';
import { Camera, KeyRound, Loader2, Save } from 'lucide-react';
import type { FormEvent } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { StudentLayout } from '@/layouts/StudentLayout';
import { getInitials } from '@/lib/google-links';
import type { SharedPageProps } from '@/types';

interface ProfileProps extends SharedPageProps {
    profile: {
        name: string;
        email: string;
        avatar_url: string | null;
        has_password: boolean;
        phone: string;
        nik_or_nip: string;
        gender: string;
        birth_date: string;
        address: string;
        target_instansi: string;
        bio: string;
    };
}

export default function StudentProfileIndex({ profile }: ProfileProps) {
    const profileForm = useForm({
        name: profile.name,
        phone: profile.phone,
        nik_or_nip: profile.nik_or_nip,
        gender: profile.gender || 'none',
        birth_date: profile.birth_date,
        address: profile.address,
        target_instansi: profile.target_instansi,
        bio: profile.bio,
        avatar: null as File | null,
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const handleProfileSubmit = (e: FormEvent) => {
        e.preventDefault();
        router.post(
            route('student.profile.update'),
            {
                _method: 'put',
                ...profileForm.data,
                gender: profileForm.data.gender === 'none' ? '' : profileForm.data.gender,
            },
            {
                forceFormData: true,
                preserveScroll: true,
                onError: (errors) => profileForm.setError(errors as never),
            },
        );
    };

    const handlePasswordSubmit = (e: FormEvent) => {
        e.preventDefault();
        passwordForm.put(route('student.profile.password'), {
            preserveScroll: true,
            onSuccess: () => passwordForm.reset(),
        });
    };

    return (
        <StudentLayout title="Profil & Target CPNS">
            <Head title="Profil Pribadi" />

            <PageHeader
                title="Pengelolaan Profil Pribadi"
                description="Perbarui biodata, target instansi CPNS impian, foto profil, serta keamanan kata sandi akun Anda."
                breadcrumbs={[{ label: 'Siswa', href: route('student.dashboard') }, { label: 'Profil' }]}
            />

            <div className="grid gap-6 lg:grid-cols-12">
                <Card className="lg:col-span-7">
                    <CardHeader>
                        <CardTitle>Informasi Biodata Peserta</CardTitle>
                        <CardDescription>Email akun: {profile.email}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleProfileSubmit} className="space-y-4">
                            <div className="flex flex-col items-start gap-4 rounded-xl border border-border bg-canvas p-4 sm:flex-row sm:items-center">
                                <Avatar className="size-16">
                                    {profile.avatar_url && (
                                        <AvatarImage src={profile.avatar_url} alt={profile.name} />
                                    )}
                                    <AvatarFallback className="text-base">{getInitials(profile.name)}</AvatarFallback>
                                </Avatar>
                                <div className="flex-1 space-y-1.5">
                                    <Label htmlFor="p-avatar" className="inline-flex items-center gap-1.5">
                                        <Camera className="size-3.5" />
                                        Ubah Foto Profil (JPG/PNG/WebP, maks. 2 MB)
                                    </Label>
                                    <Input
                                        id="p-avatar"
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={(e) => profileForm.setData('avatar', e.target.files?.[0] ?? null)}
                                    />
                                    {profileForm.errors.avatar && (
                                        <p className="text-xs text-danger">{profileForm.errors.avatar}</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="p-name">Nama Lengkap</Label>
                                    <Input
                                        id="p-name"
                                        value={profileForm.data.name}
                                        error={Boolean(profileForm.errors.name)}
                                        onChange={(e) => profileForm.setData('name', e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="p-target">Target Instansi CPNS</Label>
                                    <Input
                                        id="p-target"
                                        placeholder="Contoh: Kementerian Keuangan RI"
                                        value={profileForm.data.target_instansi}
                                        onChange={(e) => profileForm.setData('target_instansi', e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="p-phone">No. HP / WhatsApp</Label>
                                    <Input
                                        id="p-phone"
                                        value={profileForm.data.phone}
                                        onChange={(e) => profileForm.setData('phone', e.target.value)}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="p-nik">NIK (Opsional)</Label>
                                    <Input
                                        id="p-nik"
                                        value={profileForm.data.nik_or_nip}
                                        onChange={(e) => profileForm.setData('nik_or_nip', e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label>Jenis Kelamin</Label>
                                    <Select
                                        value={profileForm.data.gender}
                                        onValueChange={(v) => profileForm.setData('gender', v)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Pilih" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">Belum dipilih</SelectItem>
                                            <SelectItem value="L">Laki-laki</SelectItem>
                                            <SelectItem value="P">Perempuan</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="p-birth">Tanggal Lahir</Label>
                                    <Input
                                        id="p-birth"
                                        type="date"
                                        value={profileForm.data.birth_date}
                                        onChange={(e) => profileForm.setData('birth_date', e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="p-addr">Alamat Domisili</Label>
                                <Textarea
                                    id="p-addr"
                                    rows={2}
                                    value={profileForm.data.address}
                                    onChange={(e) => profileForm.setData('address', e.target.value)}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="p-bio">Catatan / Motivasi Persiapan CPNS</Label>
                                <Textarea
                                    id="p-bio"
                                    rows={2}
                                    value={profileForm.data.bio}
                                    onChange={(e) => profileForm.setData('bio', e.target.value)}
                                />
                            </div>

                            <Button type="submit" disabled={profileForm.processing}>
                                {profileForm.processing ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : (
                                    <Save className="size-4" />
                                )}
                                Simpan Perubahan Profil
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card className="h-fit lg:col-span-5">
                    <CardHeader>
                        <CardTitle>Keamanan Kata Sandi</CardTitle>
                        <CardDescription>
                            {profile.has_password
                                ? 'Gunakan kata sandi kuat minimal 8 karakter dengan kombinasi huruf dan angka.'
                                : 'Akun Anda terdaftar via Google. Anda dapat menetapkan kata sandi lokal di bawah ini.'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handlePasswordSubmit} className="space-y-4">
                            {profile.has_password && (
                                <div className="space-y-1.5">
                                    <Label htmlFor="pw-curr">Kata Sandi Saat Ini</Label>
                                    <Input
                                        id="pw-curr"
                                        type="password"
                                        value={passwordForm.data.current_password}
                                        error={Boolean(passwordForm.errors.current_password)}
                                        onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                        required
                                    />
                                    {passwordForm.errors.current_password && (
                                        <p className="text-xs text-danger">{passwordForm.errors.current_password}</p>
                                    )}
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <Label htmlFor="pw-new">Kata Sandi Baru</Label>
                                <Input
                                    id="pw-new"
                                    type="password"
                                    value={passwordForm.data.password}
                                    error={Boolean(passwordForm.errors.password)}
                                    onChange={(e) => passwordForm.setData('password', e.target.value)}
                                    required
                                />
                                {passwordForm.errors.password && (
                                    <p className="text-xs text-danger">{passwordForm.errors.password}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="pw-conf">Konfirmasi Kata Sandi Baru</Label>
                                <Input
                                    id="pw-conf"
                                    type="password"
                                    value={passwordForm.data.password_confirmation}
                                    onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                    required
                                />
                            </div>

                            <Button type="submit" variant="outline" className="w-full" disabled={passwordForm.processing}>
                                {passwordForm.processing ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : (
                                    <KeyRound className="size-4" />
                                )}
                                Perbarui Kata Sandi
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </StudentLayout>
    );
}
