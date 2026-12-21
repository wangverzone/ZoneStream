import { useCallback, useEffect, useRef, useState } from 'react';

export type TranscribeMode = 'general' | 'search' | 'chat';

export interface UseAudioTranscriberOptions {
  mode?: TranscribeMode;
  maxDurationSeconds?: number;
  onTranscribed?: (text: string) => void;
}

export interface UseAudioTranscriberResult {
  isRecording: boolean;
  isTranscribing: boolean;
  elapsedSeconds: number;
  audioLevel: number;
  error: string | null;
  lastTranscript: string;
  clearError: () => void;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  cancelRecording: () => void;
  toggleRecording: () => Promise<void>;
}

function pickBestMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const candidate of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(candidate)) {
        return candidate;
      }
    } catch {
      // Ignore unsupported check
    }
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',').pop() || '' : result;
      if (!base64) {
        reject(new Error('Gagal membaca hasil rekaman audio.'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Gagal mengonversi rekaman audio.'));
    reader.readAsDataURL(blob);
  });
}

export function useAudioTranscriber({
  mode = 'general',
  maxDurationSeconds = 60,
  onTranscribed,
}: UseAudioTranscriberOptions = {}): UseAudioTranscriberResult {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cancelledRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const speechRecRef = useRef<any>(null);
  const speechTranscriptRef = useRef<string>('');
  const onTranscribedRef = useRef(onTranscribed);
  onTranscribedRef.current = onTranscribed;

  const stopMeteringAndTracks = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // Ignore stop error
      }
      speechRecRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      abortControllerRef.current?.abort();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore stop error on unmount
        }
      }
      stopMeteringAndTracks();
    };
  }, [stopMeteringAndTracks]);

  const sendToTranscribeApi = useCallback(
    async (audioBlob: Blob, mimeType: string) => {
      if (audioBlob.size < 400) {
        setError('Rekaman terlalu singkat. Tahan bicara minimal 1 detik.');
        return;
      }

      setIsTranscribing(true);
      setError(null);
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const audioBase64 = await blobToBase64(audioBlob);
        const res = await fetch('/api/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            audioBase64,
            mimeType: mimeType || audioBlob.type || 'audio/webm',
            mode,
          }),
          cache: 'no-store',
          credentials: 'same-origin',
          signal: controller.signal,
        });

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (!contentType.includes('application/json')) {
          throw new Error(`Server transkripsi belum siap (HTTP ${res.status}). Silakan coba lagi.`);
        }

        const data = await res.json();
        if (!res.ok || !data?.ok || !data?.text) {
          const browserFallback = speechTranscriptRef.current.trim();
          if (browserFallback) {
            setLastTranscript(browserFallback);
            onTranscribedRef.current?.(browserFallback);
            return;
          }
          throw new Error(String(data?.error || 'Gagal mentranskripsi audio.'));
        }

        const transcript = String(data.text).trim();
        setLastTranscript(transcript);
        onTranscribedRef.current?.(transcript);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        const browserFallback = speechTranscriptRef.current.trim();
        if (browserFallback) {
          setLastTranscript(browserFallback);
          onTranscribedRef.current?.(browserFallback);
          return;
        }
        setError(
          err instanceof Error && err.message
            ? err.message
            : 'Gagal mentranskripsi suara. Silakan coba lagi.'
        );
      } finally {
        setIsTranscribing(false);
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
      }
    },
    [mode]
  );

  const stopRecording = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      cancelledRef.current = false;
      try {
        rec.stop();
      } catch {
        stopMeteringAndTracks();
        setIsRecording(false);
      }
    } else {
      stopMeteringAndTracks();
      setIsRecording(false);
    }
  }, [stopMeteringAndTracks]);

  const cancelRecording = useCallback(() => {
    cancelledRef.current = true;
    abortControllerRef.current?.abort();
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        // Ignore
      }
    }
    chunksRef.current = [];
    stopMeteringAndTracks();
    setIsRecording(false);
    setIsTranscribing(false);
    setElapsedSeconds(0);
    setError(null);
  }, [stopMeteringAndTracks]);

  const startRecording = useCallback(async () => {
    if (isRecording || isTranscribing) return;
    setError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setError('Browser ini tidak mendukung rekaman mikrofon.');
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      setError('MediaRecorder tidak tersedia di browser ini.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;
      cancelledRef.current = false;
      chunksRef.current = [];
      speechTranscriptRef.current = '';

      // Start browser Web Speech API in parallel as zero-key fallback
      try {
        const SpeechRecognitionCtor =
          (window as unknown as { SpeechRecognition?: any }).SpeechRecognition ||
          (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;
        if (SpeechRecognitionCtor) {
          const rec = new SpeechRecognitionCtor();
          rec.lang = 'id-ID';
          rec.interimResults = true;
          rec.continuous = true;
          rec.onresult = (event: any) => {
            const pieces: string[] = [];
            for (let i = 0; i < event.results.length; i++) {
              pieces.push(event.results[i][0]?.transcript || '');
            }
            const joined = pieces.join(' ').trim();
            if (joined) speechTranscriptRef.current = joined;
          };
          rec.onerror = () => {};
          rec.start();
          speechRecRef.current = rec;
        }
      } catch {
        // Optional fallback only
      }

      // Real-time amplitude metering for waveform visual feedback
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const tick = () => {
            if (!audioCtxRef.current) return;
            analyser.getByteTimeDomainData(dataArray);
            let sumSq = 0;
            for (let i = 0; i < dataArray.length; i++) {
              const norm = (dataArray[i] - 128) / 128;
              sumSq += norm * norm;
            }
            const rms = Math.sqrt(sumSq / dataArray.length);
            setAudioLevel(Math.min(1, rms * 3.8));
            rafRef.current = window.requestAnimationFrame(tick);
          };
          rafRef.current = window.requestAnimationFrame(tick);
        }
      } catch {
        // Metering is optional; recording still proceeds
      }

      const preferredMime = pickBestMimeType();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onerror = () => {
        stopMeteringAndTracks();
        setIsRecording(false);
        setError('Terjadi kesalahan saat merekam mikrofon.');
      };

      recorder.onstop = () => {
        const recordedMime = recorder.mimeType || preferredMime || 'audio/webm';
        const blobs = chunksRef.current.slice();
        chunksRef.current = [];
        stopMeteringAndTracks();
        setIsRecording(false);

        if (cancelledRef.current) {
          cancelledRef.current = false;
          return;
        }

        const audioBlob = new Blob(blobs, { type: recordedMime });
        void sendToTranscribeApi(audioBlob, recordedMime);
      };

      recorder.start(200);
      setIsRecording(true);
      setElapsedSeconds(0);

      const startedAt = Date.now();
      timerRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - startedAt) / 1000);
        setElapsedSeconds(secs);
        if (secs >= maxDurationSeconds) {
          stopRecording();
        }
      }, 250);
    } catch (err) {
      stopMeteringAndTracks();
      setIsRecording(false);
      const name = (err as Error)?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError('Izin mikrofon ditolak. Aktifkan akses mikrofon di pengaturan browser.');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setError('Mikrofon tidak ditemukan di perangkat ini.');
      } else {
        setError('Tidak dapat mengakses mikrofon. Pastikan tidak dipakai aplikasi lain.');
      }
    }
  }, [
    isRecording,
    isTranscribing,
    maxDurationSeconds,
    sendToTranscribeApi,
    stopMeteringAndTracks,
    stopRecording,
  ]);

  const toggleRecording = useCallback(async () => {
    if (isRecording) {
      stopRecording();
    } else {
      await startRecording();
    }
  }, [isRecording, startRecording, stopRecording]);

  const clearError = useCallback(() => setError(null), []);

  return {
    isRecording,
    isTranscribing,
    elapsedSeconds,
    audioLevel,
    error,
    lastTranscript,
    clearError,
    startRecording,
    stopRecording,
    cancelRecording,
    toggleRecording,
  };
}
