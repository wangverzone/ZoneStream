import React, { useEffect, useState } from 'react';
import {
  AudioLines,
  Check,
  Copy,
  Loader2,
  Mic,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAudioTranscriber } from '../hooks/useAudioTranscriber';

interface TranscriptEntry {
  id: string;
  text: string;
  createdAt: string;
}

const HISTORY_STORAGE_KEY = 'zonestream_audio_transcripts_v1';

function loadTranscriptHistory(): TranscriptEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

function saveTranscriptHistory(items: TranscriptEntry[]) {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, 12)));
  } catch {
    // Ignore storage quota errors
  }
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function AudioTranscribeModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const [transcriptText, setTranscriptText] = useState('');
  const [history, setHistory] = useState<TranscriptEntry[]>(() => loadTranscriptHistory());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const {
    isRecording,
    isTranscribing,
    elapsedSeconds,
    audioLevel,
    error,
    clearError,
    startRecording,
    stopRecording,
    cancelRecording,
  } = useAudioTranscriber({
    mode: 'general',
    maxDurationSeconds: 60,
    onTranscribed: (text) => {
      setTranscriptText(text);
      const entry: TranscriptEntry = {
        id: `tr_${Date.now().toString(36)}`,
        text,
        createdAt: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, 12);
        saveTranscriptHistory(next);
        return next;
      });
    },
  });

  useEffect(() => {
    if (!isOpen && isRecording) {
      cancelRecording();
    }
  }, [isOpen, isRecording, cancelRecording]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cancelRecording();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, cancelRecording, onClose]);

  if (!isOpen) return null;

  const handleCopy = async (text: string, id: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSearchCatalog = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    cancelRecording();
    onClose();
    navigate(`/catalog?q=${encodeURIComponent(clean)}`);
  };

  const handleDeleteHistory = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveTranscriptHistory(next);
      return next;
    });
  };

  const waveBars = [0.42, 0.78, 1, 0.85, 0.56, 0.92, 0.68];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => {
        cancelRecording();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="audio-transcribe-title"
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#13151C] border border-slate-200 dark:border-white/[0.09] shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#E84A18]/12 dark:bg-[#E84A18]/20 text-[#E84A18] flex items-center justify-center shrink-0">
              <AudioLines className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="audio-transcribe-title"
                className="text-base font-extrabold text-slate-900 dark:text-white truncate"
              >
                Transkrip Suara
              </h2>
              <p className="text-xs text-slate-500 dark:text-gray-400 truncate">
                Rekam lewat mikrofon untuk mengubah ucapan menjadi teks
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              cancelRecording();
              onClose();
            }}
            aria-label="Tutup"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-gray-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Recorder Surface */}
          <div className="rounded-2xl bg-slate-50 dark:bg-[#0D0F14] border border-slate-200/80 dark:border-white/[0.07] p-5 flex flex-col items-center text-center gap-4">
            {/* Live Audio Waveform */}
            <div
              className="h-12 flex items-center justify-center gap-1.5"
              aria-hidden="true"
            >
              {waveBars.map((weight, idx) => {
                const heightPx = isRecording
                  ? Math.max(8, Math.round(10 + audioLevel * 38 * weight))
                  : isTranscribing
                  ? 14 + ((idx % 3) * 6)
                  : 8;
                return (
                  <span
                    key={idx}
                    style={{ height: `${heightPx}px` }}
                    className={`w-1.5 rounded-full transition-all duration-100 ${
                      isRecording
                        ? 'bg-[#E84A18]'
                        : isTranscribing
                        ? 'bg-[#2E90FA] animate-pulse'
                        : 'bg-slate-300 dark:bg-white/15'
                    }`}
                  />
                );
              })}
            </div>

            {/* Timer & Status */}
            <div className="space-y-1">
              <p className="text-2xl font-extrabold font-mono-tabular text-slate-900 dark:text-white tracking-tight">
                {formatDuration(elapsedSeconds)}
              </p>
              <p className="text-xs text-slate-500 dark:text-gray-400">
                {isRecording
                  ? 'Sedang merekam — tekan Stop saat selesai berbicara'
                  : isTranscribing
                  ? 'Memproses transkripsi audio...'
                  : 'Tekan tombol mikrofon dan mulai berbicara (maks. 60 detik)'}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-center gap-3 pt-1">
              {isRecording ? (
                <>
                  <button
                    type="button"
                    onClick={cancelRecording}
                    className="min-h-[44px] px-4 rounded-xl bg-slate-200 dark:bg-white/[0.08] hover:bg-slate-300 dark:hover:bg-white/[0.14] text-slate-700 dark:text-gray-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    <span>Batal</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="min-h-[44px] px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-lg shadow-rose-600/25 transition-colors cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Selesai &amp; Transkrip</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={() => void startRecording()}
                  className="min-h-[48px] px-6 rounded-2xl bg-[#E84A18] hover:bg-[#d64112] disabled:opacity-50 text-white text-sm font-extrabold inline-flex items-center gap-2.5 shadow-lg shadow-[#E84A18]/25 transition-colors cursor-pointer"
                >
                  {isTranscribing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Mentranskripsi...</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" />
                      <span>Mulai Rekam Suara</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Error Notice */}
          {error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-3.5 py-2.5 flex items-start justify-between gap-2 text-xs text-rose-600 dark:text-rose-300">
              <span>{error}</span>
              <button
                type="button"
                onClick={clearError}
                aria-label="Tutup error"
                className="shrink-0 p-0.5 text-rose-500 hover:text-rose-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Transcript Output */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="audio-transcript-output"
                className="text-xs font-bold text-slate-700 dark:text-gray-200"
              >
                Hasil Transkripsi
              </label>
              {transcriptText.trim() && (
                <button
                  type="button"
                  onClick={() => setTranscriptText('')}
                  className="text-[11px] font-semibold text-slate-500 hover:text-rose-500 transition-colors cursor-pointer"
                >
                  Bersihkan
                </button>
              )}
            </div>
            <textarea
              id="audio-transcript-output"
              rows={4}
              value={transcriptText}
              onChange={(e) => setTranscriptText(e.target.value)}
              placeholder="Hasil teks dari rekaman suara akan muncul di sini..."
              className="w-full rounded-2xl bg-slate-50 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/[0.08] p-3.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:border-[#2E90FA] resize-none leading-relaxed"
            />
            {transcriptText.trim() && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void handleCopy(transcriptText, 'current')}
                  className="min-h-[40px] px-3.5 rounded-xl bg-slate-100 dark:bg-white/[0.07] hover:bg-slate-200 dark:hover:bg-white/[0.12] text-slate-800 dark:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedId === 'current' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Teks</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleSearchCatalog(transcriptText)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#2E90FA] hover:bg-[#1D7AFC] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Cari di Katalog</span>
                </button>
              </div>
            )}
          </div>

          {/* Recent Transcriptions */}
          {history.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/[0.08]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600 dark:text-gray-300">
                  Riwayat Transkripsi
                </span>
                <span className="text-[11px] text-slate-400 dark:text-gray-500 font-mono-tabular">
                  {history.length} catatan
                </span>
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.06] px-3 py-2 flex items-start justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => setTranscriptText(item.text)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-xs text-slate-800 dark:text-gray-200 line-clamp-2">
                        {item.text}
                      </p>
                      <span className="text-[10px] text-slate-400 dark:text-gray-500 font-mono-tabular">
                        {item.createdAt}
                      </span>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleCopy(item.text, item.id)}
                        aria-label="Salin riwayat"
                        className="w-7 h-7 rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-500 dark:text-gray-400 flex items-center justify-center cursor-pointer"
                      >
                        {copiedId === item.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteHistory(item.id)}
                        aria-label="Hapus riwayat"
                        className="w-7 h-7 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-500 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
