import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import * as SelectPrimitive from '@radix-ui/react-select';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { BsCheck2, BsDiscord, BsX } from 'react-icons/bs';
import { BiChevronDown } from 'react-icons/bi';
import { MdPhoneAndroid } from 'react-icons/md';
import { clsx, StaticUserStatuses, type UserStatuses } from './types';

/* ============================================================================
 * TOOLTIP — Exact Rediscord styling
 * ========================================================================== */
export const RdTooltipProvider = TooltipPrimitive.Provider;

export const RdTooltip = ({
  delayDuration = 0,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) => (
  <TooltipPrimitive.Root delayDuration={delayDuration} {...props} />
);

export const RdTooltipTrigger = TooltipPrimitive.Trigger;

export const RdTooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, children, sideOffset = 4, ...props }, ref) => (
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      className={clsx(
        'z-[120] rounded-md bg-[#0e0f10] px-2.5 py-1.5 text-[#edeef1] shadow-lg',
        className
      )}
      {...props}
    >
      {children}
      <TooltipPrimitive.Arrow width={11} height={5} className="fill-[#0e0f10]" />
    </TooltipPrimitive.Content>
  </TooltipPrimitive.Portal>
));
RdTooltipContent.displayName = 'RdTooltipContent';

/* ============================================================================
 * DIALOG — Exact Rediscord styling
 * ========================================================================== */
export const RdDialog = DialogPrimitive.Root;
export const RdDialogTrigger = DialogPrimitive.Trigger;

export const RdDialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={clsx('fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm', className)}
    {...props}
  />
));
RdDialogOverlay.displayName = 'RdDialogOverlay';

export const RdDialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & { showClose?: boolean }
>(({ className, children, showClose, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <RdDialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={clsx(
        'fixed left-[50%] top-[50%] z-[101] grid w-[calc(100%-24px)] max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4',
        'bg-[#2b2d31] text-[#edeef1] p-6 shadow-2xl sm:rounded-lg',
        className
      )}
      {...props}
    >
      {children}
      {showClose && (
        <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 cursor-pointer">
          <BsX className="h-5 w-5" />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      )}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
));
RdDialogContent.displayName = 'RdDialogContent';

export const RdDialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={clsx('flex flex-col space-y-1.5 text-center sm:text-left', className)} {...props} />
);

export const RdDialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={clsx('text-lg font-semibold leading-none tracking-tight', className)}
    {...props}
  />
));
RdDialogTitle.displayName = 'RdDialogTitle';

export const RdDialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={clsx('text-sm text-[#8e95a2]', className)}
    {...props}
  />
));
RdDialogDescription.displayName = 'RdDialogDescription';

/* ============================================================================
 * POPOVER — Exact Rediscord styling
 * ========================================================================== */
export const RdPopover = PopoverPrimitive.Root;
export const RdPopoverTrigger = PopoverPrimitive.Trigger;

export const RdPopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = 'center', sideOffset = 4, ...props }, ref) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      className={clsx(
        'z-[105] w-72 rounded-md border border-[#242628] bg-[#2b2d31] p-4 text-[#edeef1] shadow-xl outline-none',
        className
      )}
      {...props}
    />
  </PopoverPrimitive.Portal>
));
RdPopoverContent.displayName = 'RdPopoverContent';

/* ============================================================================
 * SELECT — Exact Rediscord styling
 * ========================================================================== */
export const RdSelect = SelectPrimitive.Root;
export const RdSelectValue = SelectPrimitive.Value;

export const RdSelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={clsx(
      'flex h-10 w-full items-center justify-between rounded-md bg-[#1e1f22] px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-[#5865f2] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer',
      className
    )}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon asChild>
      <BiChevronDown className="h-4 w-4 opacity-50" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
));
RdSelectTrigger.displayName = 'RdSelectTrigger';

export const RdSelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = 'popper', ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      className={clsx(
        'relative z-[115] min-w-[8rem] overflow-hidden rounded-md border border-[#40444c] bg-[#2b2d31] shadow-md',
        position === 'popper' && 'data-[side=bottom]:translate-y-1',
        className
      )}
      position={position}
      {...props}
    >
      <SelectPrimitive.Viewport
        className={clsx(
          'p-1',
          position === 'popper' &&
            'h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]'
        )}
      >
        {children}
      </SelectPrimitive.Viewport>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
));
RdSelectContent.displayName = 'RdSelectContent';

