import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Coins,
  Flame,
  LogIn,
  RefreshCw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { AvatarDecoration } from '../components/AvatarDecoration';
import { useAuth } from '../context/AuthContext';
import {
  QUIZ_CATEGORIES,
  TRIVIA_QUESTIONS,
  type QuizCategory,
} from '../data/quizQuestions';

const QUIZ_BEST_SCORE_KEY = 'zonestream_quiz_best_score_v1';

interface QuizStatusSnapshot {
  streak: number;
  bestScore: number;
  totalScore: number;
  runsCount: number;
  remainingRewards: number;
  dailyLimit: number;
}

interface QuizSubmitResponse {
  ok: boolean;
  scorePoints: number;
  isPerfect: boolean;
  streak: number;
  bestScore: number;
  totalScore: number;
  rewardGranted: boolean;
  coinsAwarded: number;
  expAwarded: number;
  levelUp: boolean;
  newLevel: number;
  remainingRewards: number;
  dailyLimit: number;
  message: string;
}

interface QuizLeaderboardEntry {
  rank: number;
  uid: string;
  username: string;
  name: string;
  photoUrl: string;
  activeBorder?: string;
  role?: 'member' | 'founder';
  totalScore: number;
  bestScore: number;
  runsCount: number;
  perfectRuns: number;
  streak: number;
}

function getSessionToken(): string {
  return (
    localStorage.getItem('zonestream_session_token_v1') ||
    localStorage.getItem('donghive_session_token_v1') ||
    ''
  );
}

function loadBestScore(): number {
  if (typeof window === 'undefined') return 0;
  try {
    return Math.max(0, Number(localStorage.getItem(QUIZ_BEST_SCORE_KEY)) || 0);
  } catch {
    return 0;
  }
}

