import { NextRequest, NextResponse } from 'next/server';

const BOSOL_ENGINE_URL = process.env.BOSOL_DRAWING_ENGINE_URL || 'http://localhost:8001';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> },
) {
  const { filename } = await context.params;
  const safeName = encodeURIComponent(filename);
  try {
    const res = await fetch(`${BOSOL_ENGINE_URL}/api/drawing/obb-overlay/${safeName}`);
    if (!res.ok) {
      return new NextResponse('Not found', { status: 404 });
    }
    const contentType = res.headers.get('content-type') || 'image/png';
    const buf = await res.arrayBuffer();
    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch {
    return new NextResponse('OBB overlay proxy error', { status: 502 });
  }
}
