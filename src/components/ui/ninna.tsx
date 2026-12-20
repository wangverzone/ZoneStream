import React, { createContext, useContext, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export type NinnaColor =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'neutral'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info';

export type NinnaSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type NinnaRadius = 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';

function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

const RADIUS_CLASS: Record<NinnaRadius, string> = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  full: 'rounded-full',
};

/* ============================================================================
 * 1. BUTTON — Ninna UI variants (solid | soft | outline | ghost | text)
 * ========================================================================== */

export type NinnaButtonVariant = 'solid' | 'soft' | 'outline' | 'ghost' | 'text';

const BUTTON_SIZE: Record<NinnaSize, string> = {
  xs: 'h-7 px-2.5 text-xs gap-1',
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2',
  xl: 'h-12 px-6 text-base gap-2.5',
};

const BUTTON_STYLES: Record<NinnaButtonVariant, Record<NinnaColor, string>> = {
  solid: {
    primary: 'bg-primary text-primary-content hover:opacity-90 focus-visible:ring-primary',
    secondary: 'bg-secondary text-secondary-content hover:opacity-90 focus-visible:ring-secondary',
    accent: 'bg-accent text-accent-content hover:opacity-90 focus-visible:ring-accent',
    neutral: 'bg-neutral text-neutral-content hover:opacity-90 focus-visible:ring-neutral',
    success: 'bg-success text-success-content hover:opacity-90 focus-visible:ring-success',
    danger: 'bg-danger text-danger-content hover:opacity-90 focus-visible:ring-danger',
    warning: 'bg-warning text-warning-content hover:opacity-90 focus-visible:ring-warning',
    info: 'bg-info text-info-content hover:opacity-90 focus-visible:ring-info',
  },
  soft: {
    primary: 'bg-primary/15 text-primary hover:bg-primary/25 focus-visible:ring-primary',
    secondary: 'bg-secondary/15 text-secondary hover:bg-secondary/25 focus-visible:ring-secondary',
    accent: 'bg-accent/15 text-accent hover:bg-accent/25 focus-visible:ring-accent',
    neutral: 'bg-base-200 text-base-content hover:bg-base-300 focus-visible:ring-neutral',
    success: 'bg-success/15 text-success hover:bg-success/25 focus-visible:ring-success',
    danger: 'bg-danger/15 text-danger hover:bg-danger/25 focus-visible:ring-danger',
    warning: 'bg-warning/15 text-warning hover:bg-warning/25 focus-visible:ring-warning',
    info: 'bg-info/15 text-info hover:bg-info/25 focus-visible:ring-info',
  },
  outline: {
    primary: 'border border-primary/50 text-primary hover:bg-primary/10 focus-visible:ring-primary',
    secondary: 'border border-secondary/50 text-secondary hover:bg-secondary/10 focus-visible:ring-secondary',
    accent: 'border border-accent/50 text-accent hover:bg-accent/10 focus-visible:ring-accent',
    neutral: 'border border-border text-base-content hover:border-border-hover hover:bg-base-200/70 focus-visible:ring-neutral',
    success: 'border border-success/50 text-success hover:bg-success/10 focus-visible:ring-success',
    danger: 'border border-danger/50 text-danger hover:bg-danger/10 focus-visible:ring-danger',
    warning: 'border border-warning/50 text-warning hover:bg-warning/10 focus-visible:ring-warning',
    info: 'border border-info/50 text-info hover:bg-info/10 focus-visible:ring-info',
  },
  ghost: {
    primary: 'text-primary hover:bg-primary/10 focus-visible:ring-primary',
    secondary: 'text-secondary hover:bg-secondary/10 focus-visible:ring-secondary',
    accent: 'text-accent hover:bg-accent/10 focus-visible:ring-accent',
    neutral: 'text-base-content/80 hover:bg-base-200 hover:text-base-content focus-visible:ring-neutral',
    success: 'text-success hover:bg-success/10 focus-visible:ring-success',
    danger: 'text-danger hover:bg-danger/10 focus-visible:ring-danger',
    warning: 'text-warning hover:bg-warning/10 focus-visible:ring-warning',
    info: 'text-info hover:bg-info/10 focus-visible:ring-info',
  },
  text: {
    primary: 'text-primary hover:underline underline-offset-4 px-1 focus-visible:ring-primary',
    secondary: 'text-secondary hover:underline underline-offset-4 px-1 focus-visible:ring-secondary',
    accent: 'text-accent hover:underline underline-offset-4 px-1 focus-visible:ring-accent',
    neutral: 'text-base-content hover:underline underline-offset-4 px-1 focus-visible:ring-neutral',
    success: 'text-success hover:underline underline-offset-4 px-1 focus-visible:ring-success',
    danger: 'text-danger hover:underline underline-offset-4 px-1 focus-visible:ring-danger',
    warning: 'text-warning hover:underline underline-offset-4 px-1 focus-visible:ring-warning',
    info: 'text-info hover:underline underline-offset-4 px-1 focus-visible:ring-info',
  },
};

