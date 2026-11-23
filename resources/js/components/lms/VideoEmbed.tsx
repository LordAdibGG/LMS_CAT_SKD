import { ExternalLink, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface VideoEmbedProps {
    url: string;
    title: string;
}

function resolveEmbedUrl(url: string): string | null {
    try {
        const parsed = new URL(url);
        const host = parsed.hostname.toLowerCase();

        if (host.includes('youtube.com')) {
            const id = parsed.searchParams.get('v');
            if (id) return `https://www.youtube.com/embed/${id}`;
        }

        if (host.includes('youtu.be')) {
            const id = parsed.pathname.replace('/', '').trim();
            if (id) return `https://www.youtube.com/embed/${id}`;
        }

        if (host.includes('drive.google.com')) {
            const match = parsed.pathname.match(/\/file\/d\/([^/]+)/);
            if (match?.[1]) return `https://drive.google.com/file/d/${match[1]}/preview`;
        }

        if (host.includes('vimeo.com')) {
            const id = parsed.pathname.split('/').filter(Boolean)[0];
            if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
        }
    } catch {
        return null;
    }

    return null;
}

export function VideoEmbed({ url, title }: VideoEmbedProps) {
    const embed = resolveEmbedUrl(url);

    if (!embed) {
        return (
            <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-canvas p-8 text-center">
                <Play className="size-8 text-primary" />
                <p className="mt-2 text-sm font-medium text-ink">{title}</p>
                <Button asChild size="sm" variant="outline" className="mt-3">
                    <a href={url} target="_blank" rel="noopener noreferrer">
                        Buka Video di Tab Baru
                        <ExternalLink className="size-3.5" />
                    </a>
                </Button>
            </div>
        );
    }

    return (
        <div className="overflow-hidden rounded-xl border border-border bg-black">
            <div className="aspect-video w-full">
                <iframe
                    src={embed}
                    title={title}
                    className="size-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                />
            </div>
        </div>
    );
}
