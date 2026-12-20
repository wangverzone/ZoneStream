import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AiOutlineRight } from 'react-icons/ai';
import {
  BsFillChatLeftTextFill,
  BsFillCheckCircleFill,
  BsGearFill,
  BsHeadphones,
  BsInboxFill,
  BsMicFill,
  BsPersonFill,
  BsPlus,
  BsStars,
  BsThreeDots,
  BsX,
  BsXLg,
} from 'react-icons/bs';
import { FaRegSmileBeam } from 'react-icons/fa';
import { HiSwitchVertical } from 'react-icons/hi';
import {
  clsx,
  getActiveCustomStatus,
  searchFriends,
  sendSearchModalEvent,
  StaticUserStatuses,
  Time,
  tStatus,
  updateCustomStatus,
  type CustomStatus,
  type RdChannel,
  type RdUser,
  type VoiceStatus,
} from './types';
import {
  RdAvatar,
  RdAvatarSkeleton,
  RdBadge,
  RdButton,
  RdDialog,
  RdDialogContent,
  RdDialogDescription,
  RdDialogHeader,
  RdDialogTitle,
  RdDialogTrigger,
  RdDivider,
  RdInput,
  RdInputField,
  RdList,
  RdListItem,
  RdPopover,
  RdPopoverContent,
  RdPopoverTrigger,
  RdSelect,
  RdSelectContent,
  RdSelectItem,
  RdSelectTrigger,
  RdSelectValue,
  RdStatusBadge,
  RdTextSkeleton,
  RdTooltip,
  RdTooltipContent,
  RdTooltipProvider,
  RdTooltipTrigger,
} from './ui';

export function DMChannelPopover({
  friends,
  onStartDM,
  setOpen,
  align = 'start',
}: {
  friends: RdUser[];
  onStartDM: (friend: RdUser) => void;
  setOpen: (open: boolean) => void;
  align?: 'start' | 'end' | 'center';
}) {
  const [search, setSearch] = useState('');
  const [selectedFriend, setSelectedFriend] = useState<RdUser | null>(null);
  const filteredFriends = searchFriends(friends, search, 20);

  return (
    <RdPopoverContent
      align={align}
      sideOffset={8}
      className="!w-[calc(100vw-32px)] max-w-[400px] border border-[#242628] bg-[#313338] !px-0"
    >
      <div className="flex flex-col px-4">
        <h2 className="font-bold text-white">Choose friends</h2>
        <p className="text-[12px] text-[#b6bac3]">
          Choose a friend to start a conversation.
        </p>
      </div>
      <RdInputField className="mt-4 px-4">
        <RdInput
          className="placeholder:text-[14px]"
          placeholder="Enter your friend's username"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setSelectedFriend(null);
          }}
        />
      </RdInputField>
      <RdDivider className="mt-4 h-[1px] w-full bg-[#242628]" />
      <div className="h-[200px] overflow-y-auto px-2 py-1">
        {filteredFriends.length === 0 ? (
          <p className="w-full py-6 text-center text-xs text-[#8e95a2]">
            No friends found who match this search.
          </p>
        ) : (
          <RdList>
            {filteredFriends.map((friend) => (
              <RdListItem
                key={friend.id}
                className={clsx(
                  'gap-2',
                  selectedFriend?.id === friend.id && 'bg-[#40444c]/70 text-white'
                )}
                onClick={() => setSelectedFriend(friend)}
              >
                <RdAvatar alt={friend.name} src={friend.avatar} status={friend.status} />
                <p className="ml-1 truncate whitespace-nowrap text-[14px] text-white">
                  {friend.name}
                </p>
                {friend.username && (
                  <p className="truncate text-xs text-[#6b7280]">{friend.username}</p>
                )}
              </RdListItem>
            ))}
          </RdList>
        )}
      </div>

      <div className="px-4">
        <RdDivider className="mb-4 h-[1px]" />
        <button
          type="button"
          disabled={!selectedFriend}
          onClick={() => {
            if (!selectedFriend) return;
            onStartDM(selectedFriend);
            setSelectedFriend(null);
            setSearch('');
            setOpen(false);
          }}
          className="w-full rounded bg-[#5865f2] p-2 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#4750b8] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          Create private message
        </button>
      </div>
    </RdPopoverContent>
  );
}

