import React, { useState } from 'react';
import { Award, CheckCircle, Clock, Flame, Gift, Sparkles, Zap, Shield } from 'lucide-react';

interface QuestItem {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardExp: number;
  progress: number;
  target: number;
  completed: boolean;
  category: 'daily' | 'achievement' | 'event';
}

interface DailyQuestBoardModalProps {
  isOpen: boolean;
  onClose: () => void;
  userCoins: number;
  onClaimReward: (coins: number, exp: number) => void;
}

export const DailyQuestBoardModal: React.FC<DailyQuestBoardModalProps> = ({
  isOpen,
  onClose,
  userCoins: _userCoins,
  onClaimReward,
}) => {
  const [quests, setQuests] = useState<QuestItem[]>([
    {
      id: 'q1',
      title: 'Kaisar Marathon Donghua',
      description: 'Tonton 3 episode donghua hari ini',
      rewardCoins: 250,
      rewardExp: 100,
      progress: 3,
      target: 3,
      completed: false,
      category: 'daily',
    },
    {
      id: 'q2',
      title: 'Pemberi Semangat Chat',
      description: 'Kirimkan 5 komentar atau pesan di ZoneChat',
      rewardCoins: 150,
      rewardExp: 50,
      progress: 5,
      target: 5,
      completed: false,
      category: 'daily',
    },
    {
      id: 'q3',
      title: 'Pemeriksa Absensi Mistik',
      description: 'Lakukan check-in harian di profil Anda',
      rewardCoins: 300,
      rewardExp: 120,
      progress: 1,
      target: 1,
      completed: false,
      category: 'daily',
    },
    {
      id: 'q4',
      title: 'Kolektor Gacha Legendaris',
      description: 'Lakukan 1x summon di Gacha Simulator Toko',
      rewardCoins: 500,
      rewardExp: 250,
      progress: 1,
      target: 1,
      completed: false,
      category: 'achievement',
    },
    {
      id: 'q5',
      title: 'Turnamen Guild Donghua',
      description: 'Ikuti sesi kuis trivia watch party bersama penonton lain',
      rewardCoins: 750,
      rewardExp: 400,
      progress: 0,
      target: 1,
      completed: false,
      category: 'event',
    },
  ]);

  const [activeTab, setActiveTab] = useState<'daily' | 'achievement' | 'event'>('daily');
  const [claimedIds, setClaimedIds] = useState<Record<string, boolean>>({});

  if (!isOpen) return null;

  const handleClaim = (quest: QuestItem) => {
    if (claimedIds[quest.id]) return;
    setClaimedIds((prev) => ({ ...prev, [quest.id]: true }));
    onClaimReward(quest.rewardCoins, quest.rewardExp);
  };

  const filteredQuests = quests.filter((q) => q.category === activeTab);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-gradient-to-b from-slate-900 via-slate-900/95 to-slate-950 border border-purple-500/30 rounded-3xl shadow-2xl shadow-purple-950/50 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="relative px-6 py-5 bg-gradient-to-r from-purple-950/60 via-indigo-950/40 to-slate-900 border-b border-purple-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/30 text-slate-950">
              <Award className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white tracking-wide flex items-center gap-2">
                Papan Bounty Misi Harian <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
              </h2>
              <p className="text-xs text-purple-300">Selesaikan misi untuk panen Koin & EXP kultivasi setiap hari!</p>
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
        <div className="flex px-6 pt-4 gap-2 border-b border-slate-800 bg-slate-950/50">
          {[
            { id: 'daily', label: 'Misi Harian', icon: Zap },
            { id: 'achievement', label: 'Pencapaian', icon: Shield },
            { id: 'event', label: 'Event Guild', icon: Flame },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all border-b-2 ${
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

        {/* Quests List */}
        <div className="p-6 overflow-y-auto space-y-4 custom-scrollbar flex-1">
          {filteredQuests.map((quest) => {
            const isClaimed = claimedIds[quest.id];
            const isReady = quest.progress >= quest.target && !isClaimed;
            const percent = Math.min(100, Math.round((quest.progress / quest.target) * 100));

            return (
              <div
                key={quest.id}
                className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                  isClaimed
                    ? 'bg-slate-900/40 border-slate-800/60 opacity-75'
                    : isReady
                    ? 'bg-gradient-to-r from-purple-900/30 to-indigo-900/20 border-purple-500/50 shadow-lg shadow-purple-900/20'
                    : 'bg-slate-900/70 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{quest.title}</h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-950/80 text-purple-300 border border-purple-800/50 font-semibold">
                      {quest.progress}/{quest.target} Selesai
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{quest.description}</p>
                  
                  {/* Progress bar */}
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden max-w-md">
                    <div
                      className="bg-gradient-to-r from-purple-500 to-amber-400 h-full rounded-full transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                  <div className="flex items-center gap-3 bg-slate-950/60 px-3 py-2 rounded-xl border border-slate-800">
                    <div className="flex items-center gap-1.5 text-amber-400 text-xs font-extrabold">
                      <Gift className="w-4 h-4" />+{quest.rewardCoins} Koin
                    </div>
                    <div className="flex items-center gap-1.5 text-cyan-400 text-xs font-extrabold">
                      <Sparkles className="w-4 h-4" />+{quest.rewardExp} EXP
                    </div>
                  </div>

                  <button
                    onClick={() => handleClaim(quest)}
                    disabled={!isReady || isClaimed}
                    className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-md flex items-center gap-2 ${
                      isClaimed
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                        : isReady
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-amber-500/30 animate-bounce'
                        : 'bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700'
                    }`}
                  >
                    {isClaimed ? (
                      <>
                        <CheckCircle className="w-4 h-4" /> Diklaim
                      </>
                    ) : isReady ? (
                      <>
                        <Zap className="w-4 h-4 fill-current" /> Ambil Hadiah
                      </>
                    ) : (
                      <>
                        <Clock className="w-4 h-4" /> Berproses
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-950/80 border-t border-slate-800 text-center text-xs text-slate-400">
          Misi harian akan direset setiap pukul 00:00 WIB. Pastikan klaim hadiahmu tepat waktu!
        </div>
      </div>
    </div>
  );
};
