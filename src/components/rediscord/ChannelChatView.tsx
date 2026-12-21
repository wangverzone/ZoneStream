import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AiFillGift,
  AiFillPlusCircle,
  AiOutlineFileText,
  AiOutlineGif,
} from 'react-icons/ai';
import { BiSolidPhoneCall } from 'react-icons/bi';
import {
  BsChatRightFill,
  BsHash,
  BsHouseDoorFill,
  BsInboxFill,
  BsList,
  BsTrash,
} from 'react-icons/bs';
import { CgSmileMouthOpen } from 'react-icons/cg';
import { MdCall } from 'react-icons/md';
import { Diamond, Lock, Sparkles } from 'lucide-react';
import { AvatarDecoration } from '../AvatarDecoration';
import { AnimeGifStickerPicker } from '../AnimeGifStickerPicker';
import { NameplateBar } from '../ProfileEffectOverlay';
import {
  VIP_EMOJIS,
  VIP_EMOJI_MAP,
  VipStickerCard,
  renderCommentRichText,
} from '../VipEmojis';
import { extractGifStickerUrl, isGifStickerValue } from '../../data/animeGifStickers';
import { getNameColorClass, getTitleBadgeClasses } from '../../data/storeCatalog';
import { clsx, StaticUserStatuses, type RdMessage, type RdUser } from './types';
import { DMChannelPopover } from './ChannelSidebar';
import {
  RdAvatar,
  RdDivider,
  RdInput,
  RdInputField,
  RdPopover,
  RdPopoverContent,
  RdPopoverTrigger,
  RdStatusBadge,
  RdTextSkeleton,
  RdTooltip,
  RdTooltipContent,
  RdTooltipProvider,
  RdTooltipTrigger,
} from './ui';

interface ChannelChatViewProps {
  title: string;
  subtitle?: string;
  recipient?: RdUser | null;
  currentUser: RdUser | null;
  isServer?: boolean;
  isFriend?: boolean;
  isBlocked?: boolean;
  loading: boolean;
  messages: RdMessage[];
  friends: RdUser[];
  sending: boolean;
  onSendMessage: (text: string, sticker?: string) => Promise<void>;
  onUploadImage?: (file: File) => Promise<void>;
  onDeleteMessage?: (messageId: string) => void;
  onToggleFriend?: () => void;
  onToggleBlock?: () => void;
  onStartDM: (friend: RdUser) => void;
  onOpenRequests: () => void;
  onToggleMobileMenu: () => void;
}