export function QuizPage() {
  const navigate = useNavigate();
  const { user, applyUserSnapshot } = useAuth();
  const [activeTab, setActiveTab] = useState<'play' | 'leaderboard'>('play');
  const [filterCat, setFilterCat] = useState<'Semua' | QuizCategory>('Semua');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => loadBestScore());
  const [showResult, setShowResult] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<QuizSubmitResponse | null>(null);
  const [submitError, setSubmitError] = useState('');
  const [status, setStatus] = useState<QuizStatusSnapshot | null>(null);
  const [leaderboard, setLeaderboard] = useState<QuizLeaderboardEntry[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);

  const activeQuestions = useMemo(
    () =>
      filterCat === 'Semua'
        ? TRIVIA_QUESTIONS
        : TRIVIA_QUESTIONS.filter((q) => q.category === filterCat),
    [filterCat]
  );
  const currentQ = activeQuestions[currentIndex] || activeQuestions[0];
  const progressPct =
    activeQuestions.length > 0
      ? Math.round(((currentIndex + (answered ? 1 : 0)) / activeQuestions.length) * 100)
      : 0;

  const fetchQuizStatus = useCallback(async () => {
    const token = getSessionToken();
    if (!user || !token) {
      setStatus(null);
      return;
    }
    try {
      const res = await fetch('/api/features/quiz/status', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json?.ok) {
        setStatus(json);
        if (json.bestScore > bestScore) {
          setBestScore(json.bestScore);
        }
      }
    } catch {
      // Ignore transient status fetch failure
    }
  }, [user, bestScore]);

  const fetchLeaderboard = useCallback(async () => {
    setLoadingLeaderboard(true);
    try {
      const res = await fetch('/api/features/quiz/leaderboard');
      const json = await res.json();
      if (json?.ok && Array.isArray(json.leaderboard)) {
        setLeaderboard(json.leaderboard);
      }
    } catch {
      // Ignore transient error
    } finally {
      setLoadingLeaderboard(false);
    }
  }, []);

  useEffect(() => {
    void fetchQuizStatus();
  }, [fetchQuizStatus]);

  useEffect(() => {
    if (activeTab === 'leaderboard') {
      void fetchLeaderboard();
    }
  }, [activeTab, fetchLeaderboard]);

  const handleChangeCategory = (cat: 'Semua' | QuizCategory) => {
    setFilterCat(cat);
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setShowResult(false);
    setAnswered(false);
    setSubmitResult(null);
    setSubmitError('');
  };

  const handleSelectOption = (idx: number) => {
    if (answered) return;
    setSelectedOption(idx);
    setAnswered(true);
    if (idx === currentQ.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const submitScoreToBackend = async (finalCorrect: number, totalQ: number) => {
    const token = getSessionToken();
    if (!user || !token) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await fetch('/api/features/quiz/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          correctCount: finalCorrect,
          totalQuestions: totalQ,
          category: filterCat,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        setSubmitError(json?.error || 'Gagal menyimpan hadiah kuis.');
        return;
      }
      setSubmitResult(json);
      if (json.user) {
        applyUserSnapshot(json.user);
      }
      setStatus({
        streak: json.streak,
        bestScore: json.bestScore,
        totalScore: json.totalScore,
        runsCount: (status?.runsCount || 0) + 1,
        remainingRewards: json.remainingRewards,
        dailyLimit: json.dailyLimit,
      });
      if (json.bestScore > bestScore) {
        setBestScore(json.bestScore);
      }
      void fetchLeaderboard();
    } catch {
      setSubmitError('Koneksi gagal saat mengklaim hadiah kuis.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (currentIndex < activeQuestions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setAnswered(false);
    } else {
      const earnedPts = score * 50;
      if (earnedPts > bestScore) {
        setBestScore(earnedPts);
        try {
          localStorage.setItem(QUIZ_BEST_SCORE_KEY, String(earnedPts));
        } catch {
          // Ignore storage error
        }
      }
      setShowResult(true);
      void submitScoreToBackend(score, activeQuestions.length);
    }
  };

  const restartQuiz = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setShowResult(false);
    setAnswered(false);
    setSubmitResult(null);
    setSubmitError('');
  };

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-900 dark:text-white inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Beranda</span>
          </button>

          <div className="flex items-center flex-wrap gap-3 text-xs font-bold text-slate-600 dark:text-slate-300">
            {status && (
              <>
                <span className="inline-flex items-center gap-1 text-orange-400">
                  <Flame className="w-4 h-4" />
                  <span className="font-mono-tabular">{status.streak}</span> hari
                </span>
                <span className="inline-flex items-center gap-1 text-amber-400">
                  <Coins className="w-4 h-4" />
                  Hadiah <span className="font-mono-tabular">{status.remainingRewards}/{status.dailyLimit}</span>
                </span>
              </>
            )}
            <span className="inline-flex items-center gap-1.5 text-[#E84A18]">
              <Trophy className="w-4 h-4" />
              <span>Rekor <span className="font-mono-tabular">{bestScore}</span></span>
            </span>
          </div>
        </div>

        {/* Title & Mode Switch */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Arena Kuis ZoneStream
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Jawab trivia Anime &amp; Donghua untuk meraih Koin, EXP, dan peringkat teratas.
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 w-fit">
            <button
              type="button"
              onClick={() => setActiveTab('play')}
              className={`min-h-[38px] px-4 rounded-xl text-xs font-bold transition-colors ${
                activeTab === 'play'
                  ? 'bg-[#E84A18] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Main Kuis
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('leaderboard')}
              className={`min-h-[38px] px-4 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                activeTab === 'leaderboard'
                  ? 'bg-[#E84A18] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Peringkat</span>
            </button>
          </div>
        </div>

        {activeTab === 'leaderboard' ? (
          <div className="rounded-3xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                Papan Peringkat Arena Kuis
              </h2>
              <button
                type="button"
                onClick={() => void fetchLeaderboard()}
                className="min-h-[34px] px-3 rounded-lg bg-slate-100 dark:bg-white/[0.06] text-xs font-semibold text-slate-700 dark:text-gray-300 inline-flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingLeaderboard ? 'animate-spin' : ''}`} />
                <span>Segarkan</span>
              </button>
            </div>

            {loadingLeaderboard && leaderboard.length === 0 ? (
              <div className="space-y-2.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-14 rounded-2xl bg-slate-200 dark:bg-white/5 animate-pulse" />
                ))}
              </div>
            ) : leaderboard.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Trophy className="w-8 h-8 text-amber-400/70 mx-auto" />
                <p className="text-sm font-bold text-slate-700 dark:text-gray-200">
                  Belum ada skor tercatat
                </p>
                <p className="text-xs text-slate-500 dark:text-gray-400">
                  Jadilah pemain pertama yang menyelesaikan kuis dan memuncaki peringkat.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {leaderboard.map((entry) => {
                  const isMe = user?.uid === entry.uid;
                  return (
                    <div
                      key={entry.uid}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                        isMe
                          ? 'bg-[#E84A18]/10 border-[#E84A18]/40'
                          : 'bg-slate-50 dark:bg-[#191C26] border-slate-200 dark:border-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 font-mono-tabular ${
                            entry.rank === 1
                              ? 'bg-amber-400 text-black'
                              : entry.rank === 2
                              ? 'bg-slate-300 text-black'
                              : entry.rank === 3
                              ? 'bg-orange-400 text-black'
                              : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-gray-300'
                          }`}
                        >
                          {entry.rank}
                        </span>
                        <AvatarDecoration
                          src={entry.photoUrl}
                          alt={entry.name}
                          decorationId={entry.activeBorder}
                          isFounder={entry.role === 'founder'}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                            {entry.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-gray-400 font-mono-tabular">
                            {entry.runsCount} main · Streak {entry.streak}h
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-extrabold text-[#E84A18] font-mono-tabular">
                          {entry.totalScore.toLocaleString('id-ID')}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-gray-400 font-mono-tabular">
                          Best {entry.bestScore}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {QUIZ_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleChangeCategory(cat)}
                  className={`min-h-[38px] px-4 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors border ${
                    filterCat === cat
                      ? 'bg-[#E84A18] border-[#E84A18] text-white'
                      : 'bg-white dark:bg-[#14161D] border-slate-200 dark:border-white/10 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {!showResult ? (
              <div className="rounded-3xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 p-5 sm:p-8 shadow-xl">
                <div className="flex items-center justify-between gap-2 mb-3 text-xs">
                  <span className="font-bold text-slate-500 dark:text-slate-400">
                    Soal <span className="font-mono-tabular">{currentIndex + 1}/{activeQuestions.length}</span> · {currentQ.category}
                  </span>
                  <span className="font-extrabold text-[#E84A18] font-mono-tabular">
                    {score * 50} Poin
                  </span>
                </div>

                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden mb-6">
                  <div
                    className="h-full bg-[#E84A18] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white mb-6 leading-snug">
                  {currentQ.question}
                </h2>

                <div className="space-y-3 mb-6">
                  {currentQ.options.map((opt, idx) => {
                    let btnStyle =
                      'bg-slate-50 dark:bg-[#1B1E2B] border-slate-200 dark:border-white/10 text-slate-800 dark:text-gray-200 hover:border-[#E84A18]';
                    if (answered) {
                      if (idx === currentQ.correctIndex) {
                        btnStyle =
                          'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold';
                      } else if (idx === selectedOption) {
                        btnStyle =
                          'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300';
                      } else {
                        btnStyle =
                          'bg-slate-50/60 dark:bg-[#181B26]/60 border-slate-200/60 dark:border-white/5 text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered}
                        onClick={() => handleSelectOption(idx)}
                        className={`w-full min-h-[52px] px-4 py-3.5 rounded-2xl border text-left text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 transition-colors ${btnStyle}`}
                      >
                        <span>{opt}</span>
                        {answered && idx === currentQ.correctIndex && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                        )}
                        {answered && idx === selectedOption && idx !== currentQ.correctIndex && (
                          <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {answered && (
                  <div className="p-4 rounded-2xl bg-slate-100 dark:bg-[#1A1D28] border border-slate-200 dark:border-white/5 mb-6 text-xs text-slate-700 dark:text-gray-300">
                    <p className="font-bold text-slate-900 dark:text-white mb-1">Penjelasan</p>
                    <p className="leading-relaxed">{currentQ.explanation}</p>
                  </div>
                )}

                {answered && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs font-bold shadow-lg shadow-[#E84A18]/25 transition-colors"
                    >
                      {currentIndex < activeQuestions.length - 1
                        ? 'Pertanyaan Selanjutnya'
                        : 'Lihat Hasil & Klaim Hadiah'}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-3xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 p-6 sm:p-8 text-center shadow-xl space-y-5">
                <span className="w-16 h-16 rounded-3xl bg-gradient-to-br from-amber-500 to-[#E84A18] text-white flex items-center justify-center mx-auto shadow-xl">
                  <Award className="w-8 h-8" />
                </span>
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mb-1.5">
                    {score === activeQuestions.length
                      ? 'Sempurna! Master Sejati!'
                      : score >= Math.ceil(activeQuestions.length * 0.6)
                      ? 'Hebat! Pengetahuanmu Tajam!'
                      : 'Coba Lagi untuk Skor Lebih Tinggi'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-[#9CA3AF]">
                    Benar <strong className="text-slate-900 dark:text-white font-mono-tabular">{score}/{activeQuestions.length}</strong> soal · Total{' '}
                    <strong className="text-[#E84A18] font-mono-tabular">{score * 50} Poin</strong>.
                  </p>
                </div>

                {/* Reward Sync Feedback */}
                {user ? (
                  <div className="rounded-2xl bg-slate-50 dark:bg-[#191C26] border border-slate-200 dark:border-white/10 p-4 text-xs">
                    {submitting ? (
                      <p className="text-slate-500 dark:text-gray-300 font-semibold">
                        Menghitung hadiah Koin, EXP &amp; streak harian...
                      </p>
                    ) : submitError ? (
                      <p className="text-rose-500 font-semibold">{submitError}</p>
                    ) : submitResult ? (
                      <div className="space-y-2.5">
                        {submitResult.rewardGranted && (
                          <div className="flex items-center justify-center gap-4 text-sm font-extrabold">
                            <span className="inline-flex items-center gap-1.5 text-amber-400 font-mono-tabular">
                              <Coins className="w-4 h-4" />
                              +{submitResult.coinsAwarded} Koin
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-sky-400 font-mono-tabular">
                              <Sparkles className="w-4 h-4" />
                              +{submitResult.expAwarded} EXP
                            </span>
                          </div>
                        )}
                        {submitResult.levelUp && (
                          <p className="text-emerald-400 font-extrabold">
                            Naik Level ke Lv.{submitResult.newLevel}!
                          </p>
                        )}
                        <p className="text-slate-600 dark:text-gray-300 leading-relaxed">
                          {submitResult.message}
                        </p>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 p-4 text-xs text-amber-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <span>Masuk akun untuk mengklaim Koin, EXP, dan masuk Peringkat Kuis.</span>
                    <Link
                      to="/profile"
                      className="min-h-[38px] px-4 rounded-xl bg-[#E84A18] text-white font-bold inline-flex items-center gap-1.5 shrink-0"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Masuk</span>
                    </Link>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={restartQuiz}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#1C202C] text-slate-900 dark:text-white text-xs font-bold inline-flex items-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4 text-[#E84A18]" />
                    <span>Main Lagi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('leaderboard')}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#1C202C] text-slate-900 dark:text-white text-xs font-bold inline-flex items-center gap-2"
                  >
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span>Lihat Peringkat</span>
                  </button>
                  <Link
                    to="/"
                    className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs font-bold inline-flex items-center"
                  >
                    Kembali Nonton
                  </Link>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
