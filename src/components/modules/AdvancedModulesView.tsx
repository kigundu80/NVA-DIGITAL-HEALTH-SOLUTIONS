import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  Building2,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileJson,
  FileText,
  KeyRound,
  LifeBuoy,
  MessageSquare,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Scan,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  Video,
  XCircle,
} from 'lucide-react';
import { apiRequest, downloadProjectDossierPdf } from '../../lib/api.ts';
import { ALL_ROLES, ROLE_DEFINITIONS, formatUgx, getRoleLabel, type CustomPermissions, type ModuleKey, type UserRole } from '../../lib/roles.ts';
import {
  Banner,
  Button,
  DataTableShell,
  DetailKeyValue,
  EmptyState,
  Field,
  MetricTile,
  Modal,
  NVA_LOGO_URL,
  PageHeader,
  ProgressBar,
  QuickActionsPanel,
  SearchFilterBar,
  SectionHeader,
  SegmentedTabs,
  StatusText,
  Surface,
  TablePagination,
  inputClass,
  selectClass,
} from '../ui/Primitives.tsx';

function paginateList<T>(items: T[], currentPage: number, pageSize = 10) {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * pageSize;
  return {
    pagedItems: items.slice(startIndex, startIndex + pageSize),
    page: safePage,
    totalPages,
    totalItems,
    startIndex,
    endIndex: Math.min(startIndex + pageSize, totalItems),
  };
}

