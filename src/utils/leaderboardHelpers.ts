export function getLevelBadgeInfo(level: number) {
  if (level >= 9000) {
    return {
      title: 'God Level 9999',
      color: 'from-purple-500 via-rose-500 to-amber-400',
      border: 'border-amber-400 shadow-amber-500/80',
      icon: '⚡👑',
    };
  }
  return {
    title: `Level ${level}`,
    color: 'from-cyan-400 to-blue-600',
    border: 'border-cyan-400 shadow-cyan-500/40',
    icon: '⚡',
  };
}

export function getLeaderboardSessionToken(): string {
  return (
    localStorage.getItem('zonestream_session_token_v1') ||
    localStorage.getItem('donghive_session_token_v1') ||
    ''
  );
}
