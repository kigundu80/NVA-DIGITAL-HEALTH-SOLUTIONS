import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Info,
  Search,
  X,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { cn } from '../../lib/utils.ts';

export const NVA_LOGO_URL = `${import.meta.env.BASE_URL}assets/aistudio/nva_logo_2461363e.png`;
export const NVA_ICON_URL = `${import.meta.env.BASE_URL}pwa-192x192.png`;
export const NVA_HERO_URL = `${import.meta.env.BASE_URL}src/assets/images/nva_clinical_hero_1797053075462.jpg`;
export const NVA_TELEMED_URL = `${import.meta.env.BASE_URL}src/assets/images/nva_telemedicine_care_1797390131569.jpg`;
export const NVA_LAB_URL = `${import.meta.env.BASE_URL}src/assets/images/nva_diagnostic_lab_1797390129801.jpg`;
export const NVA_PHARMACY_URL = `${import.meta.env.BASE_URL}src/assets/images/nva_pharmacy_dispensary_1797390131565.jpg`;

export function NvaLogo({
  size = 'md',
  showTagline = false,
  compact = false,
}: {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  compact?: boolean;
}) {
  const imgClass =
    size === 'sm' ? 'h-9 w-auto' : size === 'lg' ? 'h-16 w-auto' : 'h-11 w-auto';
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div
        className={cn(
          'rounded-lg bg-white border border-[#C7D0CC] dark:border-[#26463A] shrink-0 overflow-hidden flex items-center justify-center shadow-[0_1px_2px_rgba(18,63,48,0.04)]',
          compact ? 'px-1.5 py-1' : 'px-2.5 py-1',
        )}
      >
        <img
          src={NVA_LOGO_URL}
          alt="NVA Digital Health Solutions official logo"
          referrerPolicy="no-referrer"
          className={cn('object-contain', imgClass)}
        />
      </div>
      {showTagline && (
        <span className="sr-only">
          NVA Digital Health Solutions — Better Care. Healthier Tomorrow.
        </span>
      )}
    </div>
  );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'soft';
  size?: 'xs' | 'sm' | 'md';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      'bg-[#123F30] dark:bg-[#228B4E] text-white hover:bg-[#0D2E23] dark:hover:bg-[#2EA861] border border-[#123F30] dark:border-[#39A968] shadow-[0_1px_2px_rgba(18,63,48,0.12)]',
    secondary:
      'bg-[#398653] dark:bg-[#195E3E] text-white hover:bg-[#2F7045] dark:hover:bg-[#227951] border border-[#398653] dark:border-[#2EA861]/60 shadow-[0_1px_2px_rgba(57,134,83,0.12)]',
    outline:
      'bg-white dark:bg-[#0F1E18] text-[#24332C] dark:text-[#F2FBF6] border border-[#C7D0CC] dark:border-[#2B5445] hover:bg-[#F3F7F4] dark:hover:bg-[#162C23] hover:border-[#9FB0A8] dark:hover:border-[#3E7661]',
    soft:
      'bg-[#DCE9E1]/80 dark:bg-[#143326] text-[#123F30] dark:text-[#6EE7A8] border border-[#398653]/25 dark:border-[#2EA861]/40 hover:bg-[#DCE9E1] dark:hover:bg-[#1A4332]',
    danger:
      'bg-[#DC2626] dark:bg-[#B91C1C] text-white hover:bg-[#B91C1C] dark:hover:bg-[#DC2626] border border-[#DC2626] dark:border-[#EF4444] shadow-[0_1px_2px_rgba(220,38,38,0.12)]',
    ghost:
      'bg-transparent text-[#24332C] dark:text-[#E2F3EA] border border-transparent hover:bg-[#DCE9E1]/60 dark:hover:bg-[#143326]',
  };
  const sizes = {
    xs: 'px-2.5 py-1 text-[11px]',
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
  };
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398653] dark:focus-visible:ring-[#6EE7A8] focus-visible:ring-offset-1 dark:focus-visible:ring-offset-[#060D0A]',
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Surface({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl shadow-[0_1px_2px_rgba(18,63,48,0.04)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.45)]',
        className,
      )}
    >
      {children}
    </div>
  );
}

export type PanelHeaderTone = 'plain' | 'forest' | 'leaf' | 'danger' | 'sage';