function VoiceStatusButton({
  icon,
  muted,
  tooltipText,
  onClick,
}: {
  icon: React.ReactNode;
  muted?: boolean;
  tooltipText: string;
  onClick?: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <RdTooltip open={open}>
      <RdTooltipTrigger
        asChild
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
      >
        <button
          type="button"
          onClick={onClick}
          aria-label={tooltipText}
          className="group relative flex h-8 w-8 items-center justify-center rounded-md text-[#b6bac3] hover:bg-[#4a4e5a] hover:text-[#d8dbdf] cursor-pointer"
        >
          {icon}
          {muted && (
            <div className="absolute h-3/4 w-[5px] rotate-45 rounded-sm border-[2px] border-[#1e1f22] bg-red-500 group-hover:border-[#4a4e5a]" />
          )}
        </button>
      </RdTooltipTrigger>
      <RdTooltipContent className="text-xs font-normal text-[#d8dbdf]">
        {tooltipText}
      </RdTooltipContent>
    </RdTooltip>
  );
}

function CustomStatusDialog({
  currentUser,
  statuses,
  onSubmit,
}: {
  currentUser: RdUser;
  statuses: Array<{ value: StaticUserStatuses }>;
  onSubmit: (status: StaticUserStatuses, customStatus: CustomStatus | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const inputId = React.useId();
  const [statusValue, setStatusValue] = useState('');
  const [cleanStatus, setCleanStatus] = useState<Time>(Time.Today);
  const [status, setStatus] = useState<StaticUserStatuses>(currentUser.status);

  const timeMappings = [
    { value: Time.Today, text: 'Today' },
    { value: Time.FourHours, text: '4 hours' },
    { value: Time.OneHour, text: '1 hour' },
    { value: Time.ThirtyMinutes, text: '30 min' },
    { value: Time.DoNotClean, text: 'do not clean' },
  ];

  return (
    <RdDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (isOpen) {
          const active = getActiveCustomStatus(currentUser.customStatus);
          setStatusValue(active?.text ?? '');
          setCleanStatus(active?.clearAfter ?? Time.Today);
          setStatus(currentUser.status);
        }
        setOpen(isOpen);
      }}
    >
      <RdDialogTrigger asChild>
        <RdListItem className="mb-2 flex items-center !rounded !py-1.5 text-sm text-[#d8dbdf] active:!bg-[#5865f2]">
          <FaRegSmileBeam />
          <span className="ml-2">set your own status</span>
        </RdListItem>
      </RdDialogTrigger>
      <RdDialogContent className="!rounded text-[#b6bac3]">
        <RdDialogHeader className="text-[12px] font-bold">
          <RdDialogTitle className="text-center text-lg font-bold text-white">
            Set your individual status
          </RdDialogTitle>
          <RdDialogDescription className="sr-only">
            Set a custom status message, choose when it clears and pick your online status.
          </RdDialogDescription>
          <label htmlFor={inputId} className="pt-2 block text-[#b6bac3]">
            HOW ARE YOU, {(currentUser.username || currentUser.name).toUpperCase()}?
          </label>
          <RdInputField>
            <RdInput
              id={inputId}
              value={statusValue}
              onChange={(e) => setStatusValue(e.target.value)}
              className="!rounded pr-9 font-normal"
              placeholder="Sedang nonton donghua..."
            />
            <button
              type="button"
              aria-label="Clear custom status"
              className={clsx(
                'absolute right-3 top-1/2 -translate-y-1/2 text-[#b6bac3] transition-all cursor-pointer',
                statusValue ? 'rotate-0 opacity-100' : 'rotate-90 opacity-0 pointer-events-none'
              )}
              onClick={() => setStatusValue('')}
            >
              <BsXLg />
            </button>
          </RdInputField>
        </RdDialogHeader>
        <div className="text-sm">
          <p className="mb-2 text-[12px] font-bold text-[#b6bac3]">CLEAN AFTER</p>
          <RdSelect value={cleanStatus} onValueChange={(v) => setCleanStatus(v as Time)}>
            <RdSelectTrigger className="w-full !border-none">
              <RdSelectValue placeholder="Today" />
            </RdSelectTrigger>
            <RdSelectContent>
              {timeMappings.map((time) => (
                <RdSelectItem key={time.value} value={time.value}>
                  {time.text}
                </RdSelectItem>
              ))}
            </RdSelectContent>
          </RdSelect>
          <RdDivider className="my-4 h-[1px] w-full" />
          <p className="mb-2 text-[12px] font-bold text-[#b6bac3]">STATUS</p>
          <RdSelect value={status} onValueChange={(v) => setStatus(v as StaticUserStatuses)}>
            <RdSelectTrigger className="w-full !border-none">
              <RdSelectValue placeholder={currentUser.status} />
            </RdSelectTrigger>
            <RdSelectContent>
              {statuses.map((s) => (
                <RdSelectItem className="group" value={s.value} key={s.value}>
                  <div className="flex items-center">
                    <RdStatusBadge
                      customBackgroundColor="bg-[#2b2d31]"
                      className="relative h-[9px] w-[9px] !border-none"
                      status={s.value}
                    />
                    <p className="ml-2 capitalize">{tStatus(s.value)}</p>
                  </div>
                </RdSelectItem>
              ))}
            </RdSelectContent>
          </RdSelect>
          <div className="flex w-full justify-end">
            <RdButton onClick={() => setOpen(false)} className="mr-2" bg={false}>
              Cancel
            </RdButton>
            <RdButton
              onClick={() => {
                setOpen(false);
                onSubmit(
                  status,
                  updateCustomStatus(currentUser.customStatus, statusValue, cleanStatus)
                );
              }}
            >
              Save
            </RdButton>
          </div>
        </div>
      </RdDialogContent>
    </RdDialog>
  );
}

