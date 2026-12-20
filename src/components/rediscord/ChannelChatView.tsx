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
import { clsx, type RdMessage, type RdUser } from './types';
import { DMChannelPopover } from './ChannelSidebar';
import {
  RdAvatar,
  RdDivider,
  RdInput,
  RdInputField,
  RdPopover,
  RdPopoverContent,
  RdPopoverTrigger,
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
  onSendMessage: (text: string) => Promise<void>;
  onUploadImage?: (file: File) => Promise<void>;
  onDeleteMessage?: (messageId: string) => void;
  onToggleFriend?: () => void;
  onToggleBlock?: () => void;
  onStartDM: (friend: RdUser) => void;
  onOpenRequests: () => void;
  onToggleMobileMenu: () => void;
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
  const endRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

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
              <RdAvatar
                size="sm"
                src={recipient?.avatar}
                alt={title}
                status={recipient?.status}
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
                <RdAvatar
                  className="mb-4 !h-16 !w-16"
                  size="lg"
                  src={recipient?.avatar}
                  alt={title}
                />
              )}
              <p className="text-2xl sm:text-3xl font-bold text-white">
                {isServer ? `Welcome to #${title}!` : title}
              </p>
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
                      <RdAvatar
                        size="md"
                        src={avatarSrc}
                        alt={displayName}
                        status={isServer ? undefined : status}
                        className="mt-0.5"
                      />
                    ) : (
                      <div className="w-8 shrink-0 text-right text-[10px] leading-5 text-[#6b7280] opacity-0 group-hover/message:opacity-100 select-none">
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      {isFirstInGroup && (
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-semibold text-white">
                            {displayName}
                          </span>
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
                          {msg.text}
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
                        <img
                          src={msg.sticker}
                          alt="sticker"
                          className="mt-1 h-24 w-24 object-contain"
                        />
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
                <span title="GIF" className="hidden sm:inline cursor-default hover:text-[#edeef1]">
                  <AiOutlineGif size={21} />
                </span>
                <span title="Sticker" className="hidden sm:inline cursor-default hover:text-[#edeef1]">
                  <AiOutlineFileText size={20} />
                </span>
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