function downloadJson(filename: string, obj: unknown) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdvancedModulesView({
  mode,
  currency,
  onNotificationsChanged,
}: {
  mode: Extract<
    ModuleKey,
    'radiology' | 'insurance' | 'telemedicine' | 'notifications' | 'staff' | 'settings' | 'subscription' | 'support'
  >;
  currency: string;
  onNotificationsChanged?: () => void;
}) {
  const [data, setData] = useState<any>({});
  const [patients, setPatients] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Radiology
  const [showModal, setShowModal] = useState(false);
  const [radForm, setRadForm] = useState({ patientId: '', modality: 'X-Ray', bodyPart: '', clinicalIndication: '' });
  const [radReportTarget, setRadReportTarget] = useState<any>(null);
  const [radReportText, setRadReportText] = useState('');
  const [pacsRef, setPacsRef] = useState('');
  const [radFilter, setRadFilter] = useState<'all' | 'scheduled' | 'completed' | 'reported'>('all');
  const [radSearch, setRadSearch] = useState('');
  const [selectedRadId, setSelectedRadId] = useState<number | null>(null);
  const [radViewReport, setRadViewReport] = useState<any>(null);

  // Insurance
  const [insModalType, setInsModalType] = useState<'provider' | 'policy' | 'claim' | null>(null);
  const [providerForm, setProviderForm] = useState({ name: '', code: '', contactEmail: '', contactPhone: '' });
  const [policyForm, setPolicyForm] = useState({ patientId: '', providerId: '', memberNumber: '', coveragePercent: '80', validUntil: '2027-12-31' });
  const [claimForm, setClaimForm] = useState({ invoiceId: '', policyId: '', claimedAmountUgx: '', notes: '' });
  const [claimFilter, setClaimFilter] = useState<'all' | 'draft' | 'submitted' | 'approved' | 'reimbursed' | 'rejected'>('all');
  const [claimSearch, setClaimSearch] = useState('');

  // Telemedicine
  const [teleForm, setTeleForm] = useState({ patientId: '', scheduledAt: '', sessionNotes: '' });
  const [chatSession, setChatSession] = useState<any>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [teleFilter, setTeleFilter] = useState<'all' | 'scheduled' | 'in_progress' | 'completed' | 'cancelled'>('all');
  const [teleSearch, setTeleSearch] = useState('');

  // Staff / Settings / Integrations
  const [inviteForm, setInviteForm] = useState({ fullName: '', email: '', role: 'doctor', departmentId: '' });
  const [permTarget, setPermTarget] = useState<any>(null);
  const [permDraft, setPermDraft] = useState<{ grantModules: ModuleKey[]; revokeModules: ModuleKey[] }>({
    grantModules: [],
    revokeModules: [],
  });
  const [supportForm, setSupportForm] = useState({ subject: '', description: '', priority: 'normal' });
  const [settingsForm, setSettingsForm] = useState({ name: '', phone: '', email: '', address: '', currency: 'UGX' });
  const [integrations, setIntegrations] = useState({
    smsGatewayMode: '',
    emailGatewayMode: '',
    momoWebhookMode: '',
    pacsDicomUrl: '',
    telemedicineProvider: '',
    insuranceClearinghouseMode: '',
    hl7FhirEnabled: 'enabled',
  });
  const [fhirPatientId, setFhirPatientId] = useState('');
  const [scanningAlerts, setScanningAlerts] = useState(false);
  const [markingAllRead, setMarkingAllRead] = useState(false);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [reminderLoading, setReminderLoading] = useState(false);
  const [reminderDispatching, setReminderDispatching] = useState(false);
  const [reminderChannel, setReminderChannel] = useState<'sms_queued' | 'email_queued' | 'sms_and_email' | 'in_app'>('sms_queued');
  const [reminderTargetType, setReminderTargetType] = useState<'both' | 'appointments' | 'lab_ready'>('both');
  const [reminderCandidates, setReminderCandidates] = useState<{
    gatewayStatus?: { smsGatewayMode: string; emailGatewayMode: string; webhookConfigured: boolean };
    appointmentCandidates: any[];
    labReadyCandidates: any[];
  }>({ appointmentCandidates: [], labReadyCandidates: [] });
  const [selectedApptIds, setSelectedApptIds] = useState<number[]>([]);
  const [selectedLabIds, setSelectedLabIds] = useState<number[]>([]);
  const [auditSearch, setAuditSearch] = useState('');
  const [listPage, setListPage] = useState(1);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread' | 'clinical' | 'operations'>('all');
  const [notifSearch, setNotifSearch] = useState('');
  const [selectedNotifId, setSelectedNotifId] = useState<number | null>(null);
  const [staffSearch, setStaffSearch] = useState('');
  const [staffRoleFilter, setStaffRoleFilter] = useState('all');
  const [settingsTab, setSettingsTab] = useState<'profile' | 'gateways' | 'interoperability'>('profile');
  const [subRequestOpen, setSubRequestOpen] = useState(false);
  const [subSubmitting, setSubSubmitting] = useState(false);
  const [subReqForm, setSubReqForm] = useState({
    packageId: '',
    billingCycle: 'monthly',
    requestType: 'upgrade' as 'upgrade' | 'renewal',
    notes: '',
  });
  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [branchSubmitting, setBranchSubmitting] = useState(false);
  const [branchForm, setBranchForm] = useState({
    organisationName: '',
    registrationNumber: '',
    facilityName: '',
    facilityType: 'Clinic' as 'Hospital' | 'Clinic' | 'Medical Centre',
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
      if (mode === 'radiology') {
        const [r, p] = await Promise.all([apiRequest('/api/radiology/requests'), apiRequest('/api/patients')]);
        setData(r);
        setPatients(p.patients ?? []);
      } else if (mode === 'insurance') {
        const [ins, pt, bill] = await Promise.all([
          apiRequest('/api/insurance/overview'),
          apiRequest('/api/patients'),
          apiRequest('/api/billing/overview'),
        ]);
        setData(ins);
        setPatients(pt.patients ?? []);
        setInvoices(bill.invoices ?? []);
      } else if (mode === 'telemedicine') {
        const [t, p] = await Promise.all([apiRequest('/api/telemedicine/sessions'), apiRequest('/api/patients')]);
        setData(t);
        setPatients(p.patients ?? []);
      } else if (mode === 'notifications') {
        setData(await apiRequest('/api/notifications'));
      } else if (mode === 'staff') {
        setData(await apiRequest('/api/staff'));
      } else {
        const [res, intRes, ptRes] = await Promise.all([
          apiRequest('/api/facility/settings'),
          apiRequest('/api/facility/integrations'),
          apiRequest('/api/patients'),
        ]);
        setData(res);
        setPatients(ptRes.patients ?? []);
        if (intRes.integrations) {
          setIntegrations(intRes.integrations);
        }
        if (res.facility) {
          setSettingsForm({
            name: res.facility.name || '',
            phone: res.facility.phone || '',
            email: res.facility.email || '',
            address: res.facility.address || '',
            currency: res.facility.currency || 'UGX',
          });
        }
      }
    } catch (err: any) {
      setError(err.message || 'Unable to load module data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setListPage(1);
    setSelectedNotifId(null);
    load();
  }, [mode]);

  const submitRadiologyRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/radiology/requests', { method: 'POST', body: radForm });
      setNotice('Imaging request scheduled.');
      setShowModal(false);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const completeImagingExam = async (id: number) => {
    try {
      await apiRequest(`/api/radiology/requests/${id}/complete`, { method: 'POST', body: {} });
      setNotice('Imaging exam marked completed and queued for radiologist reporting.');
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitRadiologyReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!radReportTarget) return;
    try {
      await apiRequest(`/api/radiology/requests/${radReportTarget.id}/report`, {
        method: 'POST',
        body: { radiologistReport: radReportText, pacsReferenceId: pacsRef },
      });
      setNotice('Radiologist report released.');
      setRadReportTarget(null);
      setRadReportText('');
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/insurance/providers', { method: 'POST', body: providerForm });
      setNotice(`Added insurance provider ${providerForm.name}.`);
      setInsModalType(null);
      setProviderForm({ name: '', code: '', contactEmail: '', contactPhone: '' });
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/insurance/policies', { method: 'POST', body: policyForm });
      setNotice('Patient insurance policy enrolled.');
      setInsModalType(null);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/insurance/claims', { method: 'POST', body: claimForm });
      setNotice('Insurance claim created in draft.');
      setInsModalType(null);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const updateClaimDraftSelection = (nextInvoiceId: string, nextPolicyId: string) => {
    const inv = invoices.find((i) => String(i.id) === nextInvoiceId);
    const pol = (data.policies ?? []).find((p: any) => String(p.id) === nextPolicyId);
    let suggested = claimForm.claimedAmountUgx;
    if (inv && pol) {
      const invAmt = Number(inv.balance_ugx ?? inv.balanceUgx ?? inv.total_amount_ugx ?? inv.totalAmountUgx ?? 0);
      const pct = Number(pol.coverage_percent ?? pol.coveragePercent ?? 80);
      if (invAmt > 0) {
        suggested = String(Math.round((invAmt * pct) / 100));
      }
    }
    setClaimForm((prev) => ({
      ...prev,
      invoiceId: nextInvoiceId,
      policyId: nextPolicyId,
      claimedAmountUgx: suggested,
    }));
  };

  const updateClaimStatus = async (claimId: number, status: string, claimedAmt: number) => {
    try {
      const res = await apiRequest(`/api/insurance/claims/${claimId}/status`, {
        method: 'PATCH',
        body: {
          status,
          approvedAmountUgx: status === 'approved' || status === 'reimbursed' ? claimedAmt : undefined,
        },
      });
      setNotice(
        res?.settledReceipt
          ? `Claim updated to ${status} and invoice settled via receipt ${res.settledReceipt}.`
          : `Claim updated to ${status}.`,
      );
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitTelemedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/telemedicine/sessions', { method: 'POST', body: teleForm });
      setNotice('Telemedicine consultation scheduled.');
      setShowModal(false);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const openChat = async (session: any) => {
    setChatSession(session);
    try {
      const res = await apiRequest(`/api/telemedicine/sessions/${session.id}/messages`);
      setChatMessages(res.messages ?? []);
    } catch (err: any) {
      setError(err.message);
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
      setError(err.message);
    }
  };

  const updateTeleStatus = async (sessionId: number, status: string) => {
    try {
      await apiRequest(`/api/telemedicine/sessions/${sessionId}/status`, {
        method: 'PATCH',
        body: { status },
      });
      setNotice(`Telemedicine session marked ${status}.`);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitStaffInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/staff/invite', {
        method: 'POST',
        body: {
          fullName: inviteForm.fullName,
          email: inviteForm.email,
          role: inviteForm.role,
          departmentId: inviteForm.departmentId ? Number(inviteForm.departmentId) : undefined,
        },
      });
      setNotice(`Invitation queued for ${inviteForm.email} (${getRoleLabel(inviteForm.role)}).`);
      setShowModal(false);
      setInviteForm({ fullName: '', email: '', role: 'doctor', departmentId: '' });
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const revokeInvitation = async (invId: number) => {
    setError(null);
    try {
      await apiRequest(`/api/staff/invitations/${invId}`, { method: 'DELETE' });
      setNotice('Pending staff invitation revoked.');
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggleStaffActive = async (st: any) => {
    try {
      await apiRequest(`/api/staff/${st.id}`, {
        method: 'PATCH',
        body: { isActive: !st.isActive },
      });
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggleStaffMfa = async (st: any) => {
    try {
      await apiRequest(`/api/staff/${st.id}`, {
        method: 'PATCH',
        body: { mfaEnabled: !st.mfaEnabled },
      });
      setNotice(`MFA requirement ${!st.mfaEnabled ? 'enabled' : 'disabled'} for ${st.fullName}.`);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const changeStaffRole = async (stId: number, role: string) => {
    try {
      await apiRequest(`/api/staff/${stId}`, { method: 'PATCH', body: { role } });
      setNotice('Staff role updated and audited.');
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const changeStaffDept = async (stId: number, departmentId: string) => {
    try {
      await apiRequest(`/api/staff/${stId}`, {
        method: 'PATCH',
        body: { departmentId: departmentId ? Number(departmentId) : null },
      });
      setNotice('Staff department assignment updated.');
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const openPermModal = (st: any) => {
    let parsed: CustomPermissions = { grantModules: [], revokeModules: [] };
    if (st.customPermissionsJson) {
      try {
        const obj = typeof st.customPermissionsJson === 'string' ? JSON.parse(st.customPermissionsJson) : st.customPermissionsJson;
        parsed = {
          grantModules: Array.isArray(obj?.grantModules) ? obj.grantModules : [],
          revokeModules: Array.isArray(obj?.revokeModules) ? obj.revokeModules : [],
        };
      } catch {
        // ignore invalid json
      }
    }
    setPermDraft({
      grantModules: parsed.grantModules ?? [],
      revokeModules: parsed.revokeModules ?? [],
    });
    setPermTarget(st);
  };

  const saveCustomPermissions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permTarget) return;
    try {
      await apiRequest(`/api/staff/${permTarget.id}`, {
        method: 'PATCH',
        body: { customPermissions: permDraft },
      });
      setNotice(`Custom module permissions saved for ${permTarget.fullName}.`);
      setPermTarget(null);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const markNotifRead = async (id: number) => {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
      await load();
      onNotificationsChanged?.();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const scanFacilityAlerts = async () => {
    setScanningAlerts(true);
    setError(null);
    try {
      const res = await apiRequest('/api/notifications/scan', { method: 'POST', body: {} });
      setData({ notifications: res.notifications ?? [] });
      onNotificationsChanged?.();
      setNotice(
        res.createdCount > 0
          ? `Operational alert scan complete: ${res.createdCount} new alert(s) generated from live facility metrics.`
          : 'Operational alert scan complete: no new unread alerts detected for today.',
      );
    } catch (err: any) {
      setError(err.message || 'Unable to scan facility operational alerts.');
    } finally {
      setScanningAlerts(false);
    }
  };

  const markAllNotifsRead = async () => {
    setMarkingAllRead(true);
    setError(null);
    try {
      await apiRequest('/api/notifications/read-all', { method: 'PATCH', body: {} });
      await load();
      onNotificationsChanged?.();
      setNotice('All facility notifications marked as read.');
    } catch (err: any) {
      setError(err.message || 'Unable to mark all notifications read.');
    } finally {
      setMarkingAllRead(false);
    }
  };

  const openReminderDispatch = async () => {
    setReminderModalOpen(true);
    setReminderLoading(true);
    setError(null);
    try {
      const res = await apiRequest('/api/notifications/reminders/candidates');
      const appts = res.appointmentCandidates ?? [];
      const labs = res.labReadyCandidates ?? [];
      setReminderCandidates({
        gatewayStatus: res.gatewayStatus,
        appointmentCandidates: appts,
        labReadyCandidates: labs,
      });
      setSelectedApptIds(appts.filter((a: any) => !a.alreadyDispatchedToday).map((a: any) => a.id));
      setSelectedLabIds(labs.filter((l: any) => !l.alreadyDispatchedToday).map((l: any) => l.id));
    } catch (err: any) {
      setError(err.message || 'Unable to load patient reminder candidates.');
    } finally {
      setReminderLoading(false);
    }
  };

  const dispatchPatientReminders = async (e: React.FormEvent) => {
    e.preventDefault();
    setReminderDispatching(true);
    setError(null);
    try {
      const res = await apiRequest('/api/notifications/reminders/dispatch', {
        method: 'POST',
        body: {
          targetType: reminderTargetType,
          channel: reminderChannel,
          appointmentIds: reminderTargetType === 'lab_ready' ? [] : selectedApptIds,
          labOrderIds: reminderTargetType === 'appointments' ? [] : selectedLabIds,
        },
      });
      setData({ notifications: res.notifications ?? [] });
      onNotificationsChanged?.();
      setReminderModalOpen(false);
      setNotice(
        `Queued ${res.dispatchedCount} patient reminder(s) (${reminderChannel.replace(/_/g, ' ')}). ` +
          (res.skippedDuplicateCount > 0 ? `${res.skippedDuplicateCount} already sent today. ` : '') +
          (res.skippedNoContactCount > 0 ? `${res.skippedNoContactCount} missing phone/email. ` : '') +
          (res.webhookDelivered ? 'Webhook delivery confirmed.' : 'Stored in facility outbound queue.'),
      );
    } catch (err: any) {
      setError(err.message || 'Unable to dispatch patient reminders.');
    } finally {
      setReminderDispatching(false);
    }
  };

  const openSubRequest = (packageId?: number, requestType: 'upgrade' | 'renewal' = 'upgrade') => {
    const fallbackPkgId = packageId ?? data.currentSubscription?.packageId ?? data.packages?.[0]?.id ?? '';
    setSubReqForm({
      packageId: String(fallbackPkgId),
      billingCycle: data.currentSubscription?.billingCycle || 'monthly',
      requestType,
      notes: '',
    });
    setSubRequestOpen(true);
  };

  const submitSubscriptionRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubSubmitting(true);
    setError(null);
    try {
      await apiRequest('/api/facility/subscription-request', {
        method: 'POST',
        body: {
          packageId: Number(subReqForm.packageId),
          billingCycle: subReqForm.billingCycle,
          requestType: subReqForm.requestType,
          notes: subReqForm.notes,
        },
      });
      setNotice(`Commercial ${subReqForm.requestType} request submitted to NVA Licensing Operations.`);
      setSubRequestOpen(false);
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to submit subscription change request.');
    } finally {
      setSubSubmitting(false);
    }
  };

  const openBranchModal = () => {
    const fallbackPkgId = data.currentSubscription?.packageId ?? data.packages?.[0]?.id ?? '';
    setBranchForm({
      organisationName: data.facility?.name ? `${data.facility.name} Group` : '',
      registrationNumber: '',
      facilityName: '',
      facilityType: 'Clinic',
      email: data.facility?.email || '',
      phone: data.facility?.phone || '',
      address: '',
      currency: (['UGX', 'KES', 'USD'].includes(data.facility?.currency) ? data.facility.currency : 'UGX') as 'UGX' | 'KES' | 'USD',
      packageId: String(fallbackPkgId),
      billingCycle: data.currentSubscription?.billingCycle === 'annual' ? 'annual' : 'monthly',
    });
    setBranchModalOpen(true);
  };

  const submitBranchApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setBranchSubmitting(true);
    setError(null);
    try {
      const res = await apiRequest('/api/onboarding-requests', {
        method: 'POST',
        body: {
          ...branchForm,
          country: 'Uganda',
          packageId: Number(branchForm.packageId),
        },
      });
      setNotice(
        `Branch onboarding request submitted (${res.facility?.facilityCode ?? 'Pending Review'}). It is now queued for NVA Super Admin activation.`,
      );
      setBranchModalOpen(false);
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to submit branch onboarding request.');
    } finally {
      setBranchSubmitting(false);
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/facility/settings', { method: 'PUT', body: settingsForm });
      setNotice('Facility configuration saved.');
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const saveIntegrations = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/facility/integrations', { method: 'PUT', body: integrations });
      setNotice('Gateway & HL7 FHIR interoperability routing updated.');
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const exportFhirBundle = async () => {
    if (!fhirPatientId) {
      setError('Select a patient to export their HL7 FHIR R4 bundle.');
      return;
    }
    try {
      const bundle = await apiRequest(`/api/fhir/Patient/${fhirPatientId}`);
      downloadJson(`nva-fhir-patient-${fhirPatientId}.json`, bundle);
      setNotice(`Exported HL7 FHIR R4 Bundle (${bundle.total} resources).`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const exportFacilityBackup = async () => {
    try {
      const backup = await apiRequest('/api/facility/export');
      downloadJson(`nva-backup-${backup.facilityCode}-${new Date().toISOString().slice(0, 10)}.json`, backup);
      setNotice(`Exported tenant backup snapshot for ${backup.facilityName}.`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDownloadProjectDossier = async () => {
    try {
      await downloadProjectDossierPdf({
        facilityName: data.facility?.name,
        facilityCode: data.facility?.facilityCode ?? data.facility?.facility_code,
      });
      setNotice('Downloaded NVA Digital Health Solutions complete project details PDF.');
    } catch (err: any) {
      setError(err.message || 'Unable to download project dossier PDF.');
    }
  };

  const submitSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/facility/support', { method: 'POST', body: supportForm });
      setNotice('Support request submitted to NVA Support.');
      setSupportForm({ subject: '', description: '', priority: 'normal' });
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) {
    return <div className="h-64 bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      {notice && <Banner type="success" message={notice} onDismiss={() => setNotice(null)} />}
      {error && <Banner type="error" message={error} onDismiss={() => setError(null)} />}

      {/* RADIOLOGY */}
      {mode === 'radiology' && (() => {
        const allRequests = data.requests ?? [];
        const scheduledCount = allRequests.filter((r: any) => r.status === 'scheduled' || r.status === 'requested').length;
        const completedCount = allRequests.filter((r: any) => r.status === 'completed').length;
        const reportedCount = allRequests.filter((r: any) => r.status === 'reported').length;

        const filteredRadiology = allRequests.filter((r: any) => {
          if (radFilter !== 'all') {
            if (radFilter === 'scheduled') {
              if (r.status !== 'scheduled' && r.status !== 'requested') return false;
            } else if (r.status !== radFilter) {
              return false;
            }
          }
          if (!radSearch.trim()) return true;
          const q = radSearch.trim().toLowerCase();
          return (
            String(r.patient_name || '').toLowerCase().includes(q) ||
            String(r.mrn || '').toLowerCase().includes(q) ||
            String(r.modality || '').toLowerCase().includes(q) ||
            String(r.body_part ?? r.bodyPart ?? '').toLowerCase().includes(q) ||
            String(r.pacs_reference_id ?? r.pacsReferenceId ?? '').toLowerCase().includes(q)
          );
        });
        const radPager = paginateList(filteredRadiology, listPage, 10);

        return (
          <>
            <PageHeader
              icon={Scan}
              title="Radiology & Diagnostic Imaging (RIS)"
              subtitle="Manage imaging orders, exam completion, PACS study references, and radiologist diagnostic reports"
              actions={
                <Button size="sm" onClick={() => setShowModal(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Request Imaging
                </Button>
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricTile icon={Scan} label="Total Imaging Orders" value={allRequests.length} variant="forest" onClick={() => setRadFilter('all')} />
              <MetricTile icon={Clock} label="Scheduled / Queued" value={scheduledCount} variant={scheduledCount > 0 ? 'warning' : 'surface'} onClick={() => setRadFilter('scheduled')} />
              <MetricTile icon={Activity} label="Awaiting Report" value={completedCount} variant="info" onClick={() => setRadFilter('completed')} />
              <MetricTile icon={CheckCircle2} label="Reported & Released" value={reportedCount} variant="leaf" onClick={() => setRadFilter('reported')} />
            </div>

            <Banner
              type="info"
              message="RIS Foundation Active: Configure PACS / DICOMweb server URL in Facility Settings before linking external medical imaging viewers."
            />

            {(() => {
              const selectedRad =
                filteredRadiology.find((r: any) => r.id === selectedRadId) ?? filteredRadiology[0] ?? null;

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                    <Surface className="p-5 space-y-4 xl:col-span-8">
                      <SectionHeader
                        tone="forest"
                        icon={Scan}
                        title="Diagnostic Imaging Worklist"
                        subtitle="Imaging requests, exam completion, PACS study references, and radiologist reporting"
                        action={
                          <Button
                            size="xs"
                            variant="ghost"
                            className="text-white/90 hover:text-white hover:bg-white/15"
                            onClick={() => setShowModal(true)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Request Imaging
                          </Button>
                        }
                      />

                      <SegmentedTabs
                        value={radFilter}
                        onChange={(v) => { setRadFilter(v as typeof radFilter); setListPage(1); }}
                        options={[
                          { value: 'all', label: 'All Studies', count: allRequests.length },
                          { value: 'scheduled', label: 'Scheduled', count: scheduledCount },
                          { value: 'completed', label: 'Exam Done', count: completedCount },
                          { value: 'reported', label: 'Reported', count: reportedCount },
                        ]}
                      />

                      <SearchFilterBar
                        search={radSearch}
                        onSearchChange={(val) => { setRadSearch(val); setListPage(1); }}
                        placeholder="Search patient, MRN, modality, region, or PACS UID..."
                        onReset={radSearch || radFilter !== 'all' ? () => { setRadSearch(''); setRadFilter('all'); setListPage(1); } : undefined}
                      />

                      <DataTableShell
                        isEmpty={filteredRadiology.length === 0}
                        empty={
                          <EmptyState
                            icon={Scan}
                            title="No imaging studies match your filter"
                            description="Adjust the status filter or search terms, or order a new diagnostic imaging study."
                            action={
                              <Button size="sm" onClick={() => setShowModal(true)}>
                                <Plus className="h-3.5 w-3.5" />
                                Request Imaging
                              </Button>
                            }
                          />
                        }
                      >
                        <table className="nva-table w-full text-left border-collapse text-xs">
                          <thead>
                            <tr>
                              <th>Patient</th>
                              <th>Modality · Region</th>
                              <th>Clinical Indication</th>
                              <th>Status</th>
                              <th className="text-right">Workflow Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {radPager.pagedItems.map((r: any) => {
                              const isSel = selectedRad?.id === r.id;
                              return (
                                <tr
                                  key={r.id}
                                  data-selected={isSel ? 'true' : undefined}
                                  onClick={() => setSelectedRadId(r.id)}
                                  className="cursor-pointer"
                                >
                                  <td>
                                    <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{r.patient_name}</div>
                                    <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{r.mrn}</div>
                                  </td>
                                  <td className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                                    <div>{r.modality} · {r.body_part ?? r.bodyPart}</div>
                                    {(r.pacs_reference_id ?? r.pacsReferenceId) && (
                                      <div className="font-mono text-[11px] font-normal text-[#55665E] dark:text-[#B4C8BE]">
                                        PACS: {r.pacs_reference_id ?? r.pacsReferenceId}
                                      </div>
                                    )}
                                  </td>
                                  <td className="text-[#55665E] dark:text-[#B4C8BE]">
                                    {r.clinical_indication ?? r.clinicalIndication}
                                    {(r.radiologist_report ?? r.radiologistReport) && (
                                      <div className="text-[#123F30] dark:text-[#ECFDF5] mt-1 font-medium line-clamp-2">
                                        Report: {r.radiologist_report ?? r.radiologistReport}
                                      </div>
                                    )}
                                  </td>
                                  <td><StatusText status={r.status} /></td>
                                  <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                    <div className="inline-flex items-center gap-1.5">
                                      {(r.status === 'scheduled' || r.status === 'requested') && (
                                        <Button size="xs" variant="outline" onClick={() => completeImagingExam(r.id)}>
                                          Mark Exam Done
                                        </Button>
                                      )}
                                      {r.status !== 'reported' && (
                                        <Button size="xs" onClick={() => setRadReportTarget(r)}>
                                          Enter Report
                                        </Button>
                                      )}
                                      {r.status === 'reported' && (
                                        <Button size="xs" variant="outline" onClick={() => setRadViewReport(r)}>
                                          <FileText className="h-3.5 w-3.5" />
                                          View Report
                                        </Button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </DataTableShell>
                      <TablePagination
                        page={radPager.page}
                        totalPages={radPager.totalPages}
                        totalItems={radPager.totalItems}
                        startIndex={radPager.startIndex}
                        endIndex={radPager.endIndex}
                        onPageChange={setListPage}
                      />
                    </Surface>

                    <Surface className="p-5 xl:col-span-4 xl:sticky xl:top-4">
                      <SectionHeader
                        tone="forest"
                        icon={Scan}
                        title="Imaging Study Details"
                        subtitle={selectedRad ? `${selectedRad.modality} · ${selectedRad.mrn}` : 'Select a study'}
                      />
                      {selectedRad ? (
                        <div className="space-y-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-display text-base font-bold text-[#123F30] dark:text-[#ECFDF5] truncate">{selectedRad.patient_name}</div>
                              <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                                {selectedRad.modality} · {selectedRad.body_part ?? selectedRad.bodyPart}
                              </div>
                            </div>
                            <StatusText status={selectedRad.status} />
                          </div>

                          <DetailKeyValue
                            items={[
                              { label: 'MRN', value: selectedRad.mrn || '—', mono: true },
                              { label: 'Modality', value: selectedRad.modality || '—' },
                              { label: 'Region / View', value: selectedRad.body_part ?? selectedRad.bodyPart ?? '—' },
                              { label: 'PACS UID', value: selectedRad.pacs_reference_id ?? selectedRad.pacsReferenceId ?? 'Pending', mono: true },
                            ]}
                          />

                          <div className="p-3 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A] text-xs space-y-1">
                            <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5] text-[11px] uppercase tracking-wide">Clinical Indication</div>
                            <p className="text-[#24332C] dark:text-[#F2FBF6] leading-relaxed">
                              {selectedRad.clinical_indication ?? selectedRad.clinicalIndication ?? '—'}
                            </p>
                          </div>

                          {(selectedRad.radiologist_report ?? selectedRad.radiologistReport) && (
                            <div className="p-3 rounded-lg bg-[#EEF5F0] dark:bg-[#0E2019] border border-[#398653]/30 text-xs space-y-1">
                              <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5] text-[11px] uppercase tracking-wide">Radiologist Impression</div>
                              <p className="text-[#24332C] dark:text-[#F2FBF6] line-clamp-4 leading-relaxed">
                                {selectedRad.radiologist_report ?? selectedRad.radiologistReport}
                              </p>
                            </div>
                          )}

                          <div className="flex flex-col gap-2 pt-1">
                            {(selectedRad.status === 'scheduled' || selectedRad.status === 'requested') && (
                              <Button size="sm" variant="outline" onClick={() => completeImagingExam(selectedRad.id)}>
                                Mark Exam Completed
                              </Button>
                            )}
                            {selectedRad.status !== 'reported' && (
                              <Button size="sm" onClick={() => setRadReportTarget(selectedRad)}>
                                Enter Radiologist Report
                              </Button>
                            )}
                            {selectedRad.status === 'reported' && (
                              <Button size="sm" variant="secondary" onClick={() => setRadViewReport(selectedRad)}>
                                <Printer className="h-3.5 w-3.5" />
                                View / Print Official Report
                              </Button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <EmptyState
                          icon={Scan}
                          title="No study selected"
                          description="Select an imaging request to review clinical indication and release radiologist findings."
                        />
                      )}
                    </Surface>
                  </div>

                  <QuickActionsPanel
                    layout="strip"
                    actions={[
                      { label: 'Request Imaging', icon: Plus, tone: 'primary', onClick: () => setShowModal(true) },
                      { label: 'Queued Studies', icon: Clock, tone: 'leaf', onClick: () => { setRadFilter('scheduled'); setListPage(1); } },
                      { label: 'Awaiting Report', icon: Activity, onClick: () => { setRadFilter('completed'); setListPage(1); } },
                      { label: 'Reported Studies', icon: CheckCircle2, onClick: () => { setRadFilter('reported'); setListPage(1); } },
                    ]}
                  />
                </div>
              );
            })()}

            <Modal open={showModal} title="Order Diagnostic Imaging" onClose={() => setShowModal(false)} maxWidth="max-w-md">
              <form onSubmit={submitRadiologyRequest} className="space-y-4">
                <Field label="Patient" required>
                  <select required className={inputClass} value={radForm.patientId} onChange={(e) => setRadForm({ ...radForm, patientId: e.target.value })}>
                    <option value="">Select patient...</option>
                    {patients.map((p) => <option key={p.id} value={p.id}>{p.fullName} ({p.mrn})</option>)}
                  </select>
                </Field>
                <Field label="Modality" required>
                  <select className={inputClass} value={radForm.modality} onChange={(e) => setRadForm({ ...radForm, modality: e.target.value })}>
                    <option value="X-Ray">X-Ray</option>
                    <option value="Ultrasound">Ultrasound</option>
                    <option value="CT">CT Scan</option>
                    <option value="MRI">MRI</option>
                  </select>
                </Field>
                <Field label="Anatomical Region / View" required>
                  <input required className={inputClass} value={radForm.bodyPart} onChange={(e) => setRadForm({ ...radForm, bodyPart: e.target.value })} />
                </Field>
                <Field label="Clinical Indication" required>
                  <textarea required rows={2} className={inputClass} value={radForm.clinicalIndication} onChange={(e) => setRadForm({ ...radForm, clinicalIndication: e.target.value })} />
                </Field>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
                  <Button type="submit">Schedule Study</Button>
                </div>
              </form>
            </Modal>

            <Modal open={!!radReportTarget} title="Radiologist Findings Report" onClose={() => setRadReportTarget(null)} maxWidth="max-w-md">
              <form onSubmit={submitRadiologyReport} className="space-y-4">
                <Field label="PACS / Study Reference ID (Optional)">
                  <input className={inputClass} value={pacsRef} onChange={(e) => setPacsRef(e.target.value)} placeholder="DICOM Study UID" />
                </Field>
                <Field label="Radiologist Findings & Impression" required>
                  <textarea required rows={4} className={inputClass} value={radReportText} onChange={(e) => setRadReportText(e.target.value)} />
                </Field>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setRadReportTarget(null)}>Cancel</Button>
                  <Button type="submit">Release Report</Button>
                </div>
              </form>
            </Modal>

            <Modal
              open={!!radViewReport}
              title="Official Diagnostic Radiology Report"
              onClose={() => setRadViewReport(null)}
              maxWidth="max-w-xl"
            >
              {radViewReport && (
                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#C7D0CC] dark:border-[#26463A]">
                    <div className="flex items-center gap-3">
                      <img
                        src={NVA_LOGO_URL}
                        alt="NVA Digital Health Solutions"
                        className="h-12 w-auto object-contain rounded border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] px-1.5 py-0.5"
                      />
                      <div>
                        <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">NVA Diagnostic Imaging Unit</div>
                        <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Better Care. Healthier Tomorrow.</div>
                      </div>
                    </div>
                    <StatusText status={radViewReport.status} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A]">
                    <div>
                      <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Patient</div>
                      <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{radViewReport.patient_name}</div>
                      <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{radViewReport.mrn}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Modality & Anatomical Region</div>
                      <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                        {radViewReport.modality} · {radViewReport.body_part ?? radViewReport.bodyPart}
                      </div>
                      <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                        PACS UID: {radViewReport.pacs_reference_id ?? radViewReport.pacsReferenceId ?? 'Not linked'}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold text-[#55665E] dark:text-[#B4C8BE] uppercase tracking-wide">Clinical Indication</div>
                    <p className="mt-1 text-[#24332C] dark:text-[#F2FBF6]">
                      {radViewReport.clinical_indication ?? radViewReport.clinicalIndication}
                    </p>
                  </div>

                  <div className="p-4 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713]">
                    <div className="text-[11px] font-semibold text-[#123F30] dark:text-[#ECFDF5] uppercase tracking-wide">
                      Radiologist Findings & Impression
                    </div>
                    <p className="mt-2 whitespace-pre-wrap leading-relaxed text-[#24332C] dark:text-[#F2FBF6]">
                      {radViewReport.radiologist_report ?? radViewReport.radiologistReport}
                    </p>
                    {(radViewReport.reported_at ?? radViewReport.reportedAt) && (
                      <div className="mt-3 pt-2 border-t border-[#C7D0CC]/60 dark:border-[#26463A]/60 text-[11px] font-mono text-[#55665E] dark:text-[#B4C8BE]">
                        Reported: {new Date(radViewReport.reported_at ?? radViewReport.reportedAt).toLocaleString()}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 print:hidden">
                    <Button type="button" variant="outline" onClick={() => setRadViewReport(null)}>Close</Button>
                    <Button type="button" onClick={() => window.print()}>
                      <Printer className="h-3.5 w-3.5" />
                      Print Report
                    </Button>
                  </div>
                </div>
              )}
            </Modal>
          </>
        );
      })()}

      {/* INSURANCE */}
      {mode === 'insurance' && (() => {
        const allClaims = data.claims ?? [];
        const allPolicies = data.policies ?? [];
        const allProviders = data.providers ?? [];
        const totalClaimedUgx = allClaims.reduce((s: number, c: any) => s + Number(c.claimed_amount_ugx ?? 0), 0);
        const totalReimbursedUgx = allClaims
          .filter((c: any) => c.status === 'reimbursed')
          .reduce((s: number, c: any) => s + Number(c.approved_amount_ugx ?? c.claimed_amount_ugx ?? 0), 0);

        const filteredClaims = allClaims.filter((c: any) => {
          if (claimFilter !== 'all' && c.status !== claimFilter) return false;
          if (!claimSearch.trim()) return true;
          const q = claimSearch.trim().toLowerCase();
          return (
            String(c.claim_number || c.claimNumber || '').toLowerCase().includes(q) ||
            String(c.patient_name || '').toLowerCase().includes(q) ||
            String(c.provider_name || '').toLowerCase().includes(q)
          );
        });
        const claimPager = paginateList(filteredClaims, listPage, 10);
        const selectedInv = invoices.find((i) => String(i.id) === claimForm.invoiceId);
        const selectedPol = allPolicies.find((p: any) => String(p.id) === claimForm.policyId);

        return (
          <>
            <PageHeader
              icon={ShieldCheck}
              title="Health Insurance & Claims Settlement"
              subtitle="Register corporate/national insurers, enroll member coverage policies, and track claim reimbursements"
              actions={
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setInsModalType('provider')}>
                    <Plus className="h-3.5 w-3.5" />
                    Add Insurer
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setInsModalType('policy')}>
                    <Plus className="h-3.5 w-3.5" />
                    Enroll Policy
                  </Button>
                  <Button size="sm" onClick={() => setInsModalType('claim')}>
                    <Plus className="h-3.5 w-3.5" />
                    Draft Claim
                  </Button>
                </div>
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricTile icon={Building2} label="Registered Insurers" value={allProviders.length} variant="forest" />
              <MetricTile icon={ShieldCheck} label="Member Policies" value={allPolicies.length} variant="leaf" />
              <MetricTile icon={FileText} label="Total Claimed" value={formatUgx(totalClaimedUgx, currency)} meta={`${allClaims.length} claim(s)`} variant="sage" />
              <MetricTile icon={CheckCircle2} label="Reimbursed Claims" value={formatUgx(totalReimbursedUgx, currency)} meta={`${allClaims.filter((c: any) => c.status === 'submitted' || c.status === 'draft').length} pending`} variant="info" />
            </div>

            <Banner
              type="info"
              message="Internal Claims Ledger Active: Marking a claim Reimbursed automatically posts an Insurance settlement receipt to the linked patient invoice."
            />

            <Surface className="p-5 space-y-4">
              <SectionHeader
                tone="forest"
                icon={Building2}
                title="Enrolled Insurance Providers & Member Policies"
                subtitle="Corporate health schemes and active patient coverage entitlements"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                {allProviders.map((prov: any) => (
                  <div key={prov.id} className="p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60">
                    <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{prov.name} ({prov.code})</div>
                    <div className="text-[#55665E] dark:text-[#B4C8BE] mt-1">{prov.contactEmail || 'No email'} · {prov.contactPhone || 'No phone'}</div>
                  </div>
                ))}
              </div>
              <DataTableShell isEmpty={allPolicies.length === 0}>
                <table className="nva-table w-full text-left border-collapse text-xs">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Insurer</th>
                      <th>Member #</th>
                      <th>Coverage</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allPolicies.map((p: any) => (
                      <tr key={p.id}>
                        <td className="font-medium text-[#24332C] dark:text-[#F2FBF6]">{p.patient_name}</td>
                        <td className="text-[#123F30] dark:text-[#ECFDF5] font-medium">{p.provider_name}</td>
                        <td className="font-mono text-[#55665E] dark:text-[#B4C8BE]">{p.member_number}</td>
                        <td className="font-mono tabular-nums font-semibold text-[#398653] dark:text-[#6EE7A8]">{p.coverage_percent}%</td>
                        <td><StatusText status={p.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </DataTableShell>
            </Surface>

            <Surface className="p-5 space-y-4">
              <SectionHeader
                tone="forest"
                icon={FileText}
                title="Insurance Claims Ledger"
                subtitle="Track drafted, submitted, approved, and reimbursed claims with automatic invoice settlement"
                action={
                  <Button
                    size="xs"
                    variant="ghost"
                    className="text-white/90 hover:text-white hover:bg-white/15"
                    onClick={() => setInsModalType('claim')}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Draft Claim
                  </Button>
                }
              />

              <SegmentedTabs
                value={claimFilter}
                onChange={(v) => { setClaimFilter(v as typeof claimFilter); setListPage(1); }}
                options={[
                  { value: 'all', label: 'All Claims', count: allClaims.length },
                  { value: 'draft', label: 'Draft', count: allClaims.filter((c: any) => c.status === 'draft').length },
                  { value: 'submitted', label: 'Submitted', count: allClaims.filter((c: any) => c.status === 'submitted').length },
                  { value: 'approved', label: 'Approved', count: allClaims.filter((c: any) => c.status === 'approved').length },
                  { value: 'reimbursed', label: 'Reimbursed', count: allClaims.filter((c: any) => c.status === 'reimbursed').length },
                  { value: 'rejected', label: 'Rejected', count: allClaims.filter((c: any) => c.status === 'rejected').length },
                ]}
              />

              <SearchFilterBar
                search={claimSearch}
                onSearchChange={(val) => { setClaimSearch(val); setListPage(1); }}
                placeholder="Search claim #, patient, or insurer..."
                onReset={claimSearch || claimFilter !== 'all' ? () => { setClaimSearch(''); setClaimFilter('all'); setListPage(1); } : undefined}
              />

              <DataTableShell
                isEmpty={filteredClaims.length === 0}
                empty={
                  <EmptyState
                    icon={ShieldCheck}
                    title="No matching insurance claims"
                    description="Adjust the claim filter or draft a claim linked to an invoice and patient policy."
                    action={
                      <Button size="sm" onClick={() => setInsModalType('claim')}>
                        <Plus className="h-3.5 w-3.5" />
                        Draft Claim
                      </Button>
                    }
                  />
                }
              >
                <table className="nva-table w-full text-left border-collapse text-xs">
                  <thead>
                    <tr>
                      <th>Claim #</th>
                      <th>Patient · Insurer</th>
                      <th className="text-right">Claimed</th>
                      <th className="text-right">Approved</th>
                      <th>Status</th>
                      <th className="text-right">Workflow</th>
                    </tr>
                  </thead>
                  <tbody>
                    {claimPager.pagedItems.map((c: any) => (
                      <tr key={c.id}>
                        <td className="font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5]">{c.claim_number}</td>
                        <td className="font-medium text-[#24332C] dark:text-[#F2FBF6]">{c.patient_name} · {c.provider_name}</td>
                        <td className="text-right font-mono tabular-nums">{formatUgx(c.claimed_amount_ugx, currency)}</td>
                        <td className="text-right font-mono tabular-nums font-semibold text-[#398653] dark:text-[#6EE7A8]">{formatUgx(c.approved_amount_ugx ?? 0, currency)}</td>
                        <td><StatusText status={c.status} /></td>
                        <td className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {c.status === 'draft' && (
                              <Button size="xs" variant="outline" onClick={() => updateClaimStatus(c.id, 'submitted', c.claimed_amount_ugx)}>
                                Submit
                              </Button>
                            )}
                            {c.status === 'submitted' && (
                              <>
                                <Button size="xs" variant="secondary" onClick={() => updateClaimStatus(c.id, 'approved', c.claimed_amount_ugx)}>
                                  Approve
                                </Button>
                                <Button size="xs" variant="outline" onClick={() => updateClaimStatus(c.id, 'rejected', 0)}>
                                  Reject
                                </Button>
                              </>
                            )}
                            {c.status === 'approved' && (
                              <Button size="xs" onClick={() => updateClaimStatus(c.id, 'reimbursed', c.approved_amount_ugx || c.claimed_amount_ugx)}>
                                Mark Reimbursed
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </DataTableShell>
              <TablePagination
                page={claimPager.page}
                totalPages={claimPager.totalPages}
                totalItems={claimPager.totalItems}
                startIndex={claimPager.startIndex}
                endIndex={claimPager.endIndex}
                onPageChange={setListPage}
              />
            </Surface>

            <QuickActionsPanel
              layout="strip"
              actions={[
                { label: 'Add Insurer', icon: Building2, tone: 'primary', onClick: () => setInsModalType('provider') },
                { label: 'Enroll Member Policy', icon: ShieldCheck, tone: 'leaf', onClick: () => setInsModalType('policy') },
                { label: 'Draft Insurance Claim', icon: FileText, onClick: () => setInsModalType('claim') },
              ]}
            />

            <Modal open={insModalType === 'provider'} title="Add Insurance Provider" onClose={() => setInsModalType(null)} maxWidth="max-w-md">
              <form onSubmit={submitProvider} className="space-y-4">
                <Field label="Provider Name" required>
                  <input required className={inputClass} value={providerForm.name} onChange={(e) => setProviderForm({ ...providerForm, name: e.target.value })} placeholder="e.g. Jubilee Health Insurance" />
                </Field>
                <Field label="Short Code" required>
                  <input required className={inputClass} value={providerForm.code} onChange={(e) => setProviderForm({ ...providerForm, code: e.target.value.toUpperCase() })} placeholder="JUB-UG" />
                </Field>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label="Contact Email">
                    <input type="email" className={inputClass} value={providerForm.contactEmail} onChange={(e) => setProviderForm({ ...providerForm, contactEmail: e.target.value })} />
                  </Field>
                  <Field label="Contact Phone">
                    <input className={inputClass} value={providerForm.contactPhone} onChange={(e) => setProviderForm({ ...providerForm, contactPhone: e.target.value })} />
                  </Field>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setInsModalType(null)}>Cancel</Button>
                  <Button type="submit">Save Provider</Button>
                </div>
              </form>
            </Modal>

            <Modal open={insModalType === 'policy'} title="Enroll Patient Insurance Policy" onClose={() => setInsModalType(null)} maxWidth="max-w-md">
              <form onSubmit={submitPolicy} className="space-y-4">
                <Field label="Patient" required>
                  <select required className={inputClass} value={policyForm.patientId} onChange={(e) => setPolicyForm({ ...policyForm, patientId: e.target.value })}>
                    <option value="">Select patient...</option>
                    {patients.map((p) => <option key={p.id} value={p.id}>{p.fullName} ({p.mrn})</option>)}
                  </select>
                </Field>
                <Field label="Insurance Provider" required>
                  <select required className={inputClass} value={policyForm.providerId} onChange={(e) => setPolicyForm({ ...policyForm, providerId: e.target.value })}>
                    <option value="">Select provider...</option>
                    {(data.providers ?? []).map((pr: any) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}
                  </select>
                </Field>
                <Field label="Member Number" required>
                  <input required className={inputClass} value={policyForm.memberNumber} onChange={(e) => setPolicyForm({ ...policyForm, memberNumber: e.target.value })} />
                </Field>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label="Coverage (%)" required>
                    <input type="number" min={1} max={100} required className={inputClass} value={policyForm.coveragePercent} onChange={(e) => setPolicyForm({ ...policyForm, coveragePercent: e.target.value })} />
                  </Field>
                  <Field label="Valid Until" required>
                    <input type="date" required className={inputClass} value={policyForm.validUntil} onChange={(e) => setPolicyForm({ ...policyForm, validUntil: e.target.value })} />
                  </Field>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setInsModalType(null)}>Cancel</Button>
                  <Button type="submit">Save Policy</Button>
                </div>
              </form>
            </Modal>

            <Modal open={insModalType === 'claim'} title="Draft Insurance Claim" onClose={() => setInsModalType(null)} maxWidth="max-w-md">
              <form onSubmit={submitClaim} className="space-y-4">
                <Field label="Patient Invoice" required>
                  <select
                    required
                    className={inputClass}
                    value={claimForm.invoiceId}
                    onChange={(e) => updateClaimDraftSelection(e.target.value, claimForm.policyId)}
                  >
                    <option value="">Select invoice...</option>
                    {invoices.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.invoice_number ?? inv.invoiceNumber} — {inv.patient_name} ({formatUgx(inv.balance_ugx ?? inv.balanceUgx ?? inv.total_amount_ugx ?? inv.totalAmountUgx, currency)})
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Patient Insurance Policy" required>
                  <select
                    required
                    className={inputClass}
                    value={claimForm.policyId}
                    onChange={(e) => updateClaimDraftSelection(claimForm.invoiceId, e.target.value)}
                  >
                    <option value="">Select policy...</option>
                    {(data.policies ?? []).map((pol: any) => (
                      <option key={pol.id} value={pol.id}>
                        {pol.patient_name} · {pol.provider_name} ({pol.member_number} · {pol.coverage_percent ?? pol.coveragePercent ?? 80}%)
                      </option>
                    ))}
                  </select>
                </Field>
                <div>
                  <Field label={`Claimed Amount (${currency})`} required>
                    <input type="number" min={1} required className={inputClass} value={claimForm.claimedAmountUgx} onChange={(e) => setClaimForm({ ...claimForm, claimedAmountUgx: e.target.value })} />
                  </Field>
                  {selectedInv && selectedPol && (() => {
                    const invBal = Number(selectedInv.balance_ugx ?? selectedInv.balanceUgx ?? selectedInv.total_amount_ugx ?? selectedInv.totalAmountUgx ?? 0);
                    const claimedVal = Math.max(0, Number(claimForm.claimedAmountUgx || 0));
                    const patientCoPay = Math.max(0, invBal - claimedVal);
                    return (
                      <div className="mt-2 p-2.5 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A] text-[11px] font-mono tabular-nums space-y-1">
                        <div className="flex justify-between text-[#55665E] dark:text-[#B4C8BE]">
                          <span>Policy Coverage ({selectedPol.coverage_percent ?? selectedPol.coveragePercent ?? 80}%):</span>
                          <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{formatUgx(claimedVal, currency)}</span>
                        </div>
                        <div className="flex justify-between text-[#55665E] dark:text-[#B4C8BE]">
                          <span>Patient Co-Pay Responsibility:</span>
                          <span className="font-semibold text-[#D97706] dark:text-[#FCD34D]">{formatUgx(patientCoPay, currency)}</span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
                <Field label="Claim Notes">
                  <input className={inputClass} value={claimForm.notes} onChange={(e) => setClaimForm({ ...claimForm, notes: e.target.value })} />
                </Field>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setInsModalType(null)}>Cancel</Button>
                  <Button type="submit">Create Draft Claim</Button>
                </div>
              </form>
            </Modal>
          </>
        );
      })()}

      {/* TELEMEDICINE */}
      {mode === 'telemedicine' && (() => {
        const allSessions = data.sessions ?? [];
        const schedCount = allSessions.filter((s: any) => s.status === 'scheduled' || s.status === 'awaiting_provider').length;
        const activeCount = allSessions.filter((s: any) => s.status === 'in_progress').length;
        const doneCount = allSessions.filter((s: any) => s.status === 'completed').length;

        const filteredSessions = allSessions.filter((s: any) => {
          if (teleFilter !== 'all') {
            if (teleFilter === 'scheduled') {
              if (s.status !== 'scheduled' && s.status !== 'awaiting_provider') return false;
            } else if (s.status !== teleFilter) {
              return false;
            }
          }
          if (!teleSearch.trim()) return true;
          const q = teleSearch.trim().toLowerCase();
          return (
            String(s.patient_name || '').toLowerCase().includes(q) ||
            String(s.doctor_name || '').toLowerCase().includes(q) ||
            String(s.session_notes || '').toLowerCase().includes(q)
          );
        });

        return (
          <>
            <PageHeader
              icon={Video}
              title="Telemedicine & Remote Care"
              subtitle="Schedule virtual consultations, conduct active sessions, and exchange clinical follow-up messages"
              actions={
                <Button size="sm" onClick={() => setShowModal(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Schedule Video Visit
                </Button>
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricTile icon={Video} label="Total Consults" value={allSessions.length} variant="forest" onClick={() => setTeleFilter('all')} />
              <MetricTile icon={Clock} label="Scheduled" value={schedCount} variant="sage" onClick={() => setTeleFilter('scheduled')} />
              <MetricTile icon={Play} label="In Progress" value={activeCount} variant={activeCount > 0 ? 'info' : 'surface'} onClick={() => setTeleFilter('in_progress')} />
              <MetricTile icon={CheckCircle2} label="Completed" value={doneCount} variant="leaf" onClick={() => setTeleFilter('completed')} />
            </div>

            <Banner
              type="warning"
              message="Telemedicine Video Integration: Secure messaging is active. Live video rooms require WebRTC / Daily / Twilio Video credentials in server environment secrets."
            />

            <Surface className="p-5 space-y-4">
              <SectionHeader
                tone="forest"
                icon={Video}
                title="Remote Consultation Queue"
                subtitle="Filter sessions by status and open authenticated clinician-patient messaging"
                action={
                  <Button
                    size="xs"
                    variant="ghost"
                    className="text-white/90 hover:text-white hover:bg-white/15"
                    onClick={() => setShowModal(true)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Schedule Video Visit
                  </Button>
                }
              />

              <SegmentedTabs
                value={teleFilter}
                onChange={(v) => setTeleFilter(v as typeof teleFilter)}
                options={[
                  { value: 'all', label: 'All Sessions', count: allSessions.length },
                  { value: 'scheduled', label: 'Scheduled', count: schedCount },
                  { value: 'in_progress', label: 'In Progress', count: activeCount },
                  { value: 'completed', label: 'Completed', count: doneCount },
                  { value: 'cancelled', label: 'Cancelled', count: allSessions.filter((s: any) => s.status === 'cancelled').length },
                ]}
              />

              <SearchFilterBar
                search={teleSearch}
                onSearchChange={setTeleSearch}
                placeholder="Search patient, clinician, or consultation notes..."
                onReset={teleSearch || teleFilter !== 'all' ? () => { setTeleSearch(''); setTeleFilter('all'); } : undefined}
              />

              <div className="space-y-3">
                {filteredSessions.length > 0 ? (
                  filteredSessions.map((s: any) => (
                    <div key={s.id} className="p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/40 dark:bg-[#0E1E18]/40 hover:bg-[#F3F7F4] dark:hover:bg-[#142B22] transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                      <div>
                        <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                          {s.patient_name} · <span className="font-mono">{s.scheduled_at}</span>
                        </div>
                        <div className="text-[#55665E] dark:text-[#B4C8BE] mt-0.5">
                          {s.doctor_name ? `${s.doctor_name} · ` : ''}{s.session_notes || 'Remote consultation'}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusText status={s.status} />
                        {(s.status === 'scheduled' || s.status === 'awaiting_provider') && (
                          <Button size="sm" onClick={() => updateTeleStatus(s.id, 'in_progress')}>
                            <Play className="h-3.5 w-3.5" />
                            Start Consult
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => openChat(s)}>
                          <MessageSquare className="h-3.5 w-3.5" />
                          Messages
                        </Button>
                        {s.status !== 'completed' && s.status !== 'cancelled' && (
                          <>
                            <Button size="sm" variant="secondary" onClick={() => updateTeleStatus(s.id, 'completed')}>
                              Complete
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => updateTeleStatus(s.id, 'cancelled')}>
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState
                    icon={Video}
                    title="No telemedicine sessions found"
                    description="Adjust the status filter or schedule a new remote consultation."
                  />
                )}
              </div>
            </Surface>

            <QuickActionsPanel
              layout="strip"
              actions={[
                { label: 'Schedule Video Visit', icon: Plus, tone: 'primary', onClick: () => setShowModal(true) },
                { label: 'Active Consultations', icon: Play, tone: 'leaf', onClick: () => setTeleFilter('in_progress') },
                { label: 'Refresh Queue', icon: RefreshCw, onClick: load },
              ]}
            />

            <Modal open={showModal} title="Schedule Telemedicine Consultation" onClose={() => setShowModal(false)} maxWidth="max-w-md">
              <form onSubmit={submitTelemedicine} className="space-y-4">
                <Field label="Patient" required>
                  <select required className={inputClass} value={teleForm.patientId} onChange={(e) => setTeleForm({ ...teleForm, patientId: e.target.value })}>
                    <option value="">Select patient...</option>
                    {patients.map((p) => <option key={p.id} value={p.id}>{p.fullName} ({p.mrn})</option>)}
                  </select>
                </Field>
                <Field label="Date & Time" required>
                  <input required className={inputClass} value={teleForm.scheduledAt} onChange={(e) => setTeleForm({ ...teleForm, scheduledAt: e.target.value })} placeholder="2026-12-12 14:00" />
                </Field>
                <Field label="Consultation Purpose">
                  <textarea rows={2} className={inputClass} value={teleForm.sessionNotes} onChange={(e) => setTeleForm({ ...teleForm, sessionNotes: e.target.value })} />
                </Field>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
                  <Button type="submit">Schedule Session</Button>
                </div>
              </form>
            </Modal>

            <Modal
              open={!!chatSession}
              title={`Secure Consultation Messages · ${chatSession?.patient_name ?? ''}`}
              subtitle={`Scheduled: ${chatSession?.scheduled_at ?? ''}`}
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
                      No messages recorded for this consultation yet.
                    </div>
                  )}
                </div>
                <form onSubmit={sendChatMessage} className="flex gap-2">
                  <input
                    required
                    className={inputClass}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Write an authenticated clinical follow-up note..."
                  />
                  <Button type="submit">
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </Button>
                </form>
              </div>
            </Modal>
          </>
        );
      })()}

      {/* NOTIFICATIONS */}
      {mode === 'notifications' && (() => {
        const allNotifs = data.notifications ?? [];
        const unreadNotifs = allNotifs.filter((n: any) => !n.isRead);
        const clinicalNotifs = allNotifs.filter((n: any) => ['appointment', 'lab_result', 'clinical'].includes(String(n.category || '').toLowerCase()));
        const opsNotifs = allNotifs.filter((n: any) => ['low_stock', 'expiry', 'billing', 'system'].includes(String(n.category || '').toLowerCase()));

        const filteredNotifs = allNotifs.filter((n: any) => {
          if (notifFilter === 'unread' && n.isRead) return false;
          if (notifFilter === 'clinical' && !['appointment', 'lab_result', 'clinical'].includes(String(n.category || '').toLowerCase())) return false;
          if (notifFilter === 'operations' && !['low_stock', 'expiry', 'billing', 'system'].includes(String(n.category || '').toLowerCase())) return false;
          if (!notifSearch.trim()) return true;
          const q = notifSearch.trim().toLowerCase();
          return (
            String(n.title || '').toLowerCase().includes(q) ||
            String(n.message || '').toLowerCase().includes(q) ||
            String(n.category || '').toLowerCase().includes(q)
          );
        });

        const selectedNotif = filteredNotifs.find((n: any) => n.id === selectedNotifId) ?? filteredNotifs[0] ?? null;

        return (
          <>
            <PageHeader
              icon={Bell}
              title="Facility Notifications & Operational Alerts"
              subtitle="Appointment reminders, lab verifications, pharmacy stock alerts, and automated patient outreach"
              actions={
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" onClick={openReminderDispatch}>
                    <Send className="h-3.5 w-3.5" />
                    Dispatch Patient Reminders
                  </Button>
                  <Button size="sm" variant="outline" onClick={scanFacilityAlerts} disabled={scanningAlerts}>
                    <RefreshCw className={`h-3.5 w-3.5 ${scanningAlerts ? 'animate-spin' : ''}`} />
                    {scanningAlerts ? 'Scanning...' : 'Scan Facility Alerts'}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={markAllNotifsRead}
                    disabled={markingAllRead || unreadNotifs.length === 0}
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark All Read
                  </Button>
                </div>
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricTile icon={Bell} label="Total Alerts" value={allNotifs.length} variant="forest" onClick={() => setNotifFilter('all')} />
              <MetricTile icon={AlertTriangle} label="Unread Alerts" value={unreadNotifs.length} variant={unreadNotifs.length > 0 ? 'warning' : 'surface'} onClick={() => setNotifFilter('unread')} />
              <MetricTile icon={Activity} label="Clinical & Lab" value={clinicalNotifs.length} variant="info" onClick={() => setNotifFilter('clinical')} />
              <MetricTile icon={Building2} label="Inventory & Ops" value={opsNotifs.length} variant="sage" onClick={() => setNotifFilter('operations')} />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <Surface className="p-5 xl:col-span-2 space-y-4">
                <SectionHeader
                  tone="forest"
                  icon={Bell}
                  title="Operational Alert Stream"
                  subtitle="Click any alert to inspect full delivery channel and timestamp details"
                />

                <SegmentedTabs
                  value={notifFilter}
                  onChange={(v) => setNotifFilter(v as typeof notifFilter)}
                  options={[
                    { value: 'all', label: 'All Alerts', count: allNotifs.length },
                    { value: 'unread', label: 'Unread', count: unreadNotifs.length },
                    { value: 'clinical', label: 'Clinical & Lab', count: clinicalNotifs.length },
                    { value: 'operations', label: 'Inventory & Ops', count: opsNotifs.length },
                  ]}
                />

                <SearchFilterBar
                  search={notifSearch}
                  onSearchChange={setNotifSearch}
                  placeholder="Search alert title, message, or category..."
                  onReset={notifSearch || notifFilter !== 'all' ? () => { setNotifSearch(''); setNotifFilter('all'); } : undefined}
                />

                <div className="space-y-2.5">
                  {filteredNotifs.length > 0 ? (
                    filteredNotifs.map((n: any) => {
                      const isSel = selectedNotif?.id === n.id;
                      return (
                        <div
                          key={n.id}
                          onClick={() => setSelectedNotifId(n.id)}
                          className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 text-xs cursor-pointer transition-colors ${
                            isSel
                              ? 'bg-[#DCE9E1]/70 dark:bg-[#143326]/70 border-[#123F30]'
                              : n.isRead
                                ? 'bg-white dark:bg-[#0C1713] border-[#C7D0CC] dark:border-[#26463A] hover:bg-[#F3F7F4] dark:hover:bg-[#142B22]'
                                : 'bg-[#DCE9E1]/35 dark:bg-[#143326]/35 border-[#398653] dark:border-[#6EE7A8]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <Bell className="h-4 w-4 text-[#123F30] dark:text-[#ECFDF5] mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{n.title}</div>
                              <div className="text-[#55665E] dark:text-[#B4C8BE] mt-0.5 line-clamp-2">{n.message}</div>
                              <div className="text-[11px] font-mono text-[#55665E] dark:text-[#B4C8BE] mt-1">
                                {n.category?.replace('_', ' ')} · {(n.channel || 'in_app').replace(/_/g, ' ')} ·{' '}
                                {new Date(n.createdAt ?? n.created_at ?? Date.now()).toLocaleString()}
                              </div>
                            </div>
                          </div>
                          {!n.isRead && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                markNotifRead(n.id);
                              }}
                            >
                              <Check className="h-3.5 w-3.5" />
                              Mark Read
                            </Button>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <EmptyState icon={Bell} title="All caught up" description="No matching notifications for your facility." />
                  )}
                </div>
              </Surface>

              <Surface className="p-5 h-fit xl:sticky xl:top-4">
                <SectionHeader
                  tone="forest"
                  icon={FileText}
                  title="Notification Details"
                  subtitle="Selected alert metadata"
                />
                {selectedNotif ? (
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A]">
                      <div className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5]">{selectedNotif.title}</div>
                      <p className="text-xs text-[#24332C] dark:text-[#F2FBF6] mt-1.5 leading-relaxed">{selectedNotif.message}</p>
                    </div>
                    <DetailKeyValue
                      items={[
                        { label: 'Category', value: String(selectedNotif.category || 'system').replace(/_/g, ' ') },
                        { label: 'Delivery Channel', value: String(selectedNotif.channel || 'in_app').replace(/_/g, ' ') },
                        { label: 'Status', value: selectedNotif.isRead ? 'Read' : 'Unread' },
                        { label: 'Timestamp', value: new Date(selectedNotif.createdAt ?? selectedNotif.created_at ?? Date.now()).toLocaleString() },
                      ]}
                    />
                    {!selectedNotif.isRead && (
                      <Button size="sm" className="w-full" onClick={() => markNotifRead(selectedNotif.id)}>
                        <Check className="h-3.5 w-3.5" />
                        Mark Alert as Read
                      </Button>
                    )}
                  </div>
                ) : (
                  <EmptyState icon={Bell} title="No alert selected" description="Select an alert from the list to inspect details." />
                )}
              </Surface>
            </div>

            <QuickActionsPanel
              layout="strip"
              actions={[
                { label: 'Dispatch Patient Reminders', icon: Send, tone: 'primary', onClick: openReminderDispatch },
                { label: 'Scan Facility Alerts', icon: RefreshCw, tone: 'leaf', onClick: scanFacilityAlerts },
                { label: 'Mark All Alerts Read', icon: CheckCheck, onClick: markAllNotifsRead },
              ]}
            />

          <Modal
            open={reminderModalOpen}
            title="Automated SMS & Email Patient Reminders"
            subtitle="Preview upcoming appointments (next 48h) and verified lab results ready for patient notification"
            onClose={() => setReminderModalOpen(false)}
            maxWidth="max-w-3xl"
          >
            {reminderLoading ? (
              <div className="h-40 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] animate-pulse" />
            ) : (
              <form onSubmit={dispatchPatientReminders} className="space-y-4 text-xs">
                {reminderCandidates.gatewayStatus && (
                  <div className="p-3 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A] space-y-1 text-[11px]">
                    <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Gateway & Queue Status</div>
                    <div className="text-[#55665E] dark:text-[#B4C8BE]">
                      SMS: {reminderCandidates.gatewayStatus.smsGatewayMode} · Email:{' '}
                      {reminderCandidates.gatewayStatus.emailGatewayMode}
                    </div>
                    <div className="font-mono text-[#123F30] dark:text-[#ECFDF5]">
                      Outbound Webhook:{' '}
                      {reminderCandidates.gatewayStatus.webhookConfigured
                        ? 'Configured (live POST + audit queue)'
                        : 'Internal Outbound Queue (configure NVA_REMINDER_WEBHOOK_URL for external relay)'}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label="Delivery Channel" required>
                    <select
                      className={inputClass}
                      value={reminderChannel}
                      onChange={(e) => setReminderChannel(e.target.value as any)}
                    >
                      <option value="sms_queued">SMS Queue (Patient Phone)</option>
                      <option value="email_queued">Email Queue (Patient Email)</option>
                      <option value="sms_and_email">SMS + Email (Both Contacts)</option>
                      <option value="in_app">In-App Patient Portal Notice</option>
                    </select>
                  </Field>
                  <Field label="Reminder Scope" required>
                    <select
                      className={inputClass}
                      value={reminderTargetType}
                      onChange={(e) => setReminderTargetType(e.target.value as any)}
                    >
                      <option value="both">Appointments + Verified Lab Results</option>
                      <option value="appointments">Upcoming Appointments Only</option>
                      <option value="lab_ready">Verified Lab-Ready Results Only</option>
                    </select>
                  </Field>
                </div>

                {reminderTargetType !== 'lab_ready' && (
                  <div className="border border-[#C7D0CC] dark:border-[#26463A] rounded-lg overflow-hidden">
                    <div className="px-3 py-2 bg-[#DCE9E1]/60 dark:bg-[#143326]/60 border-b border-[#C7D0CC] dark:border-[#26463A] font-semibold text-[#123F30] dark:text-[#ECFDF5] flex items-center justify-between">
                      <span>Upcoming Appointments ({reminderCandidates.appointmentCandidates.length})</span>
                      <span className="font-mono text-[11px]">{selectedApptIds.length} selected</span>
                    </div>
                    {reminderCandidates.appointmentCandidates.length > 0 ? (
                      <div className="max-h-44 overflow-y-auto divide-y divide-[#C7D0CC]/50 dark:divide-[#26463A]/50">
                        {reminderCandidates.appointmentCandidates.map((a) => {
                          const checked = selectedApptIds.includes(a.id);
                          return (
                            <label key={a.id} className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-[#F3F7F4] dark:hover:bg-[#142B22] cursor-pointer">
                              <div className="flex items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) =>
                                    setSelectedApptIds((prev) =>
                                      e.target.checked ? [...prev, a.id] : prev.filter((x) => x !== a.id),
                                    )
                                  }
                                />
                                <div>
                                  <div className="font-medium text-[#24332C] dark:text-[#F2FBF6]">
                                    {a.patientName} <span className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">({a.mrn})</span>
                                  </div>
                                  <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                                    {a.appointmentDate} {a.timeSlot} · {a.departmentName}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right font-mono text-[11px]">
                                <div className="text-[#24332C] dark:text-[#F2FBF6]">{a.phone || 'No phone'}</div>
                                <div className="text-[#55665E] dark:text-[#B4C8BE]">
                                  {a.alreadyDispatchedToday ? 'Queued today' : a.email || 'No email'}
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-3 text-[#55665E] dark:text-[#B4C8BE]">No upcoming appointments in the next 48 hours.</div>
                    )}
                  </div>
                )}

                {reminderTargetType !== 'appointments' && (
                  <div className="border border-[#C7D0CC] dark:border-[#26463A] rounded-lg overflow-hidden">
                    <div className="px-3 py-2 bg-[#DCE9E1]/60 dark:bg-[#143326]/60 border-b border-[#C7D0CC] dark:border-[#26463A] font-semibold text-[#123F30] dark:text-[#ECFDF5] flex items-center justify-between">
                      <span>Verified Lab Results Ready ({reminderCandidates.labReadyCandidates.length})</span>
                      <span className="font-mono text-[11px]">{selectedLabIds.length} selected</span>
                    </div>
                    {reminderCandidates.labReadyCandidates.length > 0 ? (
                      <div className="max-h-44 overflow-y-auto divide-y divide-[#C7D0CC]/50 dark:divide-[#26463A]/50">
                        {reminderCandidates.labReadyCandidates.map((l) => {
                          const checked = selectedLabIds.includes(l.id);
                          return (
                            <label key={l.id} className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-[#F3F7F4] dark:hover:bg-[#142B22] cursor-pointer">
                              <div className="flex items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) =>
                                    setSelectedLabIds((prev) =>
                                      e.target.checked ? [...prev, l.id] : prev.filter((x) => x !== l.id),
                                    )
                                  }
                                />
                                <div>
                                  <div className="font-medium text-[#24332C] dark:text-[#F2FBF6]">
                                    {l.patientName} <span className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">({l.mrn})</span>
                                  </div>
                                  <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                                    {l.testName} ({l.testCode}) · Result flag: {l.flag}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right font-mono text-[11px]">
                                <div className="text-[#24332C] dark:text-[#F2FBF6]">{l.phone || 'No phone'}</div>
                                <div className="text-[#55665E] dark:text-[#B4C8BE]">
                                  {l.alreadyDispatchedToday ? 'Queued today' : l.email || 'No email'}
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-3 text-[#55665E] dark:text-[#B4C8BE]">No recently verified laboratory results pending patient outreach.</div>
                    )}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setReminderModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={
                      reminderDispatching ||
                      ((reminderTargetType === 'lab_ready' ? 0 : selectedApptIds.length) +
                        (reminderTargetType === 'appointments' ? 0 : selectedLabIds.length) ===
                        0)
                    }
                  >
                    <Send className="h-3.5 w-3.5" />
                    {reminderDispatching ? 'Dispatching...' : 'Queue & Dispatch Reminders'}
                  </Button>
                </div>
              </form>
            )}
          </Modal>
          </>
        );
      })()}

      {/* STAFF MANAGEMENT */}
      {mode === 'staff' && (() => {
        const allStaff = data.staff ?? [];
        const activeStaffCount = allStaff.filter((s: any) => s.isActive).length;
        const mfaStaffCount = allStaff.filter((s: any) => s.mfaEnabled).length;
        const maxSeats = data.packageLimits?.maxUsers ?? 25;
        const usedSeats = data.packageLimits?.usedSeats ?? allStaff.length;
        const pendingInvites = (data.invitations ?? []).filter((i: any) => i.status === 'pending').length;

        const filteredStaff = allStaff.filter((st: any) => {
          if (staffRoleFilter !== 'all' && st.role !== staffRoleFilter) return false;
          if (!staffSearch.trim()) return true;
          const q = staffSearch.trim().toLowerCase();
          return (
            String(st.fullName || '').toLowerCase().includes(q) ||
            String(st.email || '').toLowerCase().includes(q) ||
            getRoleLabel(st.role).toLowerCase().includes(q)
          );
        });
        const staffPager = paginateList(filteredStaff, listPage, 10);

        return (
          <div className="space-y-6">
            <PageHeader
              icon={Users}
              title="Staff Directory & Access Control"
              subtitle="Invite facility staff, assign departments and RBAC roles, enforce MFA, and manage module permissions"
              actions={
                <Button size="sm" onClick={() => setShowModal(true)}>
                  <UserPlus className="h-3.5 w-3.5" />
                  Invite Staff Member
                </Button>
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricTile icon={Users} label="Staff Accounts" value={allStaff.length} meta={`${activeStaffCount} active`} variant="forest" />
              <MetricTile icon={Building2} label="Seat Allocation" value={`${usedSeats} / ${maxSeats}`} meta="Licensed facility seats" variant="leaf" />
              <MetricTile icon={ShieldCheck} label="MFA Enforced" value={mfaStaffCount} meta={`of ${allStaff.length} accounts`} variant="sage" />
              <MetricTile icon={UserPlus} label="Pending Invites" value={pendingInvites} variant={pendingInvites > 0 ? 'warning' : 'surface'} />
            </div>

            <Surface className="p-5 space-y-4">
              <SectionHeader
                tone="forest"
                icon={Users}
                title="Facility Staff & Role Assignments"
                subtitle={`Licensed seats in use: ${usedSeats} of ${maxSeats}`}
                action={
                  <Button
                    size="xs"
                    variant="ghost"
                    className="text-white/90 hover:text-white hover:bg-white/15"
                    onClick={() => setShowModal(true)}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Invite Staff Member
                  </Button>
                }
              />

              <ProgressBar
                label="Staff Seat Capacity"
                value={usedSeats}
                max={maxSeats}
                tone={usedSeats >= maxSeats ? 'danger' : 'emerald'}
              />

              <SearchFilterBar
                search={staffSearch}
                onSearchChange={(val) => { setStaffSearch(val); setListPage(1); }}
                placeholder="Search staff name, email, or role..."
                filters={
                  <select
                    aria-label="Filter by role"
                    className={selectClass}
                    value={staffRoleFilter}
                    onChange={(e) => { setStaffRoleFilter(e.target.value); setListPage(1); }}
                  >
                    <option value="all">All Roles</option>
                    {ALL_ROLES.filter((r) => r.id !== 'nva_super_admin').map((r) => (
                      <option key={r.id} value={r.id}>{r.label}</option>
                    ))}
                  </select>
                }
                onReset={staffSearch || staffRoleFilter !== 'all' ? () => { setStaffSearch(''); setStaffRoleFilter('all'); setListPage(1); } : undefined}
              />

              <DataTableShell isEmpty={filteredStaff.length === 0}>
                <table className="nva-table w-full text-left border-collapse text-xs">
                  <thead>
                    <tr>
                      <th>Staff Name · Email</th>
                      <th>Assigned Role</th>
                      <th>Department</th>
                      <th>MFA · Login Audit</th>
                      <th>Status</th>
                      <th className="text-right">Access Controls</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffPager.pagedItems.map((st: any) => (
                      <tr key={st.id}>
                        <td>
                          <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{st.fullName}</div>
                          <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{st.email}</div>
                        </td>
                        <td>
                          <select
                            value={st.role}
                            onChange={(e) => changeStaffRole(st.id, e.target.value)}
                            className="rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] px-2.5 py-1 text-xs"
                          >
                            {ALL_ROLES.filter((r) => r.id !== 'nva_super_admin').map((r) => (
                              <option key={r.id} value={r.id}>{r.label}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <select
                            value={st.departmentId ?? ''}
                            onChange={(e) => changeStaffDept(st.id, e.target.value)}
                            className="rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] px-2.5 py-1 text-xs"
                          >
                            <option value="">Unassigned</option>
                            {(data.departments ?? []).map((dept: any) => (
                              <option key={dept.id} value={dept.id}>{dept.name}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <div className="flex flex-col gap-0.5">
                            <button
                              type="button"
                              onClick={() => toggleStaffMfa(st)}
                              className={`inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer w-fit ${
                                st.mfaEnabled ? 'text-[#398653] dark:text-[#6EE7A8]' : 'text-[#55665E] dark:text-[#B4C8BE]'
                              }`}
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              {st.mfaEnabled ? 'MFA Required' : 'MFA Optional'}
                            </button>
                            <div className="font-mono text-[10px] text-[#55665E] dark:text-[#B4C8BE]">
                              {st.lastLoginAt ? `Last: ${new Date(st.lastLoginAt).toLocaleDateString()}` : 'No login yet'}
                              {Number(st.failedLoginCount || 0) > 0 ? ` · ${st.failedLoginCount} failed` : ''}
                            </div>
                          </div>
                        </td>
                        <td>
                          <StatusText status={st.isActive ? 'active' : 'suspended'} />
                        </td>
                        <td className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Button size="xs" variant="outline" onClick={() => openPermModal(st)}>
                              <KeyRound className="h-3.5 w-3.5" />
                              Permissions
                            </Button>
                            <Button size="xs" variant="outline" onClick={() => toggleStaffActive(st)}>
                              {st.isActive ? 'Suspend' : 'Activate'}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </DataTableShell>
              <TablePagination
                page={staffPager.page}
                totalPages={staffPager.totalPages}
                totalItems={staffPager.totalItems}
                startIndex={staffPager.startIndex}
                endIndex={staffPager.endIndex}
                onPageChange={setListPage}
              />

              {(data.invitations ?? []).length > 0 && (
                <div className="pt-4 border-t border-[#C7D0CC] dark:border-[#26463A]">
                  <h4 className="font-display text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5] mb-2">Staff Onboarding Invitations</h4>
                  <div className="space-y-1.5 text-xs">
                    {data.invitations.map((inv: any) => (
                      <div key={inv.id} className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A]">
                        <span>
                          <strong className="text-[#123F30] dark:text-[#ECFDF5]">{inv.fullName}</strong> ({inv.email}) · {getRoleLabel(inv.role)}
                        </span>
                        <div className="flex items-center gap-2">
                          <StatusText status={inv.status} />
                          {inv.status === 'pending' && (
                            <Button size="sm" variant="outline" onClick={() => revokeInvitation(inv.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                              Revoke
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Surface>

            <QuickActionsPanel
              layout="strip"
              actions={[
                { label: 'Invite Staff Member', icon: UserPlus, tone: 'primary', onClick: () => setShowModal(true) },
                { label: 'Show All Roles', icon: Users, tone: 'leaf', onClick: () => { setStaffRoleFilter('all'); setStaffSearch(''); setListPage(1); } },
                { label: 'Refresh Directory', icon: RefreshCw, onClick: load },
              ]}
            />

          <Modal open={showModal} title="Invite Facility Staff" onClose={() => setShowModal(false)} maxWidth="max-w-md">
            <form onSubmit={submitStaffInvite} className="space-y-4">
              <Field label="Full Name" required>
                <input required className={inputClass} value={inviteForm.fullName} onChange={(e) => setInviteForm({ ...inviteForm, fullName: e.target.value })} />
              </Field>
              <Field label="Google Sign-In Email" required>
                <input type="email" required className={inputClass} value={inviteForm.email} onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })} />
              </Field>
              <Field label="Role" required>
                <select className={inputClass} value={inviteForm.role} onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}>
                  {ALL_ROLES.filter((r) => r.id !== 'nva_super_admin').map((r) => (
                    <option key={r.id} value={r.id}>{r.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Department (Optional)">
                <select className={inputClass} value={inviteForm.departmentId} onChange={(e) => setInviteForm({ ...inviteForm, departmentId: e.target.value })}>
                  <option value="">Unassigned / General</option>
                  {(data.departments ?? []).map((dept: any) => (
                    <option key={dept.id} value={dept.id}>{dept.name}</option>
                  ))}
                </select>
              </Field>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button type="submit">Send Onboarding Invite</Button>
              </div>
            </form>
          </Modal>

          <Modal
            open={!!permTarget}
            title={`Module Permissions · ${permTarget?.fullName ?? ''}`}
            subtitle={`Base role: ${permTarget ? getRoleLabel(permTarget.role) : ''} · Fine-tune facility module access`}
            onClose={() => setPermTarget(null)}
            maxWidth="max-w-lg"
          >
            {permTarget && (
              <form onSubmit={saveCustomPermissions} className="space-y-4">
                <div className="max-h-72 overflow-y-auto divide-y divide-[#C7D0CC]/60 dark:divide-[#26463A]/60 border border-[#C7D0CC] dark:border-[#26463A] rounded-lg">
                  {(
                    [
                      'dashboard',
                      'patients',
                      'appointments',
                      'admissions',
                      'ehr',
                      'pharmacy',
                      'laboratory',
                      'radiology',
                      'billing',
                      'insurance',
                      'telemedicine',
                      'reports',
                      'notifications',
                      'staff',
                      'settings',
                      'subscription',
                      'support',
                    ] as ModuleKey[]
                  ).map((modKey) => {
                    const roleDefault = ROLE_DEFINITIONS[permTarget.role as UserRole]?.modules.includes(modKey) ?? false;
                    const isGranted = permDraft.grantModules.includes(modKey);
                    const isRevoked = permDraft.revokeModules.includes(modKey);
                    const effective = (roleDefault || isGranted) && !isRevoked;

                    const toggleOverride = () => {
                      if (roleDefault) {
                        setPermDraft((prev) => ({
                          grantModules: prev.grantModules.filter((m) => m !== modKey),
                          revokeModules: prev.revokeModules.includes(modKey)
                            ? prev.revokeModules.filter((m) => m !== modKey)
                            : [...prev.revokeModules, modKey],
                        }));
                      } else {
                        setPermDraft((prev) => ({
                          revokeModules: prev.revokeModules.filter((m) => m !== modKey),
                          grantModules: prev.grantModules.includes(modKey)
                            ? prev.grantModules.filter((m) => m !== modKey)
                            : [...prev.grantModules, modKey],
                        }));
                      }
                    };

                    return (
                      <div key={modKey} className="flex items-center justify-between px-3 py-2 text-xs bg-white dark:bg-[#0C1713]">
                        <div>
                          <div className="font-semibold text-[#24332C] dark:text-[#F2FBF6] capitalize">{modKey.replace('_', ' ')}</div>
                          <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                            {roleDefault ? 'Included in base role' : 'Not in base role'}
                            {isGranted ? ' · Custom Grant' : ''}
                            {isRevoked ? ' · Restricted' : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={toggleOverride}
                          className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                            effective
                              ? 'bg-[#DCE9E1] dark:bg-[#143326] border-[#398653] dark:border-[#6EE7A8] text-[#123F30] dark:text-[#ECFDF5]'
                              : 'bg-[#F3F7F4] dark:bg-[#0B1511] border-[#C7D0CC] dark:border-[#26463A] text-[#55665E] dark:text-[#B4C8BE]'
                          }`}
                        >
                          {effective ? 'Allowed' : 'Restricted'}
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setPermTarget(null)}>Cancel</Button>
                  <Button type="submit">Save Permissions</Button>
                </div>
              </form>
            )}
          </Modal>
          </div>
        );
      })()}

      {/* DEDICATED SUBSCRIPTION & LICENSING WORKSPACE */}
      {mode === 'subscription' && (() => {
        const sub = data.currentSubscription;
        const currentPkg = sub?.package ?? (data.packages ?? []).find((p: any) => p.id === data.facility?.subscriptionPackageId);
        const endsAtRaw = sub?.endsAt ?? data.facility?.subscriptionEndsAt;
        const daysRemaining = endsAtRaw ? Math.max(0, Math.ceil((new Date(endsAtRaw).getTime() - Date.now()) / 86400000)) : null;
        let unlockedModules: string[] = [];
        try {
          unlockedModules = JSON.parse(currentPkg?.enabledModulesJson || '[]');
        } catch {
          unlockedModules = [];
        }
        const subTickets = (data.supportRequests ?? []).filter((s: any) =>
          String(s.subject || '').startsWith('[Subscription'),
        );

        return (
          <div className="space-y-6">
            <PageHeader
              icon={CreditCard}
              title="Subscription, Licensing & Branch Capacity"
              subtitle={`Manage commercial licensing tier, staff seat limits, and branch applications for ${data.facility?.name ?? 'your facility'}`}
              actions={
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={openBranchModal}>
                    <Building2 className="h-3.5 w-3.5" />
                    Apply for New Branch
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openSubRequest(currentPkg?.id, 'renewal')}>
                    Request Renewal
                  </Button>
                  <Button size="sm" onClick={() => openSubRequest(currentPkg?.id, 'upgrade')}>
                    Upgrade / Change Plan
                  </Button>
                </div>
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricTile
                icon={CreditCard}
                label="Active Commercial Plan"
                value={currentPkg?.name ?? 'NVA Licensing'}
                meta={`${sub?.billingCycle || 'monthly'} · ${sub?.status || data.facility?.subscriptionStatus || 'active'}`}
                variant="forest"
              />
              <MetricTile
                icon={Users}
                label="Staff Seat Allocation"
                value={`${data.seatUsage?.usedSeats ?? 0} / ${data.seatUsage?.maxUsers ?? currentPkg?.maxUsers ?? 25}`}
                meta={`${data.seatUsage?.activeUsers ?? 0} active · ${data.seatUsage?.pendingInvites ?? 0} pending`}
                variant="leaf"
              />
              <MetricTile
                icon={Clock}
                label="Term Remaining"
                value={daysRemaining !== null ? `${daysRemaining} days` : 'Active'}
                meta={endsAtRaw ? `Ends ${new Date(endsAtRaw).toLocaleDateString()}` : 'Managed by NVA'}
                variant={daysRemaining !== null && daysRemaining <= 30 ? 'warning' : 'sage'}
              />
              <MetricTile
                icon={ShieldCheck}
                label="Unlocked Modules"
                value={unlockedModules.length}
                meta={`Code: ${data.facility?.facilityCode ?? '—'}`}
                variant="info"
              />
            </div>

            <Surface className="p-5 space-y-4">
              <SectionHeader
                tone="forest"
                icon={ShieldCheck}
                title="Current Licensing Entitlements"
                subtitle={`Facility Code: ${data.facility?.facilityCode ?? '—'} · Modules unlocked by ${currentPkg?.name ?? 'your subscription tier'}`}
              />
              <ProgressBar
                label="Staff Seat Utilization"
                value={data.seatUsage?.usedSeats ?? 0}
                max={data.seatUsage?.maxUsers ?? currentPkg?.maxUsers ?? 25}
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
                {unlockedModules.map((modKey) => (
                  <div
                    key={modKey}
                    className="px-3 py-2 rounded-lg bg-[#DCE9E1]/55 dark:bg-[#143326]/55 border border-[#398653]/30 text-[#123F30] dark:text-[#ECFDF5] font-medium capitalize"
                  >
                    {modKey.replace('_', ' ')}
                  </div>
                ))}
              </div>
            </Surface>

            <Surface className="p-5">
              <SectionHeader
                tone="forest"
                icon={CreditCard}
                title="Available Commercial Tiers"
                subtitle="Compare capacity and request plan upgrades or multi-branch expansions"
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(data.packages ?? []).map((p: any) => {
                  const isCurrent = p.id === currentPkg?.id;
                  return (
                    <div
                      key={p.id}
                      className={`p-4 rounded-xl border flex flex-col justify-between text-xs ${
                        isCurrent ? 'bg-[#DCE9E1]/40 dark:bg-[#143326]/40 border-[#398653] dark:border-[#6EE7A8]' : 'bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60 border-[#C7D0CC] dark:border-[#26463A]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">{p.name}</span>
                          {isCurrent && <StatusText status="active" />}
                        </div>
                        <p className="text-[#55665E] dark:text-[#B4C8BE] mt-1 leading-relaxed">{p.description}</p>
                        <div className="mt-3 space-y-1 font-mono tabular-nums text-[#24332C] dark:text-[#F2FBF6]">
                          <div>Monthly: {formatUgx(p.monthlyPriceUgx, currency)}</div>
                          <div>Annual: {formatUgx(p.annualPriceUgx, currency)}</div>
                          <div>Limits: {p.maxUsers} users · {p.maxFacilities} branch(es)</div>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant={isCurrent ? 'outline' : 'secondary'}
                        className="mt-4"
                        onClick={() => openSubRequest(p.id, isCurrent ? 'renewal' : 'upgrade')}
                      >
                        {isCurrent ? 'Request Renewal' : 'Request Plan Change'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </Surface>

            {subTickets.length > 0 && (
              <Surface className="p-5">
                <SectionHeader
                  tone="forest"
                  icon={FileText}
                  title="Licensing & Renewal Requests"
                  subtitle="Submitted commercial requests awaiting NVA Super Administrator action"
                />
                <div className="space-y-2 text-xs">
                  {subTickets.map((t: any) => (
                    <div key={t.id} className="p-3 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{t.subject}</div>
                        <div className="text-[#55665E] dark:text-[#B4C8BE] mt-0.5">{t.description}</div>
                      </div>
                      <StatusText status={t.status} />
                    </div>
                  ))}
                </div>
              </Surface>
            )}

            <QuickActionsPanel
              layout="strip"
              actions={[
                { label: 'Upgrade / Change Plan', icon: CreditCard, tone: 'primary', onClick: () => openSubRequest(currentPkg?.id, 'upgrade') },
                { label: 'Request License Renewal', icon: RefreshCw, tone: 'leaf', onClick: () => openSubRequest(currentPkg?.id, 'renewal') },
                { label: 'Apply for New Branch', icon: Building2, onClick: openBranchModal },
              ]}
            />

            <Modal
              open={subRequestOpen}
              title={subReqForm.requestType === 'renewal' ? 'Request License Renewal' : 'Request Commercial Plan Upgrade'}
              subtitle="Audited request routed directly to NVA Commercial Operations"
              onClose={() => setSubRequestOpen(false)}
              maxWidth="max-w-md"
            >
              <form onSubmit={submitSubscriptionRequest} className="space-y-4">
                <Field label="Request Type" required>
                  <select
                    className={inputClass}
                    value={subReqForm.requestType}
                    onChange={(e) => setSubReqForm({ ...subReqForm, requestType: e.target.value as 'upgrade' | 'renewal' })}
                  >
                    <option value="upgrade">Upgrade / Change Tier</option>
                    <option value="renewal">Renew Current Subscription</option>
                  </select>
                </Field>
                <Field label="Target Licensing Tier" required>
                  <select
                    required
                    className={inputClass}
                    value={subReqForm.packageId}
                    onChange={(e) => setSubReqForm({ ...subReqForm, packageId: e.target.value })}
                  >
                    {(data.packages ?? []).map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatUgx(subReqForm.billingCycle === 'annual' ? p.annualPriceUgx : p.monthlyPriceUgx, currency)})
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Billing Cycle" required>
                  <select
                    className={inputClass}
                    value={subReqForm.billingCycle}
                    onChange={(e) => setSubReqForm({ ...subReqForm, billingCycle: e.target.value })}
                  >
                    <option value="monthly">Monthly</option>
                    <option value="annual">Annual</option>
                  </select>
                </Field>
                <Field label="Additional Commercial Notes (e.g. extra branches or invoice ref)">
                  <textarea
                    rows={3}
                    className={inputClass}
                    value={subReqForm.notes}
                    onChange={(e) => setSubReqForm({ ...subReqForm, notes: e.target.value })}
                    placeholder="Specify branch rollout schedule or payment reference..."
                  />
                </Field>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setSubRequestOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={subSubmitting}>
                    {subSubmitting ? 'Submitting...' : 'Submit Licensing Request'}
                  </Button>
                </div>
              </form>
            </Modal>

            <Modal
              open={branchModalOpen}
              title="Apply for New Branch / Sister Facility"
              subtitle="Submit an authenticated institutional onboarding request to NVA Super Admin Review"
              onClose={() => setBranchModalOpen(false)}
              maxWidth="max-w-lg"
            >
              <form onSubmit={submitBranchApplication} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label="Organisation / Group Name" required>
                    <input
                      required
                      className={inputClass}
                      value={branchForm.organisationName}
                      onChange={(e) => setBranchForm({ ...branchForm, organisationName: e.target.value })}
                    />
                  </Field>
                  <Field label="License / Registration No.">
                    <input
                      className={inputClass}
                      value={branchForm.registrationNumber}
                      onChange={(e) => setBranchForm({ ...branchForm, registrationNumber: e.target.value })}
                      placeholder="UMDPC / MOH Reg."
                    />
                  </Field>
                  <Field label="New Branch / Facility Name" required>
                    <input
                      required
                      className={inputClass}
                      value={branchForm.facilityName}
                      onChange={(e) => setBranchForm({ ...branchForm, facilityName: e.target.value })}
                      placeholder="e.g. Nakawa Annex Clinic"
                    />
                  </Field>
                  <Field label="Facility Type" required>
                    <select
                      className={inputClass}
                      value={branchForm.facilityType}
                      onChange={(e) =>
                        setBranchForm({ ...branchForm, facilityType: e.target.value as 'Hospital' | 'Clinic' | 'Medical Centre' })
                      }
                    >
                      <option value="Hospital">Hospital</option>
                      <option value="Clinic">Clinic</option>
                      <option value="Medical Centre">Medical Centre</option>
                    </select>
                  </Field>
                  <Field label="Branch Admin Email" required>
                    <input
                      type="email"
                      required
                      className={inputClass}
                      value={branchForm.email}
                      onChange={(e) => setBranchForm({ ...branchForm, email: e.target.value })}
                    />
                  </Field>
                  <Field label="Branch Phone" required>
                    <input
                      required
                      className={inputClass}
                      value={branchForm.phone}
                      onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })}
                    />
                  </Field>
                  <Field label="Licensing Tier" required>
                    <select
                      required
                      className={inputClass}
                      value={branchForm.packageId}
                      onChange={(e) => setBranchForm({ ...branchForm, packageId: e.target.value })}
                    >
                      {(data.packages ?? []).map((p: any) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({formatUgx(branchForm.billingCycle === 'annual' ? p.annualPriceUgx : p.monthlyPriceUgx, branchForm.currency)})
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Currency & Billing Cycle" required>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        className={inputClass}
                        value={branchForm.currency}
                        onChange={(e) => setBranchForm({ ...branchForm, currency: e.target.value as 'UGX' | 'KES' | 'USD' })}
                      >
                        <option value="UGX">UGX</option>
                        <option value="KES">KES</option>
                        <option value="USD">USD</option>
                      </select>
                      <select
                        className={inputClass}
                        value={branchForm.billingCycle}
                        onChange={(e) => setBranchForm({ ...branchForm, billingCycle: e.target.value as 'monthly' | 'annual' })}
                      >
                        <option value="monthly">Monthly</option>
                        <option value="annual">Annual</option>
                      </select>
                    </div>
                  </Field>
                </div>
                <Field label="Physical Branch Address" required>
                  <input
                    required
                    className={inputClass}
                    value={branchForm.address}
                    onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
                    placeholder="Plot, Street, District / City"
                  />
                </Field>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setBranchModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={branchSubmitting}>
                    {branchSubmitting ? 'Submitting...' : 'Submit Branch Application'}
                  </Button>
                </div>
              </form>
            </Modal>
          </div>
        );
      })()}

      {/* DEDICATED SUPPORT & AUDIT WORKSPACE */}
      {mode === 'support' && (() => {
        const q = auditSearch.trim().toLowerCase();
        const filteredLogs = (data.auditLogs ?? []).filter(
          (l: any) =>
            !q ||
            String(l.action || '').toLowerCase().includes(q) ||
            String(l.actorEmail ?? l.actor_email ?? '').toLowerCase().includes(q) ||
            String(l.details || '').toLowerCase().includes(q),
        );
        const auditPager = paginateList(filteredLogs, listPage, 8);
        const openTickets = (data.supportRequests ?? []).filter((s: any) => s.status !== 'resolved').length;

        return (
          <div className="space-y-6">
            <PageHeader
              icon={LifeBuoy}
              title="Help, Support & Security Audit Trail"
              subtitle="Submit audited technical support requests, download complete project documentation, and inspect immutable system logs"
              actions={
                <Button type="button" size="sm" onClick={handleDownloadProjectDossier}>
                  <Download className="h-3.5 w-3.5" />
                  Download Project PDF
                </Button>
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <MetricTile icon={LifeBuoy} label="Support Tickets" value={(data.supportRequests ?? []).length} meta={`${openTickets} active`} variant="forest" />
              <MetricTile icon={ShieldCheck} label="Audit Events Logged" value={(data.auditLogs ?? []).length} meta="Immutable security trail" variant="leaf" />
              <MetricTile icon={FileText} label="Project Dossier" value="Ready" meta="Full system PDF specification" variant="sage" onClick={handleDownloadProjectDossier} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Surface className="p-5 space-y-5">
                <div>
                  <SectionHeader
                    tone="forest"
                    icon={LifeBuoy}
                    title="NVA Technical Support Desk"
                    subtitle="Request controlled, time-limited and audited support assistance"
                  />
                  <form onSubmit={submitSupport} className="space-y-3">
                    <Field label="Subject" required>
                      <input required className={inputClass} value={supportForm.subject} onChange={(e) => setSupportForm({ ...supportForm, subject: e.target.value })} placeholder="e.g. Configure SMS gateway credentials" />
                    </Field>
                    <Field label="Priority">
                      <select className={inputClass} value={supportForm.priority} onChange={(e) => setSupportForm({ ...supportForm, priority: e.target.value })}>
                        <option value="normal">Normal</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </Field>
                    <Field label="Details" required>
                      <textarea required rows={3} className={inputClass} value={supportForm.description} onChange={(e) => setSupportForm({ ...supportForm, description: e.target.value })} />
                    </Field>
                    <Button type="submit" variant="secondary">Submit Support Request</Button>
                  </form>
                </div>

                <div className="pt-4 border-t border-[#C7D0CC] dark:border-[#26463A]">
                  <h4 className="font-display text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5] mb-2">
                    Facility Support Tickets &amp; Diagnostic Access Windows
                  </h4>
                  {(data.supportRequests ?? []).length > 0 ? (
                    <div className="space-y-2 text-xs">
                      {data.supportRequests.map((sr: any) => {
                        const expiresAt = sr.accessExpiresAt ?? sr.access_expires_at;
                        return (
                          <div key={sr.id} className="p-3 rounded-xl bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A] space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{sr.subject}</span>
                              <StatusText status={sr.status} />
                            </div>
                            <div className="text-[#55665E] dark:text-[#B4C8BE]">{sr.description}</div>
                            <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                              Priority: {sr.priority}
                              {sr.status === 'access_granted' && expiresAt && (
                                <span> · Timed diagnostic access until {new Date(expiresAt).toLocaleString()}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-[#55665E] dark:text-[#B4C8BE]">No support tickets submitted for this facility yet.</p>
                  )}
                </div>
              </Surface>

              <Surface className="p-5 space-y-4">
                <SectionHeader
                  tone="forest"
                  icon={ShieldCheck}
                  title="Facility Security & Activity Audit Trail"
                  subtitle="Immutable log of clinical sign-offs, role updates, prescriptions, and financial events"
                  action={
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      className="text-white/90 hover:text-white hover:bg-white/15"
                      onClick={() => {
                        const csvEscape = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
                        const rows = [
                          ['Timestamp', 'Action', 'Actor Email', 'Actor Role', 'Details'].join(','),
                          ...filteredLogs.map((l: any) =>
                            [
                              csvEscape(new Date(l.createdAt ?? l.created_at ?? Date.now()).toISOString()),
                              csvEscape(l.action),
                              csvEscape(l.actorEmail ?? l.actor_email ?? 'system'),
                              csvEscape(l.actorRole ?? l.actor_role ?? 'system'),
                              csvEscape(l.details),
                            ].join(','),
                          ),
                        ].join('\n');
                        const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `nva-audit-trail-${new Date().toISOString().slice(0, 10)}.csv`;
                        a.click();
                        URL.revokeObjectURL(url);
                        setNotice(`Exported ${filteredLogs.length} audit log event(s) to CSV.`);
                      }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export CSV
                    </Button>
                  }
                />

                <SearchFilterBar
                  search={auditSearch}
                  onSearchChange={(val) => { setAuditSearch(val); setListPage(1); }}
                  placeholder="Filter audit trail by action, user email, or details..."
                  onReset={auditSearch ? () => { setAuditSearch(''); setListPage(1); } : undefined}
                />

                <DataTableShell
                  isEmpty={filteredLogs.length === 0}
                  empty={<EmptyState icon={ShieldCheck} title="No matching audit events" description="Adjust your filter to inspect facility audit logs." />}
                >
                  <table className="nva-table w-full text-left border-collapse text-xs">
                    <thead>
                      <tr>
                        <th>Action</th>
                        <th>Actor</th>
                        <th>Details</th>
                        <th className="text-right">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditPager.pagedItems.map((l: any) => (
                        <tr key={l.id}>
                          <td className="font-mono text-[11px] font-semibold text-[#123F30] dark:text-[#ECFDF5] whitespace-nowrap">{l.action}</td>
                          <td className="text-[#55665E] dark:text-[#B4C8BE]">
                            <div>{l.actorEmail ?? l.actor_email ?? 'system'}</div>
                            <div className="text-[10px]">{getRoleLabel(l.actorRole ?? l.actor_role ?? 'system')}</div>
                          </td>
                          <td className="text-[#24332C] dark:text-[#F2FBF6]">{l.details}</td>
                          <td className="text-right font-mono text-[10px] text-[#55665E] dark:text-[#B4C8BE] whitespace-nowrap">
                            {new Date(l.createdAt ?? l.created_at ?? Date.now()).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </DataTableShell>
                <TablePagination
                  page={auditPager.page}
                  totalPages={auditPager.totalPages}
                  totalItems={auditPager.totalItems}
                  startIndex={auditPager.startIndex}
                  endIndex={auditPager.endIndex}
                  onPageChange={setListPage}
                />
              </Surface>
            </div>
          </div>
        );
      })()}

      {/* FACILITY SETTINGS, INTEROPERABILITY & BACKUPS */}
      {mode === 'settings' && (
        <div className="space-y-6">
          <PageHeader
            icon={Settings}
            title="Facility Settings & Interoperability"
            subtitle="Configure institutional profile, currency, external clinical gateways, HL7 FHIR exports, and facility backups"
            actions={
              <Button type="button" variant="outline" size="sm" onClick={handleDownloadProjectDossier}>
                <FileText className="h-3.5 w-3.5 text-[#398653] dark:text-[#6EE7A8]" />
                Download Project PDF
              </Button>
            }
          />

          <SegmentedTabs
            value={settingsTab}
            onChange={(v) => setSettingsTab(v as typeof settingsTab)}
            options={[
              { value: 'profile', label: 'Facility Profile & Currency' },
              { value: 'gateways', label: 'Gateways & PACS Routing' },
              { value: 'interoperability', label: 'HL7 FHIR, Backups & Docs' },
            ]}
          />

          {settingsTab === 'profile' && (
            <Surface className="p-6 max-w-2xl">
              <SectionHeader tone="forest" icon={Building2} title="Facility Profile & Currency Configuration" subtitle="Manage institutional identity and local billing currency" />
              <form onSubmit={saveSettings} className="space-y-4">
                <Field label="Facility Name" required>
                  <input required className={inputClass} value={settingsForm.name} onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })} />
                </Field>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Phone">
                    <input className={inputClass} value={settingsForm.phone} onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })} />
                  </Field>
                  <Field label="Currency">
                    <select className={inputClass} value={settingsForm.currency} onChange={(e) => setSettingsForm({ ...settingsForm, currency: e.target.value })}>
                      <option value="UGX">UGX</option>
                      <option value="KES">KES</option>
                      <option value="USD">USD</option>
                    </select>
                  </Field>
                </div>
                <Field label="Email">
                  <input className={inputClass} value={settingsForm.email} onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })} />
                </Field>
                <Field label="Address">
                  <input className={inputClass} value={settingsForm.address} onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })} />
                </Field>
                <Button type="submit">Save Facility Settings</Button>
              </form>
            </Surface>
          )}

          {settingsTab === 'gateways' && (
            <Surface className="p-6 max-w-2xl">
              <SectionHeader
                tone="forest"
                icon={Settings}
                title="External Gateways & Interoperability Routing"
                subtitle="Non-secret operational routing status (API keys and secrets remain strictly in server environment)"
              />
              <form onSubmit={saveIntegrations} className="space-y-4">
                <Field label="SMS / Appointment Reminder Gateway Mode">
                  <input className={inputClass} value={integrations.smsGatewayMode} onChange={(e) => setIntegrations({ ...integrations, smsGatewayMode: e.target.value })} />
                </Field>
                <Field label="Mobile Money Settlement Mode">
                  <input className={inputClass} value={integrations.momoWebhookMode} onChange={(e) => setIntegrations({ ...integrations, momoWebhookMode: e.target.value })} />
                </Field>
                <Field label="PACS / DICOMweb Viewer Endpoint URL">
                  <input className={inputClass} value={integrations.pacsDicomUrl} onChange={(e) => setIntegrations({ ...integrations, pacsDicomUrl: e.target.value })} placeholder="https://pacs.hospital.org/dicomweb" />
                </Field>
                <Field label="Telemedicine Video Provider Status">
                  <input className={inputClass} value={integrations.telemedicineProvider} onChange={(e) => setIntegrations({ ...integrations, telemedicineProvider: e.target.value })} />
                </Field>
                <Button type="submit" variant="secondary">Save Interoperability Routing</Button>
              </form>
            </Surface>
          )}

          {settingsTab === 'interoperability' && (
            <Surface className="p-5">
              <SectionHeader
                tone="forest"
                icon={FileJson}
                title="HL7 FHIR R4 Exchange, Backups & Project Documentation"
                subtitle="Export standards-compliant clinical bundles, tenant JSON backups, or complete system dossier PDF"
              />
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60 space-y-3">
                  <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">HL7 FHIR R4 Patient Clinical Bundle</div>
                  <p className="text-[#55665E] dark:text-[#B4C8BE]">
                    Exports Patient demographics, Vital Signs, Verified Lab Observations, Diagnoses, Allergies, and MedicationRequests in HL7 FHIR R4 JSON format.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <select className={inputClass} value={fhirPatientId} onChange={(e) => setFhirPatientId(e.target.value)}>
                      <option value="">Select patient record...</option>
                      {patients.map((p) => (
                        <option key={p.id} value={p.id}>{p.fullName} ({p.mrn})</option>
                      ))}
                    </select>
                    <Button type="button" size="sm" onClick={exportFhirBundle}>
                      <FileJson className="h-3.5 w-3.5" />
                      Download FHIR Bundle
                    </Button>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60 space-y-3">
                  <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Audited Facility Backup Snapshot</div>
                  <p className="text-[#55665E] dark:text-[#B4C8BE]">
                    Generates an authenticated, tenant-isolated JSON export of facility patients, admissions, clinical notes, pharmacy batches, lab orders, and invoices.
                  </p>
                  <Button type="button" variant="secondary" size="sm" onClick={exportFacilityBackup}>
                    <Download className="h-3.5 w-3.5" />
                    Export Facility Backup JSON
                  </Button>
                </div>

                <div className="p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60 space-y-3">
                  <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Complete Project Dossier (PDF)</div>
                  <p className="text-[#55665E] dark:text-[#B4C8BE]">
                    Downloads a multi-page PDF detailing the full NVA Digital Health Solutions architecture, 14 RBAC roles, 21 modules, database schema, and API surface.
                  </p>
                  <Button type="button" variant="outline" size="sm" onClick={handleDownloadProjectDossier}>
                    <FileText className="h-3.5 w-3.5 text-[#398653] dark:text-[#6EE7A8]" />
                    Download Project PDF
                  </Button>
                </div>
              </div>
            </Surface>
          )}
        </div>
      )}
    </div>
  );
}
