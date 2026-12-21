import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Crown,
  PackageCheck,
  Sparkles,
  Store,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { DokuCheckoutModal } from '../components/DokuCheckoutModal';
import { StoreCatalogView, type DokuPurchaseTarget } from '../components/store/StoreCatalogView';
import {
  StoreRewardCelebration,
  useAnimatedNumber,
  type StoreRewardEvent,
} from '../components/store/StoreRewardCelebration';
import { NinnaBadge, NinnaButton, NinnaCard } from '../components/ui/ninna';
import { useAuth } from '../context/AuthContext';
import type { StoreCategory } from '../data/storeCatalog';
import { useStoreSoundMute } from '../utils/soundEffects';
import { GachaSimulatorModal } from '../components/store/GachaSimulatorModal';

export function StorePage() {
  const { user, isPremium } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawTab = String(searchParams.get('tab') || '').toLowerCase();
  const defaultTab: StoreCategory =
    rawTab === 'all'
      ? 'all'
      : rawTab === 'coins'
      ? 'coins'
      : rawTab === 'badges' || rawTab === 'badge'
      ? 'badges'
      : rawTab === 'collectibles' || rawTab === 'collectible' || rawTab === 'gacha'
      ? 'collectibles'
      : rawTab === 'utility' || rawTab === 'gift'
      ? 'utility'
      : rawTab === 'cosmetic' || rawTab === 'item'
      ? 'cosmetic'
      : 'all';

  const [checkoutTarget, setCheckoutTarget] = useState<DokuPurchaseTarget | null>(null);
  const [gachaOpen, setGachaOpen] = useState(false);
  const [rewardEvent, setRewardEvent] = useState<StoreRewardEvent | null>(null);
  const [coinDeltaPop, setCoinDeltaPop] = useState<{ id: number; delta: number } | null>(null);
  const [soundMuted, setSoundMuted] = useStoreSoundMute();

  const coins = Math.max(0, Math.floor(Number(user?.coins ?? 0)));
  const animatedCoins = useAnimatedNumber(coins, 650);
  const prevCoinsRef = useRef<number | null>(null);
  const prevUidRef = useRef<string | undefined>(user?.uid);

  useEffect(() => {
    if (prevUidRef.current !== user?.uid) {
      prevUidRef.current = user?.uid;
      prevCoinsRef.current = coins;
      return;
    }
    if (prevCoinsRef.current !== null && coins > prevCoinsRef.current) {
      const delta = coins - prevCoinsRef.current;
      setCoinDeltaPop({ id: Date.now(), delta });
      const timer = window.setTimeout(() => setCoinDeltaPop(null), 1900);
      prevCoinsRef.current = coins;
      return () => window.clearTimeout(timer);
    }
    prevCoinsRef.current = coins;
  }, [coins, user?.uid]);

  const ownedCount =
    (user?.ownedFrames?.length || 0) +
    (user?.ownedTitles?.length || 0) +
    (user?.ownedNameColors?.length || 0) +
    (user?.ownedStickerPacks?.length || 0) +
    (user?.ownedBadges?.length || 0) +
    (user?.ownedCollectibles?.length || 0);
  const ticketCount =
    (user?.adFreeTickets || 0) +
    (user?.offlineTickets || 0) +
    (user?.vipEpisodeTickets || 0) +
    (user?.renameTickets || 0);

  return (
    <Layout>
      <div className="px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-8 space-y-5">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Kembali"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-base-100 border border-border hover:border-border-hover text-base-content flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Store className="w-5 h-5 text-primary shrink-0" />
                <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-base-content truncate">
                  Toko
                </h1>
              </div>
              <p className="text-xs text-base-content/60">
                Langganan Premium, Top Up Koin, Bingkai Avatar, Title &amp; Tiket 24 Jam
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSoundMuted(!soundMuted)}
              title={soundMuted ? 'Aktifkan efek suara Toko' : 'Bisukan efek suara Toko'}
              aria-label={soundMuted ? 'Aktifkan efek suara Toko' : 'Bisukan efek suara Toko'}
              className="min-h-[38px] px-3 rounded-xl bg-base-100 border border-border hover:border-border-hover text-xs font-semibold text-base-content/80 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {soundMuted ? (
                <VolumeX className="w-4 h-4 text-base-content/50" />
              ) : (
                <Volume2 className="w-4 h-4 text-warning" />
              )}
              <span className="hidden sm:inline">{soundMuted ? 'Suara Mati' : 'Efek Suara'}</span>
            </button>

            <button
              type="button"
              onClick={() => setGachaOpen(true)}
              className="min-h-[38px] px-3.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:opacity-95 text-xs font-extrabold text-white inline-flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-cyan-200" />
              <span>Gacha Astral</span>
            </button>

            <Link to="/profile?tab=inventory">
              <NinnaButton variant="outline" color="neutral" size="sm">
                <PackageCheck className="w-4 h-4 text-primary" />
                <span>Inventaris Saya</span>
              </NinnaButton>
            </Link>
          </div>
        </div>

        {/* Account Balance & Status Strip */}
        <NinnaCard variant="elevated" className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  isPremium ? 'bg-warning/20 text-warning' : 'bg-primary/15 text-primary'
                }`}
              >
                <Crown className="w-5 h-5" />
              </span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-extrabold text-base-content">
                    {user ? user.name : 'Tamu ZonaStream'}
                  </p>
                  <NinnaBadge variant="soft" color={isPremium ? 'warning' : 'neutral'} size="xs">
                    {isPremium ? 'VIP Aktif' : 'Non-VIP'}
                  </NinnaBadge>
                </div>
                <p className="text-xs text-base-content/60 mt-0.5">
                  {user
                    ? isPremium && user.premiumExpiryDate
                      ? `Masa aktif hingga ${new Date(user.premiumExpiryDate).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}`
                      : 'Upgrade VIP untuk bebas iklan & akses awal episode 4K'
                    : 'Masuk untuk menyimpan Koin, VIP & Item ke akun kamu'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 sm:gap-6 ml-auto">
              <div className="relative text-right">
                {coinDeltaPop && (
                  <span
                    key={coinDeltaPop.id}
                    className="pointer-events-none absolute -top-5 right-0 font-mono-tabular text-xs font-black text-success whitespace-nowrap animate-coin-float-up"
                  >
                    +{coinDeltaPop.delta.toLocaleString('id-ID')} Koin
                  </span>
                )}
                <span className="text-[11px] text-base-content/55 block">Saldo Koin</span>
                <span className="text-sm sm:text-base font-black font-mono-tabular text-warning inline-flex items-center gap-1">
                  <Coins className="w-4 h-4" />
                  {animatedCoins.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-base-content/55 block">Item Dimiliki</span>
                <span className="text-sm sm:text-base font-black font-mono-tabular text-primary inline-flex items-center gap-1">
                  <Sparkles className="w-4 h-4" />
                  {ownedCount}
                </span>
              </div>
              <div className="text-right hidden sm:block">
                <span className="text-[11px] text-base-content/55 block">Tiket</span>
                <span className="text-sm sm:text-base font-black font-mono-tabular text-success">
                  {ticketCount}
                </span>
              </div>
            </div>
          </div>
        </NinnaCard>

        {/* Celebratory Purchase Success Banner */}
        <StoreRewardCelebration
          event={rewardEvent}
          onDismiss={() => setRewardEvent(null)}
        />

        {/* Full Category & Advanced Filter Catalog */}
        <StoreCatalogView
          defaultTab={defaultTab}
          onSelectRupiahItem={(target) => setCheckoutTarget(target)}
          onRequireLogin={() => navigate('/profile')}
          onPurchaseSuccess={(event) => setRewardEvent(event)}
        />
      </div>

      <DokuCheckoutModal
        open={Boolean(checkoutTarget)}
        onClose={() => setCheckoutTarget(null)}
        defaultPackageId={checkoutTarget?.packageId || 'vip-30d'}
        initialConfirmMode={Boolean(checkoutTarget)}
        onPaymentSuccess={(event) => setRewardEvent(event)}
      />

      <GachaSimulatorModal
        open={gachaOpen}
        onClose={() => setGachaOpen(false)}
        onRewardWon={(item) => {
          setRewardEvent({
            id: Date.now(),
            kind: 'cosmetic',
            itemName: item.title,
            coinsSpent: item.coinPrice,
            message: `Selamat! Anda mendapatkan ${item.title} dari Gacha Astral!`,
          });
        }}
      />
    </Layout>
  );
}
