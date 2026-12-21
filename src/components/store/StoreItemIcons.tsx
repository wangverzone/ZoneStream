import React from 'react';

interface StoreItemIconProps {
  type: string;
  id?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  glowColor?: string;
  className?: string;
}

export function StoreItemIcon({ type, className = 'w-8 h-8' }: StoreItemIconProps) {
  switch (type) {
    // =========================================================================
    // DISCORD BADGES
    // =========================================================================
    case 'hypesquad-brilliance':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path
            d="M12 2L2 9.5L12 22L22 9.5L12 2Z"
            fill="url(#hs-brilliance)"
            stroke="#EA580C"
            strokeWidth="1.2"
          />
          <path d="M12 5L5 10.5L12 18.5L19 10.5L12 5Z" fill="#FED7AA" fillOpacity="0.4" />
          <defs>
            <linearGradient id="hs-brilliance" x1="2" y1="2" x2="22" y2="22">
              <stop stopColor="#FB923C" />
              <stop offset="1" stopColor="#C2410C" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'hypesquad-bravery':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path
            d="M12 2L3 7V13C3 18 7 21.5 12 22.5C17 21.5 21 18 21 13V7L12 2Z"
            fill="url(#hs-bravery)"
            stroke="#7E22CE"
            strokeWidth="1.2"
          />
          <path d="M12 5L6 9V13.5C6 16.5 8.5 19 12 19.8C15.5 19 18 16.5 18 13.5V9L12 5Z" fill="#E9D5FF" fillOpacity="0.35" />
          <defs>
            <linearGradient id="hs-bravery" x1="3" y1="2" x2="21" y2="22.5">
              <stop stopColor="#C084FC" />
              <stop offset="1" stopColor="#6B21A8" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'hypesquad-balance':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path
            d="M12 2L4 9L12 16L20 9L12 2Z"
            fill="url(#hs-balance)"
            stroke="#047857"
            strokeWidth="1.2"
          />
          <path d="M12 16V22M8 22H16" stroke="#10B981" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 5L7 9.5L12 14L17 9.5L12 5Z" fill="#A7F3D0" fillOpacity="0.4" />
          <defs>
            <linearGradient id="hs-balance" x1="4" y1="2" x2="20" y2="16">
              <stop stopColor="#34D399" />
              <stop offset="1" stopColor="#065F46" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'golden-balance':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path
            d="M12 2L4 9L12 16L20 9L12 2Z"
            fill="url(#hs-gold)"
            stroke="#B45309"
            strokeWidth="1.2"
          />
          <path d="M12 16V22M7 22H17" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M12 4L6.5 9L12 13.5L17.5 9L12 4Z" fill="#FEF3C7" fillOpacity="0.6" />
          <circle cx="12" cy="9" r="2.2" fill="#FFFFFF" />
          <defs>
            <linearGradient id="hs-gold" x1="4" y1="2" x2="20" y2="16">
              <stop stopColor="#FDE68A" />
              <stop offset="0.5" stopColor="#F59E0B" />
              <stop offset="1" stopColor="#92400E" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'active-developer':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="2.5" y="4" width="19" height="16" rx="4" fill="#0C4A6E" stroke="#38BDF8" strokeWidth="1.5" />
          <path d="M7 9L10 12L7 15" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="12" y1="15" x2="16" y2="15" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'early-supporter':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="9" fill="url(#early-sup)" stroke="#D97706" strokeWidth="1.2" />
          <path
            d="M12 6L13.8 9.8L18 10.4L15 13.3L15.7 17.5L12 15.5L8.3 17.5L9 13.3L6 10.4L10.2 9.8L12 6Z"
            fill="#FEF3C7"
            stroke="#B45309"
            strokeWidth="0.8"
          />
          <defs>
            <linearGradient id="early-sup" x1="3" y1="3" x2="21" y2="21">
              <stop stopColor="#FCD34D" />
              <stop offset="1" stopColor="#B45309" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'bug-hunter-1':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 2L4 6V12C4 17 7.5 20.5 12 22C16.5 20.5 20 17 20 12V6L12 2Z" fill="#14532D" stroke="#22C55E" strokeWidth="1.2" />
          <circle cx="12" cy="12" r="3.5" fill="#22C55E" />
          <path d="M12 6.5V8.5M8 10H6M18 10H16M8 14H6M18 14H16" stroke="#22C55E" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'bug-hunter-2':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 2L4 6V12C4 17 7.5 20.5 12 22C16.5 20.5 20 17 20 12V6L12 2Z" fill="url(#bh-gold)" stroke="#F59E0B" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="3.5" fill="#FEF3C7" />
          <path d="M12 6V8M8 10H5.5M18.5 10H16M8 14H5.5M18.5 14H16" stroke="#FFFBEB" strokeWidth="1.8" strokeLinecap="round" />
          <defs>
            <linearGradient id="bh-gold" x1="4" y1="2" x2="20" y2="22">
              <stop stopColor="#FBBF24" />
              <stop offset="1" stopColor="#92400E" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'nitro-booster':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path
            d="M12 2L5 9L12 22L19 9L12 2Z"
            fill="url(#nitro-boost-grad)"
            stroke="#BE123C"
            strokeWidth="1.2"
          />
          <path d="M12 6L8 10L12 18L16 10L12 6Z" fill="#FFE4E6" fillOpacity="0.4" />
          <defs>
            <linearGradient id="nitro-boost-grad" x1="5" y1="2" x2="19" y2="22">
              <stop stopColor="#FB7185" />
              <stop offset="1" stopColor="#BE123C" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'quest-master':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="9" fill="#0369A1" stroke="#38BDF8" strokeWidth="1.5" />
          <polygon points="12,5 15,11 12,14 9,11" fill="#F43F5E" />
          <polygon points="12,19 9,13 12,10 15,13" fill="#E2E8F0" />
        </svg>
      );

    case 'orbs-apprentice':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="8.5" fill="url(#orb-grad)" stroke="#C084FC" strokeWidth="1.2" />
          <ellipse cx="12" cy="12" rx="10" ry="3.5" stroke="#E879F9" strokeWidth="1" strokeDasharray="2 2" transform="rotate(-25 12 12)" />
          <defs>
            <radialGradient id="orb-grad" cx="40%" cy="35%" r="65%">
              <stop stopColor="#F5D0FE" />
              <stop offset="0.4" stopColor="#A855F7" />
              <stop offset="1" stopColor="#3B0764" />
            </radialGradient>
          </defs>
        </svg>
      );

    case 'partner-owner':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="9.5" fill="#1E3A8A" stroke="#60A5FA" strokeWidth="1.5" />
          <path d="M8 12C8 10 10 9 12 12C14 15 16 14 16 12C16 10 14 9 12 12C10 15 8 14 8 12Z" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'staff-alumni':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <polygon points="12,2 15,8 22,9 17,14 18,21 12,18 6,21 7,14 2,9 9,8" fill="#4338CA" stroke="#818CF8" strokeWidth="1.2" />
          <circle cx="12" cy="11.5" r="3" fill="#E0E7FF" />
        </svg>
      );

    // =========================================================================
    // GIFTING BADGES
    // =========================================================================
    case 'gift-patron':
    case 'gift-champion':
    case 'gift-luminary':
    case 'gift-icon':
    case 'gift-hero':
    case 'gift-legend': {
      const colors: Record<string, { main: string; border: string; glow: string }> = {
        'gift-patron': { main: '#B45309', border: '#D97706', glow: '#FDE68A' },
        'gift-champion': { main: '#64748B', border: '#CBD5E1', glow: '#F8FAFC' },
        'gift-luminary': { main: '#D97706', border: '#FBBF24', glow: '#FEF3C7' },
        'gift-icon': { main: '#0284C7', border: '#38BDF8', glow: '#E0F2FE' },
        'gift-hero': { main: '#B91C1C', border: '#F87171', glow: '#FEE2E2' },
        'gift-legend': { main: '#7E22CE', border: '#E879F9', glow: '#FAF5FF' },
      };
      const c = colors[type] || colors['gift-patron'];
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="4" y="8" width="16" height="13" rx="2" fill={c.main} stroke={c.border} strokeWidth="1.2" />
          <rect x="3" y="6" width="18" height="3" rx="1.5" fill={c.border} />
          <line x1="12" y1="6" x2="12" y2="21" stroke={c.glow} strokeWidth="2" />
          <line x1="4" y1="14" x2="20" y2="14" stroke={c.glow} strokeWidth="1.5" />
          <path d="M9 4C9 2.5 12 3 12 6C12 3 15 2.5 15 4C15 5.5 13 6 12 6C11 6 9 5.5 9 4Z" fill={c.glow} />
        </svg>
      );
    }

    // =========================================================================
    // STREAMING & GAMING BADGES
    // =========================================================================
    case 'stream-newcomer':
    case 'stream-standout':
    case 'stream-star':
    case 'stream-phenomenon': {
      const streamColors: Record<string, string> = {
        'stream-newcomer': '#0284C7',
        'stream-standout': '#7C3AED',
        'stream-star': '#D97706',
        'stream-phenomenon': '#DB2777',
      };
      const sc = streamColors[type] || '#0284C7';
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="9" fill={sc} fillOpacity="0.25" stroke={sc} strokeWidth="1.5" />
          <circle cx="12" cy="12" r="3.5" fill={sc} />
          <path d="M6 12C6 8.7 8.7 6 12 6M18 12C18 8.7 15.3 6 12 6" stroke={sc} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M4 12C4 7.6 7.6 4 12 4M20 12C20 7.6 16.4 4 12 4" stroke={sc} strokeWidth="1.5" strokeLinecap="round" strokeDasharray="1 2" />
        </svg>
      );
    }

    case 'game-dedicated':
    case 'game-serious':
    case 'game-unshakeable':
    case 'game-eternal':
    case 'variety-polymath': {
      const gameColors: Record<string, string> = {
        'game-dedicated': '#2563EB',
        'game-serious': '#9333EA',
        'game-unshakeable': '#EAB308',
        'game-eternal': '#E11D48',
        'variety-polymath': '#14B8A6',
      };
      const gc = gameColors[type] || '#2563EB';
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path
            d="M6 8H18C19.7 8 21 9.3 21 11V15C21 17.5 18.5 19 16.5 17.5L14.5 16H9.5L7.5 17.5C5.5 19 3 17.5 3 15V11C3 9.3 4.3 8 6 8Z"
            fill={gc}
            fillOpacity="0.3"
            stroke={gc}
            strokeWidth="1.4"
          />
          <path d="M8 11V13M7 12H9" stroke={gc} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="15.5" cy="11.5" r="0.8" fill={gc} />
          <circle cx="16.5" cy="13" r="0.8" fill={gc} />
        </svg>
      );
    }

    // =========================================================================
    // NITRO GEMSTONES
    // =========================================================================
    case 'nitro-bronze':
    case 'nitro-silver':
    case 'nitro-gold':
    case 'nitro-platinum':
    case 'nitro-diamond':
    case 'nitro-emerald':
    case 'nitro-ruby':
    case 'nitro-opal': {
      const gemColors: Record<string, { top: string; mid: string; bot: string }> = {
        'nitro-bronze': { top: '#D97706', mid: '#92400E', bot: '#451A03' },
        'nitro-silver': { top: '#F1F5F9', mid: '#94A3B8', bot: '#475569' },
        'nitro-gold': { top: '#FDE68A', mid: '#F59E0B', bot: '#78350F' },
        'nitro-platinum': { top: '#E0F2FE', mid: '#38BDF8', bot: '#0369A1' },
        'nitro-diamond': { top: '#CFFAFE', mid: '#06B6D4', bot: '#164E63' },
        'nitro-emerald': { top: '#A7F3D0', mid: '#10B981', bot: '#064E3B' },
        'nitro-ruby': { top: '#FECDD3', mid: '#E11D48', bot: '#881337' },
        'nitro-opal': { top: '#F5D0FE', mid: '#A855F7', bot: '#3B0764' },
      };
      const g = gemColors[type] || gemColors['nitro-bronze'];
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <polygon points="6,3 18,3 22,9 12,22 2,9" fill={g.mid} stroke={g.top} strokeWidth="1.2" />
          <polygon points="6,3 18,3 15,9 9,9" fill={g.top} fillOpacity="0.75" />
          <polygon points="2,9 9,9 12,22" fill={g.bot} fillOpacity="0.4" />
          <polygon points="22,9 15,9 12,22" fill={g.bot} fillOpacity="0.6" />
        </svg>
      );
    }

    // =========================================================================
    // GAME-ICONS (UTILITY & GIFTS)
    // =========================================================================
    case 'ticket-vip':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="2.5" y="5" width="19" height="14" rx="2" fill="#D97706" fillOpacity="0.25" stroke="#F59E0B" strokeWidth="1.5" />
          <path d="M2.5 12C4 12 5 11 5 9.5C5 8 4 7 2.5 7" stroke="#F59E0B" strokeWidth="1.5" />
          <path d="M21.5 12C20 12 19 11 19 9.5C19 8 20 7 21.5 7" stroke="#F59E0B" strokeWidth="1.5" />
          <line x1="8" y1="6" x2="8" y2="18" stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="2 2" />
          <polygon points="14,8 15,11 18,11.5 16,13.5 16.5,16.5 14,15 11.5,16.5 12,13.5 10,11.5 13,11" fill="#FEF3C7" />
        </svg>
      );

    case 'shield-adfree':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 2L4 6V12C4 17 7.5 20.5 12 22C16.5 20.5 20 17 20 12V6L12 2Z" fill="#065F46" fillOpacity="0.35" stroke="#10B981" strokeWidth="1.5" />
          <polygon points="10,9 16,12 10,15" fill="#34D399" />
          <line x1="7" y1="17" x2="17" y2="7" stroke="#EF4444" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'mystery-box':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M12 2L3 7L12 12L21 7L12 2Z" fill="#C084FC" stroke="#A855F7" strokeWidth="1.2" />
          <path d="M3 7V17L12 22V12L3 7Z" fill="#7E22CE" stroke="#A855F7" strokeWidth="1.2" />
          <path d="M21 7V17L12 22V12L21 7Z" fill="#581C87" stroke="#A855F7" strokeWidth="1.2" />
          <text x="12" y="16.5" textAnchor="middle" fill="#FDE047" fontSize="8" fontWeight="bold" fontFamily="sans-serif">?</text>
        </svg>
      );

    case 'treasure-chest':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M3 10V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V10H3Z" fill="#78350F" stroke="#F59E0B" strokeWidth="1.4" />
          <path d="M3 10C3 6.5 6 4 12 4C18 4 21 6.5 21 10H3Z" fill="#B45309" stroke="#F59E0B" strokeWidth="1.4" />
          <rect x="10.5" y="9" width="3" height="4" rx="1" fill="#FDE68A" stroke="#D97706" strokeWidth="1" />
          <line x1="3" y1="10" x2="21" y2="10" stroke="#FBBF24" strokeWidth="1.5" />
          <circle cx="12" cy="14" r="0.8" fill="#451A03" />
        </svg>
      );

    case 'potion-mana':
    case 'potion-heart': {
      const isMana = type === 'potion-mana';
      const pColor = isMana ? '#06B6D4' : '#EC4899';
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M10 3H14V6H10V3Z" fill="#94A3B8" stroke="#64748B" strokeWidth="1" />
          <path d="M10 6L6 14C5 16 6 20 12 20C18 20 19 16 18 14L14 6H10Z" fill={pColor} fillOpacity="0.4" stroke={pColor} strokeWidth="1.4" />
          <ellipse cx="12" cy="14" rx="4" ry="1.5" fill={pColor} fillOpacity="0.8" />
          <circle cx="10" cy="16.5" r="1" fill="#FFFFFF" fillOpacity="0.8" />
          <circle cx="13.5" cy="15" r="0.6" fill="#FFFFFF" fillOpacity="0.6" />
        </svg>
      );
    }

    case 'sword-knight':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M19 5L20 4L18 2L17 3L11 9L13 11L19 5Z" fill="#93C5FD" stroke="#3B82F6" strokeWidth="1" />
          <line x1="5" y1="19" x2="12" y2="12" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="4" y1="17" x2="8" y2="21" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
          <circle cx="3.5" cy="21.5" r="1.5" fill="#F59E0B" />
        </svg>
      );

    case 'crown-emperor':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M3 18L5 7L9 12L12 4L15 12L19 7L21 18H3Z" fill="#F59E0B" stroke="#D97706" strokeWidth="1.3" strokeLinejoin="round" />
          <rect x="3" y="18" width="18" height="3" rx="1" fill="#B45309" stroke="#78350F" strokeWidth="1" />
          <circle cx="5" cy="6.5" r="1.2" fill="#EF4444" />
          <circle cx="12" cy="3.5" r="1.5" fill="#3B82F6" />
          <circle cx="19" cy="6.5" r="1.2" fill="#10B981" />
          <circle cx="12" cy="19.5" r="0.8" fill="#FEF08A" />
        </svg>
      );

    case 'quill-parchment':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="4" y="4" width="13" height="17" rx="1.5" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="7" y1="8" x2="13" y2="8" stroke="#38BDF8" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="7" y1="11" x2="14" y2="11" stroke="#38BDF8" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="7" y1="14" x2="11" y2="14" stroke="#38BDF8" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M14 20L21 7L18 4L11 17L14 20Z" fill="#F59E0B" stroke="#D97706" strokeWidth="1" />
        </svg>
      );

    case 'chat-stickers':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M4 5C4 3.9 4.9 3 6 3H18C19.1 3 20 3.9 20 5V15C20 16.1 19.1 17 18 17H7L3 21V5H4Z" fill="#8B5CF6" fillOpacity="0.3" stroke="#A855F7" strokeWidth="1.4" />
          <circle cx="9" cy="10" r="1.2" fill="#E9D5FF" />
          <circle cx="15" cy="10" r="1.2" fill="#E9D5FF" />
          <path d="M9.5 13C10.5 14.5 13.5 14.5 14.5 13" stroke="#E9D5FF" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'download-cloud':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="9.5" fill="#BE185D" fillOpacity="0.25" stroke="#EC4899" strokeWidth="1.4" />
          <path d="M12 7V14M12 14L9 11M12 14L15 11" stroke="#F472B6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="8" y1="17" x2="16" y2="17" stroke="#F472B6" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    // =========================================================================
    // STAR RAIL ITEMS (PASS, JADE, CRYSTAL, RELIC, ELEMENT)
    // =========================================================================
    case 'special-pass':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="3" y="6" width="18" height="12" rx="2" fill="url(#sp-pass-gold)" stroke="#F59E0B" strokeWidth="1.2" />
          <circle cx="12" cy="12" r="3.2" fill="#FFFBEB" stroke="#B45309" strokeWidth="0.8" />
          <polygon points="12,9.8 12.8,11.5 14.5,12 12.8,12.5 12,14.2 11.2,12.5 9.5,12 11.2,11.5" fill="#F59E0B" />
          <defs>
            <linearGradient id="sp-pass-gold" x1="3" y1="6" x2="21" y2="18">
              <stop stopColor="#FDE68A" />
              <stop offset="0.6" stopColor="#F59E0B" />
              <stop offset="1" stopColor="#B45309" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'regular-pass':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="3" y="6" width="18" height="12" rx="2" fill="url(#reg-pass-silver)" stroke="#94A3B8" strokeWidth="1.2" />
          <circle cx="12" cy="12" r="3.2" fill="#F8FAFC" stroke="#475569" strokeWidth="0.8" />
          <polygon points="12,9.8 12.8,11.5 14.5,12 12.8,12.5 12,14.2 11.2,12.5 9.5,12 11.2,11.5" fill="#64748B" />
          <defs>
            <linearGradient id="reg-pass-silver" x1="3" y1="6" x2="21" y2="18">
              <stop stopColor="#E2E8F0" />
              <stop offset="0.6" stopColor="#94A3B8" />
              <stop offset="1" stopColor="#475569" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'stellar-jade':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <polygon points="12,2 20,8 18,18 12,22 6,18 4,8" fill="url(#sj-grad)" stroke="#38BDF8" strokeWidth="1.2" />
          <polygon points="12,4 17,9 12,18 7,9" fill="#E0F2FE" fillOpacity="0.4" />
          <defs>
            <linearGradient id="sj-grad" x1="4" y1="2" x2="20" y2="22">
              <stop stopColor="#7DD3FC" />
              <stop offset="0.5" stopColor="#0284C7" />
              <stop offset="1" stopColor="#0C4A6E" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'undying-starlight':
    case 'undying-embers': {
      const isStar = type === 'undying-starlight';
      const clr = isStar ? '#EC4899' : '#FB923C';
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="9" fill={clr} fillOpacity="0.25" stroke={clr} strokeWidth="1.2" />
          <polygon points="12,4 14.5,9.5 20,12 14.5,14.5 12,20 9.5,14.5 4,12 9.5,9.5" fill={clr} />
        </svg>
      );
    }

    case 'resin':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="9" fill="#581C87" stroke="#A855F7" strokeWidth="1.2" />
          <path d="M12 6C9 9 7 12 7 14.5C7 17.5 9.2 19.5 12 19.5C14.8 19.5 17 17.5 17 14.5C17 12 15 9 12 6Z" fill="#D8B4FE" />
        </svg>
      );

    case 'tracks-of-destiny':
    case 'lost-crystal':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="5" y="5" width="14" height="14" rx="3" transform="rotate(45 12 12)" fill="#1E1B4B" stroke="#818CF8" strokeWidth="1.4" />
          <circle cx="12" cy="12" r="3.5" fill="#A5B4FC" />
        </svg>
      );

    default:
      // Fallback elegant starburst
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="9" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.2" />
          <polygon points="12,5 14,9.5 19,10 15,13.5 16,18.5 12,16 8,18.5 9,13.5 5,10 10,9.5" fill="#38BDF8" />
        </svg>
      );
  }
}