export interface NinnaButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: NinnaButtonVariant;
  color?: NinnaColor;
  size?: NinnaSize;
  radius?: NinnaRadius;
  fullWidth?: boolean;
  loading?: boolean;
}

export const NinnaButton = React.forwardRef<HTMLButtonElement, NinnaButtonProps>(
  (
    {
      variant = 'solid',
      color = 'primary',
      size = 'md',
      radius = 'lg',
      fullWidth = false,
      loading = false,
      disabled,
      className,
      children,
      type = 'button',
      ...rest
    },
    ref
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cx(
        'relative inline-flex items-center justify-center font-semibold whitespace-nowrap shrink-0 select-none transition-all duration-150 cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-base-50',
        'disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]',
        "after:content-[''] after:absolute after:-inset-1",
        BUTTON_SIZE[size],
        RADIUS_CLASS[radius],
        BUTTON_STYLES[variant][color],
        fullWidth && 'w-full',
        className
      )}
      {...rest}
    >
      {children}
    </button>
  )
);
NinnaButton.displayName = 'NinnaButton';

/* ============================================================================
 * 2. BADGE — Ninna UI variants (solid | soft | outline)
 * ========================================================================== */

export type NinnaBadgeVariant = 'solid' | 'soft' | 'outline';

const BADGE_SIZE: Record<NinnaSize, string> = {
  xs: 'px-1.5 py-0.5 text-[10px] leading-tight gap-1',
  sm: 'px-2 py-0.5 text-[11px] leading-tight gap-1',
  md: 'px-2.5 py-1 text-xs leading-none gap-1.5',
  lg: 'px-3 py-1 text-xs leading-none gap-1.5',
  xl: 'px-3.5 py-1.5 text-sm leading-none gap-2',
};

const BADGE_STYLES: Record<NinnaBadgeVariant, Record<NinnaColor, string>> = {
  solid: {
    primary: 'bg-primary text-primary-content',
    secondary: 'bg-secondary text-secondary-content',
    accent: 'bg-accent text-accent-content',
    neutral: 'bg-neutral text-neutral-content',
    success: 'bg-success text-success-content',
    danger: 'bg-danger text-danger-content',
    warning: 'bg-warning text-warning-content',
    info: 'bg-info text-info-content',
  },
  soft: {
    primary: 'bg-primary/15 text-primary border border-primary/25',
    secondary: 'bg-secondary/15 text-secondary border border-secondary/25',
    accent: 'bg-accent/15 text-accent border border-accent/25',
    neutral: 'bg-base-200 text-base-content border border-border',
    success: 'bg-success/15 text-success border border-success/25',
    danger: 'bg-danger/15 text-danger border border-danger/25',
    warning: 'bg-warning/15 text-warning border border-warning/25',
    info: 'bg-info/15 text-info border border-info/25',
  },
  outline: {
    primary: 'border border-primary/60 text-primary bg-transparent',
    secondary: 'border border-secondary/60 text-secondary bg-transparent',
    accent: 'border border-accent/60 text-accent bg-transparent',
    neutral: 'border border-border text-base-content/85 bg-transparent',
    success: 'border border-success/60 text-success bg-transparent',
    danger: 'border border-danger/60 text-danger bg-transparent',
    warning: 'border border-warning/60 text-warning bg-transparent',
    info: 'border border-info/60 text-info bg-transparent',
  },
};