function ZoneChatAvatar({
  src,
  alt,
  status,
  borderId,
  size = 'sm',
  className = '',
}: {
  src?: string | null;
  alt: string;
  status?: StaticUserStatuses;
  borderId?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const hasCustomBorder = Boolean(borderId && borderId !== 'classic');
  if (!hasCustomBorder) {
    return (
      <RdAvatar
        src={src}
        alt={alt}
        status={status}
        size={size === 'xs' ? 'sm' : size}
        className={className}
      />
    );
  }
  return (
    <div className={clsx('relative inline-flex shrink-0 items-center justify-center', className)}>
      <AvatarDecoration
        src={src || undefined}
        alt={alt}
        decorationId={borderId}
        size={size}
      />
      {status && (
        <RdStatusBadge
          status={status}
          className="z-30"
          customBackgroundColor="bg-[#313338] border-[#313338]"
        />
      )}
    </div>
  );
}

const QUICK_EMOJIS = ['😀', '😂', '🔥', '❤️', '👍', '🎉', '😎', '🙏', '✨', '💯', '🍿', '⚔️'];

export function ChannelChatView({
  title,
  subtitle,
  recipient,
  currentUser,
  isServer = false,
  isFriend = false,
  isBlocked = false,
  loading,
  messages,
  friends,
  sending,
  onSendMessage,
  onUploadImage,
  onDeleteMessage,
  onToggleFriend,
  onToggleBlock,
  onStartDM,
  onOpenRequests,
  onToggleMobileMenu,
}: ChannelChatViewProps) {
  const [draft, setDraft] = useState('');
  const [showCallBar, setShowCallBar] = useState(false);
  const [callEndedNotice, setCallEndedNotice] = useState<string | null>(null);
  const [dmPopoverOpen, setDmPopoverOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [gifOpen, setGifOpen] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [stickerDrawerTab, setStickerDrawerTab] = useState<'gif' | 'vip'>('gif');
  const endRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const canSendVipStickers = Boolean(
    currentUser?.isPremium ||
      currentUser?.role === 'founder' ||
      currentUser?.ownedStickerPacks?.includes('zonechat-vip-pack')
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, title]);

  const now = new Date();
  const formattedDate = `${now.getDate()} ${now.toLocaleString('id-ID', {
    month: 'long',
  })} ${now.getFullYear()}`;

  const handleSubmit = async () => {
    const clean = draft.trim();
    if (!clean || sending) return;
    setDraft('');
    await onSendMessage(clean);
  };

  const handleSendSticker = async (stickerId: string) => {
    const isFreeGif = isGifStickerValue(stickerId);
    if ((!isFreeGif && !canSendVipStickers) || sending) return;
    setStickerOpen(false);
    setGifOpen(false);
    await onSendMessage('', stickerId);
  };

  return (
    <div className="relative flex min-w-0 flex-1 flex-col bg-[#313338] overflow-hidden">
      {/* Exact Rediscord PageHeader */}
      <header
        className={clsx(
          'flex h-12 shrink-0 items-center justify-between px-3 sm:px-4 shadow-md transition-colors duration-200',
          showCallBar ? 'bg-[#000000]' : 'bg-[#313338]'
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Open menu"
            className="md:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#b6bac3] hover:bg-[#40444c] hover:text-white cursor-pointer"
          >
            <BsList fontSize={22} />
          </button>

          <div className="flex min-w-0 items-center gap-3 text-sm font-semibold text-white">
            {isServer ? (
              <BsHash className="text-[#8e95a2] shrink-0" fontSize={24} />
            ) : (
              <ZoneChatAvatar
                size="xs"
                src={recipient?.avatar}
                alt={title}
                status={recipient?.status}
                borderId={recipient?.activeBorder}
              />
            )}
            <span className="truncate">{title}</span>
            {subtitle && (
              <span className="hidden md:inline truncate text-xs font-normal text-[#8e95a2] border-l border-white/10 pl-3">
                {subtitle}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-4 sm:gap-5">
          <RdTooltipProvider>
            {!isServer && recipient && (
              <RdTooltip>
                <RdTooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="Start a voice call"
                    onClick={() => {
                      setShowCallBar(true);
                      setCallEndedNotice(null);
                    }}
                    className="text-[#b6bac3] hover:text-[#d8dbdf] cursor-pointer"
                  >
                    <BiSolidPhoneCall size={20} />
                  </button>
                </RdTooltipTrigger>
                <RdTooltipContent side="bottom">Start a voice call</RdTooltipContent>
              </RdTooltip>
            )}

            <RdPopover open={dmPopoverOpen} onOpenChange={setDmPopoverOpen}>
              <RdTooltip>
                <RdTooltipTrigger asChild>
                  <RdPopoverTrigger asChild>
                    <button
                      type="button"
                      aria-label="Create private message"
                      className="hidden md:block text-[#b6bac3] hover:text-[#d8dbdf] cursor-pointer"
                    >
                      <BsChatRightFill size={18} />
                    </button>
                  </RdPopoverTrigger>
                </RdTooltipTrigger>
                <RdTooltipContent side="bottom">Create private message</RdTooltipContent>
              </RdTooltip>
              <DMChannelPopover
                friends={friends}
                onStartDM={onStartDM}
                setOpen={setDmPopoverOpen}
                align="end"
              />
            </RdPopover>

            <RdDivider vertical className="hidden md:block" />

            <RdTooltip>
              <RdTooltipTrigger asChild>
                <button
                  type="button"
                  onClick={onOpenRequests}
                  aria-label="Inbox"
                  className="text-[#b6bac3] hover:text-[#d8dbdf] cursor-pointer"
                >
                  <BsInboxFill size={20} />
                </button>
              </RdTooltipTrigger>
              <RdTooltipContent side="bottom">Message requests</RdTooltipContent>
            </RdTooltip>

            <RdTooltip>
              <RdTooltipTrigger asChild>
                <Link
                  to="/"
                  aria-label="ZonaStream Home"
                  className="text-[#b6bac3] hover:text-[#d8dbdf]"
                >
                  <BsHouseDoorFill size={20} />
                </Link>
              </RdTooltipTrigger>
              <RdTooltipContent side="bottom">ZonaStream Home</RdTooltipContent>
            </RdTooltip>
          </RdTooltipProvider>
        </div>
      </header>

      {showCallBar && (
        <div className="shrink-0 border-b border-white/10 bg-[#0e0f10] px-6 py-3 text-sm text-[#d8dbdf] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <MdCall className="text-lg text-green-500" />
            <span>Voice &amp; video calls are currently unavailable in web chat mode.</span>
          </div>
          <button
            type="button"
            className="font-semibold text-[#5865f2] hover:text-white cursor-pointer"
            onClick={() => {
              setShowCallBar(false);
              setCallEndedNotice(`Voice call preview closed (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}).`);
            }}
          >
            Close
          </button>
        </div>
      )}

      {/* Scrollable Chat Feed */}
      <div className="hover-scrollbar flex-1 overflow-y-auto px-4 sm:px-6 pt-4 pb-6">
        {loading ? (
          <div className="animate-pulse space-y-4 py-4">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-[#40444c]/60 shrink-0" />
                <div className="space-y-2 flex-1">
                  <RdTextSkeleton fontSize="sm" length={i % 2 ? 12 : 18} />
                  <RdTextSkeleton fontSize="xs" length={i % 3 ? 28 : 40} className="block" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Exact Rediscord UserProfileInfo Header inside chat */}
            <div className="flex flex-col pt-4 pb-2">
              {isServer ? (
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#40444c] text-white">
                  <BsHash fontSize={40} />
                </div>
              ) : (
                <ZoneChatAvatar
                  className="mb-4"
                  size="lg"
                  src={recipient?.avatar}
                  alt={title}
                  borderId={recipient?.activeBorder}
                />
              )}
              <div className="flex flex-wrap items-center gap-2.5">
                {!isServer && recipient?.activeNameplate ? (
                  <NameplateBar nameplateId={recipient.activeNameplate}>
                    <p
                      className={clsx(
                        'text-2xl sm:text-3xl font-bold',
                        recipient?.activeNameColor
                          ? getNameColorClass(recipient.activeNameColor) || ''
                          : ''
                      )}
                    >
                      {title}
                    </p>
                  </NameplateBar>
                ) : (
                  <p
                    className={clsx(
                      'text-2xl sm:text-3xl font-bold',
                      !isServer && recipient?.activeNameColor
                        ? getNameColorClass(recipient.activeNameColor) || 'text-white'
                        : 'text-white'
                    )}
                  >
                    {isServer ? `Welcome to #${title}!` : title}
                  </p>
                )}
                {!isServer && recipient?.activeTitle && (
                  <span
                    className={clsx(
                      'inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold tracking-wide',
                      getTitleBadgeClasses(recipient.activeTitle)
                    )}
                  >
                    <Diamond className="w-3 h-3 shrink-0" />
                    <span>{recipient.activeTitle}</span>
                  </span>
                )}
              </div>
              {!isServer && recipient?.username && (
                <p className="my-1.5 text-lg sm:text-xl font-semibold text-[#d8dbdf]">
                  @{recipient.username}
                </p>
              )}
              <span className="text-sm sm:text-base text-[#b6bac3]">
                {isServer ? (
                  <>This is the start of the <strong className="text-white">#{title}</strong> channel on ZonaStream.</>
                ) : (
                  <>
                    This is the beginning of your direct message history with{' '}
                    <span className="font-semibold text-[#edeef1]">{title}</span>
                  </>
                )}
              </span>

              {!isServer && recipient ? (
                <div className="my-4 flex flex-wrap items-center gap-3 text-[14px] text-[#b6bac3]">
                  <span className="text-xs text-[#8e95a2]">ZonaStream member</span>
                  {onToggleFriend && (
                    <button
                      type="button"
                      onClick={onToggleFriend}
                      className={clsx(
                        'rounded px-3 py-1 text-xs font-semibold text-white transition-colors cursor-pointer',
                        isFriend
                          ? 'bg-[#4a4e5a] hover:bg-[#5b616e]'
                          : 'bg-[#5865f2] hover:bg-[#4751be]'
                      )}
                    >
                      {isFriend ? 'Remove Friend' : 'Add Friend'}
                    </button>
                  )}
                  {onToggleBlock && (
                    <button
                      type="button"
                      onClick={onToggleBlock}
                      className="rounded bg-[#4a4e5a] px-3 py-1 text-xs font-semibold text-white hover:bg-[#5b616e] transition-colors cursor-pointer"
                    >
                      {isBlocked ? 'Unblock' : 'Block'}
                    </button>
                  )}
                  <Link
                    to={`/u/${recipient.id}`}
                    className="rounded bg-[#2b2d31] px-3 py-1 text-xs font-semibold text-[#d8dbdf] hover:bg-[#40444c]"
                  >
                    View Profile
                  </Link>
                </div>
              ) : (
                <div className="mb-4" />
              )}
            </div>

            {/* Date Divider */}
            <div className="my-3 flex items-center">
              <RdDivider className="h-[1px] w-full" />
              <p className="flex whitespace-nowrap px-2 text-xs font-semibold text-[#8e95a2]">
                {formattedDate}
              </p>
              <RdDivider className="h-[1px] w-full" />
            </div>

            {/* Grouped Messages (Exact ChatDM layout) */}
            <div>
              {messages.map((msg, index) => {
                const prev = messages[index - 1];
                const isFirstInGroup = !prev || prev.userId !== msg.userId || msg.bot === 'endCall';
                const isFromMe = currentUser && msg.userId === currentUser.id;
                const displayName =
                  msg.senderName ||
                  (isFromMe ? currentUser?.name : recipient?.name) ||
                  'Member';
                const avatarSrc =
                  msg.senderAvatar ??
                  (isFromMe ? currentUser?.avatar : recipient?.avatar);
                const status = isFromMe ? currentUser?.status : recipient?.status;
                const nameColorId =
                  msg.senderNameColor ||
                  (isFromMe ? currentUser?.activeNameColor : recipient?.activeNameColor);
                const activeTitle =
                  msg.senderTitle ||
                  (isFromMe ? currentUser?.activeTitle : recipient?.activeTitle);
                const borderId =
                  msg.senderBorder ||
                  (isFromMe ? currentUser?.activeBorder : recipient?.activeBorder);
                const nameplateId =
                  msg.senderNameplate ||
                  (isFromMe ? currentUser?.activeNameplate : recipient?.activeNameplate);
                const nameColorCls = getNameColorClass(nameColorId);

                if (msg.bot === 'endCall') {
                  return (
                    <div key={msg.id} className="my-2 flex items-center space-x-2 py-1 text-xs text-[#b6bac3]">
                      <MdCall className="text-lg text-green-500" />
                      <p className="text-white font-semibold">{displayName}</p>
                      <p>{msg.text}</p>
                    </div>
                  );
                }

                return (
                  <div
                    key={msg.id}
                    className={clsx(
                      'group/message relative flex items-start gap-3 rounded px-1.5 py-0.5 hover:bg-[#2b2d31]/60',
                      isFirstInGroup ? 'mt-4 pt-1' : 'mt-0'
                    )}
                  >
                    {isFirstInGroup ? (
                      <ZoneChatAvatar
                        size="sm"
                        src={avatarSrc}
                        alt={displayName}
                        status={isServer ? undefined : status}
                        borderId={borderId}
                        className="mt-0.5"
                      />
                    ) : (
                      <div className="w-9 shrink-0 text-right text-[10px] leading-5 text-[#6b7280] opacity-0 group-hover/message:opacity-100 select-none">
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      {isFirstInGroup && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <NameplateBar nameplateId={nameplateId} compact>
                            <span
                              className={clsx(
                                'text-sm font-semibold',
                                nameColorCls || (nameplateId ? '' : 'text-white')
                              )}
                            >
                              {displayName}
                            </span>
                          </NameplateBar>
                          {activeTitle && (
                            <span
                              className={clsx(
                                'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold leading-none',
                                getTitleBadgeClasses(activeTitle)
                              )}
                            >
                              {activeTitle.toLowerCase().includes('supporter') && (
                                <Diamond className="w-2.5 h-2.5 shrink-0" />
                              )}
                              <span>{activeTitle}</span>
                            </span>
                          )}
                          <span className="text-[11px] text-[#8e95a2]">
                            {new Date(msg.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      )}

                      {msg.text && (
                        <div className="break-words pr-10 text-[15px] leading-[1.375rem] text-[#dbdee1]">
                          {renderCommentRichText(msg.text)}
                        </div>
                      )}

                      {msg.mediaUrl && msg.mediaType === 'image' && (
                        <img
                          src={msg.mediaUrl}
                          alt="attachment"
                          className="mt-1.5 max-h-72 max-w-full rounded-lg border border-[#40444c] object-contain"
                        />
                      )}
                      {msg.mediaUrl && msg.mediaType === 'video' && (
                        <video
                          src={msg.mediaUrl}
                          controls
                          className="mt-1.5 max-h-72 max-w-full rounded-lg border border-[#40444c]"
                        />
                      )}
                      {msg.mediaUrl && msg.mediaType === 'audio' && (
                        <audio src={msg.mediaUrl} controls className="mt-1.5 max-w-xs" />
                      )}
                      {msg.sticker && (
                        isGifStickerValue(msg.sticker) ? (
                          <img
                            src={extractGifStickerUrl(msg.sticker)}
                            alt="Stiker Anime"
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="mt-1.5 w-[120px] h-[120px] rounded-xl object-cover select-none"
                          />
                        ) : VIP_EMOJI_MAP.has(msg.sticker) ? (
                          <VipStickerCard stickerId={msg.sticker} />
                        ) : (
                          <img
                            src={msg.sticker}
                            alt="sticker"
                            referrerPolicy="no-referrer"
                            className="mt-1.5 w-[120px] h-[120px] rounded-xl object-cover select-none"
                          />
                        )
                      )}
                    </div>

                    {msg.canDelete && onDeleteMessage && (
                      <button
                        type="button"
                        onClick={() => onDeleteMessage(msg.id)}
                        title="Delete message"
                        aria-label="Delete message"
                        className="absolute right-2 top-1 hidden rounded bg-[#2b2d31] p-1 text-[#b6bac3] hover:bg-red-500 hover:text-white group-hover/message:flex cursor-pointer"
                      >
                        <BsTrash size={13} />
                      </button>
                    )}
                  </div>
                );
              })}

              {callEndedNotice && (
                <div className="my-2 flex items-center space-x-2 py-1 text-xs text-[#b6bac3]">
                  <MdCall className="text-lg text-green-500" />
                  <span>{callEndedNotice}</span>
                </div>
              )}

              <div ref={endRef} />
            </div>
          </>
        )}
      </div>

      {/* Exact Rediscord Bottom Input Bar */}
      <div className="shrink-0 px-4 sm:px-6 pb-4 pt-1 bg-[#313338]">
        {currentUser ? (
          <RdInputField
            startIcon={
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file && onUploadImage) {
                      await onUploadImage(file);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  title="Attach image"
                  aria-label="Attach image"
                  className="cursor-pointer text-[#b6bac3] hover:text-white"
                >
                  <AiFillPlusCircle size={22} />
                </button>
              </>
            }
            endIcon={
              <div className="flex items-center space-x-2.5 text-[#b6bac3]">
                <Link to="/store" title="ZonaStream VIP & Store" className="hover:text-[#edeef1]">
                  <AiFillGift size={21} />
                </Link>
                <RdPopover open={gifOpen} onOpenChange={setGifOpen}>
                  <RdPopoverTrigger asChild>
                    <button
                      type="button"
                      title="Stiker GIF Anime Gratis"
                      aria-label="Kirim Stiker GIF Anime Gratis"
                      className="hover:text-[#edeef1] cursor-pointer"
                    >
                      <AiOutlineGif size={21} />
                    </button>
                  </RdPopoverTrigger>
                  <RdPopoverContent
                    align="end"
                    side="top"
                    className="w-80 sm:w-96 !p-3 bg-[#2b2d31] border border-[#40444c]"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-white/10">
                      <span className="text-xs font-bold text-white">
                        Stiker GIF Anime (Gratis)
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-400">
                        1-Klik Kirim
                      </span>
                    </div>
                    <AnimeGifStickerPicker
                      onSelectGif={(gifValue) => void handleSendSticker(gifValue)}
                      disabled={sending}
                      theme="dark"
                    />
                  </RdPopoverContent>
                </RdPopover>
                <RdPopover open={stickerOpen} onOpenChange={setStickerOpen}>
                  <RdPopoverTrigger asChild>
                    <button
                      type="button"
                      title="Stiker ZoneChat"
                      aria-label="Kirim Stiker ZoneChat"
                      className="hover:text-[#edeef1] cursor-pointer"
                    >
                      <AiOutlineFileText size={20} />
                    </button>
                  </RdPopoverTrigger>
                  <RdPopoverContent
                    align="end"
                    side="top"
                    className="w-80 sm:w-96 !p-3 bg-[#2b2d31] border border-[#40444c]"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-white/10">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setStickerDrawerTab('gif')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                            stickerDrawerTab === 'gif'
                              ? 'bg-[#5865f2] text-white'
                              : 'bg-[#1e1f22] text-[#b6bac3] hover:text-white'
                          }`}
                        >
                          GIF Anime Gratis
                        </button>
                        <button
                          type="button"
                          onClick={() => setStickerDrawerTab('vip')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            stickerDrawerTab === 'vip'
                              ? 'bg-amber-500 text-white'
                              : 'bg-[#1e1f22] text-[#b6bac3] hover:text-white'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Stiker VIP</span>
                        </button>
                      </div>
                      {stickerDrawerTab === 'vip' && !canSendVipStickers && (
                        <Link
                          to="/store?tab=cosmetic"
                          onClick={() => setStickerOpen(false)}
                          className="text-[10px] font-bold text-[#5865f2] hover:underline"
                        >
                          Buka di Toko
                        </Link>
                      )}
                    </div>
                    {stickerDrawerTab === 'gif' ? (
                      <AnimeGifStickerPicker
                        onSelectGif={(gifValue) => void handleSendSticker(gifValue)}
                        disabled={sending}
                        theme="dark"
                      />
                    ) : canSendVipStickers ? (
                      <div className="grid grid-cols-3 gap-1.5 max-h-60 overflow-y-auto pr-0.5">
                        {VIP_EMOJIS.map((st) => {
                          const Icon = st.icon;
                          return (
                            <button
                              key={st.id}
                              type="button"
                              disabled={sending}
                              onClick={() => void handleSendSticker(st.id)}
                              className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2 transition-transform hover:scale-[1.03] cursor-pointer ${st.bgClass} ${st.borderClass}`}
                            >
                              <Icon className="w-7 h-7" />
                              <span className="text-[10px] font-bold text-white truncate max-w-full">
                                {st.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-lg bg-[#1e1f22] p-3 text-center space-y-2.5">
                        <Lock className="w-6 h-6 text-amber-400 mx-auto" />
                        <p className="text-[11px] text-[#b6bac3] leading-relaxed">
                          Kirim stiker 3D animasi eksklusif dengan akun <strong className="text-white">VIP</strong> atau <strong className="text-white">Kartu Stiker ZoneChat</strong>.
                        </p>
                        <Link
                          to="/store?tab=cosmetic"
                          onClick={() => setStickerOpen(false)}
                          className="inline-flex w-full items-center justify-center rounded-md bg-[#5865f2] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#4751be]"
                        >
                          Dapatkan Kartu Stiker
                        </Link>
                      </div>
                    )}
                  </RdPopoverContent>
                </RdPopover>
                <RdPopover open={emojiOpen} onOpenChange={setEmojiOpen}>
                  <RdPopoverTrigger asChild>
                    <button
                      type="button"
                      aria-label="Insert emoji"
                      className="hover:text-[#edeef1] cursor-pointer"
                    >
                      <CgSmileMouthOpen size={22} />
                    </button>
                  </RdPopoverTrigger>
                  <RdPopoverContent align="end" side="top" className="w-60 !p-2 bg-[#2b2d31]">
                    <div className="grid grid-cols-6 gap-1">
                      {QUICK_EMOJIS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => {
                            setDraft((d) => `${d}${em}`);
                            setEmojiOpen(false);
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded text-lg hover:bg-[#40444c] cursor-pointer"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </RdPopoverContent>
                </RdPopover>
              </div>
            }
          >
            <RdInput
              className="!bg-[#383a42] py-2.5 pl-11 pr-24 sm:pr-36 !text-[#edeef1] !placeholder-[#8e95a2]"
              type="text"
              placeholder={
                isServer ? `Message #${title}` : `write something to @${title}`
              }
              value={draft}
              disabled={sending}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === 'Enter' &&
                  !event.nativeEvent.isComposing &&
                  !event.repeat
                ) {
                  event.preventDefault();
                  void handleSubmit();
                }
              }}
            />
          </RdInputField>
        ) : (
          <div className="flex items-center justify-between rounded-md bg-[#383a42] px-4 py-3 text-sm text-[#b6bac3]">
            <span>Sign in to send messages on ZonaStream Chat.</span>
            <Link
              to="/login"
              className="rounded bg-[#5865f2] px-3 py-1 text-xs font-semibold text-white hover:bg-[#4751be]"
            >
              Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
