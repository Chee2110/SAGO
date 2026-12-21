import { NextRequest, NextResponse } from 'next/server';

const BOSOL_ENGINE_URL = process.env.BOSOL_DRAWING_ENGINE_URL || 'http://localhost:8001';

function rewriteStaticUrls(obj: unknown): unknown {
  if (typeof obj === 'string') {
    return obj
      .replaceAll('/static/catalog_images/', '/api/bosol/image/')
      .replaceAll('/api/drawing/obb-overlay/', '/api/bosol/obb-overlay/');
  }
  if (Array.isArray(obj)) {
    return obj.map(rewriteStaticUrls);
  }
  if (obj && typeof obj === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      out[k] = rewriteStaticUrls(v);
    }
    return out;
  }
  return obj;
}

export async function POST(request: NextRequest) {
  try {
    const incomingForm = await request.formData();
    const file = incomingForm.get('file');
    const mode = (incomingForm.get('mode') as string) || 'auto';

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { status: 'ERROR', detail: 'Vui lòng chọn tệp bản vẽ PDF hoặc Ảnh (.png/.jpg).' },
        { status: 400 },
      );
    }

    const forwardForm = new FormData();
    const fileName = 'name' in file && typeof file.name === 'string' ? file.name : 'drawing.pdf';
    forwardForm.append('file', file, fileName);
    forwardForm.append('mode', mode);

    const res = await fetch(`${BOSOL_ENGINE_URL}/api/drawing/analyze`, {
      method: 'POST',
      body: forwardForm,
    });

    const data = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }));
    if (!res.ok) {
      return NextResponse.json(
        { status: 'ERROR', detail: data.detail || 'Lỗi phân tích bản vẽ từ BOSOL AI.' },
        { status: res.status },
      );
    }

    return NextResponse.json(rewriteStaticUrls(data));
  } catch (err) {
    return NextResponse.json(
      {
        status: 'ERROR',
        detail:
          err instanceof Error
            ? `Không kết nối được BOSOL Drawing Engine (port 8001): ${err.message}`
            : 'BOSOL Drawing Engine không phản hồi.',
      },
      { status: 503 },
    );
  }
}
