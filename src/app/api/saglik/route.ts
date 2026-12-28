import { NextResponse } from 'next/server';
import { db } from '@/server/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ durum: 'hazir', veritabani: 'hazir' }, { status: 200 });
  } catch {
    return NextResponse.json({ durum: 'hazir-degil', veritabani: 'erisim-yok' }, { status: 503 });
  }
}
