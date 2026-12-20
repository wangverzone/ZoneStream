import { useState } from 'react';
import { ArrowLeft, Coins, Crown, PackageCheck, Sparkles, Store } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { DokuCheckoutModal } from '../components/DokuCheckoutModal';
import { StoreCatalogView, type DokuPurchaseTarget } from '../components/store/StoreCatalogView';
import { NinnaBadge, NinnaButton, NinnaCard } from '../components/ui/ninna';
import { useAuth } from '../context/AuthContext';
import type { StoreCategory } from '../data/storeCatalog';

export function StorePage() {
  const { user, isPremium } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawTab = String(searchParams.get('tab') || '').toLowerCase();
  const defaultTab: StoreCategory =
    rawTab === 'coins' ? 'coins' : rawTab === 'cosmetic' || rawTab === 'item' ? 'cosmetic' : 'vip';

  const [checkoutTarget, setCheckoutTarget] = useState<DokuPurchaseTarget | null>(null);

  const coins = Math.max(0, Math.floor(Number(user?.coins ?? 0)));
  const ownedCount =
    (user?.ownedFrames?.length || 0) +
    (user?.ownedTitles?.length || 0) +
    (user?.ownedNameColors?.length || 0);
  const ticketCount = (user?.adFreeTickets || 0) + (user?.offlineTickets || 0);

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
                  Toko VIP &amp; Item
                </h1>
              </div>
              <p className="text-xs text-base-content/60">
                Langganan Premium, Top Up Koin, Bingkai Avatar, Title &amp; Tiket 24 Jam
              </p>
            </div>
          </div>

          <Link to="/profile?tab=inventory">
            <NinnaButton variant="outline" color="neutral" size="sm">
              <PackageCheck className="w-4 h-4 text-primary" />
              <span>Inventaris Saya</span>
            </NinnaButton>
          </Link>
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
              <div className="text-right">
                <span className="text-[11px] text-base-content/55 block">Saldo Koin</span>
                <span className="text-sm sm:text-base font-black font-mono-tabular text-warning inline-flex items-center gap-1">
                  <Coins className="w-4 h-4" />
                  {coins.toLocaleString('id-ID')}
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

        {/* Full 3-Category Catalog */}
        <StoreCatalogView
          defaultTab={defaultTab}
          onSelectRupiahItem={(target) => setCheckoutTarget(target)}
          onRequireLogin={() => navigate('/profile')}
        />
      </div>

      <DokuCheckoutModal
        open={Boolean(checkoutTarget)}
        onClose={() => setCheckoutTarget(null)}
        defaultPackageId={checkoutTarget?.packageId || 'vip-30d'}
        initialConfirmMode={Boolean(checkoutTarget)}
      />
    </Layout>
  );
}
