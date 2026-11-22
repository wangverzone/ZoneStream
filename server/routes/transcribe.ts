import { Router } from 'express';
import { GoogleGenAI, type GenerateContentResponse } from '@google/genai';

const router = Router();

const TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';
const MAX_BASE64_LENGTH = 11 * 1024 * 1024; // ~8 MB raw audio

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/flac',
  'audio/aac',
  'audio/m4a',
  'audio/x-m4a',
]);

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.API_KEY ||
    process.env.GOOGLE_API_KEY ||
    ''
  ).trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeAudioMime(rawMime: unknown): string {
  const base = String(rawMime || 'audio/webm')
    .split(';')[0]
    .trim()
    .toLowerCase();
  if (ALLOWED_AUDIO_MIMES.has(base)) {
    if (base === 'audio/m4a' || base === 'audio/x-m4a') return 'audio/mp4';
    if (base === 'audio/x-wav') return 'audio/wav';
    return base;
  }
  if (base.startsWith('audio/')) {
    return 'audio/webm';
  }
  return 'audio/webm';
}

function extractText(resp: GenerateContentResponse): string {
  try {
    if (typeof resp.text === 'string' && resp.text.trim().length > 0) {
      return resp.text.trim();
    }
  } catch {
    // Fallback to candidate parts
  }
  const parts = resp.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    return parts
      .map((p: any) => (p && typeof p.text === 'string' ? p.text : ''))
      .join('')
      .trim();
  }
  return '';
}

function formatTranscribeError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err || 'Gagal mentranskripsi audio.');
  const lower = raw.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('api key')
  ) {
    return {
      status: 403,
      message:
        'API key Gemini belum valid atau belum dikonfigurasi. Periksa panel Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Kuota transkripsi sedang penuh. Coba lagi beberapa saat.',
    };
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('overloaded')) {
    return {
      status: 503,
      message: 'Layanan transkripsi sedang sibuk sementara. Silakan coba lagi.',
    };
  }
  return {
    status: 502,
    message: raw || 'Gagal memproses transkripsi audio. Silakan coba lagi.',
  };
}

router.post('/', async (req, res) => {
  const ai = createGeminiClient();
  if (!ai) {
    return res.status(503).json({
      ok: false,
      error: 'GEMINI_API_KEY belum tersedia di server. Silakan periksa panel Settings > Secrets.',
    });
  }

  const rawAudio = String(req.body?.audioBase64 || '').trim();
  if (!rawAudio) {
    return res.status(400).json({ ok: false, error: 'Data audio kosong.' });
  }

  // Strip optional data URL prefix if present
  const base64Audio = rawAudio.includes(',') ? rawAudio.split(',').pop()!.trim() : rawAudio;
  if (!base64Audio || base64Audio.length < 32) {
    return res.status(400).json({ ok: false, error: 'Rekaman suara terlalu singkat.' });
  }
  if (base64Audio.length > MAX_BASE64_LENGTH) {
    return res.status(413).json({ ok: false, error: 'Ukuran audio terlalu besar (maksimal 8 MB).' });
  }

  const mimeType = normalizeAudioMime(req.body?.mimeType);
  const mode = String(req.body?.mode || 'general').toLowerCase();

  let prompt =
    'Transcribe this audio accurately in the exact language spoken (Indonesian, English, or Japanese anime/donghua titles). Output only the transcribed text with no extra commentary.';
  if (mode === 'search') {
    prompt =
      'Transcribe this spoken anime or donghua search query accurately. Output ONLY the clean search query text without quotes, trailing period, or explanation.';
  } else if (mode === 'chat') {
    prompt =
      'Transcribe this spoken chat message naturally in the language spoken. Output ONLY the transcribed message text without extra labels or quotes.';
  }

  try {
    const audioPart = {
      inlineData: {
        mimeType,
        data: base64Audio,
      },
    };

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: TRANSCRIBE_MODEL,
      contents: { parts: [audioPart, { text: prompt }] },
    });

    let text = extractText(response);
    if (mode === 'search') {
      text = text.replace(/^["'“”]+|["'“”]+$/g, '').replace(/[.?!]+$/, '').trim();
    }

    if (!text) {
      return res.status(422).json({
        ok: false,
        error: 'Suara tidak terdengar jelas. Coba rekam ulang lebih dekat ke mikrofon.',
      });
    }

    return res.json({
      ok: true,
      text,
      model: TRANSCRIBE_MODEL,
    });
  } catch (err) {
    console.error('[Transcribe Audio Error]', err);
    const formatted = formatTranscribeError(err);
    return res.status(formatted.status).json({
      ok: false,
      error: formatted.message,
    });
  }
});

export default router;
