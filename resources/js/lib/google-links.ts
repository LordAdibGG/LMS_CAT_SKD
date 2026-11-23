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

    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatNumber(value: number): string {
    return new Intl.NumberFormat('id-ID').format(value);
}
