import React, { useState } from 'react';
import { Shield, Swords, Coins, Crown, Users, Sparkles, Trophy, PlusCircle } from 'lucide-react';

interface ClanGuildHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  userCoins: number;
  onDonateCoins: (amount: number) => void;
}

export const ClanGuildHubModal: React.FC<ClanGuildHubModalProps> = ({
  isOpen,
  onClose,
  userCoins,
  onDonateCoins,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'treasury' | 'wars' | 'members'>('overview');
  const [donationAmount, setDonationAmount] = useState('100');
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const handleDonate = () => {
    const amt = parseInt(donationAmount, 10);
    if (isNaN(amt) || amt <= 0 || userCoins < amt) return;
    onDonateCoins(amt);
    setSuccessMsg(`Berhasil mendonasikan ${amt} Koin ke Kas Guild!`);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-gradient-to-b from-slate-900 via-purple-950/40 to-slate-950 border border-purple-500/30 rounded-3xl shadow-2xl shadow-purple-950/60 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-purple-950/80 via-indigo-950/60 to-slate-900 border-b border-purple-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/30 text-white">
              <Shield className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white tracking-wide flex items-center gap-2">
                Guild & Klan Kultivasi <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
              </h2>
              <p className="text-xs text-purple-300">Klan Kaisar Langit (Level 8) - Peringkat #1 Global</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-all border border-slate-700"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="flex px-6 pt-4 gap-2 border-b border-slate-800 bg-slate-950/50 overflow-x-auto">
          {[
            { id: 'overview', label: 'Markas Klan', icon: Crown },
            { id: 'treasury', label: 'Kas & Donasi', icon: Coins },
            { id: 'wars', label: 'Perang Banner', icon: Swords },
            { id: 'members', label: 'Anggota Guild', icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all border-b-2 whitespace-nowrap ${
                  isActive
                    ? 'bg-purple-900/40 text-purple-200 border-purple-500 shadow-inner'
                    : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-900/50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-500'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-900/30 via-indigo-900/20 to-slate-950 border border-purple-500/30 relative overflow-hidden">
                <div className="absolute right-4 top-4 text-purple-500/20">
                  <Shield className="w-32 h-32" />
                </div>
                <div className="relative z-10 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-400 font-extrabold text-xs border border-amber-500/40">
                      Guild Level 8 (Elite)
                    </span>
                    <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 font-extrabold text-xs border border-indigo-500/40">
                      50/50 Anggota
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-white">Kaisar Langit [SECT]</h3>
                  <p className="text-xs text-slate-300 max-w-md leading-relaxed">
                    Klan elit nomor satu di ZonaStream. Bersatu menaklukkan maraton donghua, menguasai kas guild, dan memenangkan perang banner mingguan.
                  </p>
                  <div className="pt-2 flex items-center gap-4">
                    <div className="bg-slate-900/80 px-4 py-2.5 rounded-xl border border-slate-800">
                      <div className="text-[10px] text-slate-400">Total Kas Guild</div>
                      <div className="text-sm font-black text-amber-400 flex items-center gap-1">
                        <Coins className="w-4 h-4" /> 128,450 Koin
                      </div>
                    </div>
                    <div className="bg-slate-900/80 px-4 py-2.5 rounded-xl border border-slate-800">
                      <div className="text-[10px] text-slate-400">Poin Perang Banner</div>
                      <div className="text-sm font-black text-indigo-400 flex items-center gap-1">
                        <Trophy className="w-4 h-4" /> 15,400 Poin
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'treasury' && (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-slate-950/60 border border-purple-500/20 space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Coins className="w-4 h-4 text-amber-400" /> Donasi Kas Guild & Bonus Pengalaman
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Berdonasi Koin ke kas guild akan meningkatkan level klan dan memberikan Buff EXP Khusus +20% untuk semua anggota selama 24 jam!
                </p>

                {successMsg && (
                  <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500 text-xs text-emerald-200 font-bold">
                    {successMsg}
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    value={donationAmount}
                    onChange={(e) => setDonationAmount(e.target.value)}
                    className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white text-sm font-bold focus:outline-none focus:border-purple-500"
                  />
                  <button
                    onClick={handleDonate}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/30 transition-all flex items-center gap-2"
                  >
                    <PlusCircle className="w-4 h-4" /> Donasikan Koin
                  </button>
                </div>
                <div className="text-xs text-slate-400">Dompet Anda: <strong className="text-amber-400">{userCoins} Koin</strong></div>
              </div>
            </div>
          )}

          {activeTab === 'wars' && (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-gradient-to-r from-rose-950/40 to-purple-950/40 border border-rose-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 font-extrabold text-xs border border-rose-500/40 animate-pulse">
                    🔥 Perang Banner Sedang Berlangsung
                  </span>
                  <span className="text-xs text-slate-300">Sisa Waktu: 2 Hari 14 Jam</span>
                </div>
                <h3 className="text-lg font-black text-white">Kaisar Langit vs Aliansi Iblis Surgawi</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Klan dengan kontribusi tontonan dan sumbangan koin terbanyak minggu ini akan memasang lambang bendera mereka di halaman utama ZonaStream!
                </p>
                <div className="w-full bg-slate-900 h-3 rounded-full overflow-hidden flex border border-slate-800">
                  <div className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full w-[70%]" />
                  <div className="bg-gradient-to-r from-rose-600 to-orange-500 h-full w-[30%]" />
                </div>
                <div className="flex justify-between text-xs font-bold text-slate-300">
                  <span>Kaisar Langit (70%)</span>
                  <span>Aliansi Iblis (30%)</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'members' && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white">Daftar Tetua & Anggota Guild (50 Total)</h3>
              <div className="space-y-2">
                {[
                  { name: 'VerzonFounder', role: 'Grand Master', level: '999999', contribution: '54,200 Koin' },
                  { name: 'KaisarTangSan', role: 'Tetua Agung', level: '890', contribution: '22,400 Koin' },
                  { name: 'XiaoYanAlkemis', role: 'Tetua', level: '760', contribution: '18,900 Koin' },
                  { name: 'LinDongKultivator', role: 'Elite', level: '640', contribution: '14,100 Koin' },
                ].map((m, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-purple-900/50 border border-purple-500/40 flex items-center justify-center font-bold text-purple-200 text-xs">
                        #{idx + 1}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white">{m.name}</div>
                        <div className="text-[10px] text-purple-300">{m.role} • Level {m.level}</div>
                      </div>
                    </div>
                    <div className="text-xs font-extrabold text-amber-400">{m.contribution}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
