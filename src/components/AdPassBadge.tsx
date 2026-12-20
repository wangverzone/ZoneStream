import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  AD_PASS_UPDATED_EVENT,
  getAdPassRemainingLabel,
  getAdPassRemainingMs,
} from '../utils/adPass';

interface AdPassBadgeProps {
  className?: string;
  compact?: boolean;
}

export function AdPassBadge({ className = '', compact = false }: AdPassBadgeProps) {
  const { isPremium, loading } = useAuth();
  const [label, setLabel] = useState(() => getAdPassRemainingLabel());
  const [expiringSoon, setExpiringSoon] = useState(
    () => getAdPassRemainingMs() > 0 && getAdPassRemainingMs() <= 5 * 60 * 1000
  );

  useEffect(() => {
    if (loading || isPremium) {
      setLabel('');
      return;
    }
    const sync = () => {
      const ms = getAdPassRemainingMs();
      setLabel(getAdPassRemainingLabel());
      setExpiringSoon(ms > 0 && ms <= 5 * 60 * 1000);
    };
    sync();
    window.addEventListener(AD_PASS_UPDATED_EVENT, sync);
    const id = window.setInterval(sync, 1000);
    return () => {
      window.removeEventListener(AD_PASS_UPDATED_EVENT, sync);
      window.clearInterval(id);
    };
  }, [loading, isPremium]);

  if (loading || isPremium || !label) return null;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-mono-tabular font-bold border ${
        expiringSoon
          ? 'bg-amber-500/15 border-amber-500/35 text-amber-600 dark:text-amber-300'
          : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
      } ${compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'} ${className}`}
    >
      <Timer className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
      <span>{compact ? `Pass ${label}` : `Pass Free: ${label}`}</span>
    </span>
  );
}
