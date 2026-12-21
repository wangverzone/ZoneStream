import React, { useState } from 'react';
import { Smile, Sparkles, Wand2, Download, Check } from 'lucide-react';

interface StickerMakerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCustomSticker: (stickerUrl: string, name: string) => void;
}

const PRESET_ANIMATED_STICKERS = [
  { id: 'stk-1', name: 'Kaisar Ngakak', url: 'https://media.giphy.com/media/26n6Gx9moCgs1pUys/giphy.gif' },
  { id: 'stk-2', name: 'Kultivasi Zen', url: 'https://media.giphy.com/media/l0HlRnAWXxn0MhOBK/giphy.gif' },
  { id: 'stk-3', name: 'Pedang Petir', url: 'https://media.giphy.com/media/3oKIPnAiaMCws8nOsE/giphy.gif' },
  { id: 'stk-4', name: 'Salute Master', url: 'https://media.giphy.com/media/3o7TKSjRrfIPjeiVyM/giphy.gif' },
  { id: 'stk-5', name: 'Qi Overflow', url: 'https://media.giphy.com/media/xT5LMHxhOfscxPfIfm/giphy.gif' },
  { id: 'stk-6', name: 'Donghua Hype', url: 'https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif' },
];

export const StickerMakerModal: React.FC<StickerMakerModalProps> = ({ isOpen, onClose, onAddCustomSticker }) => {
  const [customText, setCustomText] = useState('Kaisar Hoki');
  const [selectedEffect, setSelectedEffect] = useState('gold-glow');
  const [addedId, setAddedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAddPreset = (stk: { id: string; name: string; url: string }) => {
    onAddCustomSticker(stk.url, stk.name);
    setAddedId(stk.id);
    setTimeout(() => setAddedId(null), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-xl bg-gradient-to-b from-slate-900 via-purple-950/40 to-slate-950 border border-purple-500/30 rounded-3xl shadow-2xl shadow-purple-950/60 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-purple-950/80 to-slate-900 border-b border-purple-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/30 text-white">
              <Smile className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-2">
                Pembuat Stiker Animasi <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
              </h2>
              <p className="text-xs text-purple-300">Buat dan simpan stiker kustom untuk dikirim di ZoneChat!</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-all border border-slate-700"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto max-h-[75vh]">
          {/* Custom Creator */}
          <div className="p-5 rounded-2xl bg-slate-950/60 border border-purple-500/20 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-purple-400" /> Rancang Stiker Kustom
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Teks Stiker</label>
                <input
                  type="text"
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  maxLength={20}
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Efek Aura Animasi</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'gold-glow', label: 'Emas Kaisar' },
                    { id: 'rainbow-neon', label: 'Pelangi Neon' },
                    { id: 'electric-blue', label: 'Petir Azure' },
                  ].map((eff) => (
                    <button
                      key={eff.id}
                      onClick={() => setSelectedEffect(eff.id)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                        selectedEffect === eff.id
                          ? 'bg-purple-900/60 border-purple-500 text-purple-200 shadow-md'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {eff.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Preview Box */}
              <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-950/50 to-indigo-950/50 border border-purple-500/30 flex items-center justify-center">
                <div className="px-6 py-3 rounded-2xl bg-slate-900/90 border border-purple-500/50 text-white font-black text-lg shadow-xl shadow-purple-900/40 animate-pulse">
                  ✨ {customText} ✨
                </div>
              </div>

              <button
                onClick={() => {
                  onAddCustomSticker('https://media.giphy.com/media/26n6Gx9moCgs1pUys/giphy.gif', customText);
                  onClose();
                }}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 transition-all flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" /> Simpan & Kirim ke ZoneChat
              </button>
            </div>
          </div>

          {/* Preset Animated Sticker Packs */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white">Paket Stiker Animasi Populer</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {PRESET_ANIMATED_STICKERS.map((stk) => {
                const isAdded = addedId === stk.id;
                return (
                  <div
                    key={stk.id}
                    className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col items-center gap-2 hover:border-purple-500/40 transition-all group"
                  >
                    <img src={stk.url} alt={stk.name} className="w-16 h-16 object-contain rounded-xl" />
                    <span className="text-xs font-bold text-slate-300 text-center">{stk.name}</span>
                    <button
                      onClick={() => handleAddPreset(stk)}
                      className={`w-full py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                        isAdded
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800 hover:bg-purple-600 text-slate-300 hover:text-white'
                      }`}
                    >
                      {isAdded ? <><Check className="w-3.5 h-3.5" /> Ditambahkan</> : 'Gunakan'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
