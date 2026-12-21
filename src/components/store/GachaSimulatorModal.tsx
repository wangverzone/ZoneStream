import { useState } from 'react';
import {
  AlertCircle,
  Award,
  Check,
  Coins,
  Gem,
  Gift,
  Loader2,
  RotateCcw,
  Sparkles,
  Star,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NinnaButton, NinnaCard, NinnaModal } from '../ui/ninna';
import { STORE_COSMETIC_ITEMS, type CosmeticStoreItem } from '../../data/storeCatalog';
import { StoreItemIcon } from './StoreItemIcons';

interface GachaSimulatorModalProps {
  open: boolean;
  onClose: () => void;
  onRewardWon?: (item: CosmeticStoreItem) => void;
}

export function GachaSimulatorModal({ open, onClose, onRewardWon }: GachaSimulatorModalProps) {
  const { user, applyUserSnapshot } = useAuth();
  const [pulling, setPulling] = useState(false);
  const [pulledItems, setPulledItems] = useState<CosmeticStoreItem[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const userCoins = Math.max(0, Math.floor(Number(user?.coins ?? 0)));
  const GACHA_COST_COINS = 160;

  // Filter pool for Gacha (Badges & Collectibles & Utility)
  const gachaPool = STORE_COSMETIC_ITEMS.filter(
    (i) => i.kind === 'badge' || i.kind === 'collectible' || i.subCategory === 'utility'
  );

  const handlePull = async (count: number) => {
    if (!user) {
      setFeedback('Silakan masuk terlebih dahulu untuk melakukan gacha summon.');
      return;
    }
    const totalCost = count * GACHA_COST_COINS;
    if (userCoins < totalCost) {
      setFeedback(`Saldo Koin kurang! Butuh ${totalCost.toLocaleString('id-ID')} Koin.`);
      return;
    }

    setPulling(true);
    setFeedback(null);
    setShowResults(false);

    try {
      const token =
        localStorage.getItem('zonestream_session_token_v1') ||
        localStorage.getItem('donghive_session_token_v1') ||
        '';

      // Pick random items from pool
      const results: CosmeticStoreItem[] = [];
      const itemIdsToBuy: string[] = [];
      for (let i = 0; i < count; i++) {
        const randIndex = Math.floor(Math.random() * gachaPool.length);
        const picked = gachaPool[randIndex] || gachaPool[0];
        results.push(picked);
        itemIdsToBuy.push(picked.id);
      }

      // Call backend to deduct coins & grant items
      const res = await fetch('/api/store/buy-batch-gacha', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ itemIds: itemIdsToBuy, totalCost }),
      });

      const json = await res.json().catch(() => null);
      if (res.ok && json?.user) {
        applyUserSnapshot(json.user);
      } else {
        // Fallback local simulation grant if backend route pending
        console.warn('Gacha backend sync fallback used', json);
      }

      setTimeout(() => {
        setPulledItems(results);
        setPulling(false);
        setShowResults(true);
        results.forEach((item) => onRewardWon?.(item));
      }, 1600);
    } catch {
      // Fallback local draw
      const results: CosmeticStoreItem[] = [];
      for (let i = 0; i < count; i++) {
        const randIndex = Math.floor(Math.random() * gachaPool.length);
        results.push(gachaPool[randIndex]);
      }
      setTimeout(() => {
        setPulledItems(results);
        setPulling(false);
        setShowResults(true);
      }, 1500);
    }
  };

  return (
    <NinnaModal
      open={open}
      onClose={onClose}
      size="lg"
      eyebrow={
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Astral Gacha Summoner</span>
        </div>
      }
      title="Summon Koleksi Anime & Lencana Langka"
      subtitle="Gunakan Koin ZonaStream untuk menarik item gacha eksklusif Star Rail & Discord Badges."
    >
      <div className="space-y-5 py-2">
        {/* Banner Showcase */}
        <div className="relative rounded-2xl overflow-hidden border border-cyan-500/30 bg-gradient-to-br from-[#0B1E28] via-[#0E1322] to-[#0A0C14] p-5 text-center shadow-lg">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-500/15 via-transparent to-transparent pointer-events-none" />
          <div className="relative z-10 space-y-2">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-cyan-500/25 border border-cyan-400/40 text-cyan-300 text-xs font-black uppercase tracking-wider">
              <Star className="w-3.5 h-3.5 fill-cyan-300" />
              <span>Banner Banner Astral Spesial</span>
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-white">
              Peluang Tinggi Item Mythic &amp; Legendary
            </h3>
            <p className="text-xs sm:text-sm text-gray-300 max-w-md mx-auto">
              Setiap kali summon, dapatkan lencana profil langka, tiket gacha spesial, atau item fungsional premium.
            </p>
            <div className="flex items-center justify-center gap-2 pt-2 text-xs font-mono font-bold text-warning">
              <Coins className="w-4 h-4" />
              <span>Biaya: {GACHA_COST_COINS} Koin per Tarikan · Saldo Anda: {userCoins.toLocaleString('id-ID')} Koin</span>
            </div>
          </div>
        </div>

        {feedback && (
          <div className="rounded-xl px-3.5 py-2.5 text-xs font-semibold bg-danger/15 border border-danger/35 text-danger flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Pulling Animation State */}
        {pulling ? (
          <div className="rounded-2xl border border-cyan-500/40 bg-black/70 p-12 text-center space-y-4 animate-pulse">
            <div className="w-16 h-16 rounded-3xl bg-cyan-500/20 border border-cyan-400 text-cyan-400 mx-auto flex items-center justify-center shadow-lg shadow-cyan-500/40 animate-spin">
              <Gem className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-extrabold text-white">Membuka Gerbang Warp Astral...</h4>
              <p className="text-xs text-cyan-300">Menarik energi kosmik dari arsip Star Rail &amp; Discord Badges</p>
            </div>
          </div>
        ) : showResults ? (
          /* Pull Results Grid */
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-white inline-flex items-center gap-1.5">
                <Award className="w-4 h-4 text-warning" />
                <span>Hasil Summon Berhasil! ({pulledItems.length} Item)</span>
              </h4>
              <NinnaButton
                variant="ghost"
                color="neutral"
                size="xs"
                onClick={() => setShowResults(false)}
              >
                <span>Tutup Hasil</span>
              </NinnaButton>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[360px] overflow-y-auto pr-1">
              {pulledItems.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="rounded-2xl border border-cyan-500/40 bg-gradient-to-b from-[#121626] to-[#0A0D16] p-3.5 flex flex-col items-center text-center space-y-2.5 shadow-md relative overflow-hidden"
                >
                  <div
                    className="absolute inset-0 opacity-15 pointer-events-none blur-xl"
                    style={{ backgroundColor: item.glowColor || '#06B6D4' }}
                  />
                  <div className="relative z-10 p-2.5 rounded-2xl bg-black/50 border border-white/10 shadow">
                    <StoreItemIcon
                      type={item.kind === 'badge' ? 'badge' : item.kind === 'collectible' ? 'collectible' : 'utility'}
                      id={item.iconType || item.id}
                      name={item.title}
                      size="lg"
                      glowColor={item.glowColor}
                    />
                  </div>
                  <div className="relative z-10 space-y-0.5">
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/10 text-cyan-300 border border-white/10">
                      {item.rarity || 'Epic'}
                    </span>
                    <h5 className="text-xs font-black text-white truncate max-w-[180px]">
                      {item.title}
                    </h5>
                    <p className="text-[10px] text-gray-300 line-clamp-1">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <NinnaButton
                variant="solid"
                color="primary"
                fullWidth
                size="md"
                onClick={() => void handlePull(1)}
              >
                <Zap className="w-4 h-4" />
                <span>Tarik 1 Lagi ({GACHA_COST_COINS} Koin)</span>
              </NinnaButton>
              <NinnaButton
                variant="solid"
                color="warning"
                fullWidth
                size="md"
                onClick={() => void handlePull(5)}
              >
                <Sparkles className="w-4 h-4" />
                <span>Tarik 5 Sekaligus ({(GACHA_COST_COINS * 5).toLocaleString('id-ID')} Koin)</span>
              </NinnaButton>
            </div>
          </div>
        ) : (
          /* Action Buttons */
          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <NinnaButton
                variant="solid"
                color="primary"
                size="lg"
                fullWidth
                onClick={() => void handlePull(1)}
              >
                <Sparkles className="w-5 h-5 text-cyan-300" />
                <span>Summon 1x ({GACHA_COST_COINS} Koin)</span>
              </NinnaButton>
              <NinnaButton
                variant="solid"
                color="warning"
                size="lg"
                fullWidth
                onClick={() => void handlePull(5)}
              >
                <Star className="w-5 h-5 text-amber-300 fill-amber-300" />
                <span>Summon 5x ({(GACHA_COST_COINS * 5).toLocaleString('id-ID')} Koin)</span>
              </NinnaButton>
            </div>
            <p className="text-[11px] text-center text-gray-400">
              Item yang berhasil dimenangkan akan langsung masuk ke inventaris akun Anda secara permanen.
            </p>
          </div>
        )}
      </div>
    </NinnaModal>
  );
}
