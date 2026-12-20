import React from 'react';
import { BsDiscord, BsHash, BsHouseDoorFill } from 'react-icons/bs';
import { Link } from 'react-router-dom';
import { clsx, type RdServer } from './types';
import {
  RdBorderedBadge,
  RdDivider,
  RdTooltip,
  RdTooltipContent,
  RdTooltipProvider,
  RdTooltipTrigger,
} from './ui';

function SideTip({ isActive }: { isActive?: boolean }) {
  return (
    <div
      className={clsx(
        'absolute -left-4 w-[9px] rounded-lg bg-white transition-all group-hover:scale-100',
        isActive ? 'bottom-1 top-1' : 'top-1/2 -mt-3 h-6 scale-0'
      )}
    />
  );
}

function SideMenuItem({
  isActive,
  tooltipContent,
  notificationCount,
  image,
  children,
  className,
  onClick,
  ariaLabel,
}: {
  isActive?: boolean;
  tooltipContent?: React.ReactNode;
  notificationCount?: number;
  image?: { url: string; alt: string };
  children?: React.ReactNode;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const [imgErr, setImgErr] = React.useState(false);
  const roundClasses = isActive
    ? 'rounded-[15px]'
    : 'rounded-[100%] hover:rounded-[15px]';

  return (
    <RdTooltip>
      <RdTooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          aria-label={ariaLabel}
          className={clsx(
            'group relative block h-12 w-12 bg-[#313338] bg-cover transition-all hover:shadow-xl cursor-pointer',
            'focus-visible:ring-2 focus-visible:ring-[#5865f2] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1e1f22] active:translate-y-[1px]',
            roundClasses,
            className
          )}
        >
          <SideTip isActive={isActive} />
          <RdBorderedBadge className="pointer-events-none z-10" count={notificationCount} />
          {image?.url && !imgErr ? (
            <img
              src={image.url}
              alt={image.alt}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgErr(true)}
              className={clsx('absolute inset-0 h-full w-full object-cover transition-all', roundClasses)}
            />
          ) : null}
          {children}
        </button>
      </RdTooltipTrigger>
      <RdTooltipContent side="right" sideOffset={15} className="text-sm">
        {tooltipContent}
      </RdTooltipContent>
    </RdTooltip>
  );
}

export function SideMenuSkeleton() {
  return (
    <div className="hidden-scrollbar relative flex h-full w-[70px] shrink-0 flex-col gap-3 overflow-y-auto bg-gradient-to-b from-[#1e1f22] to-[#1e1f22] pt-3">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[15px] bg-[#5865f2] text-white">
        <BsDiscord fontSize={26} />
      </div>
      <RdDivider className="w-8" />
      <div className="animate-pulse flex flex-col gap-2">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="mx-auto h-12 w-12 rounded-full bg-[#313338]" />
        ))}
      </div>
    </div>
  );
}

interface SideMenuProps {
  activeServerId: string; // 'default' for DM/Friends home, else server id
  dmUnreadTotal: number;
  servers: RdServer[];
  onSelectDMHome: () => void;
  onSelectServer: (server: RdServer) => void;
}

export function SideMenu({
  activeServerId,
  dmUnreadTotal,
  servers,
  onSelectDMHome,
  onSelectServer,
}: SideMenuProps) {
  return (
    <div className="hidden-scrollbar relative flex h-full w-[70px] shrink-0 flex-col overflow-y-auto bg-gradient-to-b from-[#1e1f22] to-[#1e1f22] pt-3 pb-4">
      <div className="pointer-events-none fixed bottom-0 left-0 z-10 h-24 w-[70px] bg-gradient-to-b from-transparent to-black/20" />
      <RdTooltipProvider>
        {/* Direct messages home button (exact Rediscord top icon) */}
        <SideMenuItem
          onClick={onSelectDMHome}
          ariaLabel="Direct messages"
          tooltipContent={<div className="font-semibold">Direct messages</div>}
          notificationCount={dmUnreadTotal}
          className={clsx(
            'mx-auto mb-2 flex items-center justify-center',
            activeServerId === 'default'
              ? '!bg-[#5865f2] text-white'
              : 'bg-[#313338] text-[#b6bac3] hover:bg-[#5865f2] hover:text-white'
          )}
          isActive={activeServerId === 'default'}
        >
          <BsDiscord fontSize={26} />
        </SideMenuItem>

        <RdDivider className="w-8" />

        {/* Server / Community Channels List */}
        <div className="mt-2 flex flex-col">
          {servers.map((server) => {
            const isActive = activeServerId === server.id;
            const initials = server.name
              .split(/\s+/)
              .slice(0, 2)
              .map((p) => p[0]?.toUpperCase() || '')
              .join('');
            return (
              <SideMenuItem
                key={server.id}
                isActive={isActive}
                onClick={() => onSelectServer(server)}
                ariaLabel={server.name}
                notificationCount={server.messages}
                tooltipContent={<div className="font-semibold">{server.name}</div>}
                className={clsx(
                  'mx-auto my-2 flex items-center justify-center text-sm font-bold',
                  isActive
                    ? '!bg-[#5865f2] text-white'
                    : 'bg-[#313338] text-[#d8dbdf] hover:bg-[#5865f2] hover:text-white'
                )}
                image={server.photo ? { url: server.photo, alt: server.name } : undefined}
              >
                {!server.photo && (
                  server.kind === 'global' ? (
                    <BsHash fontSize={26} />
                  ) : (
                    <span>{initials || 'G'}</span>
                  )
                )}
              </SideMenuItem>
            );
          })}
        </div>

        <RdDivider className="mt-2 w-8" />

        {/* Clean shortcut back to ZonaStream streaming home */}
        <RdTooltip>
          <RdTooltipTrigger asChild>
            <Link
              to="/"
              aria-label="Kembali ke ZonaStream"
              className="group relative mx-auto my-2 flex h-12 w-12 items-center justify-center rounded-[100%] bg-[#313338] text-[#23a55a] transition-all hover:rounded-[15px] hover:bg-[#23a55a] hover:text-white"
            >
              <SideTip isActive={false} />
              <BsHouseDoorFill fontSize={20} />
            </Link>
          </RdTooltipTrigger>
          <RdTooltipContent side="right" sideOffset={15} className="text-sm">
            <div className="font-semibold">ZonaStream Home</div>
          </RdTooltipContent>
        </RdTooltip>
      </RdTooltipProvider>
    </div>
  );
}
