import { Head, useForm } from '@inertiajs/react';
import { Loader2, Save } from 'lucide-react';
import type { FormEvent } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { AdminLayout } from '@/layouts/AdminLayout';
import type { SharedPageProps } from '@/types';

interface SettingsProps extends SharedPageProps {
    settings: {
        app_name: string;
        app_tagline: string;
        institution_name: string;
        support_email: string;
        default_duration_minutes: number;
        default_twk_count: number;
        default_tiu_count: number;
        default_tkp_count: number;
        default_twk_passing_grade: number;
        default_tiu_passing_grade: number;
        default_tkp_passing_grade: number;
        allow_student_registration: boolean;
        default_show_ranking: boolean;
        google_oauth_enabled: boolean;
    };
}

export default function AdminSettingsIndex({ settings }: SettingsProps) {
    const form = useForm(settings);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        form.put(route('admin.settings.update'), { preserveScroll: true });
    };

    return (
        <AdminLayout title="Pengaturan Sistem">
            <Head title="Pengaturan Platform" />

            <PageHeader
                title="Konfigurasi Platform & Standar CAT"
                description="Kelola identitas aplikasi, parameter default pembuatan paket CAT baru, serta kontrol akses registrasi."
                breadcrumbs={[{ label: 'Admin', href: route('admin.dashboard') }, { label: 'Pengaturan' }]}
            />

            <form onSubmit={handleSubmit} className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Identitas & Informasi Umum</CardTitle>
                        <CardDescription>Pengaturan profil institusi penyelenggara LMS & CAT CPNS.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="set-name">Nama Aplikasi</Label>
                            <Input
                                id="set-name"
                                value={form.data.app_name}
                                error={Boolean(form.errors.app_name)}
                                onChange={(e) => form.setData('app_name', e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="set-inst">Nama Institusi / Lembaga</Label>
                            <Input
                                id="set-inst"
                                value={form.data.institution_name}
                                onChange={(e) => form.setData('institution_name', e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="set-tag">Tagline Platform</Label>
                            <Input
                                id="set-tag"
                                value={form.data.app_tagline}
                                onChange={(e) => form.setData('app_tagline', e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="set-email">Email Dukungan</Label>
                            <Input
                                id="set-email"
                                type="email"
                                value={form.data.support_email}
                                onChange={(e) => form.setData('support_email', e.target.value)}
                                required
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Parameter Default Ujian CAT SKD</CardTitle>
                        <CardDescription>
                            Nilai bawaan saat Admin membuat paket ujian baru (tetap dapat disesuaikan per paket).
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-4">
                            <div className="space-y-1.5">
                                <Label>Durasi Default (Menit)</Label>
                                <Input
                                    type="number"
                                    value={form.data.default_duration_minutes}
                                    onChange={(e) => form.setData('default_duration_minutes', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Jumlah Soal TWK</Label>
                                <Input
                                    type="number"
                                    value={form.data.default_twk_count}
                                    onChange={(e) => form.setData('default_twk_count', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Jumlah Soal TIU</Label>
                                <Input
                                    type="number"
                                    value={form.data.default_tiu_count}
                                    onChange={(e) => form.setData('default_tiu_count', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Jumlah Soal TKP</Label>
                                <Input
                                    type="number"
                                    value={form.data.default_tkp_count}
                                    onChange={(e) => form.setData('default_tkp_count', Number(e.target.value))}
                                />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label>Passing Grade TWK</Label>
                                <Input
                                    type="number"
                                    value={form.data.default_twk_passing_grade}
                                    onChange={(e) => form.setData('default_twk_passing_grade', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Passing Grade TIU</Label>
                                <Input
                                    type="number"
                                    value={form.data.default_tiu_passing_grade}
                                    onChange={(e) => form.setData('default_tiu_passing_grade', Number(e.target.value))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Passing Grade TKP</Label>
                                <Input
                                    type="number"
                                    value={form.data.default_tkp_passing_grade}
                                    onChange={(e) => form.setData('default_tkp_passing_grade', Number(e.target.value))}
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Akses & Integrasi</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="flex items-center justify-between rounded-xl border border-border bg-canvas px-4 py-3">
                            <div>
                                <p className="text-sm font-semibold text-ink">Izinkan Registrasi Mandiri Siswa</p>
                                <p className="text-xs text-ink-muted">Peserta baru dapat mendaftar akun secara terbuka.</p>
                            </div>
                            <Switch
                                checked={form.data.allow_student_registration}
                                onCheckedChange={(v) => form.setData('allow_student_registration', v)}
                            />
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border bg-canvas px-4 py-3">
                            <div>
                                <p className="text-sm font-semibold text-ink">Aktifkan Peringkat Nasional Default</p>
                                <p className="text-xs text-ink-muted">Menampilkan papan peringkat peserta secara default pada paket baru.</p>
                            </div>
                            <Switch
                                checked={form.data.default_show_ranking}
                                onCheckedChange={(v) => form.setData('default_show_ranking', v)}
                            />
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border bg-canvas px-4 py-3">
                            <div>
                                <p className="text-sm font-semibold text-ink">Login dengan Google OAuth</p>
                                <p className="text-xs text-ink-muted">Tautan masuk via Laravel Socialite Google.</p>
                            </div>
                            <Switch
                                checked={form.data.google_oauth_enabled}
                                onCheckedChange={(v) => form.setData('google_oauth_enabled', v)}
                            />
                        </div>
                    </CardContent>
                </Card>

                <div className="flex justify-end">
                    <Button type="submit" size="lg" disabled={form.processing}>
                        {form.processing ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                        Simpan Konfigurasi Sistem
                    </Button>
                </div>
            </form>
        </AdminLayout>
    );
}
