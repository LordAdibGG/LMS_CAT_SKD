import { Head, router } from '@inertiajs/react';
import { Clock, Download, ExternalLink, FileText, Play, Video } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { VideoEmbed } from '@/components/lms/VideoEmbed';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StudentLayout } from '@/layouts/StudentLayout';
import type { SharedPageProps } from '@/types';

interface VideoItem {
    id: number;
    title: string;
    description: string | null;
    video_url: string;
    provider: string;
    duration_minutes: number;
    category_name: string;
    teacher_name: string;
}

interface ModuleItem {
    id: number;
    title: string;
    description: string | null;
    source_type: 'upload' | 'google_drive';
    original_name: string | null;
    file_size_kb: number | null;
    external_url: string | null;
    download_count: number;
    category_name: string;
    uploader_name: string;
}

interface LibraryProps extends SharedPageProps {
    videos: VideoItem[];
    modules: ModuleItem[];
    categories: Array<{ id: number; name: string }>;
    filters: { category_id: string };
}

export default function StudentLibraryIndex({ videos, modules, categories, filters }: LibraryProps) {
    const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);

    return (
        <StudentLayout title="Video & Modul PDF">
            <Head title="Video & Modul PDF" />

            <PageHeader
                title="Perpustakaan Video & Modul PDF"
                description="Akses seluruh rekaman pembahasan soal dan unduh modul PDF / Google Drive sesuai kategori SKD."
                breadcrumbs={[{ label: 'Siswa', href: route('student.dashboard') }, { label: 'Video & Modul PDF' }]}
                actions={
                    <Select
                        value={filters.category_id}
                        onValueChange={(v) =>
                            router.get(route('student.library.index'), { category_id: v }, { preserveState: true, replace: true })
                        }
                    >
                        <SelectTrigger className="w-56">
                            <SelectValue placeholder="Filter Kategori" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Semua Kategori</SelectItem>
                            {categories.map((c) => (
                                <SelectItem key={c.id} value={String(c.id)}>
                                    {c.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                }
            />

            <Tabs defaultValue="videos">
                <TabsList className="mb-4">
                    <TabsTrigger value="videos">
                        <Video className="size-3.5" />
                        Video Pembelajaran ({videos.length})
                    </TabsTrigger>
                    <TabsTrigger value="modules">
                        <FileText className="size-3.5" />
                        Modul PDF & Drive ({modules.length})
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="videos">
                    {videos.length === 0 ? (
                        <EmptyState
                            icon={Video}
                            title="Belum ada video pada kategori ini"
                            description="Pilih kategori lain untuk menonton video pembelajaran yang tersedia."
                        />
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {videos.map((v) => (
                                <Card key={v.id} className="flex flex-col justify-between">
                                    <CardHeader>
                                        <div className="flex items-center justify-between gap-2">
                                            <Badge variant="secondary">{v.category_name}</Badge>
                                            <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-subtle">
                                                <Clock className="size-3.5" />
                                                {v.duration_minutes} mnt
                                            </span>
                                        </div>
                                        <CardTitle className="pt-1.5">{v.title}</CardTitle>
                                        {v.description && <CardDescription>{v.description}</CardDescription>}
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <p className="text-xs text-ink-subtle">Pengajar: {v.teacher_name}</p>
                                        <Button className="w-full" onClick={() => setActiveVideo(v)}>
                                            <Play className="size-4" />
                                            Tonton Video
                                        </Button>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="modules">
                    {modules.length === 0 ? (
                        <EmptyState
                            icon={FileText}
                            title="Belum ada modul PDF pada kategori ini"
                            description="Modul PDF yang diunggah Guru akan tampil di daftar ini."
                        />
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            {modules.map((m) => (
                                <Card key={m.id}>
                                    <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                                        <div className="min-w-0 space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Badge variant="secondary">{m.category_name}</Badge>
                                                <Badge variant={m.source_type === 'upload' ? 'default' : 'gold'}>
                                                    {m.source_type === 'upload' ? 'PDF' : 'Google Drive'}
                                                </Badge>
                                            </div>
                                            <h3 className="font-display text-base font-bold text-primary">{m.title}</h3>
                                            {m.description && <p className="text-xs text-ink-muted">{m.description}</p>}
                                            <p className="font-mono text-[11px] text-ink-subtle">
                                                Oleh {m.uploader_name} • {m.download_count}× diunduh
                                            </p>
                                        </div>

                                        <Button asChild size="sm" variant="outline" className="shrink-0">
                                            <a
                                                href={route('student.modules.download', m.id)}
                                                target={m.source_type === 'google_drive' ? '_blank' : undefined}
                                                rel="noopener noreferrer"
                                            >
                                                {m.source_type === 'google_drive' ? (
                                                    <>
                                                        Buka Drive
                                                        <ExternalLink className="size-3.5" />
                                                    </>
                                                ) : (
                                                    <>
                                                        <Download className="size-3.5" />
                                                        Unduh
                                                    </>
                                                )}
                                            </a>
                                        </Button>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>
            </Tabs>

            <Dialog open={Boolean(activeVideo)} onOpenChange={(open) => !open && setActiveVideo(null)}>
                <DialogContent className="max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>{activeVideo?.title}</DialogTitle>
                    </DialogHeader>
                    {activeVideo && <VideoEmbed url={activeVideo.video_url} title={activeVideo.title} />}
                </DialogContent>
            </Dialog>
        </StudentLayout>
    );
}
