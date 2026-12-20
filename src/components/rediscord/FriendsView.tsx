import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BsChatLeftFill,
  BsChatRightFill,
  BsCheck2,
  BsHouseDoorFill,
  BsInboxFill,
  BsList,
  BsPersonFill,
  BsSearch,
  BsThreeDotsVertical,
  BsX,
  BsXLg,
} from 'react-icons/bs';
import {
  calculateHoursBetweenDates,
  clsx,
  FriendsTabEnum,
  friendsTabsProps,
  normalizedCompare,
  StaticUserStatuses,
  tStatus,
  type RdUser,
} from './types';
import { DMChannelPopover } from './ChannelSidebar';
import {
  RdAvatar,
  RdAvatarSkeleton,
  RdBadge,
  RdButton,
  RdDivider,
  RdEmptyBox,
  RdInput,
  RdInputField,
  RdInputSkeleton,
  RdList,
  RdListItem,
  RdPopover,
  RdPopoverContent,
  RdPopoverTrigger,
  RdRoundedButton,
  RdTabGroup,
  RdTabGroupButton,
  RdTextSkeleton,
  RdTooltip,
  RdTooltipContent,
  RdTooltipProvider,
  RdTooltipTrigger,
} from './ui';

export function FriendListSkeleton() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="animate-pulse px-2 pb-3.5">
        <RdInputSkeleton />
        <div className="mt-6">
          <RdTextSkeleton fontSize="xs" length={8} />
        </div>
      </div>
      <div className="flex-1 animate-pulse overflow-y-hidden pb-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="justify-between rounded-md border-t border-[#40444c] py-2.5 pl-3 pr-2"
          >
            <div className="flex items-center gap-3">
              <RdAvatarSkeleton />
              <div className="flex-1 leading-4">
                <div className="flex items-center gap-1.5 text-sm">
                  <RdTextSkeleton fontSize="sm" length={i % 2 ? 14 : 20} />
                </div>
                <RdTextSkeleton fontSize="xs" length={i % 2 ? 12 : 18} className="mt-0.5 block" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ActiveNowPanelSkeleton() {
  return (
    <div className="flex-1 border-l border-[#40444c] p-4">
      <h2 className="mb-4">
        <RdTextSkeleton length={10} fontSize="lg" />
      </h2>
      <div className="h-[70px] animate-pulse rounded-md bg-[#383a42]" />
    </div>
  );
}

function AddFriendForm({
  onSendFriendRequest,
}: {
  onSendFriendRequest: (identifier: string) => Promise<{ ok: boolean; message: string }>;
}) {
  const [username, setUsername] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const inputId = React.useId();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const val = username.trim();
    if (!val || submitting) return;
    setSubmitting(true);
    setResult(null);
    const res = await onSendFriendRequest(val);
    setResult(res);
    if (res.ok) setUsername('');
    setSubmitting(false);
  };

  return (
    <div className="px-2">
      <h2 className="text-base font-semibold uppercase text-[#edeef1]">Add Friend</h2>
      <label htmlFor={inputId} className="mt-1 block text-sm text-[#8e95a2]">
        You can add friends with their ZonaStream username or UID.
      </label>
      <form className="mt-4" onSubmit={handleSubmit}>
        <RdInputField
          endIcon={
            <RdButton
              type="submit"
              disabled={!username.trim() || submitting}
              className="!my-0 !py-1.5 text-sm"
            >
              {submitting ? 'Sending...' : 'Send Friend Request'}
            </RdButton>
          }
        >
          <RdInput
            id={inputId}
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              setResult(null);
            }}
            placeholder="Enter a username or UID"
            autoComplete="off"
            className="py-3 pr-48 sm:pr-52"
          />
        </RdInputField>
        <p
          aria-live="polite"
          className={clsx(
            'mt-2 min-h-5 text-sm',
            result?.ok ? 'text-green-400' : 'text-red-400'
          )}
        >
          {result?.message}
        </p>
      </form>
    </div>
  );
}

interface FriendsViewProps {
  loading: boolean;
  friends: RdUser[];
  incomingRequests: RdUser[];
  blockedFriends: RdUser[];
  activeTab: FriendsTabEnum;
  onChangeTab: (tab: FriendsTabEnum) => void;
  onStartDM: (friend: RdUser) => void;
  onAcceptRequest: (id: string) => void;
  onDeclineRequest: (id: string) => void;
  onRemoveFriend: (id: string) => void;
  onToggleBlock: (user: RdUser) => void;
  onSendFriendRequest: (identifier: string) => Promise<{ ok: boolean; message: string }>;
  onOpenRequests: () => void;
  onToggleMobileMenu: () => void;
}