export function ChannelSidebarSkeleton() {
  return (
    <div className="flex h-full w-60 shrink-0 flex-col bg-[#2b2d31]">
      <div className="flex h-12 items-center px-2 shadow-md">
        <div className="flex w-full animate-pulse justify-between rounded-sm bg-[#313338] p-1.5 text-xs">
          &nbsp;
        </div>
      </div>
      <div className="hover-scrollbar flex-1 overflow-y-auto py-2 pl-2 pr-0.5">
        <div className="space-y-1">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex animate-pulse items-center gap-3 rounded-md bg-[#313338] px-3 py-2.5">
              <div className="h-5 w-5 rounded-full bg-[#4a4e5a]/40" />
              <RdTextSkeleton place="midground" className="w-3/4" />
            </div>
          ))}
        </div>
        <div className="animate-pulse pt-4">
          <div className="flex h-5 items-center justify-between pl-3 pr-2.5">
            <RdTextSkeleton fontSize="xs" place="midground" length={15} />
            <div className="h-4 w-4 rounded-md bg-[#4a4e5a]/40" />
          </div>
          <div className="mt-1 space-y-1">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="flex w-full items-center gap-2 rounded-md bg-[#313338] px-2 py-2">
                <RdAvatarSkeleton />
                <div className="flex h-8 flex-1 flex-col gap-1">
                  <RdTextSkeleton fontSize="sm" place="midground" className={i % 2 ? 'w-5/6' : 'w-3/4'} />
                  <RdTextSkeleton fontSize="xs" place="midground" className={i % 2 ? 'w-3/4' : 'w-2/3'} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="h-[52px] bg-[#1e1f22] px-2 py-1.5" />
    </div>
  );
}

