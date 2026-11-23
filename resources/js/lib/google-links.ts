export interface CalendarEventInput {
    title: string;
    description?: string | null;
    startIso: string;
    endIso: string;
    location?: string | null;
}

function toGoogleCalendarUtc(isoString: string): string {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
        return '';
    }

    return date
        .toISOString()
        .replace(/[-:]/g, '')
        .replace(/\.\d{3}Z$/, 'Z');
}

export function buildGoogleCalendarUrl(event: CalendarEventInput): string {
    const start = toGoogleCalendarUtc(event.startIso);
    const end = toGoogleCalendarUtc(event.endIso);

    const params = new URLSearchParams({
        action: 'TEMPLATE',
        text: event.title,
        dates: `${start}/${end}`,
        ctz: 'Asia/Jakarta',
    });

    if (event.description) {
        params.set('details', event.description);
    }

    if (event.location) {
        params.set('location', event.location);
    }

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function getInitials(name?: string | null): string {
    if (!name) {
        return 'AP';
    }

    // Hapus gelar akademik belakang koma (mis. ", M.Si", ", S.Pd") dan gelar depan umum
    const baseName = name.split(',')[0].trim();
    const honorifics = new Set(['dr.', 'drs.', 'dra.', 'ir.', 'prof.', 'h.', 'hj.', 'kh.']);
    const parts = baseName
        .split(/\s+/)
        .filter((part) => part.length > 0 && !honorifics.has(part.toLowerCase()));

    const tokens = parts.length > 0 ? parts : baseName.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) {
        return 'AP';
    }
    if (tokens.length === 1) {
        return tokens[0].slice(0, 2).toUpperCase();
    }

    return `${tokens[0][0]}${tokens[tokens.length - 1][0]}`.toUpperCase();
}

export function formatNumber(value: number): string {
    return new Intl.NumberFormat('id-ID').format(value);
}
