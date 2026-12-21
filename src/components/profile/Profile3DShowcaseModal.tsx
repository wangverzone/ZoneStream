import React, { useState } from 'react';
import { Sparkles, Music, Eye, Volume2, VolumeX, Shield, Award } from 'lucide-react';

interface Profile3DShowcaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  username: string;
  avatarUrl: string;
  activeBorder: string;
}

export const Profile3DShowcaseModal: React.FC<Profile3DShowcaseModalProps> = ({
  isOpen,
  onClose,
  username,
  avatarUrl,
  activeBorder: _activeBorder,
}) => {
  const [isPlayingBgm, setIsPlayingBgm] = useState(false);
  const [visitorCount] = useState(1429);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg bg-gradient-to-b from-slate-900 via-indigo-950/50 to-slate-950 border border-indigo-500/40 rounded-3xl shadow-2xl shadow-indigo-950/70 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-indigo-950/80 to-slate-900 border-b border-indigo-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 text-white">
              <Sparkles className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-2">
                Showcase 3D & Musik Profil <Sparkles className="w-4 h-4 text-amber-400" />
              </h2>
              <p className="text-xs text-indigo-300">Pameran avatar interaktif & pemutar BGM eksklusif</p>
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
        <div className="p-6 space-y-6">
          {/* 3D Interactive Avatar Card with glow */}
          <div className="relative p-6 rounded-3xl bg-gradient-to-b from-indigo-900/40 via-slate-900/80 to-slate-950 border border-indigo-500/40 shadow-2xl flex flex-col items-center text-center space-y-4 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-500/20 via-transparent to-transparent pointer-events-none" />

            <div className="relative group">
              <div className="absolute -inset-1.5 bg-gradient-to-r from-amber-500 via-purple-600 to-cyan-500 rounded-3xl blur opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200 animate-tilt" />
              <div className="relative w-28 h-28 rounded-3xl overflow-hidden bg-slate-950 border-2 border-indigo-500/60 shadow-2xl flex items-center justify-center">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={username} className="w-full h-full object-cover transform hover:scale-110 transition-transform duration-500" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-indigo-600 to-purple-800 flex items-center justify-center text-3xl font-black text-white">
                    {username?.[0]?.toUpperCase() || 'Z'}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-1 relative z-10">
              <h3 className="text-xl font-black text-white flex items-center justify-center gap-2">
                {username} <Shield className="w-5 h-5 text-indigo-400 fill-current" />
              </h3>
              <p className="text-xs text-indigo-300">Kaisar Kultivator ZonaStream</p>
            </div>

            {/* Visitor Counter */}
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950/80 border border-indigo-500/30 text-xs text-slate-300 relative z-10">
              <Eye className="w-4 h-4 text-cyan-400" /> Pengunjung Profil: <strong className="text-amber-400">{visitorCount} Kali</strong>
            </div>
          </div>

          {/* BGM Music Player */}
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-indigo-500/30 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl bg-purple-900/50 border border-purple-500/40 flex items-center justify-center text-purple-300 ${isPlayingBgm ? 'animate-pulse' : ''}`}>
                <Music className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">BGM: Celestial Donghua Theme (Lo-Fi Remix)</div>
                <div className="text-[10px] text-slate-400">Musik latar belakang profil kustom</div>
              </div>
            </div>

            <button
              onClick={() => setIsPlayingBgm(!isPlayingBgm)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-1.5"
            >
              {isPlayingBgm ? <><VolumeX className="w-4 h-4" /> Hentikan</> : <><Volume2 className="w-4 h-4" /> Putar Musik</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
