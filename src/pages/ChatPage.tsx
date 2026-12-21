import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BsHouseDoorFill, BsInboxFill, BsList, BsStars } from 'react-icons/bs';
import { useAuth } from '../context/AuthContext';
import type {
  ChatConversationSummary,
  ChatMessageItem,
  PublicCommunityUser,
} from '../types';
import { resolveWsUrl } from '../utils/apiBase';
import { uploadCompressedChatImage } from '../utils/imageCompression';
import { getChatToken, type GroupChatSummary } from '../utils/chatHelpers';
import { SideMenu, SideMenuSkeleton } from '../components/rediscord/SideMenu';
import { ChannelSidebar, ChannelSidebarSkeleton } from '../components/rediscord/ChannelSidebar';
import { FriendsView } from '../components/rediscord/FriendsView';
import { ChannelChatView } from '../components/rediscord/ChannelChatView';
import { SearchModal } from '../components/rediscord/SearchModal';
import {
  ActivityTypes,
  FriendsTabEnum,
  StaticUserStatuses,
  type CustomStatus,
  type RdChannel,
  type RdMessage,
  type RdServer,
  type RdUser,
} from '../components/rediscord/types';
import { RdAvatar, RdDivider, RdEmptyBox } from '../components/rediscord/ui';

const CUSTOM_STATUS_KEY = 'zonestream_rd_custom_status_v1';
const USER_STATUS_KEY = 'zonestream_rd_user_status_v1';
const BLOCKED_USERS_KEY = 'zonestream_rd_blocked_v1';
const CLOSED_DMS_KEY = 'zonestream_rd_closed_dms_v1';

const GLOBAL_SERVERS: RdServer[] = [
  { id: 'global:ch1', name: 'General Chat', kind: 'global', channelKey: 'ch1', description: 'Obrolan umum komunitas ZonaStream' },
  { id: 'global:ch2', name: 'Donghua Hub', kind: 'global', channelKey: 'ch2', description: 'Diskusi donghua & kultivasi terbaru' },
  { id: 'global:ch3', name: 'Anime Lounge', kind: 'global', channelKey: 'ch3', description: 'Diskusi anime musiman & spoiler' },
  { id: 'global:rekrut', name: 'Clan Recruit', kind: 'global', channelKey: 'rekrut', description: 'Cari & rekrut anggota klan' },
];

function mapCommunityUserToRd(u: PublicCommunityUser): RdUser {
  const status = u.isOnline
    ? StaticUserStatuses.Online
    : u.lastActiveAt && Date.now() - new Date(u.lastActiveAt).getTime() < 30 * 60 * 1000
    ? StaticUserStatuses.Idle
    : StaticUserStatuses.Offline;

  return {
    id: u.uid,
    name: u.name || u.username || `User ${u.uid}`,
    username: u.username || u.uid,
    bio: u.bio || '',
    avatar: u.photoUrl || null,
    status,
    isPremium: Boolean(u.isPremium),
    role: u.role,
    activeTitle: u.activeTitle,
    activeNameColor: u.activeNameColor,
    activeBorder: u.activeBorder,
    activeProfileEffect: u.activeProfileEffect,
    activeNameplate: u.activeNameplate,
    level: u.level,
    lastActiveAt: u.lastActiveAt,
    activity: u.isOnline
      ? {
          type: ActivityTypes.Watching,
          name: 'ZonaStream',
          since: new Date(u.lastActiveAt || Date.now()),
        }
      : null,
  };
}

