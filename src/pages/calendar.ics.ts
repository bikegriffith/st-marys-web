import type { APIRoute } from 'astro';
import { allEvents, settings } from '../lib/site';

// A subscribable calendar feed built from the calendar dates in Sanity, so families can add
// school dates to their phones. Every event is all-day.

const ymd = (s: string) => s.replaceAll('-', '');

function nextDay(s: string): string {
  const d = new Date(`${s}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

const escape = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** iCalendar lines must be folded at 75 octets. */
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let chunk = '';
  for (const ch of line) {
    if (new TextEncoder().encode(chunk + ch).length > (out.length ? 74 : 75)) {
      out.push(chunk);
      chunk = '';
    }
    chunk += ch;
  }
  out.push(chunk);
  return out.join('\r\n ');
}

export const GET: APIRoute = () => {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//St. Mary Catholic School//Calendar//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escape(settings.schoolName)}`,
    'X-WR-TIMEZONE:America/New_York',
  ];
  for (const e of allEvents()) {
    const slug = e.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ymd(e.start)}-${slug}@stmaryakron.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(e.start)}`,
      `DTEND;VALUE=DATE:${ymd(nextDay(e.end || e.start))}`,
      `SUMMARY:${escape(e.title)}`,
      ...(e.note ? [`DESCRIPTION:${escape(e.note)}`] : []),
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return new Response(lines.map(fold).join('\r\n') + '\r\n', {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
};