export function FriendsView({
  loading,
  friends,
  incomingRequests,
  blockedFriends,
  activeTab,
  onChangeTab,
  onStartDM,
  onAcceptRequest,
  onDeclineRequest,
  onRemoveFriend,
  onToggleBlock,
  onSendFriendRequest,
  onOpenRequests,
  onToggleMobileMenu,
}: FriendsViewProps) {
  const [search, setSearch] = useState('');
  const [dmPopoverOpen, setDmPopoverOpen] = useState(false);

  const tabMeta = friendsTabsProps[activeTab];

  const sourceList =
    activeTab === FriendsTabEnum.Pending
      ? incomingRequests
      : activeTab === FriendsTabEnum.Blocked
      ? blockedFriends
      : friends;

  const filteredList = sourceList.filter((u) => {
    const matchName =
      !search ||
      normalizedCompare(u.name, search) ||
      normalizedCompare(u.username || '', search);
    const matchStatus =
      activeTab === FriendsTabEnum.Pending || activeTab === FriendsTabEnum.Blocked
        ? true
        : tabMeta.status
        ? tabMeta.status.includes(u.status)
        : true;
    return matchName && matchStatus;
  });

  const activeNowFriends = friends.filter(
    (f) => f.status !== StaticUserStatuses.Offline
  );

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-[#313338]">
      {/* Exact Rediscord PageHeader */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-2 bg-[#313338] px-3 sm:px-4 shadow-md">
        <div className="flex min-w-0 items-center gap-2 sm:gap-4 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Open menu"
            className="md:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#b6bac3] hover:bg-[#40444c] hover:text-white cursor-pointer"
          >
            <BsList fontSize={22} />
          </button>

          <div className="flex flex-none items-center gap-2 text-sm font-semibold text-white">
            <BsPersonFill className="text-[#6b7280]" fontSize={22} />
            <span className="hidden sm:inline">Friends</span>
          </div>

          <RdDivider vertical className="hidden sm:block" />

          <RdTabGroup>
            {Object.values(friendsTabsProps).map((item) => (
              <RdTabGroupButton
                key={item.key}
                active={activeTab === item.key}
                onClick={() => {
                  onChangeTab(item.key);
                  setSearch('');
                }}
                className={clsx(
                  item.key === FriendsTabEnum.AddFriend &&
                    '!rounded-lg !bg-green-700 px-2.5 py-0.5 text-sm font-semibold !text-[#edeef1] hover:!bg-green-800'
                )}
              >
                {item.name || item.title}
                {item.key === FriendsTabEnum.Pending && (
                  <RdBadge className="ml-1" count={incomingRequests.length} />
                )}
              </RdTabGroupButton>
            ))}
          </RdTabGroup>
        </div>

        {/* Right header icons */}
        <div className="hidden sm:flex shrink-0 items-center gap-5">
          <RdTooltipProvider>
            <RdPopover open={dmPopoverOpen} onOpenChange={setDmPopoverOpen}>
              <RdTooltip>
                <RdTooltipTrigger asChild>
                  <RdPopoverTrigger asChild>
                    <button
                      type="button"
                      aria-label="Create private message"
                      className="text-[#b6bac3] hover:text-[#d8dbdf] cursor-pointer"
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

            <RdDivider vertical />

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
                  aria-label="Back to ZonaStream"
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

      {/* Main Content Split: FriendList + Active Now Panel */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row overflow-hidden">
        {/* Friend List Column */}
        <div className="flex min-h-0 flex-1 flex-col px-4 sm:px-6 pt-4 overflow-hidden">
          {loading ? (
            <FriendListSkeleton />
          ) : activeTab === FriendsTabEnum.AddFriend ? (
            <AddFriendForm onSendFriendRequest={onSendFriendRequest} />
          ) : (
            <RdTooltipProvider>
              {sourceList.length > 0 && (
                <div className="px-2 pb-5">
                  <RdInputField
                    endIcon={
                      <>
                        <BsSearch
                          className={clsx(
                            'absolute right-0 transition-all pointer-events-none',
                            search ? '-rotate-90 opacity-0' : 'rotate-0 opacity-100'
                          )}
                        />
                        <button
                          type="button"
                          aria-label="Clear search"
                          className={clsx(
                            'absolute right-0 transition-all cursor-pointer',
                            search ? 'rotate-0 opacity-100' : 'rotate-90 opacity-0 pointer-events-none'
                          )}
                          onClick={() => setSearch('')}
                        >
                          <BsXLg />
                        </button>
                      </>
                    }
                  >
                    <RdInput
                      placeholder="Search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </RdInputField>
                  <div className="mt-6 text-xs font-semibold uppercase text-[#8e95a2]">
                    {tabMeta.title} — {filteredList.length}
                  </div>
                </div>
              )}

              <div className="hover-scrollbar flex-1 overflow-y-auto pb-4">
                {filteredList.length > 0 ? (
                  <RdList>
                    {filteredList.map((friend) => (
                      <li
                        key={friend.id}
                        className="group relative flex w-full list-none items-center justify-between rounded-md border-t border-[#40444c] py-2.5 pl-3 pr-3 text-left text-[15px] text-[#8e95a2] hover:bg-[#40444c]/50 hover:text-[#edeef1]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <RdAvatar
                            src={friend.avatar}
                            alt={friend.name}
                            className="flex-none"
                            status={
                              activeTab === FriendsTabEnum.Pending
                                ? undefined
                                : friend.status
                            }
                          />
                          <div className="min-w-0 flex-1 leading-4">
                            <div className="flex items-center gap-1.5 text-sm text-[#d8dbdf]">
                              {activeTab === FriendsTabEnum.Pending ? (
                                <span className="truncate font-semibold">{friend.name}</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onStartDM(friend)}
                                  className="truncate font-semibold text-left hover:underline cursor-pointer"
                                >
                                  {friend.name}
                                </button>
                              )}
                              {friend.username && (
                                <span className="hidden text-xs text-[#8e95a2] group-hover:inline truncate">
                                  {friend.username}
                                </span>
                              )}
                            </div>
                            <div className="text-[13px] text-[#b6bac3]">
                              {activeTab === FriendsTabEnum.Pending
                                ? 'Incoming Friend Request'
                                : activeTab === FriendsTabEnum.Blocked
                                ? 'Blocked'
                                : friend.activity
                                ? `${friend.activity.type} ${friend.activity.name}`
                                : tStatus(friend.status)}
                            </div>
                          </div>
                        </div>

                        <div className="relative z-10 flex shrink-0 items-center gap-2.5">
                          {activeTab === FriendsTabEnum.Pending ? (
                            <>
                              <RdRoundedButton
                                className="!p-1.5 hover:!text-green-400"
                                onClick={() => onAcceptRequest(friend.id)}
                                aria-label={`Accept ${friend.name}`}
                                tooltipContent="Accept"
                              >
                                <BsCheck2 size={22} />
                              </RdRoundedButton>
                              <RdRoundedButton
                                className="!p-1.5 hover:!text-red-400"
                                onClick={() => onDeclineRequest(friend.id)}
                                aria-label={`Decline ${friend.name}`}
                                tooltipContent="Decline"
                              >
                                <BsX size={22} />
                              </RdRoundedButton>
                            </>
                          ) : activeTab === FriendsTabEnum.Blocked ? (
                            <button
                              type="button"
                              onClick={() => onToggleBlock(friend)}
                              className="rounded bg-[#40444c] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#5b616e] cursor-pointer"
                            >
                              Unblock
                            </button>
                          ) : (
                            <>
                              <RdRoundedButton
                                onClick={() => onStartDM(friend)}
                                aria-label={`Message ${friend.name}`}
                                tooltipContent="Message"
                              >
                                <BsChatLeftFill size={14} />
                              </RdRoundedButton>
                              <RdPopover>
                                <RdPopoverTrigger asChild>
                                  <button
                                    type="button"
                                    aria-label={`More options for ${friend.name}`}
                                    className="rounded-full bg-[#2b2d31] p-2.5 text-[#8e95a2] hover:bg-[#1e1f22] hover:text-[#edeef1] transition-colors cursor-pointer"
                                  >
                                    <BsThreeDotsVertical size={14} />
                                  </button>
                                </RdPopoverTrigger>
                                <RdPopoverContent
                                  align="end"
                                  className="w-44 border border-[#1e1f22] bg-[#111214] !p-1.5"
                                >
                                  <RdList>
                                    <RdListItem
                                      onClick={() => onStartDM(friend)}
                                      className="!rounded !py-1.5 text-xs text-[#d8dbdf] hover:!bg-[#5865f2] hover:!text-white"
                                    >
                                      Send Message
                                    </RdListItem>
                                    <li className="list-none">
                                      <Link
                                        to={`/u/${friend.id}`}
                                        className="flex w-full items-center rounded px-3 py-1.5 text-xs text-[#d8dbdf] hover:bg-[#5865f2] hover:text-white"
                                      >
                                        View Profile
                                      </Link>
                                    </li>
                                    <RdDivider className="my-1 h-[1px] w-full" />
                                    <RdListItem
                                      onClick={() => onRemoveFriend(friend.id)}
                                      className="!rounded !py-1.5 text-xs text-red-400 hover:!bg-red-500 hover:!text-white"
                                    >
                                      Remove Friend
                                    </RdListItem>
                                    <RdListItem
                                      onClick={() => onToggleBlock(friend)}
                                      className="!rounded !py-1.5 text-xs text-red-400 hover:!bg-red-500 hover:!text-white"
                                    >
                                      Block
                                    </RdListItem>
                                  </RdList>
                                </RdPopoverContent>
                              </RdPopover>
                            </>
                          )}
                        </div>
                      </li>
                    ))}
                  </RdList>
                ) : (
                  <RdEmptyBox
                    variant={tabMeta.empty.variant}
                    text={
                      search
                        ? 'Whooaps! No one found with this name'
                        : tabMeta.empty.text
                    }
                  />
                )}
              </div>
            </RdTooltipProvider>
          )}
        </div>

        {/* Right Panel: Exact Rediscord Active Now Panel */}
        <aside className="hidden lg:flex w-[360px] shrink-0">
          {loading ? (
            <ActiveNowPanelSkeleton />
          ) : (
            <div className="flex-1 border-l border-[#40444c] p-4 overflow-y-auto hover-scrollbar">
              <h2 className="mb-4 text-lg font-extrabold text-white">Active Now</h2>
              {activeNowFriends.length > 0 ? (
                <RdList className="space-y-2">
                  {activeNowFriends.map((friend) => (
                    <RdTooltipProvider key={friend.id}>
                      <RdTooltip>
                        <RdTooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={() => onStartDM(friend)}
                            className="flex w-full items-center gap-3 rounded-lg border border-[#40444c] bg-[#2b2d31] p-4 text-left hover:bg-[#383a42] transition-colors cursor-pointer"
                          >
                            <RdAvatar
                              src={friend.avatar}
                              alt={friend.name}
                              status={friend.status}
                              className="w-8 flex-none"
                            />
                            <div className="min-w-0 flex-1 truncate text-sm">
                              <span className="font-semibold text-[#edeef1]">{friend.name}</span>
                              <div className="h-4 truncate text-xs leading-4 text-[#b6bac3]">
                                {friend.activity
                                  ? `${friend.activity.name} - ${Math.max(
                                      0,
                                      calculateHoursBetweenDates(
                                        friend.activity.since,
                                        new Date()
                                      )
                                    )} hours`
                                  : `Active on ZonaStream · Lv. ${friend.level || 1}`}
                              </div>
                            </div>
                          </button>
                        </RdTooltipTrigger>
                        <RdTooltipContent side="left" sideOffset={12} className="w-[200px] p-2 text-xs">
                          <div className="flex w-full flex-col gap-1">
                            <button
                              type="button"
                              onClick={() => onStartDM(friend)}
                              className="flex h-8 w-full cursor-pointer items-center rounded px-2 text-left text-white hover:bg-[#5865f2]"
                            >
                              Message
                            </button>
                            <RdDivider className="my-1 w-full" />
                            <div className="flex w-full items-center gap-2 rounded px-2 py-1">
                              <RdAvatar
                                src={friend.avatar}
                                alt={friend.name}
                                status={friend.status}
                                className="!h-6 !w-6 flex-none"
                              />
                              <p className="truncate font-semibold">{friend.name}</p>
                            </div>
                          </div>
                        </RdTooltipContent>
                      </RdTooltip>
                    </RdTooltipProvider>
                  ))}
                </RdList>
              ) : (
                <div className="w-full rounded-lg border border-[#40444c]/60 bg-[#2b2d31]/50 p-5 text-center">
                  <div className="mb-2 font-bold text-white">It&apos;s quiet for now...</div>
                  <span className="text-sm text-[#8e95a2]">
                    When friends start some activity — like watching anime or chatting on ZonaStream — we will show it here.
                  </span>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