interface ChannelSidebarProps {
  currentUser: RdUser | null;
  friends: RdUser[];
  channels: RdChannel[];
  activeView: 'friends' | 'nitro' | 'requests' | 'channel';
  activeChannelId?: string;
  pendingRequestCount: number;
  messageRequestCount: number;
  onSelectNav: (view: 'friends' | 'nitro' | 'requests') => void;
  onSelectChannel: (channel: RdChannel) => void;
  onCloseChannel: (channelId: string) => void;
  onStartDM: (friend: RdUser) => void;
  onUpdateStatus: (status: StaticUserStatuses, customStatus?: CustomStatus | null) => void;
  onLogout: () => void;
}

export function ChannelSidebar({
  currentUser,
  friends,
  channels,
  activeView,
  activeChannelId,
  pendingRequestCount,
  messageRequestCount,
  onSelectNav,
  onSelectChannel,
  onCloseChannel,
  onStartDM,
  onUpdateStatus,
  onLogout,
}: ChannelSidebarProps) {
  const [dmPopoverOpen, setDmPopoverOpen] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>({ mute: true });
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);

  const statuses: Array<{ value: StaticUserStatuses }> = [
    { value: StaticUserStatuses.Online },
    { value: StaticUserStatuses.Idle },
    { value: StaticUserStatuses.DND },
    { value: StaticUserStatuses.Offline },
  ];

  const activeCustomStatus = currentUser ? getActiveCustomStatus(currentUser.customStatus) : null;

  return (
    <div className="flex h-full w-60 shrink-0 flex-col bg-[#2b2d31]">
      {/* FindChatButton header (exact h-12 shadow-md) */}
      <div className="flex h-12 shrink-0 items-center bg-[#2b2d31] px-2 shadow-md">
        <button
          type="button"
          onClick={() => sendSearchModalEvent('open')}
          className="flex w-full items-center justify-between rounded-sm bg-[#1e1f22] p-1.5 text-left text-xs text-[#8e95a2] hover:bg-[#1e1f22]/70 cursor-pointer"
        >
          <span>Find your friends &amp; chats</span>
          <span className="rounded-sm bg-[#40444c]/50 px-1 text-[11px]">Ctrl K</span>
        </button>
      </div>

      {/* Scrollable Navigation & Direct Messages */}
      <div className="hover-scrollbar flex-1 overflow-y-auto py-2 pl-2 pr-1">
        <RdList className="w-full">
          <RdListItem
            noVerticalPadding
            active={activeView === 'friends'}
            onClick={() => onSelectNav('friends')}
            className="my-0.5 justify-between py-2.5"
          >
            <span className="inline-flex items-center gap-3">
              <BsPersonFill fontSize={20} />
              Friends
            </span>
            <RdBadge count={pendingRequestCount} />
          </RdListItem>

          <RdListItem
            noVerticalPadding
            active={activeView === 'nitro'}
            onClick={() => onSelectNav('nitro')}
            className="my-0.5 justify-between py-2.5"
          >
            <span className="inline-flex items-center gap-3">
              <BsStars fontSize={20} />
              Nitro
            </span>
            <RdBadge count={0} />
          </RdListItem>

          <RdListItem
            noVerticalPadding
            active={activeView === 'requests'}
            onClick={() => onSelectNav('requests')}
            className="my-0.5 justify-between py-2.5"
          >
            <span className="inline-flex items-center gap-3">
              <BsInboxFill fontSize={20} />
              Message requests
            </span>
            <RdBadge count={messageRequestCount} />
          </RdListItem>
        </RdList>

        {/* Direct Messages Section */}
        <div className="pt-4">
          <RdTooltipProvider>
            <RdPopover open={dmPopoverOpen} onOpenChange={setDmPopoverOpen}>
              <div className="flex cursor-default items-center justify-between pl-3 pr-2.5 text-xs font-semibold text-[#8e95a2] hover:text-[#d8dbdf]">
                <span>DIRECT MESSAGES</span>
                <RdTooltip>
                  <RdTooltipTrigger asChild>
                    <RdPopoverTrigger asChild>
                      <button type="button" aria-label="Create DM" className="text-[#b6bac3] hover:text-white cursor-pointer">
                        <BsPlus fontSize={22} />
                      </button>
                    </RdPopoverTrigger>
                  </RdTooltipTrigger>
                  <RdTooltipContent className="font-normal text-[#d8dbdf]">
                    Create DM
                  </RdTooltipContent>
                </RdTooltip>
              </div>
              <DMChannelPopover
                friends={friends}
                onStartDM={onStartDM}
                setOpen={setDmPopoverOpen}
                align="start"
              />
            </RdPopover>
          </RdTooltipProvider>

          <RdList className="mt-1 space-y-0.5">
            {channels.map((channel) => (
              <RdListItem
                key={channel.id}
                noVerticalPadding
                active={activeView === 'channel' && activeChannelId === channel.id}
                onClick={() => onSelectChannel(channel)}
                className="gap-3 py-1.5 group-focus-within/list-item:pr-9 group-hover/list-item:pr-9"
                trailing={
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseChannel(channel.id);
                    }}
                    aria-label={`Close conversation with ${channel.name}`}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#b6bac3] hover:text-white opacity-0 focus-visible:opacity-100 group-hover/list-item:opacity-100 cursor-pointer"
                  >
                    <BsX fontSize={22} />
                  </button>
                }
              >
                <RdAvatar
                  src={channel.avatar}
                  alt={channel.name}
                  status={channel.status}
                  className="w-8 flex-none"
                />
                <div className="min-w-0 flex-1 truncate text-sm">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate">{channel.name}</span>
                    {Boolean(channel.unreadCount) && (
                      <RdBadge count={channel.unreadCount} />
                    )}
                  </div>
                  {(channel.activity || channel.lastMessageText) && (
                    <div className="h-4 truncate text-xs leading-4 text-[#8e95a2]">
                      {channel.activity ? (
                        <>
                          <span className="capitalize">{channel.activity.type}</span>{' '}
                          {channel.activity.name}{' '}
                          <BsFillChatLeftTextFill fontSize={10} className="ml-0.5 inline-block" />
                        </>
                      ) : (
                        channel.lastMessageText
                      )}
                    </div>
                  )}
                </div>
              </RdListItem>
            ))}
          </RdList>
        </div>
      </div>

      {/* VoiceStatusFooter — Exact Bottom Left User Panel */}
      {currentUser ? (
        <RdTooltipProvider>
          <RdPopover>
            <div className="flex shrink-0 items-center justify-between gap-1 bg-[#1e1f22] px-2 py-1.5">
              <RdPopoverTrigger asChild>
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-md py-1 pl-0.5 pr-2 text-left leading-tight hover:bg-white/10 cursor-pointer"
                >
                  <RdAvatar
                    src={currentUser.avatar}
                    status={currentUser.status}
                    alt={currentUser.name}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-white">
                      {currentUser.name}
                    </div>
                    <div className="truncate text-[11px] text-[#b6bac3]">
                      {activeCustomStatus ? activeCustomStatus.text : tStatus(currentUser.status)}
                    </div>
                  </div>
                </button>
              </RdPopoverTrigger>

              <div className="flex shrink-0 items-center">
                <VoiceStatusButton
                  muted={voiceStatus.mute || voiceStatus.deaf}
                  tooltipText={voiceStatus.mute || voiceStatus.deaf ? 'Unmute' : 'Mute'}
                  onClick={() =>
                    setVoiceStatus((prev) => ({
                      ...prev,
                      deaf: false,
                      mute: !prev.mute,
                    }))
                  }
                  icon={<BsMicFill fontSize={17} />}
                />
                <VoiceStatusButton
                  muted={voiceStatus.deaf}
                  tooltipText={voiceStatus.deaf ? 'Undeaf' : 'Deaf'}
                  onClick={() =>
                    setVoiceStatus((prev) => ({
                      ...prev,
                      deaf: !prev.deaf,
                    }))
                  }
                  icon={<BsHeadphones fontSize={19} />}
                />
                <Link
                  to="/settings"
                  aria-label="Settings"
                  title="Settings"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-[#b6bac3] hover:bg-[#4a4e5a] hover:text-[#d8dbdf]"
                >
                  <BsGearFill fontSize={17} />
                </Link>
              </div>
            </div>

            <RdPopoverContent
              side="top"
              align="start"
              sideOffset={10}
              className="!w-[300px] border-none bg-gradient-to-b from-[#1e1f22] to-[#1e1f22] p-0 overflow-hidden"
            >
              <div className="h-[60px] w-full rounded-t-md bg-[#5865f2]/80" />
              <div className="px-3 pb-3">
                <RdAvatar
                  size="lg"
                  className="relative -top-6 mb-[-14px] ring-[4px] ring-[#1e1f22]"
                  src={currentUser.avatar}
                  status={currentUser.status}
                  alt={currentUser.name}
                />
                <div className="mt-2 rounded-lg bg-[#0e0f10] p-3">
                  <p className="text-lg font-semibold text-white">{currentUser.name}</p>
                  {currentUser.username && (
                    <p className="text-xs text-[#b6bac3]">@{currentUser.username}</p>
                  )}
                  {activeCustomStatus && (
                    <p className="mt-1.5 break-words text-xs text-[#d8dbdf]">
                      {activeCustomStatus.text}
                    </p>
                  )}
                  <RdDivider className="my-2.5 h-[1px]" />
                  <p className="text-[11px] font-semibold text-[#b6bac3]">ZONASTREAM MEMBER</p>
                  <p className="py-1 text-xs text-[#d8dbdf]">
                    {currentUser.role === 'founder'
                      ? 'Founder'
                      : currentUser.isPremium
                      ? 'VIP Member'
                      : `Lv. ${currentUser.level || 1} Member`}
                  </p>
                  <RdDivider className="my-2 h-[1px]" />

                  {/* Status selector */}
                  <RdPopover open={statusMenuOpen} onOpenChange={setStatusMenuOpen}>
                    <RdPopoverTrigger asChild>
                      <RdListItem className="group flex items-center justify-between !rounded !py-1.5 text-sm text-[#d8dbdf] active:!bg-[#5865f2]">
                        <div className="flex items-center">
                          <RdStatusBadge
                            className="relative !border-[#0e0f10]"
                            customBackgroundColor="!bg-[#0e0f10]"
                            status={currentUser.status}
                          />
                          <span className="ml-2">{tStatus(currentUser.status)}</span>
                        </div>
                        <AiOutlineRight size={10} />
                      </RdListItem>
                    </RdPopoverTrigger>
                    <RdPopoverContent
                      side="right"
                      align="start"
                      sideOffset={10}
                      className="w-[220px] border-none bg-[#0e0f10] p-1.5"
                    >
                      {statuses.map((st) => (
                        <React.Fragment key={st.value}>
                          <RdListItem
                            onClick={() => {
                              setStatusMenuOpen(false);
                              onUpdateStatus(st.value);
                            }}
                            className="group my-0.5 flex-col !items-start !rounded py-1.5 text-xs text-[#b6bac3] hover:!bg-[#5865f2] hover:!text-white"
                          >
                            <div className="flex items-center">
                              <RdStatusBadge
                                customBackgroundColor="bg-[#0e0f10] group-hover:!bg-[#5865f2]"
                                className="relative h-[10px] w-[10px] !border-none"
                                status={st.value}
                              />
                              <span className="ml-2 font-medium">{tStatus(st.value)}</span>
                            </div>
                            {st.value === StaticUserStatuses.Offline && (
                              <p className="ml-5 mt-0.5 text-[11px] opacity-80">
                                Appear invisible while using all features.
                              </p>
                            )}
                            {st.value === StaticUserStatuses.DND && (
                              <p className="ml-5 mt-0.5 text-[11px] opacity-80">
                                Mute desktop notifications.
                              </p>
                            )}
                          </RdListItem>
                          {st.value === StaticUserStatuses.Online && (
                            <RdDivider className="my-1 h-[1px] w-full" />
                          )}
                        </React.Fragment>
                      ))}
                    </RdPopoverContent>
                  </RdPopover>

                  <CustomStatusDialog
                    currentUser={currentUser}
                    statuses={statuses}
                    onSubmit={onUpdateStatus}
                  />

                  <RdDivider className="my-1 h-[1px] w-full" />

                  <RdDialog>
                    <RdDialogTrigger asChild>
                      <RdListItem className="mt-1 flex items-center justify-between !rounded !py-1.5 text-sm text-[#d8dbdf] active:!bg-[#5865f2]">
                        <div className="flex items-center">
                          <HiSwitchVertical />
                          <span className="ml-2">Switch account</span>
                        </div>
                        <AiOutlineRight size={10} />
                      </RdListItem>
                    </RdDialogTrigger>
                    <RdDialogContent className="!gap-3">
                      <RdDialogHeader className="w-full sm:!text-center">
                        <RdDialogTitle className="text-xl font-bold text-white">
                          Account management
                        </RdDialogTitle>
                        <RdDialogDescription>
                          Manage your active ZonaStream session.
                        </RdDialogDescription>
                      </RdDialogHeader>
                      <div className="flex items-center justify-between rounded bg-[#313338] py-2.5 pl-3 pr-2">
                        <div className="flex items-center gap-2.5">
                          <RdAvatar size="lg" className="!h-10 !w-10" src={currentUser.avatar} alt={currentUser.name} />
                          <div>
                            <p className="text-sm font-semibold text-white">
                              {currentUser.username || currentUser.name}
                            </p>
                            <p className="text-xs text-green-500">Active account</p>
                          </div>
                        </div>
                        <RdPopover>
                          <RdPopoverTrigger aria-label="Account options" className="p-2 text-[#b6bac3] hover:text-white cursor-pointer">
                            <BsThreeDots className="text-xl" />
                          </RdPopoverTrigger>
                          <RdPopoverContent className="!w-28 border-none bg-[#1e1f22] !p-1.5">
                            <RdListItem
                              onClick={onLogout}
                              className="!rounded text-sm font-medium text-red-500 hover:!bg-red-500 hover:!text-white"
                            >
                              Logout
                            </RdListItem>
                          </RdPopoverContent>
                        </RdPopover>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="inline-flex items-center gap-1.5 text-xs text-green-400">
                          <BsFillCheckCircleFill /> Connected to ZonaStream
                        </span>
                        <Link to="/profile" className="text-xs font-semibold text-[#5865f2] hover:underline">
                          Open Profile
                        </Link>
                      </div>
                    </RdDialogContent>
                  </RdDialog>
                </div>
              </div>
            </RdPopoverContent>
          </RdPopover>
        </RdTooltipProvider>
      ) : (
        <div className="flex h-[52px] shrink-0 items-center justify-between bg-[#1e1f22] px-3">
          <span className="text-xs text-[#8e95a2]">Not signed in</span>
          <Link to="/login" className="rounded bg-[#5865f2] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#4751be]">
            Login
          </Link>
        </div>
      )}
    </div>
  );
}