export function PanelCard({
  title,
  subtitle,
  icon: Icon,
  headerTone = 'forest',
  action,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  headerTone?: PanelHeaderTone;
  action?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  const headerStyles: Record<PanelHeaderTone, string> = {
    forest: 'bg-[#123F30] dark:bg-[#13382B] text-white border-b border-[#0D2E23] dark:border-[#26463A]',
    leaf: 'bg-[#398653] dark:bg-[#195639] text-white border-b border-[#2F7045] dark:border-[#26463A]',
    danger: 'bg-[#DC2626] dark:bg-[#7F1D1D] text-white border-b border-[#B91C1C] dark:border-[#991B1B]',
    sage: 'bg-[#DCE9E1] dark:bg-[#143326] text-[#123F30] dark:text-[#ECFDF5] border-b border-[#C7D0CC] dark:border-[#26463A]',
    plain: 'bg-[#F3F7F4]/80 dark:bg-[#101F1A] text-[#123F30] dark:text-[#ECFDF5] border-b border-[#C7D0CC] dark:border-[#26463A]',
  };
  const isDark = headerTone === 'forest' || headerTone === 'leaf' || headerTone === 'danger';

  return (
    <div
      className={cn(
        'bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(18,63,48,0.06)] flex flex-col',
        className,
      )}
    >
      <div
        className={cn(
          'px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 sm:gap-2.5 shrink-0',
          headerStyles[headerTone],
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {Icon && (
            <span
              className={cn(
                'h-6 w-6 rounded-md flex items-center justify-center shrink-0',
                isDark
                  ? 'bg-white/15 text-white'
                  : 'bg-white dark:bg-[#0C1713] text-[#123F30] dark:text-[#6EE7A8] border border-[#C7D0CC] dark:border-[#26463A]',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </span>
          )}
          <div className="min-w-0">
            <h3
              className={cn(
                'font-display text-[13px] sm:text-sm font-bold tracking-tight break-words sm:truncate',
                isDark ? 'text-white' : 'text-[#123F30] dark:text-[#ECFDF5]',
              )}
            >
              {title}
            </h3>
            {subtitle && (
              <p
                className={cn(
                  'text-[11px] break-words sm:truncate',
                  isDark ? 'text-white/80' : 'text-[#55665E] dark:text-[#B4C8BE]',
                )}
              >
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action && <div className="flex flex-wrap items-center gap-1.5 max-w-full">{action}</div>}
      </div>
      <div className={cn('p-3 sm:p-4 flex-1 min-w-0', bodyClassName)}>{children}</div>
    </div>
  );
}

export function PageHeader({
  icon: Icon,
  title,
  subtitle,
  actions,
  meta,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}) {
  return (
    <div className="bg-gradient-to-r from-[#EEF5F0] via-[#F7FAF8] to-white dark:from-[#0E2019] dark:via-[#0C1713] dark:to-[#0A1410] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl px-4 py-3 sm:px-5 sm:py-3.5 shadow-[0_1px_3px_rgba(18,63,48,0.05)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      <div className="flex items-start sm:items-center gap-3.5 min-w-0">
        {Icon && (
          <div className="h-11 w-11 rounded-xl bg-[#DCE9E1] dark:bg-[#143326] border border-[#398653]/25 dark:border-[#2EA861]/40 text-[#123F30] dark:text-[#6EE7A8] flex items-center justify-center shrink-0 shadow-xs">
            <Icon className="h-5 w-5" />
          </div>
        )}
        <div className="min-w-0">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#123F30] dark:text-[#ECFDF5] tracking-tight break-words sm:truncate">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-[13px] text-[#55665E] dark:text-[#B4C8BE] mt-0.5 leading-snug">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {(meta || actions) && (
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:shrink-0">
          {meta}
          {actions}
        </div>
      )}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  icon: Icon,
  action,
  tone = 'plain',
}: {
  title: string;
  subtitle?: string;
  icon?: React.ComponentType<{ className?: string }>;
  action?: React.ReactNode;
  tone?: PanelHeaderTone;
}) {
  const isBar = tone !== 'plain';
  const barClasses: Record<Exclude<PanelHeaderTone, 'plain'>, string> = {
    forest: 'bg-[#123F30] dark:bg-[#13382B] text-white border-[#0D2E23] dark:border-[#26463A]',
    leaf: 'bg-[#398653] dark:bg-[#195639] text-white border-[#2F7045] dark:border-[#26463A]',
    danger: 'bg-[#DC2626] dark:bg-[#7F1D1D] text-white border-[#B91C1C] dark:border-[#991B1B]',
    sage: 'bg-[#DCE9E1] dark:bg-[#143326] text-[#123F30] dark:text-[#ECFDF5] border-[#C7D0CC] dark:border-[#26463A]',
  };
  const isDark = tone === 'forest' || tone === 'leaf' || tone === 'danger';

  if (isBar) {
    return (
      <div
        className={cn(
          '-mx-4 -mt-4 sm:-mx-5 sm:-mt-5 mb-4 px-4 py-2.5 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-t-xl',
          barClasses[tone as Exclude<PanelHeaderTone, 'plain'>],
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {Icon && (
            <div
              className={cn(
                'h-6 w-6 rounded-md flex items-center justify-center shrink-0',
                isDark
                  ? 'bg-white/15 text-white'
                  : 'bg-white dark:bg-[#0C1713] text-[#123F30] dark:text-[#6EE7A8] border border-[#C7D0CC] dark:border-[#26463A]',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </div>
          )}
          <div className="min-w-0">
            <h3
              className={cn(
                'font-display text-[13px] sm:text-sm font-bold truncate',
                isDark ? 'text-white' : 'text-[#123F30] dark:text-[#ECFDF5]',
              )}
            >
              {title}
            </h3>
            {subtitle && (
              <p
                className={cn(
                  'text-[11px] truncate',
                  isDark ? 'text-white/80' : 'text-[#55665E] dark:text-[#B4C8BE]',
                )}
              >
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action && <div className="flex flex-wrap items-center gap-2 shrink-0">{action}</div>}
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#C7D0CC] dark:border-[#26463A]">
      <div className="flex items-center gap-2.5 min-w-0">
        {Icon && (
          <div className="h-7 w-7 rounded-lg bg-[#DCE9E1]/85 dark:bg-[#143326] text-[#123F30] dark:text-[#6EE7A8] flex items-center justify-center shrink-0">
            <Icon className="h-4 w-4" />
          </div>
        )}
        <div className="min-w-0">
          <h3 className="font-display text-sm sm:text-base font-bold text-[#123F30] dark:text-[#ECFDF5] truncate">
            {title}
          </h3>
          {subtitle && <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex flex-wrap items-center gap-2 shrink-0">{action}</div>}
    </div>
  );
}

export type MetricVariant = 'surface' | 'forest' | 'leaf' | 'sage' | 'warning' | 'danger' | 'info';

export function MetricTile({
  label,
  value,
  meta,
  tone = 'default',
  variant,
  icon: Icon,
  trend,
  onClick,
  actionLabel,
}: {
  label: string;
  value: string | number;
  meta?: string;
  tone?: 'default' | 'accent' | 'warning' | 'danger';
  variant?: MetricVariant;
  icon?: React.ComponentType<{ className?: string }>;
  trend?: string;
  onClick?: () => void;
  actionLabel?: string;
}) {
  const resolvedVariant: MetricVariant =
    variant ??
    (tone === 'warning'
      ? 'warning'
      : tone === 'danger'
        ? 'danger'
        : tone === 'accent'
          ? 'sage'
          : 'surface');

  const cardClasses: Record<MetricVariant, string> = {
    surface: 'bg-white dark:bg-[#0C1713] border-[#C7D0CC] dark:border-[#26463A] text-[#24332C] dark:text-[#F2FBF6]',
    forest: 'bg-[#123F30] dark:bg-[#133B2D] border-[#123F30] dark:border-[#2B6650] text-white',
    leaf: 'bg-[#398653] dark:bg-[#185A3B] border-[#398653] dark:border-[#2EA861]/60 text-white',
    sage: 'bg-[#DCE9E1] dark:bg-[#132E23] border-[#398653]/30 dark:border-[#2EA861]/40 text-[#123F30] dark:text-[#ECFDF5]',
    info: 'bg-[#EEF5F0] dark:bg-[#0F2A27] border-[#0F766E]/25 dark:border-[#2DD4BF]/40 text-[#123F30] dark:text-[#CCFBF1]',
    warning: 'bg-[#FEF3C7]/85 dark:bg-[#332206] border-[#D97706]/35 dark:border-[#F59E0B]/50 text-[#78350F] dark:text-[#FDE68A]',
    danger: 'bg-[#FEE2E2]/85 dark:bg-[#381012] border-[#DC2626]/35 dark:border-[#EF4444]/50 text-[#7F1D1D] dark:text-[#FECACA]',
  };

  const iconClasses: Record<MetricVariant, string> = {
    surface: 'bg-[#F3F7F4] dark:bg-[#143326] text-[#123F30] dark:text-[#6EE7A8] border border-[#C7D0CC]/80 dark:border-[#26463A]',
    forest: 'bg-white/15 text-white',
    leaf: 'bg-white/20 text-white',
    sage: 'bg-white/75 dark:bg-[#0C1713]/70 text-[#123F30] dark:text-[#6EE7A8]',
    info: 'bg-white/80 dark:bg-[#0C1713]/70 text-[#0F766E] dark:text-[#5EEAD4]',
    warning: 'bg-[#D97706]/15 dark:bg-[#F59E0B]/20 text-[#92400E] dark:text-[#FDE68A]',
    danger: 'bg-[#DC2626]/15 dark:bg-[#EF4444]/20 text-[#991B1B] dark:text-[#FCA5A5]',
  };

  const valueClasses: Record<MetricVariant, string> = {
    surface:
      tone === 'accent'
        ? 'text-[#398653] dark:text-[#6EE7A8]'
        : tone === 'warning'
          ? 'text-[#D97706] dark:text-[#FBBF24]'
          : tone === 'danger'
            ? 'text-[#DC2626] dark:text-[#FCA5A5]'
            : 'text-[#123F30] dark:text-[#ECFDF5]',
    forest: 'text-white',
    leaf: 'text-white',
    sage: 'text-[#123F30] dark:text-[#ECFDF5]',
    info: 'text-[#0F766E] dark:text-[#5EEAD4]',
    warning: 'text-[#92400E] dark:text-[#FDE68A]',
    danger: 'text-[#991B1B] dark:text-[#FECACA]',
  };

  const subClasses: Record<MetricVariant, string> = {
    surface: 'text-[#55665E] dark:text-[#B4C8BE]',
    forest: 'text-[#DCE9E1]/90',
    leaf: 'text-white/90',
    sage: 'text-[#24332C]/80 dark:text-[#B4C8BE]',
    info: 'text-[#24332C]/80 dark:text-[#99F6E4]',
    warning: 'text-[#92400E]/85 dark:text-[#FCD34D]',
    danger: 'text-[#991B1B]/85 dark:text-[#FCA5A5]',
  };

  const Container = onClick ? 'button' : 'div';

  return (
    <Container
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'border rounded-xl p-4 flex flex-col justify-between gap-2.5 text-left shadow-[0_1px_2px_rgba(18,63,48,0.04)] transition-all duration-150',
        cardClasses[resolvedVariant],
        onClick &&
          'cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(18,63,48,0.08)] dark:hover:shadow-[0_4px_14px_rgba(0,0,0,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398653] dark:focus-visible:ring-[#6EE7A8]',
      )}
    >
      <div className="flex items-start justify-between gap-2.5">
        <span className={cn('text-xs font-medium leading-snug', subClasses[resolvedVariant])}>
          {label}
        </span>
        {Icon && (
          <span
            className={cn(
              'h-8 w-8 rounded-lg flex items-center justify-center shrink-0',
              iconClasses[resolvedVariant],
            )}
          >
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>

      <div className="space-y-1">
        <div
          className={cn(
            'font-mono tabular-nums text-xl sm:text-2xl font-bold tracking-tight leading-none',
            valueClasses[resolvedVariant],
          )}
        >
          {value}
        </div>
        {(meta || trend || actionLabel) && (
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className={cn('text-[11px] leading-snug truncate', subClasses[resolvedVariant])}>
              {trend || meta}
            </span>
            {actionLabel && (
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 text-[11px] font-semibold shrink-0',
                  resolvedVariant === 'forest' || resolvedVariant === 'leaf'
                    ? 'text-white'
                    : 'text-[#123F30] dark:text-[#6EE7A8]',
                )}
              >
                {actionLabel}
                <ArrowRight className="h-3 w-3" />
              </span>
            )}
          </div>
        )}
      </div>
    </Container>
  );
}

export function StatusText({
  status,
  tone,
}: {
  status: string;
  tone?: 'success' | 'warning' | 'danger' | 'neutral';
}) {
  const normalized = status.toLowerCase();
  const resolved =
    tone ??
    ([
      'active',
      'verified',
      'paid',
      'dispensed',
      'signed',
      'finalised',
      'completed',
      'approved',
      'normal',
      'reimbursed',
      'reported',
      'resolved',
      'available',
      'published',
      'in stock',
      'on track',
    ].some((k) => normalized.includes(k))
      ? 'success'
      : [
            'warning',
            'partial',
            'pending',
            'awaiting',
            'processing',
            'scheduled',
            'checked_in',
            'draft',
            'open',
            'in_progress',
            'low',
            'submitted',
            'occupied',
          ].some((k) => normalized.includes(k))
        ? 'warning'
        : [
              'suspended',
              'expired',
              'critical',
              'abnormal',
              'rejected',
              'cancelled',
              'unpaid',
              'severe',
              'out of stock',
              'overdue',
              'failed',
            ].some((k) => normalized.includes(k))
          ? 'danger'
          : 'neutral');

  const dotCls =
    resolved === 'success'
      ? 'bg-[#398653] dark:bg-[#4ADE80]'
      : resolved === 'warning'
        ? 'bg-[#D97706] dark:bg-[#FBBF24]'
        : resolved === 'danger'
          ? 'bg-[#DC2626] dark:bg-[#F87171]'
          : 'bg-[#55665E] dark:bg-[#96B0A4]';

  const textCls =
    resolved === 'success'
      ? 'text-[#15803D] dark:text-[#6EE7A8] font-semibold'
      : resolved === 'warning'
        ? 'text-[#B45309] dark:text-[#FCD34D] font-semibold'
        : resolved === 'danger'
          ? 'text-[#DC2626] dark:text-[#FCA5A5] font-semibold'
          : 'text-[#55665E] dark:text-[#B4C8BE] font-medium';

  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs capitalize whitespace-nowrap', textCls)}>
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', dotCls)} aria-hidden="true" />
      <span>{status.replace(/_/g, ' ')}</span>
    </span>
  );
}

export function SegmentedTabs({
  tabs,
  options,
  activeId,
  value,
  onChange,
  className,
}: {
  tabs?: {
    id: string;
    label: string;
    count?: number;
    icon?: React.ComponentType<{ className?: string }>;
  }[];
  options?: {
    value: string;
    label: string;
    count?: number;
    icon?: React.ComponentType<{ className?: string }>;
  }[];
  activeId?: string;
  value?: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  const resolvedTabs =
    tabs ??
    (options ?? []).map((opt) => ({
      id: opt.value,
      label: opt.label,
      count: opt.count,
      icon: opt.icon,
    }));
  const resolvedActiveId = activeId ?? value ?? '';

  return (
    <div
      className={cn(
        'flex sm:inline-flex flex-nowrap sm:flex-wrap overflow-x-auto max-w-full items-center gap-1.5 bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] p-1 rounded-xl shadow-[0_1px_2px_rgba(18,63,48,0.03)]',
        className,
      )}
      role="tablist"
    >
      {resolvedTabs.map((tab) => {
        const active = tab.id === resolvedActiveId;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398653] dark:focus-visible:ring-[#6EE7A8]',
              active
                ? 'bg-[#123F30] dark:bg-[#228B4E] text-white shadow-xs'
                : 'text-[#55665E] dark:text-[#B4C8BE] hover:text-[#123F30] dark:hover:text-[#F2FBF6] hover:bg-[#F3F7F4] dark:hover:bg-[#143326]',
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={cn(
                  'font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded-md',
                  active
                    ? 'bg-white/15 text-white'
                    : 'bg-[#F3F7F4] dark:bg-[#12231D] text-[#55665E] dark:text-[#B4C8BE]',
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SearchFilterBar({
  value,
  search,
  onChange,
  onSearchChange,
  onReset,
  placeholder = 'Search records...',
  filters,
  actions,
  className,
}: {
  value?: string;
  search?: string;
  onChange?: (val: string) => void;
  onSearchChange?: (val: string) => void;
  onReset?: () => void;
  placeholder?: string;
  filters?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  const queryValue = value ?? search ?? '';
  const handleQueryChange = (next: string) => {
    onChange?.(next);
    onSearchChange?.(next);
  };

  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#F3F7F4]/80 dark:bg-[#0D1A15] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl p-2.5',
        className,
      )}
    >
      <div className="flex flex-1 flex-wrap items-center gap-2 min-w-0">
        <div className="relative flex-1 w-full sm:w-auto min-w-0 sm:min-w-[200px]">
          <Search className="h-3.5 w-3.5 text-[#55665E] dark:text-[#B4C8BE] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={queryValue}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-lg border border-[#C7D0CC] dark:border-[#2B5445] bg-white dark:bg-[#09130F] pl-8 pr-8 py-1.5 text-xs sm:text-sm text-[#24332C] dark:text-[#F2FBF6] placeholder:text-[#55665E]/70 dark:placeholder:text-[#8DA89B] focus:outline-none focus:ring-2 focus:ring-[#398653] dark:focus:ring-[#6EE7A8] focus:border-[#398653]"
          />
          {queryValue && (
            <button
              type="button"
              onClick={() => handleQueryChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#55665E] dark:text-[#B4C8BE] hover:text-[#123F30] dark:hover:text-[#F2FBF6] cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {filters}
      </div>
      {(actions || onReset) && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
          {onReset && (
            <Button type="button" size="sm" variant="outline" onClick={onReset}>
              Reset
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export interface QuickActionItem {
  id?: string;
  label: string;
  description?: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  tone?: 'forest' | 'leaf' | 'sage' | 'surface' | 'primary';
}

export function QuickActionsPanel({
  title = 'Quick Actions',
  subtitle,
  actions,
  columns = 2,
  headerTone = 'forest',
  layout = 'grid',
}: {
  title?: string;
  subtitle?: string;
  actions: QuickActionItem[];
  columns?: 1 | 2 | 3;
  headerTone?: PanelHeaderTone;
  layout?: 'grid' | 'strip';
}) {
  if (layout === 'strip') {
    return (
      <div className="bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl p-2.5 shadow-[0_1px_2px_rgba(18,63,48,0.04)] flex flex-wrap items-center gap-2">
        {actions.map((item, idx) => {
          const Icon = item.icon;
          const isForest = item.tone === 'forest' || item.tone === 'primary';
          return (
            <button
              key={item.id ?? `${item.label}-${idx}`}
              type="button"
              onClick={item.onClick}
              className={cn(
                'flex-1 min-w-[120px] sm:min-w-[140px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398653] dark:focus-visible:ring-[#6EE7A8]',
                isForest
                  ? 'bg-[#123F30] dark:bg-[#228B4E] text-white border-[#123F30] dark:border-[#39A968] hover:bg-[#0D2E23] dark:hover:bg-[#2EA861]'
                  : item.tone === 'leaf'
                    ? 'bg-[#398653] dark:bg-[#195E3E] text-white border-[#398653] dark:border-[#2EA861]/50 hover:bg-[#2F7045]'
                    : item.tone === 'sage'
                      ? 'bg-[#DCE9E1] dark:bg-[#143326] text-[#123F30] dark:text-[#ECFDF5] border-[#398653]/30 dark:border-[#2EA861]/40 hover:bg-[#CBE0D3] dark:hover:bg-[#1A4332]'
                      : 'bg-[#F3F7F4] dark:bg-[#101F1A] text-[#123F30] dark:text-[#F2FBF6] border-[#C7D0CC] dark:border-[#26463A] hover:bg-[#DCE9E1]/65 dark:hover:bg-[#162C23]',
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const gridCols =
    columns === 1
      ? 'grid-cols-1'
      : columns === 3
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        : 'grid-cols-1 sm:grid-cols-2';

  const headerStyles: Record<PanelHeaderTone, string> = {
    forest: 'bg-[#123F30] dark:bg-[#13382B] text-white border-b border-[#0D2E23] dark:border-[#26463A]',
    leaf: 'bg-[#398653] dark:bg-[#195639] text-white border-b border-[#2F7045] dark:border-[#26463A]',
    danger: 'bg-[#DC2626] dark:bg-[#7F1D1D] text-white border-b border-[#B91C1C] dark:border-[#991B1B]',
    sage: 'bg-[#DCE9E1] dark:bg-[#143326] text-[#123F30] dark:text-[#ECFDF5] border-b border-[#C7D0CC] dark:border-[#26463A]',
    plain: 'bg-[#F3F7F4] dark:bg-[#101F1A] text-[#123F30] dark:text-[#ECFDF5] border-b border-[#C7D0CC] dark:border-[#26463A]',
  };

  return (
    <div className="bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(18,63,48,0.05)]">
      <div className={cn('px-4 py-2.5 flex items-center justify-between gap-2', headerStyles[headerTone])}>
        <div className="min-w-0">
          <h3 className="font-display text-[13px] sm:text-sm font-bold truncate">{title}</h3>
          {subtitle && (
            <p
              className={cn(
                'text-[11px] truncate',
                headerTone === 'forest' || headerTone === 'leaf' || headerTone === 'danger'
                  ? 'text-white/80'
                  : 'text-[#55665E] dark:text-[#B4C8BE]',
              )}
            >
              {subtitle}
            </p>
          )}
        </div>
      </div>
      <div className={cn('p-3.5 grid gap-2.5', gridCols)}>
        {actions.map((item, idx) => {
          const Icon = item.icon;
          const isForest = item.tone === 'forest' || item.tone === 'primary';
          const toneStyle =
            isForest
              ? 'bg-[#123F30] dark:bg-[#228B4E] text-white border-[#123F30] dark:border-[#39A968] hover:bg-[#0D2E23] dark:hover:bg-[#2EA861]'
              : item.tone === 'leaf'
                ? 'bg-[#398653] dark:bg-[#195E3E] text-white border-[#398653] dark:border-[#2EA861]/50 hover:bg-[#2F7045]'
                : item.tone === 'sage'
                  ? 'bg-[#DCE9E1]/85 dark:bg-[#143326] text-[#123F30] dark:text-[#ECFDF5] border-[#398653]/25 dark:border-[#2EA861]/40 hover:bg-[#DCE9E1] dark:hover:bg-[#1A4332]'
                  : 'bg-[#EEF5F0]/75 dark:bg-[#101F1A] text-[#123F30] dark:text-[#F2FBF6] border-[#C7D0CC] dark:border-[#26463A] hover:bg-[#DCE9E1]/75 dark:hover:bg-[#162C23]';
          const iconBg =
            isForest || item.tone === 'leaf'
              ? 'bg-white/15 text-white'
              : 'bg-white dark:bg-[#0C1713] text-[#123F30] dark:text-[#6EE7A8] border border-[#C7D0CC] dark:border-[#26463A]';
          const subText =
            isForest || item.tone === 'leaf'
              ? 'text-white/80'
              : 'text-[#55665E] dark:text-[#B4C8BE]';

          return (
            <button
              key={item.id ?? `${item.label}-${idx}`}
              type="button"
              onClick={item.onClick}
              className={cn(
                'flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398653] dark:focus-visible:ring-[#6EE7A8]',
                toneStyle,
              )}
            >
              <span
                className={cn(
                  'h-8 w-8 rounded-lg flex items-center justify-center shrink-0',
                  iconBg,
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold truncate">{item.label}</div>
                {item.description && (
                  <div className={cn('text-[11px] truncate mt-0.5', subText)}>
                    {item.description}
                  </div>
                )}
              </div>
              <ArrowRight className="h-3.5 w-3.5 opacity-60 shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DataTableShell({
  children,
  footer,
  className,
  loading,
  isEmpty,
  empty,
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  loading?: boolean;
  isEmpty?: boolean;
  empty?: React.ReactNode;
}) {
  if (loading) {
    return (
      <div
        className={cn(
          'bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl p-6 space-y-2.5 shadow-[0_1px_2px_rgba(18,63,48,0.04)]',
          className,
        )}
      >
        <div className="h-8 rounded-lg bg-[#F3F7F4] dark:bg-[#12231D] animate-pulse" />
        <div className="h-8 rounded-lg bg-[#F3F7F4] dark:bg-[#12231D] animate-pulse" />
        <div className="h-8 rounded-lg bg-[#F3F7F4] dark:bg-[#12231D] animate-pulse" />
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className={cn(className)}>
        {empty ?? (
          <EmptyState
            title="No records found"
            description="No matching records are currently available for this view."
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(18,63,48,0.04)] max-w-full min-w-0',
        className,
      )}
    >
      <div className="overflow-x-auto max-w-full">{children}</div>
      {footer && (
        <div className="px-4 py-2.5 border-t border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/70 dark:bg-[#101F1A]">
          {footer}
        </div>
      )}
    </div>
  );
}

export function usePagination<T>(items: T[], pageSize = 10) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  useEffect(() => {
    if (page > totalPages) {
      setPage(1);
    }
  }, [page, totalPages]);

  const safePage = Math.min(page, totalPages);
  const startIndex = items.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(items.length, safePage * pageSize);

  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, safePage, pageSize]);

  return {
    page: safePage,
    setPage,
    totalPages,
    totalItems: items.length,
    pageSize,
    startIndex,
    endIndex,
    paginated,
    pagedItems: paginated,
  };
}

export function TablePagination({
  page,
  totalPages,
  totalItems,
  pageSize = 10,
  startIndex,
  endIndex,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize?: number;
  startIndex?: number;
  endIndex?: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalItems === 0) return null;
  const start = startIndex ?? (page - 1) * pageSize + 1;
  const end = endIndex ?? Math.min(totalItems, page * pageSize);

  const maxVisible = 5;
  let windowStart = Math.max(1, page - 2);
  const windowEnd = Math.min(totalPages, windowStart + maxVisible - 1);
  windowStart = Math.max(1, windowEnd - maxVisible + 1);
  const pages = Array.from({ length: windowEnd - windowStart + 1 }, (_, i) => windowStart + i);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#55665E] dark:text-[#B4C8BE]">
      <div className="font-mono tabular-nums">
        Showing <span className="font-semibold text-[#123F30] dark:text-[#6EE7A8]">{start}</span>–
        <span className="font-semibold text-[#123F30] dark:text-[#6EE7A8]">{end}</span> of{' '}
        <span className="font-semibold text-[#123F30] dark:text-[#6EE7A8]">{totalItems}</span> records
      </div>
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(1)}
            aria-label="First page"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] text-[#24332C] dark:text-[#F2FBF6] hover:bg-[#F3F7F4] dark:hover:bg-[#143326] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronsLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] text-[#24332C] dark:text-[#F2FBF6] hover:bg-[#F3F7F4] dark:hover:bg-[#143326] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          {pages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={cn(
                'h-7 min-w-[28px] px-2 inline-flex items-center justify-center rounded-md border text-xs font-mono tabular-nums transition-colors cursor-pointer',
                p === page
                  ? 'bg-[#123F30] dark:bg-[#228B4E] border-[#123F30] dark:border-[#39A968] text-white font-semibold'
                  : 'bg-white dark:bg-[#0C1713] border-[#C7D0CC] dark:border-[#26463A] text-[#24332C] dark:text-[#F2FBF6] hover:bg-[#F3F7F4] dark:hover:bg-[#143326]',
              )}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] text-[#24332C] dark:text-[#F2FBF6] hover:bg-[#F3F7F4] dark:hover:bg-[#143326] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(totalPages)}
            aria-label="Last page"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] text-[#24332C] dark:text-[#F2FBF6] hover:bg-[#F3F7F4] dark:hover:bg-[#143326] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronsRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export function CenterDonutChart({
  data,
  centerValue,
  centerLabel,
  colors = ['#123F30', '#398653', '#0F766E', '#7AB38D', '#D97706'],
  valueFormatter,
}: {
  data: { name: string; value: number; color?: string }[];
  centerValue: string | number;
  centerLabel: string;
  colors?: string[];
  valueFormatter?: (value: number) => string;
}) {
  const total = data.reduce((sum, d) => sum + Number(d.value || 0), 0);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="relative h-40 w-40 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={45}
              outerRadius={68}
              paddingAngle={3}
            >
              {data.map((entry, idx) => (
                <Cell key={idx} fill={entry.color || colors[idx % colors.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                borderRadius: '10px',
                borderColor: 'var(--nva-silver)',
                backgroundColor: 'var(--nva-surface)',
                color: 'var(--nva-charcoal)',
                fontSize: '12px',
              }}
              formatter={(val: any) =>
                valueFormatter ? valueFormatter(Number(val ?? 0)) : Number(val ?? 0).toLocaleString()
              }
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="font-mono tabular-nums text-sm font-bold text-[#123F30] dark:text-[#ECFDF5] leading-tight">
            {centerValue}
          </span>
          <span className="text-[10px] font-medium text-[#55665E] dark:text-[#B4C8BE] leading-tight mt-0.5">
            {centerLabel}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2 text-xs">
        {data.map((item, idx) => {
          const pct = total > 0 ? Math.round((Number(item.value || 0) / total) * 100) : 0;
          const swatch = item.color || colors[idx % colors.length];
          return (
            <div key={item.name} className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[#24332C] dark:text-[#F2FBF6] min-w-0">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: swatch }} />
                <span className="truncate">{item.name}</span>
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#123F30] dark:text-[#6EE7A8] shrink-0">
                {valueFormatter ? valueFormatter(Number(item.value || 0)) : `${item.value} (${pct}%)`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ProgressBar({
  value,
  max = 100,
  tone = 'emerald',
  label,
  showPercent,
}: {
  value: number;
  max?: number;
  tone?: 'emerald' | 'forest' | 'warning' | 'danger';
  label?: string;
  showPercent?: boolean;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  const barColor =
    tone === 'danger'
      ? 'bg-[#DC2626] dark:bg-[#F87171]'
      : tone === 'warning'
        ? 'bg-[#D97706] dark:bg-[#FBBF24]'
        : tone === 'forest'
          ? 'bg-[#123F30] dark:bg-[#34D399]'
          : 'bg-[#398653] dark:bg-[#4ADE80]';

  return (
    <div className="space-y-1">
      {(label || showPercent) && (
        <div className="flex items-center justify-between text-[11px] text-[#55665E] dark:text-[#B4C8BE] gap-2">
          <span>{label ?? ''}</span>
          {(showPercent ?? Boolean(label)) && (
            <span className="font-mono tabular-nums font-semibold text-[#123F30] dark:text-[#6EE7A8]">{pct}%</span>
          )}
        </div>
      )}
      <div className="h-2 w-full rounded-full bg-[#DCE9E1] dark:bg-[#143326] overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-300', barColor)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function DetailKeyValue({
  label,
  value,
  mono = false,
  items,
}: {
  label?: string;
  value?: React.ReactNode;
  mono?: boolean;
  items?: {
    label: string;
    value: React.ReactNode;
    mono?: boolean;
  }[];
}) {
  if (items) {
    return (
      <div className="divide-y divide-[#C7D0CC]/60 dark:divide-[#26463A]">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex items-baseline justify-between gap-3 py-1.5 text-xs"
          >
            <span className="text-[#55665E] dark:text-[#B4C8BE] shrink-0">{item.label}</span>
            <span
              className={cn(
                'text-right font-medium text-[#24332C] dark:text-[#F2FBF6] truncate',
                item.mono && 'font-mono tabular-nums',
              )}
            >
              {item.value}
            </span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5 border-b border-[#C7D0CC]/60 dark:border-[#26463A] last:border-b-0 text-xs">
      <span className="text-[#55665E] dark:text-[#B4C8BE] shrink-0">{label}</span>
      <span
        className={cn(
          'text-right font-medium text-[#24332C] dark:text-[#F2FBF6] truncate',
          mono && 'font-mono tabular-nums',
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-[#24332C] dark:text-[#E2F3EA] flex items-center gap-1">
        <span>{label}</span>
        {required && <span className="text-[#DC2626] dark:text-[#F87171]">*</span>}
      </span>
      {children}
      {hint && !error && <span className="block text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{hint}</span>}
      {error && <span className="block text-[11px] text-[#DC2626] dark:text-[#FCA5A5]">{error}</span>}
    </label>
  );
}

export const inputClass =
  'w-full rounded-lg border border-[#C7D0CC] dark:border-[#2B5445] bg-white dark:bg-[#09130F] px-3 py-2 text-sm text-[#24332C] dark:text-[#F2FBF6] placeholder:text-[#55665E]/70 dark:placeholder:text-[#8DA89B] transition-colors focus:outline-none focus:ring-2 focus:ring-[#398653] dark:focus:ring-[#6EE7A8] focus:border-[#398653] disabled:bg-[#F3F7F4] dark:disabled:bg-[#101F1A] disabled:text-[#55665E] dark:disabled:text-[#8DA89B]';

export const selectClass = inputClass;

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#123F30]/40 dark:bg-black/75 backdrop-blur-[2px] p-2.5 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cn(
          'nva-modal-enter w-full max-h-[calc(100vh-1.5rem)] sm:max-h-[calc(100vh-2rem)] flex flex-col bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl shadow-xl overflow-hidden my-auto',
          maxWidth,
        )}
      >
        <div className="flex items-start justify-between gap-3 sm:gap-4 px-4 sm:px-5 py-3 sm:py-4 border-b border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#101F1A] shrink-0">
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base font-semibold text-[#123F30] dark:text-[#ECFDF5] break-words sm:truncate">{title}</h3>
            {subtitle && <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#55665E] dark:text-[#B4C8BE] hover:bg-[#DCE9E1] dark:hover:bg-[#143326] hover:text-[#123F30] dark:hover:text-[#F2FBF6] cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398653] dark:focus-visible:ring-[#6EE7A8]"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-3.5 sm:p-5 flex-1 min-h-0 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon: Icon,
  action,
}: {
  title: string;
  description: string;
  icon?: React.ComponentType<{ className?: string }>;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-10 px-6 text-center border border-dashed border-[#C7D0CC] dark:border-[#26463A] rounded-xl bg-[#F3F7F4]/60 dark:bg-[#0D1A15]">
      {Icon && (
        <div className="h-10 w-10 rounded-xl bg-[#DCE9E1] dark:bg-[#143326] text-[#123F30] dark:text-[#6EE7A8] flex items-center justify-center mx-auto mb-3">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <p className="font-display text-sm font-semibold text-[#123F30] dark:text-[#ECFDF5]">{title}</p>
      <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-1 max-w-md mx-auto leading-relaxed">{description}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function Banner({
  type = 'info',
  message,
  onDismiss,
}: {
  type?: 'info' | 'error' | 'success' | 'warning';
  message: string;
  onDismiss?: () => void;
}) {
  const styles = {
    info: 'bg-[#DCE9E1]/65 dark:bg-[#122D23] border-[#398653]/40 dark:border-[#2EA861]/50 text-[#123F30] dark:text-[#ECFDF5]',
    success: 'bg-[#DCE9E1] dark:bg-[#143326] border-[#398653] dark:border-[#34D399]/60 text-[#123F30] dark:text-[#ECFDF5]',
    warning: 'bg-[#FEF3C7] dark:bg-[#332206] border-[#D97706] dark:border-[#F59E0B]/60 text-[#92400E] dark:text-[#FDE68A]',
    error: 'bg-[#FEE2E2] dark:bg-[#381012] border-[#DC2626] dark:border-[#EF4444]/60 text-[#991B1B] dark:text-[#FECACA]',
  };
  const Icon = type === 'error' ? AlertCircle : type === 'success' ? CheckCircle2 : Info;

  return (
    <div
      className={cn(
        'nva-fade-in flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-xs font-medium',
        styles[type],
      )}
    >
      <div className="flex items-center gap-2 min-w-0">
        <Icon className="h-4 w-4 shrink-0" />
        <span className="leading-snug">{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          aria-label="Dismiss notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
