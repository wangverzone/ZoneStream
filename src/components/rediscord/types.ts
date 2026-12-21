export enum ActivityTypes {
  Playing = 'playing',
  Streaming = 'streaming',
  Listening = 'listening',
  Watching = 'watching',
}

export type Activity = {
  type: ActivityTypes;
  name: string;
  since: Date;
};

export enum Time {
  Today = 'today',
  FourHours = '4h',
  OneHour = '1h',
  ThirtyMinutes = '30min',
  DoNotClean = 'none',
}

export enum StaticUserStatuses {
  Online = 'online',
  Idle = 'idle',
  DND = 'dnd',
  Offline = 'offline',
  Mobile = 'mobile',
}

export type UserStatuses = StaticUserStatuses | string;

export interface VoiceStatus {
  mute?: boolean;
  deaf?: boolean;
  serverMuted?: boolean;
}

export interface CustomStatus {
  text: string;
  clearAfter: Time;
  expiresAt: number | null;
}

export interface RdUser {
  id: string;
  name: string;
  username?: string | null;
  bio?: string;
  avatar?: string | null;
  status: StaticUserStatuses;
  activity?: Activity | null;
  type?: 'user' | 'bot';
  customStatus?: CustomStatus | null;
  isPremium?: boolean;
  role?: 'member' | 'founder';
  activeTitle?: string;
  activeNameColor?: string;
  activeBorder?: string;
  activeProfileEffect?: string;
  activeNameplate?: string;
  ownedStickerPacks?: string[];
  level?: number;
  lastActiveAt?: string;
}

export interface RdChannel {
  id: string;
  name: string;
  status: StaticUserStatuses;
  activity?: Activity | null;
  avatar?: string | null;
  username?: string | null;
  unreadCount?: number;
  isGroup?: boolean;
  isGlobal?: boolean;
  channelKey?: 'ch1' | 'ch2' | 'ch3' | 'rekrut';
  lastMessageText?: string;
  activeTitle?: string;
  activeNameColor?: string;
  activeBorder?: string;
  activeProfileEffect?: string;
  activeNameplate?: string;
}

export interface RdServer {
  id: string;
  name: string;
  photo?: string;
  messages?: number;
  kind: 'global' | 'group';
  channelKey?: 'ch1' | 'ch2' | 'ch3' | 'rekrut';
  description?: string;
}

export interface RdMessage {
  id: string;
  userId?: string;
  senderName?: string;
  senderAvatar?: string | null;
  senderStatus?: StaticUserStatuses;
  senderTitle?: string;
  senderNameColor?: string;
  senderBorder?: string;
  senderProfileEffect?: string;
  senderNameplate?: string;
  text: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video' | 'audio' | '';
  sticker?: string;
  timestamp: string;
  bot?: string;
  canDelete?: boolean;
}

export enum FriendsTabEnum {
  Available = 'Available',
  All = 'All',
  Pending = 'Pending',
  Blocked = 'Blocked',
  AddFriend = 'AddFriend',
}

export type FriendsTab = {
  key: FriendsTabEnum;
  title: string;
  name?: string;
  status?: StaticUserStatuses[];
  empty: {
    text: string;
    variant: 'search' | 'waiting';
  };
};

export const friendsTabsProps: Record<FriendsTabEnum, Readonly<FriendsTab>> = Object.freeze({
  [FriendsTabEnum.Available]: {
    key: FriendsTabEnum.Available,
    title: 'Online',
    status: [
      StaticUserStatuses.Online,
      StaticUserStatuses.DND,
      StaticUserStatuses.Mobile,
      StaticUserStatuses.Idle,
    ],
    empty: {
      variant: 'search',
      text: "we can't find anyone with that name :(",
    },
  },
  [FriendsTabEnum.All]: {
    key: FriendsTabEnum.All,
    title: 'All your Friends',
    name: 'All',
    status: Object.values(StaticUserStatuses),
    empty: {
      variant: 'search',
      text: "we can't find anyone with that name :(",
    },
  },
  [FriendsTabEnum.Pending]: {
    key: FriendsTabEnum.Pending,
    title: 'Pending',
    empty: {
      variant: 'waiting',
      text: 'Looks like no one requested to be your friend :(',
    },
  },
  [FriendsTabEnum.Blocked]: {
    key: FriendsTabEnum.Blocked,
    title: 'Blocked',
    empty: {
      variant: 'waiting',
      text: "You haven't blocked anyone :)",
    },
  },
  [FriendsTabEnum.AddFriend]: {
    key: FriendsTabEnum.AddFriend,
    title: 'Add a Friend',
    empty: {
      variant: 'search',
      text: "we can't find anyone with that name :(",
    },
  },
});

export function clsx(...classes: Array<string | boolean | undefined | null>) {
  return classes.filter(Boolean).join(' ');
}

const STATUS_LABELS: Record<string, string> = {
  online: 'Online',
  idle: 'Idle',
  dnd: "Don't Disturb",
  offline: 'Offline',
  mobile: 'Mobile',
};

export function tStatus(status?: string): string {
  return STATUS_LABELS[String(status || 'offline').toLowerCase()] || 'Offline';
}

export function normalizeString(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function normalizedCompare(a: string, b: string): boolean {
  return normalizeString(a).toLowerCase().includes(normalizeString(b).toLowerCase());
}

export function searchFriends(friends: RdUser[], search: string, limit = 12): RdUser[] {
  const query = search.trim();
  return friends
    .filter(
      (friend) =>
        !query ||
        normalizedCompare(friend.name, query) ||
        normalizedCompare(friend.username ?? '', query) ||
        normalizedCompare(friend.id, query)
    )
    .slice(0, limit);
}

export function calculateHoursBetweenDates(date1: Date, date2: Date): number {
  return Math.floor(Math.abs(date1.getTime() - date2.getTime()) / 3600000);
}

const MINUTE = 60 * 1000;

export function getCustomStatusExpiry(clearAfter: Time, now = new Date()): number | null {
  switch (clearAfter) {
    case Time.ThirtyMinutes:
      return now.getTime() + 30 * MINUTE;
    case Time.OneHour:
      return now.getTime() + 60 * MINUTE;
    case Time.FourHours:
      return now.getTime() + 4 * 60 * MINUTE;
    case Time.DoNotClean:
      return null;
    case Time.Today:
    default: {
      const endOfDay = new Date(now);
      endOfDay.setHours(24, 0, 0, 0);
      return endOfDay.getTime();
    }
  }
}

export function createCustomStatus(
  text: string,
  clearAfter: Time,
  now = new Date()
): CustomStatus | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  return {
    text: trimmed,
    clearAfter,
    expiresAt: getCustomStatusExpiry(clearAfter, now),
  };
}

export function updateCustomStatus(
  previous: CustomStatus | null | undefined,
  text: string,
  clearAfter: Time,
  now = new Date()
): CustomStatus | null {
  const active = getActiveCustomStatus(previous, now.getTime());
  if (active && active.text === text.trim() && active.clearAfter === clearAfter) {
    return active;
  }
  return createCustomStatus(text, clearAfter, now);
}

export function getActiveCustomStatus(
  customStatus: CustomStatus | null | undefined,
  now = Date.now()
): CustomStatus | null {
  if (!customStatus) return null;
  if (customStatus.expiresAt !== null && customStatus.expiresAt <= now) {
    return null;
  }
  return customStatus;
}

export const SEARCH_MODAL_EVENT = 'rediscord-search-modal-event';
export function sendSearchModalEvent(action: 'open' | 'close') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SEARCH_MODAL_EVENT, { detail: { action } }));
  }
}