export const RdSelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={clsx(
      'relative flex w-full cursor-pointer select-none items-center rounded-sm bg-[#2b2d31] py-1.5 pl-4 pr-8 text-sm text-[#b6bac3] outline-none hover:bg-[#313338] hover:text-white',
      className
    )}
    {...props}
  >
    <span className="absolute right-3 flex h-3.5 w-3.5 items-center justify-center text-white">
      <SelectPrimitive.ItemIndicator>
        <BsCheck2 className="h-4 w-4 rounded-full bg-[#5865f2]" />
      </SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
));
RdSelectItem.displayName = 'RdSelectItem';

/* ============================================================================
 * DIVIDER, BADGE, BORDERED BADGE, STATUS BADGE
 * ========================================================================== */
export function RdDivider({
  vertical,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { vertical?: boolean }) {
  return (
    <div
      className={clsx(
        'bg-white/10 shrink-0',
        vertical ? 'h-4 w-0.5' : 'mx-auto h-0.5',
        className
      )}
      {...props}
    />
  );
}

export function RdBadge({
  count,
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { count?: number }) {
  return (
    <span
      className={clsx(
        'rounded-full bg-red-500 px-1.5 py-[1px] text-[11px] font-bold text-white transition-all leading-tight',
        count ? 'inline-flex items-center justify-center scale-100 opacity-100' : 'hidden scale-0 opacity-0',
        className
      )}
      {...props}
    >
      {count ? (count > 99 ? '99+' : count) : null}
    </span>
  );
}

export function RdBorderedBadge({
  count,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { count?: number }) {
  return (
    <div
      className={clsx(
        'absolute -bottom-1 -right-1 transition-all',
        'min-w-[25px] text-center',
        'rounded-full px-[4px] py-[0px] text-[11px] font-bold leading-[16px]',
        'border-4 border-[#1e1f22] bg-red-500 text-white',
        count ? 'scale-100 opacity-100' : 'scale-0 opacity-0',
        className
      )}
      {...props}
    >
      {count ? (count > 99 ? '99+' : count) : null}
    </div>
  );
}

export function RdStatusBadge({
  status,
  className,
  customBackgroundColor = 'bg-[#2b2d31]',
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  status: UserStatuses | 'skeleton';
  customBackgroundColor?: string;
}) {
  return (
    <div
      className={clsx(
        'flex items-center justify-center rounded-full border-[3px]',
        status === StaticUserStatuses.Online && 'bg-green-600',
        status === StaticUserStatuses.Offline && 'bg-[#6b7280]',
        status === StaticUserStatuses.DND && 'bg-red-600',
        status === StaticUserStatuses.Idle && 'bg-yellow-600',
        status === 'skeleton' ? 'border-[#383a42] bg-[#383a42]' : 'border-[#2b2d31]',
        status !== StaticUserStatuses.Mobile && 'h-[15px] w-[15px]',
        status === StaticUserStatuses.Mobile &&
          'h-[18px] w-3.5 rounded-sm bg-[#2b2d31] text-green-600',
        className
      )}
      {...props}
    >
      {status === StaticUserStatuses.Offline && (
        <div className="h-1.5 w-1.5 rounded-full bg-[#2b2d31]" />
      )}
      {status === StaticUserStatuses.DND && (
        <div className="h-0.5 w-1.5 rounded-sm bg-[#2b2d31]" />
      )}
      {status === StaticUserStatuses.Idle && (
        <div className={clsx('absolute -left-0.5 -top-0.5 h-2 w-2 rounded-full', customBackgroundColor)} />
      )}
      {status === StaticUserStatuses.Mobile && (
        <MdPhoneAndroid fontSize={15} className="flex-none" />
      )}
    </div>
  );
}

/* ============================================================================
 * AVATAR & SKELETONS
 * ========================================================================== */
export function RdAvatar({
  status,
  size = 'md',
  src,
  alt,
  className,
}: {
  status?: StaticUserStatuses;
  size?: 'sm' | 'md' | 'lg';
  src?: string | null;
  alt: string;
  className?: string;
}) {
  const [imgErr, setImgErr] = React.useState(false);
  React.useEffect(() => {
    setImgErr(false);
  }, [src]);

  const showImg = Boolean(src && !imgErr);
  return (
    <div
      className={clsx(
        'relative flex items-center justify-center rounded-full text-white shrink-0',
        size === 'sm' && 'h-6 w-6',
        size === 'md' && 'h-8 w-8',
        size === 'lg' && 'h-12 w-12',
        showImg ? 'bg-white/5' : 'bg-orange-400',
        className
      )}
    >
      {showImg ? (
        <img
          src={src!}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgErr(true)}
          className="h-full w-full rounded-full object-cover"
        />
      ) : (
        <BsDiscord fontSize={size === 'sm' ? 14 : size === 'lg' ? 24 : 18} />
      )}
      {status && (
        <RdStatusBadge className="absolute -bottom-1 -right-1" status={status} />
      )}
    </div>
  );
}

export function RdAvatarSkeleton({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return (
    <div
      className={clsx(
        'relative animate-pulse rounded-full bg-[#4a4e5a]/50 shrink-0',
        size === 'sm' && 'h-6 w-6',
        size === 'md' && 'h-8 w-8',
        size === 'lg' && 'h-12 w-12'
      )}
    >
      <RdStatusBadge className="absolute -bottom-1 -right-1" status="skeleton" />
    </div>
  );
}

export function RdTextSkeleton({
  fontSize = 'md',
  length,
  place = 'foreground',
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  fontSize?: 'xs' | 'sm' | 'md' | 'lg';
  length?: number;
  place?: 'foreground' | 'midground' | 'background';
}) {
  return (
    <span
      style={length ? { width: `${length}ch` } : undefined}
      className={clsx(
        'inline-block select-none rounded-md',
        fontSize === 'xs' && 'h-3 text-xs',
        fontSize === 'sm' && 'h-3.5 text-sm',
        fontSize === 'md' && 'h-4',
        fontSize === 'lg' && 'h-5 text-lg',
        place === 'foreground' && 'bg-[#40444c]/50',
        place === 'midground' && 'bg-[#4a4e5a]/40',
        place === 'background' && 'bg-[#5b616e]/50',
        className
      )}
      {...props}
    >
      &nbsp;
    </span>
  );
}

/* ============================================================================
 * INPUT, BUTTON, ROUNDED BUTTON, TAB GROUP, LIST
 * ========================================================================== */
export interface RdInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: 'sm' | 'md' | 'lg';
}

export const RdInput = React.forwardRef<HTMLInputElement, RdInputProps>(
  ({ className, type = 'text', size = 'md', ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={clsx(
        'flex w-full rounded-md border-0 bg-[#1e1f22] text-[#edeef1] placeholder:text-[#8e95a2]',
        'focus:outline-none focus:ring-2 focus:ring-[#5865f2] disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' && 'px-1.5 py-1.5 text-sm',
        size === 'md' && 'px-2.5 py-1.5 text-base',
        size === 'lg' && 'px-4 py-3.5 text-base',
        className
      )}
      {...props}
    />
  )
);
RdInput.displayName = 'RdInput';

export function RdInputField({
  endIcon,
  startIcon,
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  endIcon?: React.ReactNode;
  startIcon?: React.ReactNode;
}) {
  return (
    <div className={clsx('relative', className)} {...props}>
      {children}
      {endIcon && (
        <div className="absolute inset-y-0 right-2.5 flex items-center text-[#b6bac3]">
          {endIcon}
        </div>
      )}
      {startIcon && (
        <div className="absolute inset-y-0 left-2.5 flex items-center text-[#b6bac3]">
          {startIcon}
        </div>
      )}
    </div>
  );
}

export function RdInputSkeleton({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return (
    <div
      className={clsx(
        'w-full select-none rounded-md bg-[#40444c]/50',
        size === 'sm' && 'px-1.5 py-1.5 text-sm',
        size === 'md' && 'px-2.5 py-1.5 text-base',
        size === 'lg' && 'px-4 py-5 text-lg'
      )}
    >
      &nbsp;
    </div>
  );
}

export const RdButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { bg?: boolean }
>(({ children, className, bg = true, type = 'button', ...props }, ref) => (
  <button
    ref={ref}
    type={type}
    className={clsx(
      bg ? 'rounded bg-[#5865f2] hover:bg-[#4751be]' : 'hover:underline',
      'my-4 px-4 py-2.5 text-white font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  >
    {children}
  </button>
));
RdButton.displayName = 'RdButton';

export function RdRoundedButton({
  className,
  tooltipContent,
  children,
  onClick,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  tooltipContent?: React.ReactNode;
}) {
  return (
    <RdTooltip>
      <RdTooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          className={clsx(
            'rounded-full bg-[#2b2d31] p-2.5 text-[#8e95a2] hover:bg-[#1e1f22] hover:text-[#edeef1] transition-colors cursor-pointer',
            className
          )}
          {...props}
        >
          {children}
        </button>
      </RdTooltipTrigger>
      {tooltipContent && (
        <RdTooltipContent className="text-xs">{tooltipContent}</RdTooltipContent>
      )}
    </RdTooltip>
  );
}

export function RdTabGroup({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx('flex gap-2 sm:gap-4 items-center', className)} {...props} />;
}

export function RdTabGroupButton({
  active,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={clsx(
        'rounded px-2 py-0.5 text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0',
        'hover:bg-[#40444c]/50 active:bg-[#40444c] active:text-[#edeef1]',
        active ? 'bg-[#40444c] text-[#edeef1]' : 'text-[#b6bac3] hover:text-[#d8dbdf]',
        className
      )}
      {...props}
    />
  );
}

export function RdList({ className, ...props }: React.HTMLAttributes<HTMLUListElement>) {
  return <ul className={clsx(className)} {...props} />;
}

export const RdListItem = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    active?: boolean;
    noVerticalPadding?: boolean;
    trailing?: React.ReactNode;
  }
>(({ active, noVerticalPadding, className, trailing, type = 'button', ...props }, ref) => {
  const cls = clsx(
    'flex items-center rounded-md pl-3 pr-2 text-[15px] hover:bg-[#40444c]/50 cursor-pointer transition-colors',
    'w-full text-left hover:text-[#edeef1] active:text-white active:bg-[#40444c]/50',
    'focus-visible:ring-0 focus-visible:bg-[#40444c]/50 focus-visible:text-[#edeef1]',
    noVerticalPadding ? '' : 'py-2',
    active ? 'text-[#edeef1] bg-[#4a4e5a]/60' : 'text-[#8e95a2]',
    className
  );
  return (
    <li className={clsx('list-none', trailing != null && 'group/list-item relative')}>
      <button ref={ref} type={type} className={cls} {...props} />
      {trailing}
    </li>
  );
});
RdListItem.displayName = 'RdListItem';

export function RdEmptyBox({
  variant,
  text,
}: {
  variant: 'search' | 'waiting';
  text: string;
}) {
  return (
    <div className="flex h-full flex-1 flex-col items-center justify-center gap-6 py-12 px-4 text-center">
      {variant === 'search' ? (
        <svg
          width="180"
          height="130"
          viewBox="0 0 180 130"
          fill="none"
          aria-hidden="true"
          className="opacity-70"
        >
          <rect x="24" y="20" width="132" height="86" rx="14" fill="#2b2d31" stroke="#40444c" strokeWidth="2" />
          <circle cx="82" cy="59" r="22" fill="#1e1f22" stroke="#5b616e" strokeWidth="4" />
          <line x1="98" y1="75" x2="114" y2="91" stroke="#5b616e" strokeWidth="6" strokeLinecap="round" />
          <circle cx="75" cy="55" r="3" fill="#8e95a2" />
          <circle cx="89" cy="55" r="3" fill="#8e95a2" />
          <path d="M74 68c4-3 12-3 16 0" stroke="#8e95a2" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      ) : (
        <svg
          width="180"
          height="130"
          viewBox="0 0 180 130"
          fill="none"
          aria-hidden="true"
          className="opacity-70"
        >
          <rect x="34" y="26" width="112" height="74" rx="14" fill="#2b2d31" stroke="#40444c" strokeWidth="2" />
          <circle cx="72" cy="58" r="5" fill="#8e95a2" />
          <circle cx="108" cy="58" r="5" fill="#8e95a2" />
          <path d="M74 78h32" stroke="#6b7280" strokeWidth="4" strokeLinecap="round" />
          <circle cx="142" cy="30" r="10" fill="#383a42" stroke="#4a4e5a" strokeWidth="2" />
        </svg>
      )}
      <p className="text-sm text-[#8e95a2]">{text}</p>
    </div>
  );
}
