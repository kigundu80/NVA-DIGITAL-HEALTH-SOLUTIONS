import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  BedDouble,
  Calendar,
  Check,
  CreditCard,
  FlaskConical,
  Handshake,
  HeartHandshake,
  LayoutDashboard,
  Microscope,
  Pill,
  Plus,
  RefreshCw,
  Stethoscope,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiRequest } from '../../lib/api.ts';
import {
  createShiftReminder,
  deleteShiftReminder,
  markShiftReminderDone,
  SHIFT_TITLE_MAX_LENGTH,
  subscribeShiftReminders,
  type ShiftReminderRecord,
} from '../../lib/firestoreSync.ts';
import { canAccessModule, formatUgx, type ModuleKey } from '../../lib/roles.ts';
import type { SessionUser } from '../AppShell.tsx';
import {
  Banner,
  Button,
  CenterDonutChart,
  DataTableShell,
  EmptyState,
  MetricTile,
  PageHeader,
  QuickActionsPanel,
  SectionHeader,
  StatusText,
  Surface,
  TablePagination,
  inputClass,
  usePagination,
  type QuickActionItem,
} from '../ui/Primitives.tsx';

const PIE_COLORS = ['#123F30', '#398653', '#0F766E', '#7AB38D', '#D97706'];

export function DashboardView({
  user,
  onNavigate,
  authReady = false,
  firebaseUid = null,
}: {
  user: SessionUser;
  onNavigate: (mod: ModuleKey) => void;
  authReady?: boolean;
  firebaseUid?: string | null;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reminders, setReminders] = useState<ShiftReminderRecord[]>([]);
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderPriority, setReminderPriority] = useState<'routine' | 'urgent'>('routine');
  const [reminderSaving, setReminderSaving] = useState(false);
  const [reminderError, setReminderError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest('/api/dashboard/summary');
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Unable to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user.effectiveFacilityId, user.effectiveRole]);

  useEffect(() => {
    if (!authReady || !firebaseUid) {
      setReminders([]);
      return;
    }
    const unsubscribe = subscribeShiftReminders(
      firebaseUid,
      (rows) => {
        setReminders(rows);
        setReminderError(null);
      },
      (err) => {
        setReminderError(err.message || 'Unable to sync shift reminders.');
      },
    );
    return unsubscribe;
  }, [authReady, firebaseUid]);

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUid) return;
    setReminderSaving(true);
    setReminderError(null);
    try {
      await createShiftReminder(
        firebaseUid,
        user.effectiveFacilityId ?? 0,
        reminderTitle,
        reminderPriority,
      );
      setReminderTitle('');
      setReminderPriority('routine');
    } catch (err: any) {
      setReminderError(err.message || 'Could not save shift reminder.');
    } finally {
      setReminderSaving(false);
    }
  };

  const recentAppointments: any[] = data?.recentAppointments ?? [];
  const apptPagination = usePagination(recentAppointments, 6);

  const m = data?.metrics ?? {};
  const role = user.effectiveRole;

  const revenueMixData = useMemo(() => {
    const rows = (data?.revenueByCategory ?? []) as { category: string; total: number }[];
    return rows.filter((r) => Number(r.total) > 0);
  }, [data?.revenueByCategory]);

  const operationalDistribution = useMemo(() => {
    const items = [
      { name: "Today's Visits", value: Number(m.todaysAppointments ?? 0) },
      { name: 'Active Inpatients', value: Number(m.activeAdmissions ?? 0) },
      { name: 'Pending Labs', value: Number(m.pendingLabOrders ?? 0) + Number(m.awaitingLabVerification ?? 0) },
      { name: 'Pending Rx', value: Number(m.pendingPrescriptions ?? 0) },
    ].filter((i) => i.value > 0);
    return items;
  }, [m]);

  const quickActions = useMemo<QuickActionItem[]>(() => {
    const candidates: (QuickActionItem & { mod: ModuleKey })[] = [
      {
        id: 'qa-patients',
        mod: 'patients',
        label: 'Patient Registry',
        description: 'Register or search patient files',
        icon: UserPlus,
        tone: 'forest',
        onClick: () => onNavigate('patients'),
      },
      {
        id: 'qa-appointments',
        mod: 'appointments',
        label: 'Appointments',
        description: 'Manage schedule & check-in queue',
        icon: Calendar,
        tone: 'sage',
        onClick: () => onNavigate('appointments'),
      },
      {
        id: 'qa-ehr',
        mod: 'ehr',
        label: 'Clinical EHR',
        description: 'Vitals, SOAP notes & orders',
        icon: Stethoscope,
        tone: 'leaf',
        onClick: () => onNavigate('ehr'),
      },
      {
        id: 'qa-pharmacy',
        mod: 'pharmacy',
        label: 'Pharmacy Desk',
        description: 'Dispense Rx & check batch stock',
        icon: Pill,
        tone: 'surface',
        onClick: () => onNavigate('pharmacy'),
      },
      {
        id: 'qa-lab',
        mod: 'laboratory',
        label: 'Lab Worklist',
        description: 'Specimens & result verification',
        icon: FlaskConical,
        tone: 'surface',
        onClick: () => onNavigate('laboratory'),
      },
      {
        id: 'qa-billing',
        mod: 'billing',
        label: 'Billing & Cashier',
        description: 'Invoices, receipts & MoMo closeout',
        icon: CreditCard,
        tone: 'sage',
        onClick: () => onNavigate('billing'),
      },
      {
        id: 'qa-partners',
        mod: 'partners_portal',
        label: 'Partners & Suppliers',
        description: 'Catalogues, shipments & SLAs',
        icon: Handshake,
        tone: 'leaf',
        onClick: () => onNavigate('partners_portal'),
      },
      {
        id: 'qa-research',
        mod: 'research_portal',
        label: 'Research & Innovation',
        description: 'IRB studies & anonymized datasets',
        icon: Microscope,
        tone: 'surface',
        onClick: () => onNavigate('research_portal'),
      },
      {
        id: 'qa-communities',
        mod: 'communities_portal',
        label: 'Communities Portal',
        description: 'Health drives & CHW referrals',
        icon: HeartHandshake,
        tone: 'sage',
        onClick: () => onNavigate('communities_portal'),
      },
    ];
    return candidates
      .filter((item) =>
        canAccessModule(user.effectiveRole, item.mod, user.enabledModules, user.customPermissions),
      )
      .slice(0, 6);
  }, [user.effectiveRole, user.enabledModules, user.customPermissions, onNavigate]);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="h-20 bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error) {
    return <Banner type="error" message={error} />;
  }

  const headerTitle =
    role === 'doctor'
      ? 'Clinical Consultation Overview'
      : role === 'pharmacist'
        ? 'Pharmacy & Inventory Control'
        : role === 'lab_technician'
          ? 'Laboratory Operations Worklist'
          : role === 'accountant' || role === 'cashier'
            ? 'Revenue & Billing Summary'
            : 'Hospital Operations Dashboard';

  const HeaderIcon =
    role === 'doctor'
      ? Stethoscope
      : role === 'pharmacist'
        ? Pill
        : role === 'lab_technician'
          ? FlaskConical
          : role === 'accountant' || role === 'cashier'
            ? CreditCard
            : LayoutDashboard;

  const totalAlertsCount = (m.lowStockCount ?? 0) + (m.expiringBatchesCount ?? 0);
  const totalActiveQueue = operationalDistribution.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        icon={HeaderIcon}
        title={headerTitle}
        subtitle={`Real-time clinical, diagnostic, and financial figures for ${user.facilityName} · ${user.facilityCode}`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            {(m.awaitingLabVerification ?? 0) > 0 &&
              canAccessModule(role, 'laboratory', user.enabledModules, user.customPermissions) && (
                <Button variant="soft" size="sm" onClick={() => onNavigate('laboratory')}>
                  Verify Lab Results ({m.awaitingLabVerification})
                </Button>
              )}
            {(m.pendingPrescriptions ?? 0) > 0 &&
              canAccessModule(role, 'pharmacy', user.enabledModules, user.customPermissions) && (
                <Button variant="secondary" size="sm" onClick={() => onNavigate('pharmacy')}>
                  Dispense Rx ({m.pendingPrescriptions})
                </Button>
              )}
            {canAccessModule(role, 'patients', user.enabledModules, user.customPermissions) && (
              <Button size="sm" onClick={() => onNavigate('patients')}>
                <UserPlus className="h-3.5 w-3.5" />
                Patient Registry
              </Button>
            )}
          </>
        }
      />

      {/* Row 1: 5-Column Primary Operational KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricTile
          variant="forest"
          icon={Users}
          label="Registered Patients"
          value={m.totalPatients ?? 0}
          meta="Active facility records"
          onClick={
            canAccessModule(role, 'patients', user.enabledModules, user.customPermissions)
              ? () => onNavigate('patients')
              : undefined
          }
          actionLabel={
            canAccessModule(role, 'patients', user.enabledModules, user.customPermissions)
              ? 'Registry'
              : undefined
          }
        />
        <MetricTile
          variant="leaf"
          icon={Calendar}
          label="Today's Appointments"
          value={m.todaysAppointments ?? 0}
          meta="Scheduled & checked-in"
          onClick={
            canAccessModule(role, 'appointments', user.enabledModules, user.customPermissions)
              ? () => onNavigate('appointments')
              : undefined
          }
          actionLabel={
            canAccessModule(role, 'appointments', user.enabledModules, user.customPermissions)
              ? 'Queue'
              : undefined
          }
        />
        <MetricTile
          variant="sage"
          icon={BedDouble}
          label="Admitted / Available Beds"
          value={`${m.activeAdmissions ?? 0} / ${m.availableBeds ?? 0}`}
          meta={`Of ${m.totalBeds ?? 0} facility beds`}
          onClick={
            canAccessModule(role, 'admissions', user.enabledModules, user.customPermissions)
              ? () => onNavigate('admissions')
              : undefined
          }
          actionLabel={
            canAccessModule(role, 'admissions', user.enabledModules, user.customPermissions)
              ? 'Wards'
              : undefined
          }
        />
        <MetricTile
          variant="surface"
          icon={CreditCard}
          label="Collected Revenue"
          value={formatUgx(m.collectedRevenueUgx ?? 0, user.currency)}
          meta={`Outstanding: ${formatUgx(m.outstandingBalanceUgx ?? 0, user.currency)}`}
          tone="accent"
          onClick={
            canAccessModule(role, 'billing', user.enabledModules, user.customPermissions)
              ? () => onNavigate('billing')
              : undefined
          }
          actionLabel={
            canAccessModule(role, 'billing', user.enabledModules, user.customPermissions)
              ? 'Ledger'
              : undefined
          }
        />
        <MetricTile
          variant="info"
          icon={Pill}
          label="Pending Prescriptions"
          value={m.pendingPrescriptions ?? 0}
          meta="Awaiting pharmacy dispensing"
          onClick={
            canAccessModule(role, 'pharmacy', user.enabledModules, user.customPermissions)
              ? () => onNavigate('pharmacy')
              : undefined
          }
          actionLabel={
            canAccessModule(role, 'pharmacy', user.enabledModules, user.customPermissions)
              ? 'Dispense'
              : undefined
          }
        />
      </div>

      {/* Row 2: Diagnostics & Pharmacy Safety KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricTile
          variant="surface"
          icon={FlaskConical}
          label="Pending Lab Processing"
          value={m.pendingLabOrders ?? 0}
          meta="Ordered / specimen processing"
        />
        <MetricTile
          variant={(m.awaitingLabVerification ?? 0) > 0 ? 'warning' : 'surface'}
          icon={Activity}
          label="Awaiting Lab Verification"
          value={m.awaitingLabVerification ?? 0}
          meta="Requires authorized sign-off"
        />
        <MetricTile
          variant={totalAlertsCount > 0 ? 'danger' : 'surface'}
          icon={AlertTriangle}
          label="Pharmacy Stock Alerts"
          value={totalAlertsCount}
          meta={`${m.lowStockCount ?? 0} low stock · ${m.expiringBatchesCount ?? 0} near expiry`}
        />
      </div>

      {/* Analytics Row: Department Activity + Revenue Mix + Operational Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Surface className="p-5 lg:col-span-5">
          <SectionHeader
            tone="forest"
            icon={Calendar}
            title="Department Appointment Volume"
            subtitle="Outpatient activity across clinical units"
            action={
              canAccessModule(role, 'appointments', user.enabledModules, user.customPermissions) ? (
                <Button
                  variant="ghost"
                  size="xs"
                  className="text-white/90 hover:text-white hover:bg-white/15"
                  onClick={() => onNavigate('appointments')}
                >
                  View Schedule →
                </Button>
              ) : undefined
            }
          />
          <div className="h-60">
            {(data?.departmentActivity ?? []).length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.departmentActivity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--nva-silver)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--nva-muted)' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--nva-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      backgroundColor: 'var(--nva-surface)', borderColor: 'var(--nva-silver)', color: 'var(--nva-charcoal)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="appointments" name="Appointments" fill="var(--nva-chart-primary)" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                title="No department activity yet"
                description="Book appointments to populate department analytics."
              />
            )}
          </div>
        </Surface>

        <Surface className="p-5 lg:col-span-3">
          <SectionHeader
            tone="forest"
            icon={CreditCard}
            title="Revenue by Category"
            subtitle={`Billed (${user.currency})`}
            action={
              canAccessModule(role, 'billing', user.enabledModules, user.customPermissions) ? (
                <Button
                  variant="ghost"
                  size="xs"
                  className="text-white/90 hover:text-white hover:bg-white/15"
                  onClick={() => onNavigate('billing')}
                >
                  Ledger →
                </Button>
              ) : undefined
            }
          />
          <div className="h-60">
            {revenueMixData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueMixData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--nva-silver)" />
                  <XAxis dataKey="category" tick={{ fontSize: 11, fill: 'var(--nva-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--nva-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      backgroundColor: 'var(--nva-surface)', borderColor: 'var(--nva-silver)', color: 'var(--nva-charcoal)',
                      fontSize: '12px',
                    }}
                    formatter={(val: any) => formatUgx(Number(val ?? 0), user.currency)}
                  />
                  <Bar dataKey="total" name="Amount" fill="#398653" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                title="No billed items yet"
                description="Create invoices from consultations, labs, or pharmacy dispensing."
              />
            )}
          </div>
        </Surface>

        <Surface className="p-5 lg:col-span-4">
          <SectionHeader
            tone="forest"
            icon={Activity}
            title="Active Queue Mix"
            subtitle="Live facility workload"
          />
          {operationalDistribution.length > 0 ? (
            <div className="pt-2">
              <CenterDonutChart
                data={operationalDistribution}
                centerValue={totalActiveQueue}
                centerLabel="Active Queue"
                colors={PIE_COLORS}
              />
            </div>
          ) : (
            <EmptyState
              title="Queue clear"
              description="Active visits, inpatient admissions, labs, and prescriptions appear here."
            />
          )}
        </Surface>
      </div>

      {/* Operations Tables + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          <Surface className="p-5 space-y-4">
            <SectionHeader
              tone="forest"
              icon={Calendar}
              title="Recent Patient Appointments"
              subtitle="Front-desk & outpatient consultation pipeline"
              action={
                canAccessModule(role, 'ehr', user.enabledModules, user.customPermissions) ? (
                  <Button
                    variant="ghost"
                    size="xs"
                    className="text-white/90 hover:text-white hover:bg-white/15"
                    onClick={() => onNavigate('ehr')}
                  >
                    Open EHR →
                  </Button>
                ) : undefined
              }
            />

            {recentAppointments.length > 0 ? (
              <DataTableShell
                footer={
                  <TablePagination
                    page={apptPagination.page}
                    totalPages={apptPagination.totalPages}
                    totalItems={apptPagination.totalItems}
                    pageSize={apptPagination.pageSize}
                    onPageChange={apptPagination.setPage}
                  />
                }
              >
                <table className="nva-table w-full text-left border-collapse">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Date · Time</th>
                      <th>Reason</th>
                      <th className="text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {apptPagination.paginated.map((a: any) => (
                      <tr key={a.id}>
                        <td>
                          <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{a.patient_name}</div>
                          <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{a.mrn}</div>
                        </td>
                        <td className="font-mono tabular-nums text-[#55665E] dark:text-[#B4C8BE] whitespace-nowrap">
                          {a.appointment_date} · {a.time_slot}
                        </td>
                        <td className="text-[#24332C] dark:text-[#F2FBF6] max-w-[200px] truncate">
                          {a.reason}
                        </td>
                        <td className="text-right">
                          <StatusText status={a.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </DataTableShell>
            ) : (
              <EmptyState
                title="No appointments scheduled"
                description="Book an appointment to begin the patient visit flow."
              />
            )}
          </Surface>

          {/* Cross-Device Shift Reminders (Firebase Firestore Real-Time Sync) */}
          {firebaseUid && (
            <Surface className="p-5 space-y-4">
              <SectionHeader
                tone="forest"
                icon={Check}
                title="My Shift Reminders"
                subtitle="Personal operational checklist synced across sessions and devices"
              />
              {reminderError && (
                <Banner
                  type="error"
                  message={reminderError}
                  onDismiss={() => setReminderError(null)}
                />
              )}
              <form onSubmit={handleAddReminder} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  required
                  maxLength={SHIFT_TITLE_MAX_LENGTH}
                  className={`${inputClass} flex-1`}
                  placeholder="Add shift reminder (e.g. Confirm afternoon ward vitals round)..."
                  value={reminderTitle}
                  onChange={(e) => setReminderTitle(e.target.value)}
                />
                <select
                  className={`${inputClass} sm:w-36`}
                  value={reminderPriority}
                  onChange={(e) => setReminderPriority(e.target.value as 'routine' | 'urgent')}
                >
                  <option value="routine">Routine</option>
                  <option value="urgent">Urgent</option>
                </select>
                <Button type="submit" size="sm" disabled={reminderSaving || !reminderTitle.trim()}>
                  <Plus className="h-3.5 w-3.5" />
                  {reminderSaving ? 'Saving...' : 'Add Reminder'}
                </Button>
              </form>

              {reminders.length === 0 ? (
                <EmptyState
                  title="No shift reminders added"
                  description="Create a personal checklist item above to track tasks across your clinical shift."
                />
              ) : (
                <div className="divide-y divide-[#C7D0CC]/60 dark:divide-[#26463A]/60">
                  {reminders.map((rem) => (
                    <div
                      key={rem.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          disabled={rem.status === 'done'}
                          onClick={() => {
                            void markShiftReminderDone(rem.id).catch((err: any) =>
                              setReminderError(err.message || 'Unable to complete reminder.'),
                            );
                          }}
                          title={rem.status === 'done' ? 'Completed' : 'Mark complete'}
                          className={`h-5 w-5 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                            rem.status === 'done'
                              ? 'bg-[#398653] border-[#398653] dark:border-[#6EE7A8] text-white cursor-default'
                              : 'border-[#9BA8A1] dark:border-[#355E4E] bg-white dark:bg-[#0C1713] hover:border-[#123F30] dark:hover:border-[#6EE7A8]'
                          }`}
                        >
                          {rem.status === 'done' && <Check className="h-3 w-3" />}
                        </button>
                        <span
                          className={`truncate ${
                            rem.status === 'done'
                              ? 'line-through text-[#55665E] dark:text-[#B4C8BE]'
                              : 'text-[#24332C] dark:text-[#F2FBF6] font-medium'
                          }`}
                        >
                          {rem.title}
                        </span>
                        <StatusText
                          status={rem.priority === 'urgent' ? 'Urgent' : 'Routine'}
                          tone={rem.priority === 'urgent' && rem.status !== 'done' ? 'warning' : 'neutral'}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          void deleteShiftReminder(rem.id).catch((err: any) =>
                            setReminderError(err.message || 'Unable to remove reminder.'),
                          );
                        }}
                        className="p-1.5 rounded text-[#55665E] dark:text-[#B4C8BE] hover:text-[#DC2626] hover:bg-[#FEE2E2]/40 cursor-pointer shrink-0"
                        title="Delete reminder"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Surface>
          )}
        </div>

        {/* Right Column: Pharmacy Safety Alerts + Module Quick Actions */}
        <div className="lg:col-span-5 space-y-5">
          {quickActions.length > 0 && (
            <QuickActionsPanel
              title="Quick Actions"
              subtitle="Direct jump to authorized clinical & operational modules"
              headerTone="leaf"
              actions={quickActions}
              columns={2}
            />
          )}

          <Surface className="p-5">
            <SectionHeader
              tone={totalAlertsCount > 0 ? 'danger' : 'forest'}
              icon={AlertTriangle}
              title="Pharmacy Safety & Expiry Alerts"
              subtitle="Low stock and batches expiring within 45 days"
              action={
                canAccessModule(role, 'pharmacy', user.enabledModules, user.customPermissions) ? (
                  <Button
                    variant="ghost"
                    size="xs"
                    className="text-white/90 hover:text-white hover:bg-white/15"
                    onClick={() => onNavigate('pharmacy')}
                  >
                    Manage Pharmacy →
                  </Button>
                ) : undefined
              }
            />
            <div className="space-y-2.5">
              {(data?.lowStockAlerts ?? []).map((med: any) => (
                <div
                  key={`low-${med.id}`}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FEF3C7]/65 dark:bg-[#332206]/65 border border-[#D97706]/35 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#24332C] dark:text-[#F2FBF6] truncate">
                      Low Stock · {med.name}
                    </div>
                    <div className="text-[#55665E] dark:text-[#B4C8BE]">
                      Available:{' '}
                      <span className="font-mono tabular-nums font-semibold text-[#92400E] dark:text-[#FDE68A]">
                        {med.stock}
                      </span>{' '}
                      (Reorder: {med.reorder_level})
                    </div>
                  </div>
                  <StatusText status="Reorder Required" tone="warning" />
                </div>
              ))}
              {(data?.expiringBatches ?? []).map((batch: any) => (
                <div
                  key={`exp-${batch.id}`}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FEE2E2]/55 dark:bg-[#381012]/55 border border-[#DC2626]/35 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#24332C] dark:text-[#F2FBF6] truncate">
                      Batch Expiry · {batch.name} ({batch.batch_number})
                    </div>
                    <div className="text-[#55665E] dark:text-[#B4C8BE] font-mono tabular-nums">
                      Expires {batch.expiry_date} · Qty {batch.quantity_on_hand}
                    </div>
                  </div>
                  <StatusText status="Expiry Alert" tone="danger" />
                </div>
              ))}
              {(data?.lowStockAlerts ?? []).length === 0 &&
                (data?.expiringBatches ?? []).length === 0 && (
                  <EmptyState
                    title="All pharmacy stock nominal"
                    description="No medicines below reorder thresholds or nearing expiry."
                  />
                )}
            </div>
          </Surface>
        </div>
      </div>
    </div>
  );
}
