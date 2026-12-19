import React, { useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  Calendar,
  CalendarPlus,
  FlaskConical,
  HeartPulse,
  MessageSquare,
  Pill,
  Printer,
  Receipt,
  Send,
  ShieldCheck,
  Video,
  Wallet,
  XCircle,
} from 'lucide-react';
import { apiRequest, resolveApiUrl } from '../../lib/api.ts';
import { formatUgx, getRoleLabel } from '../../lib/roles.ts';
import {
  Banner,
  Button,
  EmptyState,
  Field,
  MetricTile,
  Modal,
  NVA_LOGO_URL,
  PageHeader,
  QuickActionsPanel,
  SectionHeader,
  SegmentedTabs,
  StatusText,
  Surface,
  inputClass,
} from '../ui/Primitives.tsx';

export function PatientPortalView({ currency, facilityName }: { currency: string; facilityName?: string }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [showBookModal, setShowBookModal] = useState(false);
  const [bookForm, setBookForm] = useState({
    appointmentDate: new Date().toISOString().slice(0, 10),
    timeSlot: '10:30',
    reason: '',
  });

  const [showTeleModal, setShowTeleModal] = useState(false);
  const [teleForm, setTeleForm] = useState({
    scheduledAt: `${new Date().toISOString().slice(0, 10)} 15:00`,
    sessionNotes: '',
  });

  const [chatSession, setChatSession] = useState<any>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');

  const [receiptTarget, setReceiptTarget] = useState<any>(null);
  const [portalTab, setPortalTab] = useState<'all' | 'appointments' | 'clinical' | 'billing'>('all');

  const [showOnboardModal, setShowOnboardModal] = useState(false);
  const [onboardPackages, setOnboardPackages] = useState<any[]>([]);
  const [onboardSubmitting, setOnboardSubmitting] = useState(false);
  const [onboardForm, setOnboardForm] = useState({
    organisationName: '',
    registrationNumber: '',
    facilityName: '',
    facilityType: 'Hospital' as 'Hospital' | 'Clinic' | 'Medical Centre',
    email: '',
    phone: '',
    address: '',
    currency: 'UGX' as 'UGX' | 'KES' | 'USD',
    packageId: '',
    billingCycle: 'monthly' as 'monthly' | 'annual',
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest('/api/patient-portal/my-records');
      setData(res);
      if (!res?.linkedPatient) {
        const pkgRes = await fetch(resolveApiUrl('/api/public/packages')).then((r) => (r.ok ? r.json() : { packages: [] })).catch(() => ({ packages: [] }));
        const pkgs = pkgRes.packages ?? [];
        setOnboardPackages(pkgs);
        if (pkgs[0]?.id) {
          setOnboardForm((prev) => ({ ...prev, packageId: prev.packageId || String(pkgs[0].id) }));
        }
      }
    } catch (err: any) {
      setError(err.message || 'Unable to load your patient portal records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.linkedPatient) return;
    setError(null);
    try {
      await apiRequest('/api/appointments', {
        method: 'POST',
        body: {
          patientId: data.linkedPatient.id,
          appointmentDate: bookForm.appointmentDate,
          timeSlot: bookForm.timeSlot,
          appointmentType: 'Outpatient',
          reason: bookForm.reason,
        },
      });
      setNotice('Your appointment request has been booked.');
      setShowBookModal(false);
      setBookForm({ appointmentDate: new Date().toISOString().slice(0, 10), timeSlot: '10:30', reason: '' });
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to book appointment.');
    }
  };

  const cancelAppointment = async (apptId: number) => {
    setError(null);
    try {
      await apiRequest(`/api/appointments/${apptId}/status`, {
        method: 'PATCH',
        body: { status: 'cancelled' },
      });
      setNotice('Your appointment has been cancelled.');
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to cancel appointment.');
    }
  };

  const submitTeleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.linkedPatient) return;
    setError(null);
    try {
      await apiRequest('/api/telemedicine/sessions', {
        method: 'POST',
        body: {
          patientId: data.linkedPatient.id,
          scheduledAt: teleForm.scheduledAt,
          sessionNotes: teleForm.sessionNotes,
        },
      });
      setNotice('Telemedicine consultation requested.');
      setShowTeleModal(false);
      setTeleForm({ scheduledAt: `${new Date().toISOString().slice(0, 10)} 15:00`, sessionNotes: '' });
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to request telemedicine consultation.');
    }
  };

  const openChat = async (session: any) => {
    setChatSession(session);
    try {
      const res = await apiRequest(`/api/telemedicine/sessions/${session.id}/messages`);
      setChatMessages(res.messages ?? []);
    } catch (err: any) {
      setError(err.message || 'Unable to load consultation messages.');
    }
  };

  const sendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatSession || !chatInput.trim()) return;
    try {
      await apiRequest(`/api/telemedicine/sessions/${chatSession.id}/messages`, {
        method: 'POST',
        body: { messageBody: chatInput },
      });
      setChatInput('');
      const res = await apiRequest(`/api/telemedicine/sessions/${chatSession.id}/messages`);
      setChatMessages(res.messages ?? []);
    } catch (err: any) {
      setError(err.message || 'Unable to send message.');
    }
  };

  if (loading) {
    return <div className="h-64 bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl animate-pulse" />;
  }

  const pt = data?.linkedPatient;

  const submitFacilityOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setOnboardSubmitting(true);
    setError(null);
    try {
      const res = await apiRequest('/api/onboarding-requests', {
        method: 'POST',
        body: {
          ...onboardForm,
          country: 'Uganda',
          packageId: Number(onboardForm.packageId),
        },
      });
      setNotice(
        `Institutional onboarding request submitted (${res.facility?.facilityCode ?? 'Pending'}). An NVA Super Administrator will review and provision your tenant workspace.`,
      );
      setShowOnboardModal(false);
    } catch (err: any) {
      setError(err.message || 'Unable to submit facility onboarding application.');
    } finally {
      setOnboardSubmitting(false);
    }
  };

  if (!pt) {
    return (
      <div className="space-y-6">
        {notice && <Banner type="success" message={notice} onDismiss={() => setNotice(null)} />}
        {error && <Banner type="error" message={error} onDismiss={() => setError(null)} />}

        <EmptyState
          title="No linked patient profile found for your account"
          description="Contact your hospital reception desk to link your email address to your NVA Medical Record Number (MRN), or submit an institutional onboarding request below if registering a healthcare facility."
        />

        <Surface className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-display text-base font-bold text-[#123F30] dark:text-[#ECFDF5]">
              <Building2 className="h-4 w-4 text-[#398653] dark:text-[#6EE7A8]" />
              Onboard a Hospital or Clinic onto NVA
            </div>
            <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] max-w-2xl leading-relaxed">
              Signed-in hospital directors and clinic leads can apply for an isolated NVA tenant, licensing package, and customizable public microsite. Applications go directly to NVA Super Admin verification.
            </p>
          </div>
          <Button className="shrink-0" onClick={() => setShowOnboardModal(true)}>
            <Building2 className="h-4 w-4" />
            Apply to Onboard Facility
          </Button>
        </Surface>

        <Modal
          open={showOnboardModal}
          title="Institutional Facility Onboarding Application"
          subtitle="Authenticated application routed directly to NVA Super Admin Approval Queue"
          onClose={() => setShowOnboardModal(false)}
          maxWidth="max-w-lg"
        >
          <form onSubmit={submitFacilityOnboarding} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Organisation / Legal Name" required>
                <input
                  required
                  className={inputClass}
                  value={onboardForm.organisationName}
                  onChange={(e) => setOnboardForm({ ...onboardForm, organisationName: e.target.value })}
                  placeholder="e.g. St. Luke Health Network"
                />
              </Field>
              <Field label="MOH / UMDPC Reg. Number">
                <input
                  className={inputClass}
                  value={onboardForm.registrationNumber}
                  onChange={(e) => setOnboardForm({ ...onboardForm, registrationNumber: e.target.value })}
                />
              </Field>
              <Field label="Primary Facility Name" required>
                <input
                  required
                  className={inputClass}
                  value={onboardForm.facilityName}
                  onChange={(e) => setOnboardForm({ ...onboardForm, facilityName: e.target.value })}
                  placeholder="e.g. St. Luke Medical Centre"
                />
              </Field>
              <Field label="Facility Type" required>
                <select
                  className={inputClass}
                  value={onboardForm.facilityType}
                  onChange={(e) =>
                    setOnboardForm({ ...onboardForm, facilityType: e.target.value as 'Hospital' | 'Clinic' | 'Medical Centre' })
                  }
                >
                  <option value="Hospital">Hospital</option>
                  <option value="Clinic">Clinic</option>
                  <option value="Medical Centre">Medical Centre</option>
                </select>
              </Field>
              <Field label="Official Facility Email" required>
                <input
                  type="email"
                  required
                  className={inputClass}
                  value={onboardForm.email}
                  onChange={(e) => setOnboardForm({ ...onboardForm, email: e.target.value })}
                />
              </Field>
              <Field label="Contact Phone" required>
                <input
                  required
                  className={inputClass}
                  value={onboardForm.phone}
                  onChange={(e) => setOnboardForm({ ...onboardForm, phone: e.target.value })}
                  placeholder="+256 7..."
                />
              </Field>
              <Field label="Licensing Package" required>
                <select
                  required
                  className={inputClass}
                  value={onboardForm.packageId}
                  onChange={(e) => setOnboardForm({ ...onboardForm, packageId: e.target.value })}
                >
                  {onboardPackages.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatUgx(onboardForm.billingCycle === 'annual' ? p.annualPriceUgx : p.monthlyPriceUgx, onboardForm.currency)})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Currency & Billing Cycle" required>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    className={inputClass}
                    value={onboardForm.currency}
                    onChange={(e) => setOnboardForm({ ...onboardForm, currency: e.target.value as 'UGX' | 'KES' | 'USD' })}
                  >
                    <option value="UGX">UGX</option>
                    <option value="KES">KES</option>
                    <option value="USD">USD</option>
                  </select>
                  <select
                    className={inputClass}
                    value={onboardForm.billingCycle}
                    onChange={(e) => setOnboardForm({ ...onboardForm, billingCycle: e.target.value as 'monthly' | 'annual' })}
                  >
                    <option value="monthly">Monthly</option>
                    <option value="annual">Annual</option>
                  </select>
                </div>
              </Field>
            </div>
            <Field label="Physical Street Address" required>
              <input
                required
                className={inputClass}
                value={onboardForm.address}
                onChange={(e) => setOnboardForm({ ...onboardForm, address: e.target.value })}
                placeholder="Plot, Road, District / City"
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowOnboardModal(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={onboardSubmitting || !onboardForm.packageId}>
                {onboardSubmitting ? 'Submitting...' : 'Submit Facility Application'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  const allergiesList = data?.allergies ?? [];
  const diagnosesList = data?.diagnoses ?? [];
  const paymentsList = data?.payments ?? [];
  const policiesList = data?.insurancePolicies ?? [];
  const teleList = data?.telemedicineSessions ?? [];
  const vitalsList = data?.vitals ?? [];
  const appointmentsList = data?.appointments ?? [];
  const labsList = data?.labResults ?? [];
  const prescriptionsList = data?.prescriptions ?? [];
  const invoicesList = data?.invoices ?? [];
  const outstandingBalance = invoicesList.reduce((sum: number, i: any) => sum + Number(i.balanceUgx ?? i.balance_ugx ?? 0), 0);

  return (
    <div className="space-y-6">
      {notice && <Banner type="success" message={notice} onDismiss={() => setNotice(null)} />}
      {error && <Banner type="error" message={error} onDismiss={() => setError(null)} />}

      {/* Print-Only Branded Health Summary Header */}
      <div className="hidden print-only pb-4 mb-4 border-b border-[#C7D0CC] dark:border-[#26463A]">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src={NVA_LOGO_URL} alt="NVA Digital Health Solutions" className="h-12 w-auto object-contain rounded bg-white" />
            <div>
              <div className="font-display text-base font-bold text-[#123F30] dark:text-[#ECFDF5]">
                {facilityName || 'NVA Healthcare Facility'}
              </div>
              <div className="text-xs text-[#55665E] dark:text-[#B4C8BE]">
                NVA Digital Health Solutions · Better Care. Healthier Tomorrow.
              </div>
            </div>
          </div>
          <div className="text-right text-xs font-mono">
            <div className="font-bold text-[#123F30] dark:text-[#ECFDF5]">PERSONAL HEALTH SUMMARY</div>
            <div className="text-[#55665E] dark:text-[#B4C8BE]">Printed {new Date().toLocaleDateString()}</div>
          </div>
        </div>
      </div>

      <PageHeader
        icon={HeartPulse}
        title={`Welcome, ${pt.fullName}`}
        subtitle={`MRN: ${pt.mrn} · DOB: ${pt.dateOfBirth} · ${pt.phone}${pt.address ? ` · ${pt.address}` : ''}`}
        actions={
          <div className="flex flex-wrap items-center gap-2 no-print">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print Health Summary
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowTeleModal(true)}>
              <Video className="h-3.5 w-3.5" />
              Request Video Visit
            </Button>
            <Button size="sm" onClick={() => setShowBookModal(true)}>
              <CalendarPlus className="h-3.5 w-3.5" />
              Book Appointment
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
        <MetricTile
          icon={Calendar}
          label="My Appointments"
          value={appointmentsList.length}
          meta={`${teleList.length} video consultation(s)`}
          variant="forest"
          onClick={() => setPortalTab('appointments')}
        />
        <MetricTile
          icon={FlaskConical}
          label="Released Lab Reports"
          value={labsList.length}
          meta={`${vitalsList.length} triage vitals check(s)`}
          variant="leaf"
          onClick={() => setPortalTab('clinical')}
        />
        <MetricTile
          icon={Pill}
          label="Prescriptions"
          value={prescriptionsList.length}
          meta={`${policiesList.length} active policy`}
          variant="sage"
          onClick={() => setPortalTab('clinical')}
        />
        <MetricTile
          icon={Wallet}
          label="Account Balance"
          value={formatUgx(outstandingBalance, currency)}
          meta={`${paymentsList.length} payment receipt(s)`}
          variant={outstandingBalance > 0 ? 'warning' : 'surface'}
          onClick={() => setPortalTab('billing')}
        />
      </div>

      <div className="no-print">
        <QuickActionsPanel
          layout="strip"
          actions={[
            { label: 'Book Clinic Appointment', icon: CalendarPlus, tone: 'primary', onClick: () => setShowBookModal(true) },
            { label: 'Request Video Consult', icon: Video, tone: 'leaf', onClick: () => setShowTeleModal(true) },
            { label: 'Print Health Summary', icon: Printer, onClick: () => window.print() },
          ]}
        />
      </div>

      {(allergiesList.length > 0 || diagnosesList.length > 0 || pt.medicalAlerts) && (
        <Surface className="p-4 bg-[#DCE9E1]/40 dark:bg-[#143326]/40 border-[#398653]/30">
          <div className="text-xs space-y-1.5">
            {(allergiesList.length > 0 || pt.medicalAlerts) && (
              <div className="text-[#DC2626] dark:text-[#FCA5A5] font-semibold">
                Medical Alerts & Allergies:{' '}
                {allergiesList.length > 0
                  ? allergiesList.map((a: any) => `${a.allergen} (${a.severity})`).join(', ')
                  : pt.medicalAlerts}
              </div>
            )}
            {diagnosesList.length > 0 && (
              <div className="text-[#24332C] dark:text-[#F2FBF6]">
                <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Active Diagnoses:</span>{' '}
                {diagnosesList
                  .slice(0, 4)
                  .map((d: any) => `${d.description}${d.icd10Code ? ` (${d.icd10Code})` : ''}`)
                  .join(' · ')}
              </div>
            )}
          </div>
        </Surface>
      )}

      <div className="no-print">
        <SegmentedTabs
          value={portalTab}
          onChange={(v) => setPortalTab(v as typeof portalTab)}
          options={[
            { value: 'all', label: 'Complete Health Summary' },
            { value: 'appointments', label: 'Appointments & Video', count: appointmentsList.length + teleList.length },
            { value: 'clinical', label: 'Labs, Rx & Vitals', count: labsList.length + prescriptionsList.length },
            { value: 'billing', label: 'Invoices & Insurance', count: invoicesList.length },
          ]}
        />
      </div>

      {(portalTab === 'all' || portalTab === 'appointments' || portalTab === 'clinical') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {(portalTab === 'all' || portalTab === 'appointments') && (
            <Surface className="p-5">
              <SectionHeader tone="forest" icon={Calendar} title="My Appointments" subtitle="Upcoming and historical clinic visits" />
              <div className="space-y-2 text-xs">
                {appointmentsList.length > 0 ? (
                  appointmentsList.map((a: any) => (
                    <div key={a.id} className="p-3 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/40 dark:bg-[#0E1E18]/40 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                          {a.appointment_date} · {a.time_slot}
                        </div>
                        <div className="text-[#55665E] dark:text-[#B4C8BE]">{a.reason}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusText status={a.status} />
                        {a.status === 'scheduled' && (
                          <Button size="sm" variant="ghost" className="no-print" onClick={() => cancelAppointment(a.id)}>
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState title="No appointments booked yet" description="Book an outpatient clinic visit above." />
                )}
              </div>
            </Surface>
          )}

          {(portalTab === 'all' || portalTab === 'clinical') && (
            <Surface className="p-5">
              <SectionHeader tone="forest" icon={FlaskConical} title="Released Laboratory Results" subtitle="Verified and clinician-released lab reports" />
              <div className="space-y-2 text-xs">
                {labsList.length > 0 ? (
                  labsList.map((lr: any) => (
                    <div key={lr.id} className="p-3 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/40 dark:bg-[#0E1E18]/40 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{lr.test_name}</span>
                        <StatusText status={lr.flag || 'normal'} />
                      </div>
                      <div className="font-mono text-[#24332C] dark:text-[#F2FBF6]">
                        {lr.result_value} {lr.unit || ''}
                      </div>
                      {lr.interpretation && <div className="text-[#55665E] dark:text-[#B4C8BE]">{lr.interpretation}</div>}
                    </div>
                  ))
                ) : (
                  <EmptyState title="No released laboratory results" description="Verified laboratory results appear here once released." />
                )}
              </div>
            </Surface>
          )}
        </div>
      )}

      {(portalTab === 'all' || portalTab === 'clinical' || portalTab === 'billing') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {(portalTab === 'all' || portalTab === 'clinical') && (
            <Surface className="p-5">
              <SectionHeader tone="forest" icon={Pill} title="My Prescriptions" subtitle="Medications prescribed by your clinicians" />
              <div className="space-y-2 text-xs">
                {prescriptionsList.length > 0 ? (
                  prescriptionsList.map((rx: any) => (
                    <div key={rx.id} className="p-3 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/40 dark:bg-[#0E1E18]/40 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{rx.medicine_name}</div>
                        <div className="text-[#55665E] dark:text-[#B4C8BE]">{rx.dosage} · {rx.frequency}</div>
                      </div>
                      <StatusText status={rx.status} />
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] py-4">No prescriptions recorded yet.</p>
                )}
              </div>
            </Surface>
          )}

          {(portalTab === 'all' || portalTab === 'billing') && (
            <Surface className="p-5">
              <SectionHeader tone="forest" icon={Receipt} title="Invoices & Payment Receipts" subtitle="Transparent billing and official facility receipts" />
              <div className="space-y-2 text-xs">
                {invoicesList.length > 0 ? (
                  invoicesList.map((inv: any) => (
                    <div key={inv.id} className="p-3 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/40 dark:bg-[#0E1E18]/40 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5]">{inv.invoiceNumber}</div>
                        <div className="text-[#55665E] dark:text-[#B4C8BE] font-mono tabular-nums">
                          Total: {formatUgx(inv.totalAmountUgx, currency)} · Balance: {formatUgx(inv.balanceUgx, currency)}
                        </div>
                      </div>
                      <StatusText status={inv.status} />
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] py-4">No invoices billed to your account.</p>
                )}

                {paymentsList.length > 0 && (
                  <div className="pt-3 mt-3 border-t border-[#C7D0CC] dark:border-[#26463A] space-y-2">
                    <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5] text-[11px]">Official Payment Receipts</div>
                    {paymentsList.map((pay: any) => (
                      <div key={pay.id} className="p-2.5 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A] flex items-center justify-between gap-2">
                        <div>
                          <div className="font-mono font-semibold text-[#24332C] dark:text-[#F2FBF6]">
                            {pay.receipt_number ?? pay.receiptNumber} · {formatUgx(pay.amount_ugx ?? pay.amountUgx, currency)}
                          </div>
                          <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                            {pay.payment_method ?? pay.paymentMethod} · Invoice {pay.invoice_number}
                          </div>
                        </div>
                        <Button size="sm" variant="outline" className="no-print" onClick={() => setReceiptTarget(pay)}>
                          <Receipt className="h-3.5 w-3.5" />
                          Receipt
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Surface>
          )}
        </div>
      )}

      {(portalTab === 'all' || portalTab === 'appointments' || portalTab === 'billing') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {(portalTab === 'all' || portalTab === 'appointments') && (
            <Surface className="p-5">
              <SectionHeader
                tone="forest"
                icon={Video}
                title="Telemedicine Consultations & Messaging"
                subtitle="Remote video visit requests and secure clinical follow-up messaging"
              />
              <div className="space-y-2 text-xs">
                {teleList.length > 0 ? (
                  teleList.map((s: any) => (
                    <div key={s.id} className="p-3 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/40 dark:bg-[#0E1E18]/40 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5] font-mono">{s.scheduled_at ?? s.scheduledAt}</div>
                        <div className="text-[#55665E] dark:text-[#B4C8BE]">{s.session_notes ?? s.sessionNotes ?? 'Remote consultation'}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusText status={s.status} />
                        <Button size="sm" variant="outline" className="no-print" onClick={() => openChat(s)}>
                          <MessageSquare className="h-3.5 w-3.5" />
                          Messages
                        </Button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] py-4">No telemedicine consultations scheduled.</p>
                )}
              </div>
            </Surface>
          )}

          {(portalTab === 'all' || portalTab === 'billing') && (
            <Surface className="p-5">
              <SectionHeader
                tone="forest"
                icon={ShieldCheck}
                title="Active Insurance Coverage"
                subtitle="Enrolled corporate and health insurance member policies"
              />
              <div className="space-y-2 text-xs">
                {policiesList.length > 0 ? (
                  policiesList.map((pol: any) => (
                    <div key={pol.id} className="p-3 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/40 dark:bg-[#0E1E18]/40 flex items-center justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <ShieldCheck className="h-4 w-4 text-[#398653] dark:text-[#6EE7A8] mt-0.5 shrink-0" />
                        <div>
                          <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                            {pol.provider_name} ({pol.provider_code})
                          </div>
                          <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                            Member #{pol.member_number} · {pol.coverage_percent}% cover · Valid until {pol.valid_until}
                          </div>
                        </div>
                      </div>
                      <StatusText status={pol.status} />
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] py-4">No insurance policy linked to your profile.</p>
                )}
              </div>
            </Surface>
          )}
        </div>
      )}

      <Surface className="p-5">
        <SectionHeader
          tone="forest"
          icon={Activity}
          title="Recent Triage & Checkup Vital Signs"
          subtitle="Measurements recorded during outpatient triage and clinical visits"
        />
        <div>
          {vitalsList.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {vitalsList.slice(0, 6).map((v: any) => (
                <div key={v.id} className="p-3 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/50 dark:bg-[#0E1E18]/50 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                      <Activity className="h-3.5 w-3.5 text-[#398653] dark:text-[#6EE7A8]" />
                      Vitals Reading
                    </span>
                    <span className="font-mono">
                      {v.recordedAt ? new Date(v.recordedAt).toLocaleDateString() : 'Recorded'}
                    </span>
                  </div>
                  <div className="font-mono tabular-nums text-[#24332C] dark:text-[#F2FBF6]">
                    BP {v.bpSystolic ?? '—'}/{v.bpDiastolic ?? '—'} mmHg · Temp {v.temperatureC ?? '—'} °C
                  </div>
                  <div className="font-mono tabular-nums text-[#55665E] dark:text-[#B4C8BE]">
                    HR {v.heartRateBpm ?? '—'} bpm · SpO2 {v.spo2Percent ?? '—'}% · Wt {v.weightKg ?? '—'} kg
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] py-3">No triage vital signs recorded yet.</p>
          )}
        </div>
      </Surface>

      {/* Book Clinic Appointment Modal */}
      <Modal open={showBookModal} title="Book Clinic Appointment" onClose={() => setShowBookModal(false)} maxWidth="max-w-md">
        <form onSubmit={submitBooking} className="space-y-4">
          <Field label="Preferred Date" required>
            <input type="date" required className={inputClass} value={bookForm.appointmentDate} onChange={(e) => setBookForm({ ...bookForm, appointmentDate: e.target.value })} />
          </Field>
          <Field label="Preferred Time" required>
            <input type="time" required className={inputClass} value={bookForm.timeSlot} onChange={(e) => setBookForm({ ...bookForm, timeSlot: e.target.value })} />
          </Field>
          <Field label="Reason for Appointment" required>
            <textarea required rows={3} className={inputClass} value={bookForm.reason} onChange={(e) => setBookForm({ ...bookForm, reason: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowBookModal(false)}>Cancel</Button>
            <Button type="submit">Request Appointment</Button>
          </div>
        </form>
      </Modal>

      {/* Request Telemedicine Visit Modal */}
      <Modal open={showTeleModal} title="Request Telemedicine Video Visit" onClose={() => setShowTeleModal(false)} maxWidth="max-w-md">
        <form onSubmit={submitTeleRequest} className="space-y-4">
          <Field label="Preferred Date & Time" required>
            <input required className={inputClass} value={teleForm.scheduledAt} onChange={(e) => setTeleForm({ ...teleForm, scheduledAt: e.target.value })} placeholder="2026-12-12 15:00" />
          </Field>
          <Field label="Consultation Reason / Symptoms" required>
            <textarea required rows={3} className={inputClass} value={teleForm.sessionNotes} onChange={(e) => setTeleForm({ ...teleForm, sessionNotes: e.target.value })} placeholder="Describe your follow-up question or symptoms..." />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowTeleModal(false)}>Cancel</Button>
            <Button type="submit">Request Video Consultation</Button>
          </div>
        </form>
      </Modal>

      {/* Secure Telemedicine Messages Modal */}
      <Modal
        open={!!chatSession}
        title="Secure Clinician Consultation Messages"
        subtitle={`Session: ${chatSession?.scheduled_at ?? chatSession?.scheduledAt ?? ''}`}
        onClose={() => setChatSession(null)}
        maxWidth="max-w-lg"
      >
        <div className="space-y-4">
          <div className="max-h-72 overflow-y-auto space-y-2.5 p-3 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A]">
            {chatMessages.length > 0 ? (
              chatMessages.map((m: any) => (
                <div key={m.id} className="p-2.5 rounded-lg bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] text-xs">
                  <div className="flex items-center justify-between text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                    <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{m.senderName ?? m.sender_name}</span>
                    <span>{getRoleLabel(m.senderRole ?? m.sender_role)}</span>
                  </div>
                  <div className="mt-1 text-[#24332C] dark:text-[#F2FBF6]">{m.messageBody ?? m.message_body}</div>
                </div>
              ))
            ) : (
              <div className="text-xs text-[#55665E] dark:text-[#B4C8BE] text-center py-6">
                No messages yet. Send a message to your clinician below.
              </div>
            )}
          </div>
          <form onSubmit={sendChatMessage} className="flex gap-2">
            <input
              required
              className={inputClass}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Write a secure follow-up message..."
            />
            <Button type="submit">
              <Send className="h-3.5 w-3.5" />
              Send
            </Button>
          </form>
        </div>
      </Modal>

      {/* Printable Official Payment Receipt Modal */}
      <Modal open={!!receiptTarget} title="Official NVA Payment Receipt" onClose={() => setReceiptTarget(null)} maxWidth="max-w-md">
        {receiptTarget && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3 pb-3 border-b border-[#C7D0CC] dark:border-[#26463A]">
              <img src={NVA_LOGO_URL} alt="NVA Digital Health Solutions" className="h-12 w-auto object-contain rounded bg-white" />
              <div>
                <div className="font-display font-bold text-sm text-[#123F30] dark:text-[#ECFDF5]">{facilityName || 'NVA Healthcare Facility'}</div>
                <div className="text-[#55665E] dark:text-[#B4C8BE]">Powered by NVA Digital Health Solutions · Better Care. Healthier Tomorrow.</div>
              </div>
            </div>
            <div className="space-y-1.5 font-mono">
              <div className="flex justify-between"><span>Receipt No:</span><strong>{receiptTarget.receipt_number ?? receiptTarget.receiptNumber}</strong></div>
              <div className="flex justify-between"><span>Invoice No:</span><span>{receiptTarget.invoice_number}</span></div>
              <div className="flex justify-between"><span>Patient:</span><span>{pt.fullName} ({pt.mrn})</span></div>
              <div className="flex justify-between"><span>Method:</span><span>{receiptTarget.payment_method ?? receiptTarget.paymentMethod}</span></div>
              <div className="flex justify-between pt-2 border-t border-[#C7D0CC] dark:border-[#26463A] text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">
                <span>Amount Paid:</span>
                <span>{formatUgx(receiptTarget.amount_ugx ?? receiptTarget.amountUgx, currency)}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 no-print">
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" />
                Print Receipt
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