function mapChatMessageToRd(m: ChatMessageItem, meUid?: string): RdMessage {
  return {
    id: String(m._id || `${m.senderUid}-${m.createdAt}`),
    userId: m.senderUid,
    senderName: m.senderName || m.senderUsername || undefined,
    senderAvatar: m.senderPhoto || null,
    senderTitle: m.senderTitle || undefined,
    senderNameColor: m.senderNameColor || undefined,
    senderBorder: m.senderBorder || undefined,
    senderProfileEffect: m.senderProfileEffect || undefined,
    senderNameplate: m.senderNameplate || undefined,
    text: m.text || '',
    mediaUrl: m.mediaUrl || undefined,
    mediaType: m.mediaType || undefined,
    sticker: m.sticker || undefined,
    timestamp: m.createdAt || new Date().toISOString(),
    canDelete: Boolean(meUid && m.senderUid === meUid),
  };
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function ChatPage() {
  const { peerUid = '' } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user: me, isPremium, logout } = useAuth();

  // Rediscord local UI states (status, custom status, blocked, closed DM rows)
  const [myStatus, setMyStatus] = useState<StaticUserStatuses>(() =>
    loadJson<StaticUserStatuses>(USER_STATUS_KEY, StaticUserStatuses.Online)
  );
  const [myCustomStatus, setMyCustomStatus] = useState<CustomStatus | null>(() =>
    loadJson<CustomStatus | null>(CUSTOM_STATUS_KEY, null)
  );
  const [blockedUsers, setBlockedUsers] = useState<RdUser[]>(() =>
    loadJson<RdUser[]>(BLOCKED_USERS_KEY, [])
  );
  const [closedDmIds, setClosedDmIds] = useState<string[]>(() =>
    loadJson<string[]>(CLOSED_DMS_KEY, [])
  );

  // Navigation state matching Rediscord
  const [activeView, setActiveView] = useState<'friends' | 'nitro' | 'requests' | 'channel'>(
    peerUid ? 'channel' : 'friends'
  );
  const [activeServer, setActiveServer] = useState<RdServer | null>(null);
  const [activeFriendsTab, setActiveFriendsTab] = useState<FriendsTabEnum>(
    FriendsTabEnum.Available
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Live backend data
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [conversations, setConversations] = useState<ChatConversationSummary[]>([]);
  const [groups, setGroups] = useState<GroupChatSummary[]>([]);
  const [friendsRaw, setFriendsRaw] = useState<PublicCommunityUser[]>([]);
  const [incomingRaw, setIncomingRaw] = useState<PublicCommunityUser[]>([]);
  const [activePeer, setActivePeer] = useState<RdUser | null>(null);
  const [threadMessages, setThreadMessages] = useState<RdMessage[]>([]);

  const wsRef = useRef<WebSocket | null>(null);

  const currentUser: RdUser | null = useMemo(() => {
    if (!me) return null;
    return {
      id: me.uid,
      name: me.name || me.username || 'Member',
      username: me.username || me.uid,
      bio: me.bio || '',
      avatar: me.photoUrl || null,
      status: myStatus,
      customStatus: myCustomStatus,
      isPremium: Boolean(isPremium),
      role: me.role,
      activeTitle: me.activeTitle,
      activeNameColor: me.activeNameColor,
      activeBorder: me.activeBorder,
      activeProfileEffect: me.activeProfileEffect,
      activeNameplate: me.activeNameplate,
      ownedStickerPacks: me.ownedStickerPacks || [],
      level: me.level,
    };
  }, [me, isPremium, myStatus, myCustomStatus]);

  // Combine global channels + user's real group chats as Rediscord servers
  const servers: RdServer[] = useMemo(() => {
    const groupServers: RdServer[] = groups.map((g) => ({
      id: `group:${g.groupId}`,
      name: g.name,
      photo: g.avatarUrl || undefined,
      kind: 'group',
      description: g.description || `${g.members?.length || 1} members`,
    }));
    return [...GLOBAL_SERVERS, ...groupServers];
  }, [groups]);

  const blockedIdSet = useMemo(
    () => new Set(blockedUsers.map((b) => b.id)),
    [blockedUsers]
  );

  const friends: RdUser[] = useMemo(
    () =>
      friendsRaw
        .filter((f) => !blockedIdSet.has(f.uid))
        .map(mapCommunityUserToRd),
    [friendsRaw, blockedIdSet]
  );

  const incomingRequests: RdUser[] = useMemo(
    () => incomingRaw.map(mapCommunityUserToRd),
    [incomingRaw]
  );

  const dmChannels: RdChannel[] = useMemo(() => {
    const map = new Map<string, RdChannel>();
    for (const c of conversations) {
      if (closedDmIds.includes(c.peer.uid) || blockedIdSet.has(c.peer.uid)) continue;
      const mapped = mapCommunityUserToRd(c.peer);
      map.set(c.peer.uid, {
        id: mapped.id,
        name: mapped.name,
        username: mapped.username,
        avatar: mapped.avatar,
        status: mapped.status,
        activity: mapped.activity,
        unreadCount: c.unreadCount || 0,
        lastMessageText: c.lastMessage?.text || (c.lastMessage?.mediaType ? '[Attachment]' : undefined),
        activeTitle: mapped.activeTitle,
        activeNameColor: mapped.activeNameColor,
        activeBorder: mapped.activeBorder,
        activeProfileEffect: mapped.activeProfileEffect,
        activeNameplate: mapped.activeNameplate,
      });
    }
    // Keep currently opened peer visible even if no messages yet
    if (activePeer && activeView === 'channel' && !activeServer && !map.has(activePeer.id)) {
      map.set(activePeer.id, {
        id: activePeer.id,
        name: activePeer.name,
        username: activePeer.username,
        avatar: activePeer.avatar,
        status: activePeer.status,
        activity: activePeer.activity,
        activeTitle: activePeer.activeTitle,
        activeNameColor: activePeer.activeNameColor,
        activeBorder: activePeer.activeBorder,
        activeProfileEffect: activePeer.activeProfileEffect,
        activeNameplate: activePeer.activeNameplate,
      });
    }
    return Array.from(map.values());
  }, [conversations, closedDmIds, blockedIdSet, activePeer, activeView, activeServer]);

  const totalDmUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

  const friendUidSet = useMemo(() => new Set(friendsRaw.map((f) => f.uid)), [friendsRaw]);

  const messageRequests = useMemo(
    () =>
      conversations.filter(
        (c) => !friendUidSet.has(c.peer.uid) && !blockedIdSet.has(c.peer.uid) && c.unreadCount > 0
      ),
    [conversations, friendUidSet, blockedIdSet]
  );

  const loadSidebarData = useCallback(async (isInitial = false) => {
    if (!me) {
      if (isInitial) setInitialLoading(false);
      return;
    }
    try {
      const token = getChatToken();
      const headers = { Authorization: `Bearer ${token}` };
      const [frRes, dmRes, grpRes] = await Promise.all([
        fetch('/api/social/friends', { headers }).catch(() => null),
        fetch('/api/social/conversations', { headers }).catch(() => null),
        fetch('/api/social/groups', { headers }).catch(() => null),
      ]);
      if (frRes?.ok) {
        const j = await frRes.json().catch(() => null);
        if (j?.ok) {
          setFriendsRaw(Array.isArray(j.friends) ? j.friends : []);
          setIncomingRaw(Array.isArray(j.incomingRequests) ? j.incomingRequests : []);
        }
      }
      if (dmRes?.ok) {
        const j = await dmRes.json().catch(() => null);
        if (j?.ok && Array.isArray(j.conversations)) {
          setConversations(j.conversations);
        }
      }
      if (grpRes?.ok) {
        const j = await grpRes.json().catch(() => null);
        if (j?.ok && Array.isArray(j.groups)) {
          setGroups(j.groups);
        }
      }
    } finally {
      if (isInitial) setInitialLoading(false);
    }
  }, [me]);

  const loadDmThread = useCallback(
    async (targetUid: string, silent = false) => {
      if (!me || !targetUid) return;
      if (!silent) setLoadingMessages(true);
      try {
        const res = await fetch(`/api/social/messages/${encodeURIComponent(targetUid)}`, {
          headers: { Authorization: `Bearer ${getChatToken()}` },
        });
        const j = await res.json().catch(() => null);
        if (res.ok && j?.ok) {
          if (j.peer) setActivePeer(mapCommunityUserToRd(j.peer));
          setThreadMessages(
            Array.isArray(j.messages)
              ? j.messages.map((m: ChatMessageItem) => mapChatMessageToRd(m, me.uid))
              : []
          );
        }
      } finally {
        if (!silent) setLoadingMessages(false);
      }
    },
    [me]
  );

  const loadServerThread = useCallback(
    async (srv: RdServer, silent = false) => {
      if (!silent) setLoadingMessages(true);
      try {
        if (srv.kind === 'global' && srv.channelKey) {
          const res = await fetch(
            `/api/social/global-messages?channel=${encodeURIComponent(srv.channelKey)}`
          );
          const j = await res.json().catch(() => null);
          if (res.ok && j?.ok) {
            setThreadMessages(
              Array.isArray(j.messages)
                ? j.messages.map((m: ChatMessageItem) => mapChatMessageToRd(m, me?.uid))
                : []
            );
          }
        } else if (srv.kind === 'group' && me) {
          const groupId = srv.id.replace(/^group:/, '');
          const res = await fetch(
            `/api/social/groups/${encodeURIComponent(groupId)}/messages`,
            { headers: { Authorization: `Bearer ${getChatToken()}` } }
          );
          const j = await res.json().catch(() => null);
          if (res.ok && j?.ok) {
            setThreadMessages(
              Array.isArray(j.messages)
                ? j.messages.map((m: ChatMessageItem) => mapChatMessageToRd(m, me.uid))
                : []
            );
          }
        }
      } finally {
        if (!silent) setLoadingMessages(false);
      }
    },
    [me]
  );

  // Initial load & periodic sidebar sync
  useEffect(() => {
    void loadSidebarData(true);
    const id = window.setInterval(() => {
      void loadSidebarData(false);
    }, 20000);
    return () => window.clearInterval(id);
  }, [loadSidebarData]);

  // Honor route param /chat/:peerUid or ?channel=... or ?global=1
  useEffect(() => {
    const ch = searchParams.get('channel');
    if (peerUid) {
      setActiveServer(null);
      setActiveView('channel');
      void loadDmThread(peerUid, false);
    } else if (ch || searchParams.get('global') === '1') {
      const targetKey =
        ch === 'ch2' || ch === 'ch3' || ch === 'rekrut' ? ch : 'ch1';
      const found = GLOBAL_SERVERS.find((s) => s.channelKey === targetKey) || GLOBAL_SERVERS[0];
      setActiveServer(found);
      setActivePeer(null);
      setActiveView('channel');
      void loadServerThread(found, false);
    }
  }, [peerUid, searchParams, loadDmThread, loadServerThread]);

  // Live thread polling + lightweight WebSocket wake-up
  useEffect(() => {
    if (activeView !== 'channel') return;
    const interval = window.setInterval(() => {
      if (activeServer) {
        void loadServerThread(activeServer, true);
      } else if (activePeer) {
        void loadDmThread(activePeer.id, true);
      }
    }, 8000);

    let ws: WebSocket | null = null;
    try {
      const token = getChatToken();
      if (token) {
        ws = new WebSocket(resolveWsUrl(`/ws/chat?token=${encodeURIComponent(token)}`));
        wsRef.current = ws;
        ws.onmessage = () => {
          if (activeServer) void loadServerThread(activeServer, true);
          else if (activePeer) void loadDmThread(activePeer.id, true);
          void loadSidebarData(false);
        };
      }
    } catch {
      // Polling fallback handles updates seamlessly
    }

    return () => {
      window.clearInterval(interval);
      if (ws) {
        ws.close();
        wsRef.current = null;
      }
    };
  }, [activeView, activeServer, activePeer, loadDmThread, loadServerThread, loadSidebarData]);

  // Handlers
  const handleStartDM = (friend: RdUser) => {
    setClosedDmIds((prev) => {
      const next = prev.filter((id) => id !== friend.id);
      try {
        localStorage.setItem(CLOSED_DMS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setActiveServer(null);
    setActivePeer(friend);
    setActiveView('channel');
    setMobileMenuOpen(false);
    navigate(`/chat/${encodeURIComponent(friend.id)}`, { replace: true });
    void loadDmThread(friend.id, false);
  };

  const handleSelectChannel = (ch: RdChannel) => {
    handleStartDM({
      id: ch.id,
      name: ch.name,
      username: ch.username,
      avatar: ch.avatar,
      status: ch.status,
      activity: ch.activity,
      activeTitle: ch.activeTitle,
      activeNameColor: ch.activeNameColor,
      activeBorder: ch.activeBorder,
      activeProfileEffect: ch.activeProfileEffect,
      activeNameplate: ch.activeNameplate,
    });
  };

  const handleSelectServer = (srv: RdServer) => {
    setActiveServer(srv);
    setActivePeer(null);
    setActiveView('channel');
    setMobileMenuOpen(false);
    void loadServerThread(srv, false);
  };

  const handleSelectDMHome = () => {
    setActiveServer(null);
    setActivePeer(null);
    setActiveView('friends');
    setMobileMenuOpen(false);
    navigate('/chat', { replace: true });
  };

  const handleCloseDM = (channelId: string) => {
    setClosedDmIds((prev) => {
      const next = Array.from(new Set([...prev, channelId]));
      try {
        localStorage.setItem(CLOSED_DMS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    if (activePeer?.id === channelId) {
      handleSelectDMHome();
    }
  };

  const handleUpdateStatus = (
    status: StaticUserStatuses,
    customStatus?: CustomStatus | null
  ) => {
    setMyStatus(status);
    try {
      localStorage.setItem(USER_STATUS_KEY, JSON.stringify(status));
    } catch {
      // ignore
    }
    if (customStatus !== undefined) {
      setMyCustomStatus(customStatus);
      try {
        localStorage.setItem(CUSTOM_STATUS_KEY, JSON.stringify(customStatus));
      } catch {
        // ignore
      }
    }
  };

  const handleSendMessage = async (
    text: string,
    mediaUrl?: string,
    mediaType?: 'image',
    sticker?: string
  ) => {
    if (!me) return;
    setSending(true);
    try {
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getChatToken()}`,
      };
      if (activeServer?.kind === 'global' && activeServer.channelKey) {
        await fetch('/api/social/global-messages', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            channel: activeServer.channelKey,
            text,
            mediaUrl: mediaUrl || '',
            mediaType: mediaType || '',
            sticker: sticker || '',
          }),
        });
        await loadServerThread(activeServer, true);
      } else if (activeServer?.kind === 'group') {
        const groupId = activeServer.id.replace(/^group:/, '');
        await fetch(`/api/social/groups/${encodeURIComponent(groupId)}/messages`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            text,
            mediaUrl: mediaUrl || '',
            mediaType: mediaType || '',
            sticker: sticker || '',
          }),
        });
        await loadServerThread(activeServer, true);
      } else if (activePeer) {
        await fetch(`/api/social/messages/${encodeURIComponent(activePeer.id)}`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            text,
            mediaUrl: mediaUrl || '',
            mediaType: mediaType || '',
            sticker: sticker || '',
          }),
        });
        await loadDmThread(activePeer.id, true);
        void loadSidebarData(false);
      }
    } finally {
      setSending(false);
    }
  };

  const handleUploadImage = async (file: File) => {
    try {
      const uploaded = await uploadCompressedChatImage(file, me?.uid || 'anon');
      if (uploaded?.url) {
        await handleSendMessage('', uploaded.url, 'image');
      }
    } catch {
      // ignore failed compression/upload
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    const headers = { Authorization: `Bearer ${getChatToken()}` };
    const endpoint =
      activeServer?.kind === 'global'
        ? `/api/social/global-messages/${encodeURIComponent(messageId)}`
        : activeServer?.kind === 'group'
        ? `/api/social/groups/messages/${encodeURIComponent(messageId)}`
        : `/api/social/messages/${encodeURIComponent(messageId)}`;
    const res = await fetch(endpoint, { method: 'DELETE', headers });
    if (res.ok) {
      setThreadMessages((prev) => prev.filter((m) => m.id !== messageId));
    }
  };

  const handleAcceptRequest = async (targetUid: string) => {
    const res = await fetch('/api/social/friends/accept', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getChatToken()}`,
      },
      body: JSON.stringify({ targetUid }),
    });
    if (res.ok) {
      await loadSidebarData(false);
    }
  };

  const handleDeclineOrRemoveFriend = async (targetUid: string) => {
    const res = await fetch('/api/social/friends/remove', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getChatToken()}`,
      },
      body: JSON.stringify({ targetUid }),
    });
    if (res.ok) {
      await loadSidebarData(false);
    }
  };

  const handleToggleBlock = (target: RdUser) => {
    setBlockedUsers((prev) => {
      const exists = prev.some((u) => u.id === target.id);
      const next = exists ? prev.filter((u) => u.id !== target.id) : [...prev, target];
      try {
        localStorage.setItem(BLOCKED_USERS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSendFriendRequestByIdentifier = async (
    identifier: string
  ): Promise<{ ok: boolean; message: string }> => {
    if (!me) {
      return { ok: false, message: 'Please sign in first to add friends.' };
    }
    const clean = identifier.trim().replace(/^@+/, '');
    if (!clean) {
      return { ok: false, message: 'Enter a username or UID to send a request.' };
    }

    try {
      // Search real ZonaStream users to resolve username -> uid
      const searchRes = await fetch(
        `/api/social/users?q=${encodeURIComponent(clean)}`,
        { headers: { Authorization: `Bearer ${getChatToken()}` } }
      );
      const searchJson = await searchRes.json().catch(() => null);
      const usersList: PublicCommunityUser[] = Array.isArray(searchJson?.users)
        ? searchJson.users
        : [];
      const exact =
        usersList.find(
          (u) =>
            u.uid.toLowerCase() === clean.toLowerCase() ||
            (u.username || '').toLowerCase() === clean.toLowerCase()
        ) || usersList[0];

      if (!exact) {
        return { ok: false, message: `Hm, didn't work. User "${clean}" was not found.` };
      }
      if (exact.uid === me.uid) {
        return { ok: false, message: "You can't send a friend request to yourself." };
      }

      const reqRes = await fetch('/api/social/friends/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getChatToken()}`,
        },
        body: JSON.stringify({ targetUid: exact.uid }),
      });
      const reqJson = await reqRes.json().catch(() => ({}));
      if (!reqRes.ok) {
        return {
          ok: false,
          message: reqJson.error || 'Could not send friend request.',
        };
      }
      void loadSidebarData(false);
      return {
        ok: true,
        message: reqJson.message || `Success! Your friend request to ${exact.username || exact.name} was sent.`,
      };
    } catch {
      return { ok: false, message: 'Network error while sending friend request.' };
    }
  };

  const activeServerId = activeServer ? activeServer.id : 'default';
  const isActivePeerFriend = activePeer ? friendUidSet.has(activePeer.id) : false;
  const isActivePeerBlocked = activePeer ? blockedIdSet.has(activePeer.id) : false;

  return (
    <div className="rediscord-theme fixed inset-0 flex h-[100dvh] w-full overflow-hidden bg-[#313338] text-[#edeef1]">
      {/* Desktop Dual Left Sidebars (100% Exact Rediscord: 70px + 240px) */}
      <div className="hidden md:flex h-full shrink-0">
        {initialLoading ? (
          <>
            <SideMenuSkeleton />
            <ChannelSidebarSkeleton />
          </>
        ) : (
          <>
            <SideMenu
              activeServerId={activeServerId}
              dmUnreadTotal={totalDmUnread}
              servers={servers}
              onSelectDMHome={handleSelectDMHome}
              onSelectServer={handleSelectServer}
            />
            <ChannelSidebar
              currentUser={currentUser}
              friends={friends}
              channels={dmChannels}
              activeView={activeView}
              activeChannelId={activePeer?.id}
              pendingRequestCount={incomingRequests.length}
              messageRequestCount={messageRequests.length}
              onSelectNav={(view) => {
                setActiveServer(null);
                setActivePeer(null);
                setActiveView(view);
              }}
              onSelectChannel={handleSelectChannel}
              onCloseChannel={handleCloseDM}
              onStartDM={handleStartDM}
              onUpdateStatus={handleUpdateStatus}
              onLogout={() => {
                logout();
                navigate('/');
              }}
            />
          </>
        )}
      </div>

      {/* Mobile Slide-Over Sidebars */}
      {mobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-[90] flex bg-black/70"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="flex h-full shrink-0" onClick={(e) => e.stopPropagation()}>
            <SideMenu
              activeServerId={activeServerId}
              dmUnreadTotal={totalDmUnread}
              servers={servers}
              onSelectDMHome={handleSelectDMHome}
              onSelectServer={handleSelectServer}
            />
            <ChannelSidebar
              currentUser={currentUser}
              friends={friends}
              channels={dmChannels}
              activeView={activeView}
              activeChannelId={activePeer?.id}
              pendingRequestCount={incomingRequests.length}
              messageRequestCount={messageRequests.length}
              onSelectNav={(view) => {
                setActiveServer(null);
                setActivePeer(null);
                setActiveView(view);
                setMobileMenuOpen(false);
              }}
              onSelectChannel={handleSelectChannel}
              onCloseChannel={handleCloseDM}
              onStartDM={handleStartDM}
              onUpdateStatus={handleUpdateStatus}
              onLogout={() => {
                logout();
                navigate('/');
              }}
            />
          </div>
        </div>
      )}

      {/* Main Content Area (100% Exact Rediscord foreground panel) */}
      {activeView === 'friends' ? (
        <FriendsView
          loading={initialLoading}
          friends={friends}
          incomingRequests={incomingRequests}
          blockedFriends={blockedUsers}
          activeTab={activeFriendsTab}
          onChangeTab={setActiveFriendsTab}
          onStartDM={handleStartDM}
          onAcceptRequest={handleAcceptRequest}
          onDeclineRequest={handleDeclineOrRemoveFriend}
          onRemoveFriend={handleDeclineOrRemoveFriend}
          onToggleBlock={handleToggleBlock}
          onSendFriendRequest={handleSendFriendRequestByIdentifier}
          onOpenRequests={() => {
            setActiveServer(null);
            setActiveView('requests');
          }}
          onToggleMobileMenu={() => setMobileMenuOpen(true)}
        />
      ) : activeView === 'nitro' ? (
        <div className="flex min-w-0 flex-1 flex-col bg-[#313338]">
          <header className="flex h-12 shrink-0 items-center justify-between bg-[#313338] px-4 shadow-md">
            <div className="flex items-center gap-3 text-sm font-semibold text-white">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="md:hidden flex h-8 w-8 items-center justify-center rounded-md text-[#b6bac3] hover:bg-[#40444c]"
              >
                <BsList fontSize={22} />
              </button>
              <BsStars className="text-[#6b7280]" fontSize={22} />
              <span>Nitro / VIP</span>
            </div>
            <Link to="/" className="text-[#b6bac3] hover:text-white" aria-label="Home">
              <BsHouseDoorFill size={20} />
            </Link>
          </header>
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
            <div className="max-w-md rounded-xl border border-[#40444c] bg-[#2b2d31] p-6 space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#5865f2]/20 text-[#5865f2]">
                <BsStars fontSize={30} />
              </div>
              <h1 className="text-xl font-bold text-white">ZonaStream VIP &amp; Store</h1>
              <p className="text-sm text-[#b6bac3]">
                Unlock Ad-Free streaming, Full HD/4K Early Access, VIP Crown badge, custom Avatar Frames, and Coin bundles with instant secure checkout.
              </p>
              <Link
                to="/store"
                className="inline-flex h-10 items-center justify-center rounded-md bg-[#5865f2] px-5 text-sm font-semibold text-white hover:bg-[#4751be] transition-colors"
              >
                Open ZonaStream Store
              </Link>
            </div>
          </div>
        </div>
      ) : activeView === 'requests' ? (
        <div className="flex min-w-0 flex-1 flex-col bg-[#313338]">
          <header className="flex h-12 shrink-0 items-center justify-between bg-[#313338] px-4 shadow-md">
            <div className="flex items-center gap-3 text-sm font-semibold text-white">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="md:hidden flex h-8 w-8 items-center justify-center rounded-md text-[#b6bac3] hover:bg-[#40444c]"
              >
                <BsList fontSize={22} />
              </button>
              <BsInboxFill className="text-[#6b7280]" fontSize={22} />
              <span>Message requests</span>
            </div>
            <Link to="/" className="text-[#b6bac3] hover:text-white" aria-label="Home">
              <BsHouseDoorFill size={20} />
            </Link>
          </header>
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {messageRequests.length === 0 ? (
              <RdEmptyBox variant="waiting" text="Looks like nothing by here yet" />
            ) : (
              <div className="space-y-2 max-w-2xl">
                <p className="mb-3 text-xs font-semibold uppercase text-[#8e95a2]">
                  Requests — {messageRequests.length}
                </p>
                {messageRequests.map((req) => {
                  const mapped = mapCommunityUserToRd(req.peer);
                  return (
                    <div
                      key={mapped.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#40444c] bg-[#2b2d31] p-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <RdAvatar src={mapped.avatar} alt={mapped.name} status={mapped.status} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">{mapped.name}</p>
                          <p className="truncate text-xs text-[#8e95a2]">
                            {req.lastMessage?.text || 'Sent you a message'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleStartDM(mapped)}
                        className="rounded bg-[#5865f2] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4751be] cursor-pointer"
                      >
                        Open
                      </button>
                    </div>
                  );
                })}
                <RdDivider className="my-4 h-[1px] w-full" />
              </div>
            )}
          </div>
        </div>
      ) : (
        <ChannelChatView
          title={activeServer ? activeServer.name : activePeer?.name || 'Direct Message'}
          subtitle={activeServer?.description}
          recipient={activeServer ? null : activePeer}
          currentUser={currentUser}
          isServer={Boolean(activeServer)}
          isFriend={isActivePeerFriend}
          isBlocked={isActivePeerBlocked}
          loading={loadingMessages}
          messages={threadMessages}
          friends={friends}
          sending={sending}
          onSendMessage={(text, sticker) => handleSendMessage(text, undefined, undefined, sticker)}
          onUploadImage={handleUploadImage}
          onDeleteMessage={handleDeleteMessage}
          onToggleFriend={
            activePeer
              ? () => {
                  if (isActivePeerFriend) {
                    void handleDeclineOrRemoveFriend(activePeer.id);
                  } else {
                    void handleSendFriendRequestByIdentifier(activePeer.id);
                  }
                }
              : undefined
          }
          onToggleBlock={activePeer ? () => handleToggleBlock(activePeer) : undefined}
          onStartDM={handleStartDM}
          onOpenRequests={() => {
            setActiveServer(null);
            setActiveView('requests');
          }}
          onToggleMobileMenu={() => setMobileMenuOpen(true)}
        />
      )}

      {/* Exact Rediscord Quick Switcher Modal (Ctrl+K / Cmd+K) */}
      <SearchModal
        friends={friends}
        channels={dmChannels}
        servers={servers}
        onSelectDM={handleStartDM}
        onSelectServer={handleSelectServer}
      />
    </div>
  );
}
