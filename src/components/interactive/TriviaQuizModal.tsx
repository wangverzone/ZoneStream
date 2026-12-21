import React, { useState, useEffect } from 'react';
import { HelpCircle, Trophy, Timer, CheckCircle2, XCircle, Sparkles, Flame } from 'lucide-react';

interface TriviaQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const TRIVIA_QUESTIONS: TriviaQuestion[] = [
  {
    question: 'Siapakah tokoh utama legendaris dalam serial donghua Soul Land (Douluo Dalu)?',
    options: ['Xiao Wu', 'Tang San', 'Huo Yuhao', 'Dai Mubai'],
    correctIndex: 1,
    explanation: 'Tang San adalah tokoh utama yang menguasai teknik Tang Sect dan memiliki Spirit ganda.',
  },
  {
    question: 'Dalam Battle Through The Heavens, apa nama api surgawi pertama yang diserap Xiao Yan?',
    options: ['Fallen Heart Flame', 'Green Lotus Core Flame', 'Purrifying Lotus Demonic Flame', 'Three Thousand Lightning Flame'],
    correctIndex: 1,
    explanation: 'Green Lotus Core Flame ditemukan di dasar magma gurun dan menjadi fondasi kekuatan alkemi Xiao Yan.',
  },
  {
    question: 'Berapa level tertinggi yang dicapai oleh VerzonFounder di platform ZonaStream?',
    options: ['Level 99', 'Level 999', 'Level 999999 (Sovereign)', 'Level 100'],
    correctIndex: 2,
    explanation: 'Akun Founder ZonaStream memiliki level maksimal 999999 dengan aura petir surgawi abadi.',
  },
  {
    question: 'Apa mata uang resmi yang digunakan untuk membeli item kosmetik dan bingkai di Toko ZonaStream?',
    options: ['Koin Zona', 'Diamond Emas', 'Gems Kristal', 'Koin Perak'],
    correctIndex: 0,
    explanation: 'Koin Zona diperoleh melalui check-in harian, menonton donghua, dan menyelesaikan misi bounty.',
  },
];

interface TriviaQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRewardWon: (coins: number) => void;
}

export const TriviaQuizModal: React.FC<TriviaQuizModalProps> = ({ isOpen, onClose, onRewardWon }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [quizFinished, setQuizFinished] = useState(false);

  useEffect(() => {
    if (!isOpen || quizFinished) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleAnswer(-1);
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, currentIndex, quizFinished]);

  if (!isOpen) return null;

  const currentQ = TRIVIA_QUESTIONS[currentIndex];

  const handleAnswer = (index: number) => {
    if (isAnswered) return;
    setSelectedOption(index);
    setIsAnswered(true);

    const correct = index === currentQ.correctIndex;
    if (correct) {
      setScore((s) => s + 100);
    }

    setTimeout(() => {
      if (currentIndex + 1 < TRIVIA_QUESTIONS.length) {
        setCurrentIndex((i) => i + 1);
        setSelectedOption(null);
        setIsAnswered(false);
        setTimeLeft(15);
      } else {
        setQuizFinished(true);
        const totalCoins = (score + (correct ? 100 : 0)) * 2;
        onRewardWon(Math.max(200, totalCoins));
      }
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-xl bg-gradient-to-b from-slate-900 via-indigo-950/40 to-slate-950 border border-indigo-500/30 rounded-3xl shadow-2xl shadow-indigo-950/60 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-indigo-950/80 to-slate-900 border-b border-indigo-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 text-white">
              <HelpCircle className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white tracking-wide flex items-center gap-2">
                Kuis Trivia Donghua <Flame className="w-5 h-5 text-amber-400 animate-pulse" />
              </h2>
              <p className="text-xs text-indigo-300">Uji wawasan donghuanu dan menangkan bonus koin kilat!</p>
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
        {!quizFinished ? (
          <div className="p-6 space-y-6">
            {/* Progress & Timer */}
            <div className="flex items-center justify-between text-xs font-bold text-indigo-300">
              <span>Pertanyaan {currentIndex + 1} dari {TRIVIA_QUESTIONS.length}</span>
              <div className="flex items-center gap-1.5 bg-indigo-950/80 px-3 py-1.5 rounded-xl border border-indigo-800/50 text-amber-400">
                <Timer className="w-4 h-4 animate-spin" /> {timeLeft}s
              </div>
            </div>

            {/* Question Card */}
            <div className="p-5 rounded-2xl bg-slate-950/60 border border-indigo-500/20 text-white text-base font-bold leading-relaxed shadow-inner">
              {currentQ.question}
            </div>

            {/* Options */}
            <div className="space-y-3">
              {currentQ.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQ.correctIndex;
                let btnStyle = 'bg-slate-900/80 border-slate-800 text-slate-200 hover:border-indigo-500/50 hover:bg-slate-800/80';

                if (isAnswered) {
                  if (isCorrect) {
                    btnStyle = 'bg-emerald-950/80 border-emerald-500 text-emerald-200 shadow-lg shadow-emerald-950/50';
                  } else if (isSelected) {
                    btnStyle = 'bg-rose-950/80 border-rose-500 text-rose-200';
                  } else {
                    btnStyle = 'bg-slate-900/40 border-slate-800/40 text-slate-500 opacity-50';
                  }
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleAnswer(idx)}
                    disabled={isAnswered}
                    className={`w-full p-4 rounded-2xl border text-sm font-semibold transition-all flex items-center justify-between text-left ${btnStyle}`}
                  >
                    <span>{opt}</span>
                    {isAnswered && isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
                    {isAnswered && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-rose-400 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Explanation if answered */}
            {isAnswered && (
              <div className="p-4 rounded-xl bg-indigo-950/50 border border-indigo-500/30 text-xs text-indigo-200 animate-fadeIn">
                <strong className="text-white">Penjelasan:</strong> {currentQ.explanation}
              </div>
            )}
          </div>
        ) : (
          <div className="p-8 text-center space-y-6">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center mx-auto shadow-xl shadow-amber-500/30 text-slate-950">
              <Trophy className="w-10 h-10 stroke-[2.5]" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-white">Kuis Selesai!</h3>
              <p className="text-sm text-indigo-300">Skor Akhir Anda: <strong className="text-amber-400 text-lg">{score} Poin</strong></p>
              <p className="text-xs text-emerald-400 font-bold flex items-center justify-center gap-1.5 pt-2">
                <Sparkles className="w-4 h-4" /> Selamat! Bonus Koin telah dikreditkan ke dompet Anda!
              </p>
            </div>
            <button
              onClick={onClose}
              className="px-8 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 transition-all"
            >
              Kembali ke Beranda
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