export interface NinnaBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: NinnaBadgeVariant;
  color?: NinnaColor;
  size?: NinnaSize;
  radius?: NinnaRadius;
}

export function NinnaBadge({
  variant = 'soft',
  color = 'primary',
  size = 'sm',
  radius = 'md',
  className,
  children,
  ...rest
}: NinnaBadgeProps) {
  return (
    <span
      className={cx(
        'inline-flex items-center font-bold tracking-wide whitespace-nowrap shrink-0',
        BADGE_SIZE[size],
        RADIUS_CLASS[radius],
        BADGE_STYLES[variant][color],
        className
      )}
      {...rest}
    >
      {children}
    </span>
  );
}

/* ============================================================================
 * 3. CARD — Ninna UI compound component (outline | elevated | filled | ghost)
 * ========================================================================== */

export type NinnaCardVariant = 'outline' | 'elevated' | 'filled' | 'ghost';

const CARD_VARIANTS: Record<NinnaCardVariant, string> = {
  outline: 'bg-base-100 border border-border',
  elevated: 'bg-base-100 border border-base-200/80 shadow-lg shadow-black/15',
  filled: 'bg-base-200/70 border border-border/70',
  ghost: 'bg-transparent border border-transparent',
};

export interface NinnaCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: NinnaCardVariant;
  interactive?: boolean;
  active?: boolean;
}

function NinnaCardRoot({
  variant = 'outline',
  interactive = false,
  active = false,
  className,
  children,
  ...rest
}: NinnaCardProps) {
  return (
    <div
      className={cx(
        'rounded-2xl text-base-content transition-all duration-150',
        CARD_VARIANTS[variant],
        interactive && 'hover:border-border-hover hover:bg-base-200/35',
        active && 'border-primary ring-1 ring-primary/40 bg-primary/5',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

function NinnaCardHeader({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('px-4 pt-4 pb-2 sm:px-5 sm:pt-5', className)} {...rest} />;
}

function NinnaCardTitle({ className, ...rest }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cx('text-base font-extrabold tracking-tight text-base-content leading-snug', className)}
      {...rest}
    />
  );
}

function NinnaCardDescription({ className, ...rest }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cx('text-xs text-base-content/65 leading-relaxed mt-0.5', className)}
      {...rest}
    />
  );
}

function NinnaCardBody({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('px-4 py-3 sm:px-5', className)} {...rest} />;
}

function NinnaCardFooter({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx('px-4 pb-4 pt-2 sm:px-5 sm:pb-5 flex items-center gap-2', className)}
      {...rest}
    />
  );
}

export const NinnaCard = Object.assign(NinnaCardRoot, {
  Header: NinnaCardHeader,
  Title: NinnaCardTitle,
  Description: NinnaCardDescription,
  Body: NinnaCardBody,
  Footer: NinnaCardFooter,
});

/* ============================================================================
 * 4. TABS — Ninna UI compound component (line | enclosed | soft | outline)
 * ========================================================================== */

export type NinnaTabsVariant = 'line' | 'enclosed' | 'soft' | 'outline';

interface TabsCtxValue {
  value: string;
  onChange: (value: string) => void;
  variant: NinnaTabsVariant;
}

const TabsContext = createContext<TabsCtxValue>({
  value: '',
  onChange: () => {},
  variant: 'soft',
});

function NinnaTabsRoot({
  value,
  onValueChange,
  variant = 'soft',
  className,
  children,
}: {
  value: string;
  onValueChange: (val: string) => void;
  variant?: NinnaTabsVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <TabsContext.Provider value={{ value, onChange: onValueChange, variant }}>
      <div className={cx('w-full', className)}>{children}</div>
    </TabsContext.Provider>
  );
}

