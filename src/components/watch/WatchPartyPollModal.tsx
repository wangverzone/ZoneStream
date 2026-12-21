import React, { useState } from 'react';
import { BarChart2, PlusCircle, CheckCircle2, Sparkles, Send } from 'lucide-react';

interface PollOption {
  text: string;
  votes: number;
}

interface WatchPartyPollModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WatchPartyPollModal: React.FC<WatchPartyPollModalProps> = ({ isOpen, onClose }) => {
  const [question, setQuestion] = useState('Siapa karakter favoritmu di episode ini?');
  const [options, setOptions] = useState<PollOption[]>([
    { text: 'Tang San', votes: 142 },
    { text: 'Xiao Wu', votes: 98 },
    { text: 'Oscar', votes: 45 },
  ]);
  const [newOptionText, setNewOptionText] = useState('');
  const [hasVoted, setHasVoted] = useState(false);
  const [votedIndex, setVotedIndex] = useState<number | null>(null);

  if (!isOpen) return null;

  const totalVotes = options.reduce((sum, o) => sum + o.votes, 0);

  const handleVote = (idx: number) => {
    if (hasVoted) return;
    setOptions((prev) =>
      prev.map((opt, i) => (i === idx ? { ...opt, votes: opt.votes + 1 } : opt))
    );
    setHasVoted(true);
    setVotedIndex(idx);
  };

  const handleAddOption = () => {
    if (!newOptionText.trim()) return;
    setOptions((prev) => [...prev, { text: newOptionText.trim(), votes: 1 }]);
    setNewOptionText('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg bg-gradient-to-b from-slate-900 via-indigo-950/40 to-slate-950 border border-indigo-500/30 rounded-3xl shadow-2xl shadow-indigo-950/60 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-indigo-950/80 to-slate-900 border-b border-indigo-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 text-white">
              <BarChart2 className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-2">
                Polling Watch Party <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
              </h2>
              <p className="text-xs text-indigo-300">Buat voting atau ikuti polling interaktif bersama penonton lain</p>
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
          {/* Question Box */}
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-indigo-500/20 text-white text-sm font-bold">
            {question}
          </div>

          {/* Options List */}
          <div className="space-y-3">
            {options.map((opt, idx) => {
              const percent = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
              const isSelected = votedIndex === idx;

              return (
                <button
                  key={idx}
                  onClick={() => handleVote(idx)}
                  className={`w-full p-4 rounded-2xl border text-left transition-all relative overflow-hidden group ${
                    isSelected
                      ? 'bg-indigo-950/80 border-indigo-500 text-white shadow-lg'
                      : 'bg-slate-900/80 border-slate-800 text-slate-200 hover:border-indigo-500/50'
                  }`}
                >
                  <div
                    className="absolute left-0 top-0 bottom-0 bg-indigo-600/20 transition-all duration-500"
                    style={{ width: `${percent}%` }}
                  />
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-2">
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-indigo-400" />} {opt.text}
                    </span>
                    <span className="text-xs font-extrabold text-amber-400">{percent}% ({opt.votes})</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Add Option Input */}
          <div className="flex items-center gap-2 pt-2">
            <input
              type="text"
              value={newOptionText}
              onChange={(e) => setNewOptionText(e.target.value)}
              placeholder="Tambahkan opsi polling baru..."
              className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500"
            />
            <button
              onClick={handleAddOption}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" /> Tambah
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
