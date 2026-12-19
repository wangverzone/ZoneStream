import type { ChatMessageItem } from '../types';

export interface GroupChatSummary {
  groupId: string;
  name: string;
  description: string;
  avatarUrl: string;
  creatorUid: string;
  members: string[];
  pendingMembers?: string[];
  createdAt?: string;
}

export function getChatToken(): string {
  return (
    localStorage.getItem('zonestream_session_token_v1') ||
    localStorage.getItem('donghive_session_token_v1') ||
    ''
  );
}

export function makePairKey(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join(':');
}

export function formatMsgTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

export function formatLastSeen(iso?: string): string {
  if (!iso) return 'Offline';
  const diffMin = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 60) return `Aktif ${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Aktif ${diffHr} jam lalu`;
  return `Aktif ${Math.floor(diffHr / 24)} hr lalu`;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function mergeMessageList(
  prev: ChatMessageItem[],
  incoming: ChatMessageItem
): ChatMessageItem[] {
  const idx = prev.findIndex((m) => m._id === incoming._id);
  if (idx >= 0) {
    const copy = [...prev];
    copy[idx] = { ...copy[idx], ...incoming };
    return copy;
  }
  return [...prev, incoming];
}
