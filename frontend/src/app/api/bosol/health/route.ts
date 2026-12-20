import { NextResponse } from 'next/server';

const BOSOL_ENGINE_URL = process.env.BOSOL_DRAWING_ENGINE_URL || 'http://localhost:8001';

export async function GET() {
  try {
    const res = await fetch(`${BOSOL_ENGINE_URL}/api/drawing/health`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      return NextResponse.json(
        { status: 'offline', ollamaOnline: false, error: `HTTP ${res.status}` },
        { status: 200 },
      );
    }
    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      {
        status: 'offline',
        ollamaOnline: false,
        error: err instanceof Error ? err.message : 'BOSOL Drawing Engine offline',
      },
      { status: 200 },
    );
  }
}
