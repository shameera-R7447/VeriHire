import {
  ShieldCheck,
  Clock,
  AlertTriangle,
  HelpCircle,
  XCircle,
} from 'lucide-react';
import type { CompanyStatus, ReportStatus } from '../types';

type AnyStatus = CompanyStatus | ReportStatus | 'no_reports';

const STATUS_MAP: Record<
  AnyStatus,
  { label: string; badgeClass: string; Icon: typeof ShieldCheck }
> = {
  verified: {
    label: 'Verified',
    badgeClass: 'bg-emerald-100/95 text-emerald-800 border-emerald-300',
    Icon: ShieldCheck,
  },
  under_review: {
    label: 'Under Review',
    badgeClass: 'bg-orange-100/95 text-orange-800 border-orange-300',
    Icon: Clock,
  },
  reported: {
    label: 'Reported',
    badgeClass: 'bg-red-100/95 text-red-800 border-red-300',
    Icon: AlertTriangle,
  },
  pending: {
    label: 'Pending',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    Icon: Clock,
  },
  rejected: {
    label: 'Rejected',
    badgeClass: 'bg-red-100/90 text-red-800 border-red-300',
    Icon: XCircle,
  },
  no_reports: {
    label: 'No Records Found',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    Icon: HelpCircle,
  },
};

export function StatusIndicator({ status }: { status: AnyStatus }) {
  const meta = STATUS_MAP[status] ?? STATUS_MAP.pending;
  const { Icon } = meta;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold tracking-wide whitespace-nowrap shrink-0 ${meta.badgeClass}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
