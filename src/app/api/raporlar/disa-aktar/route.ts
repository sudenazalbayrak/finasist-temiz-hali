import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { requireUser } from '@/server/auth';
import { getReport } from '@/server/report-actions';
import { reserveRateLimitAttempt } from '@/server/rate-limit';
import { reportCsvRows } from '@/lib/report-export';
import { generateReportPdf } from '@/lib/report-pdf';

const exportSchema = z.object({
  format: z.enum(['csv', 'pdf']),
  donem: z.enum(['gun', 'hafta', 'ay', 'yil']).optional(),
  kaydir: z.coerce.number().int().min(-120).max(120).optional(),
  baslangic: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  bitis: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export async function GET(request: Request): Promise<Response> {
  const session = await requireUser();
  const url = new URL(request.url);
  const raw: Record<string, string | undefined> = {};
  for (const key of ['format', 'donem', 'kaydir', 'baslangic', 'bitis']) {
    raw[key] = url.searchParams.get(key) ?? undefined;
  }
  const parsed = exportSchema.safeParse(raw);
  if (!parsed.success)
    return Response.json({ message: 'Geçersiz dışa aktarma isteği.' }, { status: 400 });
  if (Boolean(parsed.data.baslangic) !== Boolean(parsed.data.bitis)) {
    return Response.json(
      { message: 'Başlangıç ve bitiş tarihlerini birlikte seçin.' },
      { status: 400 },
    );
  }

  const allowed = await reserveRateLimitAttempt({
    scope: 'report-export',
    identity: session.user.id,
    limit: 10,
    windowMs: 60_000,
  });
  if (!allowed)
    return Response.json(
      { message: 'Çok fazla rapor indirme isteği. Kısa süre sonra tekrar deneyin.' },
      { status: 429 },
    );

  const custom = parsed.data.baslangic && parsed.data.bitis;
  const report = await getReport(
    custom
      ? { period: 'ozel', start: parsed.data.baslangic, end: parsed.data.bitis }
      : { period: parsed.data.donem ?? 'ay', offset: parsed.data.kaydir ?? 0 },
  );
  if (!report)
    return Response.json(
      { message: 'Rapor bulunamadı veya tarih aralığı geçersiz.' },
      { status: 400 },
    );

  if (parsed.data.format === 'csv') {
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode('\uFEFF'));
        for (const row of reportCsvRows(report)) controller.enqueue(encoder.encode(row));
        controller.close();
      },
    });
    return new Response(body, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="finasist-rapor.csv"',
        'Cache-Control': 'private, no-store, max-age=0',
        Pragma: 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  const fontPath = join(
    process.cwd(),
    'node_modules',
    'next',
    'dist',
    'compiled',
    '@vercel',
    'og',
    'Geist-Regular.ttf',
  );
  const fontBase64 = (await readFile(fontPath)).toString('base64');
  const body = generateReportPdf(report, fontBase64);
  return new Response(body, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="finasist-rapor.pdf"',
      'Cache-Control': 'private, no-store, max-age=0',
      Pragma: 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