function NinnaTabsList({
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  const { variant } = useContext(TabsContext);
  const variantClasses: Record<NinnaTabsVariant, string> = {
    line: 'flex items-center gap-1 border-b border-border overflow-x-auto no-scrollbar',
    enclosed: 'flex items-center gap-1 bg-base-200/80 p-1 rounded-2xl border border-border overflow-x-auto no-scrollbar',
    soft: 'flex items-center gap-1.5 bg-base-50 p-1.5 rounded-2xl border border-border overflow-x-auto no-scrollbar',
    outline: 'flex items-center gap-2 overflow-x-auto no-scrollbar',
  };
  return (
    <div role="tablist" className={cx(variantClasses[variant], className)} {...rest}>
      {children}
    </div>
  );
}

function NinnaTabsTrigger({
  value,
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { value: string }) {
  const ctx = useContext(TabsContext);
  const active = ctx.value === value;

  const variantClasses: Record<NinnaTabsVariant, string> = {
    line: active
      ? 'border-b-2 border-primary text-primary font-bold -mb-px'
      : 'border-b-2 border-transparent text-base-content/65 hover:text-base-content font-semibold -mb-px',
    enclosed: active
      ? 'bg-base-100 text-base-content shadow-sm border border-border/80 rounded-xl font-bold'
      : 'text-base-content/65 hover:text-base-content rounded-xl border border-transparent font-semibold',
    soft: active
      ? 'bg-primary text-primary-content rounded-xl font-bold shadow-sm shadow-primary/25'
      : 'text-base-content/70 hover:bg-base-200 hover:text-base-content rounded-xl font-semibold',
    outline: active
      ? 'border border-primary bg-primary/15 text-primary rounded-xl font-bold'
      : 'border border-border text-base-content/70 hover:border-border-hover hover:text-base-content rounded-xl font-semibold',
  };

  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      data-state={active ? 'active' : 'inactive'}
      onClick={() => ctx.onChange(value)}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs sm:text-sm whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        variantClasses[ctx.variant],
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export const NinnaTabs = Object.assign(NinnaTabsRoot, {
  List: NinnaTabsList,
  Trigger: NinnaTabsTrigger,
});

/* ============================================================================
 * 5. AVATAR — Ninna UI sizes (xs..xl) + circle/square + withRing
 * ========================================================================== */

const AVATAR_SIZE: Record<NinnaSize, string> = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-18 h-18 text-lg',
};

export interface NinnaAvatarProps {
  src?: string;
  alt: string;
  size?: NinnaSize;
  shape?: 'circle' | 'square';
  withRing?: boolean;
  className?: string;
}

export function NinnaAvatar({
  src,
  alt,
  size = 'md',
  shape = 'circle',
  withRing = false,
  className,
}: NinnaAvatarProps) {
  const initials = (alt || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div
      className={cx(
        'relative inline-flex items-center justify-center overflow-hidden bg-base-200 text-base-content font-extrabold shrink-0 select-none',
        AVATAR_SIZE[size],
        shape === 'circle' ? 'rounded-full' : 'rounded-xl',
        withRing && 'ring-2 ring-primary ring-offset-2 ring-offset-base-100',
        className
      )}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{initials || 'Z'}</span>
      )}
    </div>
  );
}

/* ============================================================================
 * 6. MODAL — Ninna UI accessible overlay (bg-black/60 backdrop-blur-sm)
 * ========================================================================== */

export type NinnaModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';

const MODAL_MAX_W: Record<NinnaModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-4xl',
};

export interface NinnaModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  eyebrow?: React.ReactNode;
  size?: NinnaModalSize;
  children: React.ReactNode;
  className?: string;
}

export function NinnaModal({
  open,
  onClose,
  title,
  subtitle,
  eyebrow,
  size = '2xl',
  children,
  className,
}: NinnaModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-4 animate-ninna-enter"
      onClick={onClose}
    >
      <div
        className={cx(
          'w-full rounded-2xl bg-base-100 text-base-content border border-border shadow-2xl max-h-[92vh] flex flex-col overflow-hidden',
          MODAL_MAX_W[size],
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || eyebrow) && (
          <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3 sm:px-6 sm:pt-5 border-b border-border shrink-0">
            <div className="min-w-0">
              {eyebrow && <div className="mb-1">{eyebrow}</div>}
              {title && (
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-base-content">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-xs text-base-content/65 mt-0.5 leading-relaxed">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-base-200/80 hover:bg-base-300 text-base-content/75 hover:text-base-content flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>,
    document.body
  );
}
