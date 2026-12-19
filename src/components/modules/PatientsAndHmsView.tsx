import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  BedDouble,
  Building2,
  Calendar,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  FileText,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  Stethoscope,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { ApiError, apiRequest } from '../../lib/api.ts';
import type { ModuleKey } from '../../lib/roles.ts';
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
  usePagination,
} from '../ui/Primitives.tsx';

export function PatientsAndHmsView({
  mode,
  onOpenPatientEhr,
}: {
  mode: 'patients' | 'appointments' | 'admissions';
  onOpenPatientEhr: (patientId: number) => void;
  onNavigate?: (mod: ModuleKey) => void;
}) {
  const [patients, setPatients] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [admissionsData, setAdmissionsData] = useState<any>({ wards: [], beds: [], admissions: [] });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [showRegModal, setShowRegModal] = useState(false);
  const [duplicateAlert, setDuplicateAlert] = useState<any>(null);
  const [ptForm, setPtForm] = useState({
    fullName: '',
    dateOfBirth: '',
    gender: 'Female',
    phone: '',
    email: '',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    nextOfKin: '',
    nationalId: '',
    medicalAlerts: '',
  });

  const [showApptModal, setShowApptModal] = useState(false);
  const [apptForm, setApptForm] = useState({
    patientId: '',
    departmentId: '',
    doctorUserId: '',
    appointmentDate: new Date().toISOString().slice(0, 10),
    timeSlot: '10:00',
    appointmentType: 'Outpatient',
    reason: '',
  });

  const [showAdmitModal, setShowAdmitModal] = useState(false);
  const [admitForm, setAdmitForm] = useState({
    patientId: '',
    wardId: '',
    bedId: '',
    reason: '',
  });
  const [dischargeTarget, setDischargeTarget] = useState<any>(null);
  const [dischargeSummary, setDischargeSummary] = useState('');
  const [dischargeViewTarget, setDischargeViewTarget] = useState<any>(null);

  const [showDeptModal, setShowDeptModal] = useState(false);
  const [deptForm, setDeptForm] = useState({ name: '', code: '', headName: '', operatingHours: '08:00 - 17:00' });

  const [editPtTarget, setEditPtTarget] = useState<any>(null);
  const [editPtForm, setEditPtForm] = useState({
    phone: '',
    email: '',
    nationalId: '',
    address: '',
    nextOfKin: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    medicalAlerts: '',
  });

  const [apptFilter, setApptFilter] = useState<string>('all');
  const [apptSearch, setApptSearch] = useState('');
  const [rescheduleTarget, setRescheduleTarget] = useState<any>(null);
  const [rescheduleForm, setRescheduleForm] = useState({ appointmentDate: '', timeSlot: '' });

  const [showWardModal, setShowWardModal] = useState(false);
  const [wardForm, setWardForm] = useState({ name: '', wardType: 'General', capacity: '10', departmentId: '' });

  const [showBedModal, setShowBedModal] = useState(false);
  const [bedForm, setBedForm] = useState({ wardId: '', bedNumber: '' });

  const [transferTarget, setTransferTarget] = useState<any>(null);
  const [transferForm, setTransferForm] = useState({ wardId: '', bedId: '', transferReason: '' });

  const [shiftNoteTarget, setShiftNoteTarget] = useState<any>(null);
  const [shiftNoteSaving, setShiftNoteSaving] = useState(false);
  const [shiftNoteForm, setShiftNoteForm] = useState({
    shiftLabel: 'Ward Round' as 'Morning Shift' | 'Afternoon Shift' | 'Night Shift' | 'Ward Round',
    nursingNotes: '',
    medicationAdministered: '',
    temperatureC: '',
    bpSystolic: '',
    bpDiastolic: '',
    heartRateBpm: '',
    spo2Percent: '',
  });

  const [briefingOpen, setBriefingOpen] = useState(false);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingWardFilter, setBriefingWardFilter] = useState('');
  const [briefingData, setBriefingData] = useState<any>(null);

  const [apptReminderOpen, setApptReminderOpen] = useState(false);
  const [apptReminderLoading, setApptReminderLoading] = useState(false);
  const [apptReminderSending, setApptReminderSending] = useState(false);
  const [apptReminderChannel, setApptReminderChannel] = useState<'sms_queued' | 'email_queued' | 'sms_and_email' | 'in_app'>('sms_queued');
  const [apptCandidates, setApptCandidates] = useState<any[]>([]);
  const [selectedApptReminderIds, setSelectedApptReminderIds] = useState<number[]>([]);
  const [selectedPatientRecordId, setSelectedPatientRecordId] = useState<number | null>(null);
  const [selectedApptId, setSelectedApptId] = useState<number | null>(null);

  const loadAll = async (q = search) => {
    setLoading(true);
    setError(null);
    try {
      const [ptRes, apptRes, deptRes, staffRes, admRes] = await Promise.all([
        apiRequest(`/api/patients${q ? `?q=${encodeURIComponent(q)}` : ''}`),
        apiRequest('/api/appointments'),
        apiRequest('/api/departments'),
        apiRequest('/api/staff'),
        apiRequest('/api/admissions'),
      ]);
      setPatients(ptRes.patients ?? []);
      setAppointments(apptRes.appointments ?? []);
      setDepartments(deptRes.departments ?? []);
      setStaff(staffRes.staff ?? []);
      setAdmissionsData(admRes);
    } catch (err: any) {
      setError(err.message || 'Failed to load hospital operations data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [mode]);

  const submitPatient = async (confirmDuplicate = false) => {
    setError(null);
    try {
      const res = await apiRequest('/api/patients', {
        method: 'POST',
        body: { ...ptForm, confirmNotDuplicate: confirmDuplicate },
      });
      setNotice(`Registered ${res.patient.fullName} (${res.patient.mrn}).`);
      setShowRegModal(false);
      setDuplicateAlert(null);
      setPtForm({
        fullName: '',
        dateOfBirth: '',
        gender: 'Female',
        phone: '',
        email: '',
        address: '',
        emergencyContactName: '',
        emergencyContactPhone: '',
        nextOfKin: '',
        nationalId: '',
        medicalAlerts: '',
      });
      await loadAll();
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 409 && err.duplicate) {
        setDuplicateAlert(err.duplicate);
      } else {
        setError(err.message || 'Unable to register patient.');
      }
    }
  };

  const submitAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/appointments', { method: 'POST', body: apptForm });
      setNotice('Appointment booked successfully.');
      setShowApptModal(false);
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Unable to book appointment.');
    }
  };

  const updateApptStatus = async (id: number, status: string) => {
    setError(null);
    try {
      await apiRequest(`/api/appointments/${id}/status`, { method: 'PATCH', body: { status } });
      setNotice(`Appointment updated to ${status.replace(/_/g, ' ')}.`);
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Unable to update appointment.');
    }
  };

  const checkInAndOpenEhr = async (appt: any) => {
    setError(null);
    try {
      await apiRequest(`/api/appointments/${appt.id}/status`, {
        method: 'PATCH',
        body: { status: 'checked_in' },
      });
      onOpenPatientEhr(appt.patient_id ?? appt.patientId);
    } catch (err: any) {
      setError(err.message || 'Unable to check in patient.');
    }
  };

  const submitReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setError(null);
    try {
      await apiRequest(`/api/appointments/${rescheduleTarget.id}/status`, {
        method: 'PATCH',
        body: {
          status: 'scheduled',
          appointmentDate: rescheduleForm.appointmentDate,
          timeSlot: rescheduleForm.timeSlot,
        },
      });
      setNotice(`Rescheduled ${rescheduleTarget.patient_name} to ${rescheduleForm.appointmentDate} · ${rescheduleForm.timeSlot}.`);
      setRescheduleTarget(null);
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Unable to reschedule appointment.');
    }
  };

  const submitAdmission = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/admissions', { method: 'POST', body: admitForm });
      setNotice('Patient admitted and bed allocated.');
      setShowAdmitModal(false);
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Unable to admit patient.');
    }
  };

  const submitDischarge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dischargeTarget) return;
    try {
      await apiRequest(`/api/admissions/${dischargeTarget.id}/discharge`, {
        method: 'POST',
        body: { dischargeSummary },
      });
      setNotice('Patient discharged and bed released.');
      setDischargeTarget(null);
      setDischargeSummary('');
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Unable to discharge patient.');
    }
  };

  const submitShiftNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shiftNoteTarget) return;
    setShiftNoteSaving(true);
    setError(null);
    try {
      await apiRequest(`/api/admissions/${shiftNoteTarget.id}/shift-note`, {
        method: 'POST',
        body: {
          shiftLabel: shiftNoteForm.shiftLabel,
          nursingNotes: shiftNoteForm.nursingNotes,
          medicationAdministered: shiftNoteForm.medicationAdministered,
          temperatureC: shiftNoteForm.temperatureC,
          bpSystolic: shiftNoteForm.bpSystolic ? Number(shiftNoteForm.bpSystolic) : null,
          bpDiastolic: shiftNoteForm.bpDiastolic ? Number(shiftNoteForm.bpDiastolic) : null,
          heartRateBpm: shiftNoteForm.heartRateBpm ? Number(shiftNoteForm.heartRateBpm) : null,
          spo2Percent: shiftNoteForm.spo2Percent ? Number(shiftNoteForm.spo2Percent) : null,
        },
      });
      setNotice(
        `Saved ${shiftNoteForm.shiftLabel} note & MAR observations to ${shiftNoteTarget.patient_name}'s EHR.`,
      );
      setShiftNoteTarget(null);
      setShiftNoteForm({
        shiftLabel: 'Ward Round',
        nursingNotes: '',
        medicationAdministered: '',
        temperatureC: '',
        bpSystolic: '',
        bpDiastolic: '',
        heartRateBpm: '',
        spo2Percent: '',
      });
    } catch (err: any) {
      setError(err.message || 'Unable to record inpatient shift note.');
    } finally {
      setShiftNoteSaving(false);
    }
  };

  const loadShiftBriefing = async (wardId = briefingWardFilter) => {
    setBriefingOpen(true);
    setBriefingLoading(true);
    setError(null);
    try {
      const qs = wardId ? `?wardId=${encodeURIComponent(wardId)}` : '';
      const res = await apiRequest(`/api/admissions/shift-briefing${qs}`);
      setBriefingData(res);
    } catch (err: any) {
      setError(err.message || 'Unable to load ward shift handover briefing.');
    } finally {
      setBriefingLoading(false);
    }
  };

  const openApptReminders = async () => {
    setApptReminderOpen(true);
    setApptReminderLoading(true);
    setError(null);
    try {
      const res = await apiRequest('/api/notifications/reminders/candidates');
      const list = res.appointmentCandidates ?? [];
      setApptCandidates(list);
      setSelectedApptReminderIds(list.filter((c: any) => !c.alreadyDispatchedToday).map((c: any) => c.id));
    } catch (err: any) {
      setError(err.message || 'Unable to load upcoming appointment reminder candidates.');
    } finally {
      setApptReminderLoading(false);
    }
  };

  const dispatchApptReminders = async (e: React.FormEvent) => {
    e.preventDefault();
    setApptReminderSending(true);
    setError(null);
    try {
      const res = await apiRequest('/api/notifications/reminders/dispatch', {
        method: 'POST',
        body: {
          targetType: 'appointments',
          appointmentIds: selectedApptReminderIds,
          channel: apptReminderChannel,
        },
      });
      setApptReminderOpen(false);
      setNotice(
        `Queued ${res.dispatchedCount} appointment reminder(s) (${apptReminderChannel.replace(/_/g, ' ')}).` +
          (res.skippedNoContactCount > 0 ? ` ${res.skippedNoContactCount} missing contact detail.` : ''),
      );
    } catch (err: any) {
      setError(err.message || 'Unable to dispatch appointment reminders.');
    } finally {
      setApptReminderSending(false);
    }
  };

  const submitDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/departments', { method: 'POST', body: deptForm });
      setNotice(`Department ${deptForm.name} added.`);
      setShowDeptModal(false);
      setDeptForm({ name: '', code: '', headName: '', operatingHours: '08:00 - 17:00' });
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Unable to add department.');
    }
  };

  const openEditPatient = (pt: any) => {
    setEditPtTarget(pt);
    setEditPtForm({
      phone: pt.phone || '',
      email: pt.email || '',
      nationalId: pt.nationalId || '',
      address: pt.address || '',
      nextOfKin: pt.nextOfKin || '',
      emergencyContactName: pt.emergencyContactName || '',
      emergencyContactPhone: pt.emergencyContactPhone || '',
      medicalAlerts: pt.medicalAlerts || '',
    });
  };

  const submitEditPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPtTarget) return;
    setError(null);
    try {
      await apiRequest(`/api/patients/${editPtTarget.id}`, { method: 'PATCH', body: editPtForm });
      setNotice(`Updated demographic details for ${editPtTarget.fullName} (${editPtTarget.mrn}).`);
      setEditPtTarget(null);
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Unable to update patient details.');
    }
  };

  const submitWard = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/wards', {
        method: 'POST',
        body: {
          ...wardForm,
          capacity: Number(wardForm.capacity || 10),
          departmentId: wardForm.departmentId ? Number(wardForm.departmentId) : undefined,
        },
      });
      setNotice(`Created inpatient ward ${wardForm.name}.`);
      setShowWardModal(false);
      setWardForm({ name: '', wardType: 'General', capacity: '10', departmentId: '' });
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Unable to create ward.');
    }
  };

  const submitBed = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/beds', { method: 'POST', body: bedForm });
      setNotice(`Added bed ${bedForm.bedNumber} to ward.`);
      setShowBedModal(false);
      setBedForm({ wardId: '', bedNumber: '' });
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Unable to add bed.');
    }
  };

  const submitTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTarget) return;
    setError(null);
    try {
      await apiRequest(`/api/admissions/${transferTarget.id}/transfer`, {
        method: 'POST',
        body: transferForm,
      });
      setNotice(`Transferred ${transferTarget.patient_name} to new ward/bed.`);
      setTransferTarget(null);
      setTransferForm({ wardId: '', bedId: '', transferReason: '' });
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Unable to transfer inpatient.');
    }
  };

  const doctors = staff.filter((s) => s.role === 'doctor');
  const availableBeds = (admissionsData.beds ?? []).filter(
    (b: any) => b.status === 'available' && (!admitForm.wardId || String(b.wardId) === String(admitForm.wardId)),
  );
  const transferAvailableBeds = (admissionsData.beds ?? []).filter(
    (b: any) => b.status === 'available' && String(b.wardId) === String(transferForm.wardId),
  );
  const filteredAppointments = appointments.filter((a) => {
    const matchesStatus = apptFilter === 'all' || a.status === apptFilter;
    const q = apptSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      String(a.patient_name || '').toLowerCase().includes(q) ||
      String(a.mrn || '').toLowerCase().includes(q) ||
      String(a.reason || '').toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const patientsPagination = usePagination(patients, 10);
  const appointmentsPagination = usePagination(filteredAppointments, 10);
  const admissionsPagination = usePagination(admissionsData.admissions ?? [], 10);

  const activePatientsCount = patients.filter((p) => p.status === 'active').length;
  const alertPatientsCount = patients.filter((p) => Boolean(p.medicalAlerts && String(p.medicalAlerts).trim())).length;
  const scheduledApptCount = appointments.filter((a) => a.status === 'scheduled').length;
  const activeVisitApptCount = appointments.filter(
    (a) => a.status === 'checked_in' || a.status === 'in_consultation',
  ).length;
  const completedApptCount = appointments.filter((a) => a.status === 'completed').length;

  const allBeds = admissionsData.beds ?? [];
  const occupiedBedsCount = allBeds.filter((b: any) => b.status !== 'available').length;
  const totalAvailableBedsCount = allBeds.filter((b: any) => b.status === 'available').length;
  const activeAdmissionsCount = (admissionsData.admissions ?? []).filter(
    (adm: any) => adm.status === 'admitted',
  ).length;

  const selectedPatientRecord =
    patients.find((p) => p.id === selectedPatientRecordId) ?? patientsPagination.paginated[0] ?? null;
  const selectedApptRecord =
    filteredAppointments.find((a) => a.id === selectedApptId) ?? appointmentsPagination.paginated[0] ?? null;

  return (
    <div className="space-y-5">
      {notice && <Banner type="success" message={notice} onDismiss={() => setNotice(null)} />}
      {error && <Banner type="error" message={error} onDismiss={() => setError(null)} />}

      {/* PATIENTS VIEW */}
      {mode === 'patients' && (
        <>
          <PageHeader
            icon={Users}
            title="Patient Management & Registry"
            subtitle="Search medical record numbers, register patients with duplicate screening, and manage clinical departments"
            actions={
              <Button size="sm" onClick={() => setShowRegModal(true)}>
                <UserPlus className="h-4 w-4" />
                Register Patient
              </Button>
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricTile
              variant="forest"
              icon={Users}
              label="Registered Patients"
              value={patients.length}
              meta="Current facility registry"
            />
            <MetricTile
              variant="leaf"
              icon={CheckCircle2}
              label="Active Patient Files"
              value={activePatientsCount}
              meta="Verified active status"
            />
            <MetricTile
              variant={alertPatientsCount > 0 ? 'warning' : 'surface'}
              icon={AlertTriangle}
              label="Clinical Alerts Flagged"
              value={alertPatientsCount}
              meta="Allergies or chronic flags"
            />
            <MetricTile
              variant="sage"
              icon={Building2}
              label="Clinical Departments"
              value={departments.length}
              meta="Active facility units"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <Surface className="p-5 space-y-4 xl:col-span-8">
              <SectionHeader
                tone="forest"
                icon={Users}
                title="Patient Registry & Duplicate Screening"
                subtitle="Search by full name, NVA medical record number, or phone number"
                action={
                  <Button size="xs" variant="secondary" onClick={() => setShowRegModal(true)}>
                    <Plus className="h-3.5 w-3.5" />
                    New Patient
                  </Button>
                }
              />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  loadAll(search);
                }}
                className="flex flex-wrap gap-2"
              >
                <div className="relative flex-1 w-full sm:w-auto min-w-0 sm:min-w-[220px]">
                  <Search className="h-4 w-4 text-[#55665E] dark:text-[#B4C8BE] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search patient name, MRN, or phone..."
                    className={`${inputClass} pl-9`}
                  />
                </div>
                <Button type="submit" variant="outline">
                  Search Registry
                </Button>
              </form>

              {loading ? (
                <div className="h-40 bg-[#F3F7F4] dark:bg-[#0B1511] rounded-xl animate-pulse" />
              ) : patients.length > 0 ? (
                <DataTableShell
                  footer={
                    <TablePagination
                      page={patientsPagination.page}
                      totalPages={patientsPagination.totalPages}
                      totalItems={patientsPagination.totalItems}
                      pageSize={patientsPagination.pageSize}
                      onPageChange={patientsPagination.setPage}
                    />
                  }
                >
                  <table className="nva-table w-full text-left border-collapse">
                    <thead>
                      <tr>
                        <th>MRN</th>
                        <th>Patient Name</th>
                        <th>DOB · Gender</th>
                        <th>Contact</th>
                        <th>Status</th>
                        <th className="text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {patientsPagination.paginated.map((pt) => {
                        const isSelected = selectedPatientRecord?.id === pt.id;
                        return (
                          <tr
                            key={pt.id}
                            onClick={() => setSelectedPatientRecordId(pt.id)}
                            className={`cursor-pointer ${isSelected ? 'bg-[#EEF5F0] dark:bg-[#0E2019]' : ''}`}
                          >
                            <td className="font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5] whitespace-nowrap">
                              {pt.mrn}
                            </td>
                            <td>
                              <div className="font-semibold text-[#24332C] dark:text-[#F2FBF6]">{pt.fullName}</div>
                              {pt.medicalAlerts && (
                                <div className="text-[11px] text-[#DC2626] dark:text-[#FCA5A5] font-medium truncate max-w-[180px]">
                                  {pt.medicalAlerts}
                                </div>
                              )}
                            </td>
                            <td className="font-mono tabular-nums text-[#55665E] dark:text-[#B4C8BE] whitespace-nowrap">
                              {pt.dateOfBirth} · {pt.gender}
                            </td>
                            <td className="font-mono text-[#55665E] dark:text-[#B4C8BE]">{pt.phone}</td>
                            <td>
                              <StatusText status={pt.status} />
                            </td>
                            <td className="text-right whitespace-nowrap">
                              <div
                                className="inline-flex items-center gap-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Button size="xs" variant="ghost" onClick={() => openEditPatient(pt)}>
                                  <Edit3 className="h-3.5 w-3.5" />
                                  Edit
                                </Button>
                                <Button size="xs" variant="outline" onClick={() => onOpenPatientEhr(pt.id)}>
                                  Open EHR
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </DataTableShell>
              ) : (
                <EmptyState
                  title="No patients found"
                  description="Register a new patient or adjust your search query."
                  action={<Button onClick={() => setShowRegModal(true)}>Register First Patient</Button>}
                />
              )}
            </Surface>

            {/* Right-Side Patient Details Inspection Card */}
            <Surface className="p-5 space-y-4 xl:col-span-4 xl:sticky xl:top-20">
              <SectionHeader
                tone="forest"
                icon={Users}
                title="Patient Details"
                action={
                  selectedPatientRecord ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      className="text-white/90 hover:text-white hover:bg-white/15"
                      onClick={() => onOpenPatientEhr(selectedPatientRecord.id)}
                    >
                      Open EHR →
                    </Button>
                  ) : undefined
                }
              />
              {selectedPatientRecord ? (
                <div className="space-y-4 text-xs">
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC]/80 dark:border-[#26463A]/80">
                    <div className="h-11 w-11 rounded-xl bg-[#123F30] text-white font-display font-bold flex items-center justify-center shrink-0">
                      {String(selectedPatientRecord.fullName || 'PT')
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((s: string) => s[0])
                        .join('')
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5] truncate">
                        {selectedPatientRecord.fullName}
                      </div>
                      <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                        {selectedPatientRecord.mrn} · {selectedPatientRecord.gender}
                      </div>
                    </div>
                  </div>

                  <DetailKeyValue
                    items={[
                      { label: 'Date of Birth', value: selectedPatientRecord.dateOfBirth || '—', mono: true },
                      { label: 'Phone', value: selectedPatientRecord.phone || '—', mono: true },
                      { label: 'Email', value: selectedPatientRecord.email || 'Not recorded' },
                      { label: 'Address', value: selectedPatientRecord.address || 'Not recorded' },
                      { label: 'Next of Kin', value: selectedPatientRecord.nextOfKin || 'Not recorded' },
                      { label: 'Medical Alerts', value: selectedPatientRecord.medicalAlerts || 'None recorded' },
                    ]}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <Button size="sm" variant="outline" onClick={() => openEditPatient(selectedPatientRecord)}>
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Record
                    </Button>
                    <Button size="sm" onClick={() => onOpenPatientEhr(selectedPatientRecord.id)}>
                      <Stethoscope className="h-3.5 w-3.5" />
                      Open EHR
                    </Button>
                  </div>
                </div>
              ) : (
                <EmptyState
                  title="Select a patient row"
                  description="Click any patient record in the registry table to inspect demographics and launch EHR."
                />
              )}
            </Surface>
          </div>

          <QuickActionsPanel
            layout="strip"
            actions={[
              {
                label: 'Register Patient',
                icon: UserPlus,
                tone: 'forest',
                onClick: () => setShowRegModal(true),
              },
              {
                label: 'Open Selected EHR',
                icon: Stethoscope,
                tone: 'leaf',
                onClick: () => {
                  if (selectedPatientRecord) onOpenPatientEhr(selectedPatientRecord.id);
                },
              },
              {
                label: 'Add Department',
                icon: Building2,
                tone: 'sage',
                onClick: () => setShowDeptModal(true),
              },
              {
                label: 'Refresh Registry',
                icon: RefreshCw,
                tone: 'surface',
                onClick: () => loadAll(search),
              },
            ]}
          />

          {/* Departments Configuration Summary */}
          <Surface className="p-5">
            <SectionHeader
              tone="forest"
              icon={Building2}
              title="Clinical Departments & Operating Hours"
              subtitle="Configured facility departments available for scheduling and staff assignment"
              action={
                <Button variant="secondary" size="xs" onClick={() => setShowDeptModal(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Department
                </Button>
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {departments.map((d) => (
                <div key={d.id} className="p-3.5 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60 text-xs">
                  <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                    {d.name} <span className="font-mono text-[#55665E] dark:text-[#B4C8BE]">({d.code})</span>
                  </div>
                  <div className="text-[#55665E] dark:text-[#B4C8BE] mt-1">
                    Lead: {d.headName || 'Unassigned'} · {d.operatingHours}
                  </div>
                </div>
              ))}
            </div>
          </Surface>
        </>
      )}

      {/* APPOINTMENTS VIEW */}
      {mode === 'appointments' && (
        <>
          <PageHeader
            icon={Calendar}
            title="Outpatient Appointments & Triage Queue"
            subtitle="Book consultations, check in arriving patients, dispatch reminders, and transition visits to clinicians"
            actions={
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={openApptReminders}>
                  <Send className="h-3.5 w-3.5" />
                  Patient Reminders
                </Button>
                <Button size="sm" onClick={() => setShowApptModal(true)}>
                  <CalendarPlus className="h-4 w-4" />
                  Book Appointment
                </Button>
              </div>
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricTile
              variant="forest"
              icon={Calendar}
              label="Total Appointments"
              value={appointments.length}
              meta="Facility booking log"
            />
            <MetricTile
              variant="sage"
              icon={Clock}
              label="Scheduled Visits"
              value={scheduledApptCount}
              meta="Awaiting front-desk arrival"
            />
            <MetricTile
              variant="leaf"
              icon={Activity}
              label="Checked-In / In Consult"
              value={activeVisitApptCount}
              meta="Active outpatient flow"
            />
            <MetricTile
              variant="surface"
              icon={CheckCircle2}
              label="Completed Visits"
              value={completedApptCount}
              meta="Finished consultations"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <Surface className="p-5 space-y-4 xl:col-span-8">
              <SectionHeader
                tone="forest"
                icon={Calendar}
                title="Appointment Schedule & Queue"
                subtitle="Filter by visit stage and click a row to inspect or progress consultation status"
                action={
                  <Button size="xs" variant="secondary" onClick={() => setShowApptModal(true)}>
                    <Plus className="h-3.5 w-3.5" />
                    Book Appointment
                  </Button>
                }
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <SegmentedTabs
                  activeId={apptFilter}
                  onChange={setApptFilter}
                  tabs={[
                    { id: 'all', label: 'All', count: appointments.length },
                    { id: 'scheduled', label: 'Scheduled', count: scheduledApptCount },
                    { id: 'checked_in', label: 'Checked In' },
                    { id: 'in_consultation', label: 'In Consult' },
                    { id: 'completed', label: 'Completed', count: completedApptCount },
                    { id: 'cancelled', label: 'Cancelled' },
                  ]}
                />
              </div>

              <SearchFilterBar
                value={apptSearch}
                onChange={setApptSearch}
                placeholder="Filter by patient name, MRN, or consultation reason..."
              />

              {filteredAppointments.length > 0 ? (
                <DataTableShell
                  footer={
                    <TablePagination
                      page={appointmentsPagination.page}
                      totalPages={appointmentsPagination.totalPages}
                      totalItems={appointmentsPagination.totalItems}
                      pageSize={appointmentsPagination.pageSize}
                      onPageChange={appointmentsPagination.setPage}
                    />
                  }
                >
                  <table className="nva-table w-full text-left border-collapse">
                    <thead>
                      <tr>
                        <th>Date · Slot</th>
                        <th>Patient</th>
                        <th>Department · Clinician</th>
                        <th>Reason</th>
                        <th>Status</th>
                        <th className="text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appointmentsPagination.paginated.map((a) => {
                        const isSelected = selectedApptRecord?.id === a.id;
                        return (
                          <tr
                            key={a.id}
                            onClick={() => setSelectedApptId(a.id)}
                            className={`cursor-pointer ${isSelected ? 'bg-[#EEF5F0] dark:bg-[#0E2019]' : ''}`}
                          >
                            <td className="font-mono tabular-nums text-[#24332C] dark:text-[#F2FBF6] whitespace-nowrap">
                              {a.appointment_date} · {a.time_slot}
                            </td>
                            <td>
                              <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{a.patient_name}</div>
                              <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{a.mrn}</div>
                            </td>
                            <td className="text-[#55665E] dark:text-[#B4C8BE]">
                              {a.department_name || 'General'} · {a.doctor_name || 'Assigned Doctor'}
                            </td>
                            <td className="text-[#24332C] dark:text-[#F2FBF6] max-w-[180px] truncate">{a.reason}</td>
                            <td>
                              <StatusText status={a.status} />
                            </td>
                            <td className="text-right whitespace-nowrap">
                              <div
                                className="inline-flex items-center gap-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {a.status === 'scheduled' && (
                                  <Button size="xs" variant="secondary" onClick={() => checkInAndOpenEhr(a)}>
                                    Check In & EHR
                                  </Button>
                                )}
                                {a.status === 'checked_in' && (
                                  <Button size="xs" onClick={() => updateApptStatus(a.id, 'in_consultation')}>
                                    Start Consult
                                  </Button>
                                )}
                                {a.status === 'in_consultation' && (
                                  <Button size="xs" variant="outline" onClick={() => updateApptStatus(a.id, 'completed')}>
                                    Complete
                                  </Button>
                                )}
                                <Button size="xs" variant="ghost" onClick={() => onOpenPatientEhr(a.patient_id ?? a.patientId)}>
                                  EHR
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </DataTableShell>
              ) : (
                <EmptyState
                  title="No matching appointments"
                  description="Schedule an outpatient visit or adjust your status/search filter."
                  action={<Button onClick={() => setShowApptModal(true)}>Book Appointment</Button>}
                />
              )}
            </Surface>

            {/* Right-Side Appointment Details Card */}
            <Surface className="p-5 space-y-4 xl:col-span-4 xl:sticky xl:top-20">
              <SectionHeader
                tone="forest"
                icon={CalendarClock}
                title="Appointment Details"
                action={
                  selectedApptRecord ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      className="text-white/90 hover:text-white hover:bg-white/15"
                      onClick={() => onOpenPatientEhr(selectedApptRecord.patient_id ?? selectedApptRecord.patientId)}
                    >
                      Patient EHR →
                    </Button>
                  ) : undefined
                }
              />
              {selectedApptRecord ? (
                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC]/80 dark:border-[#26463A]/80">
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5] truncate">
                        {selectedApptRecord.patient_name}
                      </div>
                      <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{selectedApptRecord.mrn}</div>
                    </div>
                    <StatusText status={selectedApptRecord.status} />
                  </div>

                  <DetailKeyValue
                    items={[
                      {
                        label: 'Date & Slot',
                        value: `${selectedApptRecord.appointment_date} · ${selectedApptRecord.time_slot}`,
                        mono: true,
                      },
                      { label: 'Department', value: selectedApptRecord.department_name || 'General' },
                      { label: 'Clinician', value: selectedApptRecord.doctor_name || 'Assigned Doctor' },
                      { label: 'Visit Type', value: selectedApptRecord.appointment_type || 'Outpatient' },
                      { label: 'Reason', value: selectedApptRecord.reason || '—' },
                    ]}
                  />

                  <div className="flex flex-wrap gap-2 pt-1">
                    {selectedApptRecord.status === 'scheduled' && (
                      <>
                        <Button size="sm" variant="secondary" onClick={() => checkInAndOpenEhr(selectedApptRecord)}>
                          Check In & EHR
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => updateApptStatus(selectedApptRecord.id, 'checked_in')}>
                          Check In
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setRescheduleTarget(selectedApptRecord);
                            setRescheduleForm({
                              appointmentDate: selectedApptRecord.appointment_date || new Date().toISOString().slice(0, 10),
                              timeSlot: selectedApptRecord.time_slot || '10:00',
                            });
                          }}
                        >
                          <CalendarClock className="h-3.5 w-3.5" />
                          Reschedule
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => updateApptStatus(selectedApptRecord.id, 'cancelled')}>
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </Button>
                      </>
                    )}
                    {selectedApptRecord.status === 'checked_in' && (
                      <>
                        <Button size="sm" onClick={() => updateApptStatus(selectedApptRecord.id, 'in_consultation')}>
                          Start Consult
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => updateApptStatus(selectedApptRecord.id, 'no_show')}>
                          Mark No-Show
                        </Button>
                      </>
                    )}
                    {selectedApptRecord.status === 'in_consultation' && (
                      <Button size="sm" variant="secondary" onClick={() => updateApptStatus(selectedApptRecord.id, 'completed')}>
                        Complete Visit
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onOpenPatientEhr(selectedApptRecord.patient_id ?? selectedApptRecord.patientId)}
                    >
                      Open EHR Chart
                    </Button>
                  </div>
                </div>
              ) : (
                <EmptyState
                  title="Select an appointment"
                  description="Click any booking in the schedule table to inspect details and manage check-in or rescheduling."
                />
              )}
            </Surface>
          </div>

          <QuickActionsPanel
            layout="strip"
            actions={[
              {
                label: 'Book Appointment',
                icon: CalendarPlus,
                tone: 'forest',
                onClick: () => setShowApptModal(true),
              },
              {
                label: 'Patient Reminders',
                icon: Send,
                tone: 'leaf',
                onClick: openApptReminders,
              },
              {
                label: 'Open Selected EHR',
                icon: Stethoscope,
                tone: 'sage',
                onClick: () => {
                  if (selectedApptRecord) {
                    onOpenPatientEhr(selectedApptRecord.patient_id ?? selectedApptRecord.patientId);
                  }
                },
              },
              {
                label: 'Refresh Schedule',
                icon: RefreshCw,
                tone: 'surface',
                onClick: () => loadAll(search),
              },
            ]}
          />
        </>
      )}

      {/* ADMISSIONS & BEDS VIEW */}
      {mode === 'admissions' && (
        <>
          <PageHeader
            icon={BedDouble}
            title="Admissions, Wards & Bed Board"
            subtitle="Live inpatient bed allocation, ward occupancy rates, nursing shift notes, transfers, and discharge summaries"
            actions={
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => loadShiftBriefing(briefingWardFilter)}>
                  <ClipboardList className="h-3.5 w-3.5" />
                  Ward Shift Briefing
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowWardModal(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Ward
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowBedModal(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Bed
                </Button>
                <Button size="sm" onClick={() => setShowAdmitModal(true)}>
                  <Plus className="h-4 w-4" />
                  Admit Patient
                </Button>
              </div>
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricTile
              variant="forest"
              icon={BedDouble}
              label="Active Inpatients"
              value={activeAdmissionsCount}
              meta="Currently admitted"
            />
            <MetricTile
              variant="leaf"
              icon={CheckCircle2}
              label="Available Beds"
              value={totalAvailableBedsCount}
              meta={`Ready for immediate admission`}
            />
            <MetricTile
              variant="sage"
              icon={Building2}
              label="Total Facility Beds"
              value={allBeds.length}
              meta={`${occupiedBedsCount} occupied across ${(admissionsData.wards ?? []).length} wards`}
            />
            <MetricTile
              variant="surface"
              icon={ClipboardList}
              label="Total Admission Records"
              value={(admissionsData.admissions ?? []).length}
              meta="Active & discharged stays"
            />
          </div>

          <Surface className="p-5">
            <SectionHeader
              tone="forest"
              icon={BedDouble}
              title="Wards & Bed Availability Board"
              subtitle="Live inpatient bed occupancy across facility wards"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(admissionsData.wards ?? []).map((ward: any) => {
                const wardBeds = allBeds.filter((b: any) => b.wardId === ward.id);
                const wardOccupied = wardBeds.filter((b: any) => b.status !== 'available').length;
                return (
                  <div key={ward.id} className="p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/55 dark:bg-[#0E1E18]/55 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-display text-sm font-semibold text-[#123F30] dark:text-[#ECFDF5]">{ward.name}</span>
                        <span className="text-xs text-[#55665E] dark:text-[#B4C8BE] ml-2">· {ward.wardType}</span>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                        {wardOccupied} / {wardBeds.length} occupied
                      </span>
                    </div>
                    <ProgressBar
                      value={wardOccupied}
                      max={Math.max(1, wardBeds.length)}
                      tone={wardBeds.length > 0 && wardOccupied / wardBeds.length >= 0.85 ? 'warning' : 'emerald'}
                    />
                    <div className="flex flex-wrap gap-2">
                      {wardBeds.map((bed: any) => (
                        <div
                          key={bed.id}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-mono ${
                            bed.status === 'available'
                              ? 'bg-white dark:bg-[#0C1713] border-[#398653] dark:border-[#6EE7A8] text-[#123F30] dark:text-[#ECFDF5]'
                              : 'bg-[#DCE9E1] dark:bg-[#143326] border-[#398653]/30 text-[#123F30] dark:text-[#ECFDF5] font-semibold'
                          }`}
                        >
                          {bed.bedNumber} · {bed.status}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </Surface>

          <Surface className="p-5 space-y-4">
            <SectionHeader
              tone="forest"
              icon={ClipboardList}
              title="Inpatient Admissions & Discharge Summaries"
              subtitle="Active admissions, bedside shift notes, transfers, and completed inpatient stays"
            />
            {(admissionsData.admissions ?? []).length > 0 ? (
              <DataTableShell
                footer={
                  <TablePagination
                    page={admissionsPagination.page}
                    totalPages={admissionsPagination.totalPages}
                    totalItems={admissionsPagination.totalItems}
                    pageSize={admissionsPagination.pageSize}
                    onPageChange={admissionsPagination.setPage}
                  />
                }
              >
                <table className="nva-table w-full text-left border-collapse">
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Ward · Bed</th>
                      <th>Reason / Summary</th>
                      <th>Status</th>
                      <th className="text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {admissionsPagination.paginated.map((adm: any) => (
                      <tr key={adm.id}>
                        <td>
                          <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{adm.patient_name}</div>
                          <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{adm.mrn}</div>
                        </td>
                        <td className="font-mono text-[#24332C] dark:text-[#F2FBF6] whitespace-nowrap">
                          {adm.ward_name} · {adm.bed_number}
                        </td>
                        <td className="text-[#55665E] dark:text-[#B4C8BE]">
                          {adm.reason}
                          {adm.discharge_summary && (
                            <div className="text-[#123F30] dark:text-[#ECFDF5] mt-0.5">Discharge: {adm.discharge_summary}</div>
                          )}
                        </td>
                        <td>
                          <StatusText status={adm.status} />
                        </td>
                        <td className="text-right whitespace-nowrap">
                          {adm.status === 'admitted' && (
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                size="xs"
                                variant="outline"
                                onClick={() => setShiftNoteTarget(adm)}
                              >
                                Shift Note
                              </Button>
                              <Button
                                size="xs"
                                variant="secondary"
                                onClick={() => {
                                  setTransferTarget(adm);
                                  setTransferForm({ wardId: '', bedId: '', transferReason: '' });
                                }}
                              >
                                <ArrowLeftRight className="h-3.5 w-3.5" />
                                Transfer
                              </Button>
                              <Button size="xs" variant="outline" onClick={() => setDischargeTarget(adm)}>
                                Discharge
                              </Button>
                            </div>
                          )}
                          {adm.status === 'discharged' && (
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => setDischargeViewTarget(adm)}
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Discharge Summary
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </DataTableShell>
            ) : (
              <EmptyState
                title="No inpatient admissions recorded"
                description="Admit a patient to a ward bed to begin inpatient clinical tracking."
                action={<Button onClick={() => setShowAdmitModal(true)}>Admit Patient</Button>}
              />
            )}
          </Surface>

          <QuickActionsPanel
            layout="strip"
            actions={[
              {
                label: 'Admit Patient',
                icon: Plus,
                tone: 'forest',
                onClick: () => setShowAdmitModal(true),
              },
              {
                label: 'Ward Shift Briefing',
                icon: ClipboardList,
                tone: 'leaf',
                onClick: () => loadShiftBriefing(briefingWardFilter),
              },
              {
                label: 'Add Ward',
                icon: Building2,
                tone: 'sage',
                onClick: () => setShowWardModal(true),
              },
              {
                label: 'Add Bed',
                icon: BedDouble,
                tone: 'surface',
                onClick: () => setShowBedModal(true),
              },
            ]}
          />
        </>
      )}

      {/* Register Patient Modal */}
      <Modal
        open={showRegModal}
        title="Register New Patient"
        subtitle="Automatic duplicate screening checks existing phone and name + DOB records in this facility"
        onClose={() => {
          setShowRegModal(false);
          setDuplicateAlert(null);
        }}
      >
        {duplicateAlert && (
          <div className="mb-4 space-y-2">
            <Banner
              type="warning"
              message={`Potential duplicate found: ${duplicateAlert.fullName} (${duplicateAlert.mrn}, Phone: ${duplicateAlert.phone}).`}
            />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => onOpenPatientEhr(duplicateAlert.id)}>
                Open Existing EHR
              </Button>
              <Button size="sm" variant="secondary" onClick={() => submitPatient(true)}>
                Confirm Distinct Person & Register
              </Button>
            </div>
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPatient(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full Name" required>
              <input
                required
                className={inputClass}
                value={ptForm.fullName}
                onChange={(e) => setPtForm({ ...ptForm, fullName: e.target.value })}
              />
            </Field>
            <Field label="Date of Birth" required>
              <input
                required
                type="date"
                className={inputClass}
                value={ptForm.dateOfBirth}
                onChange={(e) => setPtForm({ ...ptForm, dateOfBirth: e.target.value })}
              />
            </Field>
            <Field label="Gender" required>
              <select
                className={inputClass}
                value={ptForm.gender}
                onChange={(e) => setPtForm({ ...ptForm, gender: e.target.value })}
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </Field>
            <Field label="Phone Number" required>
              <input
                required
                className={inputClass}
                value={ptForm.phone}
                onChange={(e) => setPtForm({ ...ptForm, phone: e.target.value })}
                placeholder="+256 7..."
              />
            </Field>
            <Field label="Email (for Patient Portal)">
              <input
                type="email"
                className={inputClass}
                value={ptForm.email}
                onChange={(e) => setPtForm({ ...ptForm, email: e.target.value })}
              />
            </Field>
            <Field label="National ID / Passport">
              <input
                className={inputClass}
                value={ptForm.nationalId}
                onChange={(e) => setPtForm({ ...ptForm, nationalId: e.target.value })}
              />
            </Field>
            <Field label="Next of Kin">
              <input
                className={inputClass}
                value={ptForm.nextOfKin}
                onChange={(e) => setPtForm({ ...ptForm, nextOfKin: e.target.value })}
              />
            </Field>
            <Field label="Emergency Contact Phone">
              <input
                className={inputClass}
                value={ptForm.emergencyContactPhone}
                onChange={(e) => setPtForm({ ...ptForm, emergencyContactPhone: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Residential Address">
            <input
              className={inputClass}
              value={ptForm.address}
              onChange={(e) => setPtForm({ ...ptForm, address: e.target.value })}
            />
          </Field>
          <Field label="Medical Alerts (Allergies / Chronic Conditions)">
            <input
              className={inputClass}
              value={ptForm.medicalAlerts}
              onChange={(e) => setPtForm({ ...ptForm, medicalAlerts: e.target.value })}
              placeholder="e.g. Penicillin allergy, Diabetes Mellitus"
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowRegModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Register Patient</Button>
          </div>
        </form>
      </Modal>

      {/* Book Appointment Modal */}
      <Modal open={showApptModal} title="Book Outpatient Appointment" onClose={() => setShowApptModal(false)}>
        <form onSubmit={submitAppointment} className="space-y-4">
          <Field label="Patient" required>
            <select
              required
              className={inputClass}
              value={apptForm.patientId}
              onChange={(e) => setApptForm({ ...apptForm, patientId: e.target.value })}
            >
              <option value="">Select patient...</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.mrn})
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Department">
              <select
                className={inputClass}
                value={apptForm.departmentId}
                onChange={(e) => setApptForm({ ...apptForm, departmentId: e.target.value })}
              >
                <option value="">General OPD</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Doctor">
              <select
                className={inputClass}
                value={apptForm.doctorUserId}
                onChange={(e) => setApptForm({ ...apptForm, doctorUserId: e.target.value })}
              >
                <option value="">Any Available Doctor</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Date" required>
              <input
                type="date"
                required
                className={inputClass}
                value={apptForm.appointmentDate}
                onChange={(e) => setApptForm({ ...apptForm, appointmentDate: e.target.value })}
              />
            </Field>
            <Field label="Time Slot" required>
              <input
                type="time"
                required
                className={inputClass}
                value={apptForm.timeSlot}
                onChange={(e) => setApptForm({ ...apptForm, timeSlot: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Reason for Visit" required>
            <input
              required
              className={inputClass}
              value={apptForm.reason}
              onChange={(e) => setApptForm({ ...apptForm, reason: e.target.value })}
              placeholder="Chief complaint or follow-up purpose"
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowApptModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Confirm Booking</Button>
          </div>
        </form>
      </Modal>

      {/* Admit Patient Modal */}
      <Modal open={showAdmitModal} title="Admit Patient & Allocate Bed" onClose={() => setShowAdmitModal(false)}>
        <form onSubmit={submitAdmission} className="space-y-4">
          <Field label="Patient" required>
            <select
              required
              className={inputClass}
              value={admitForm.patientId}
              onChange={(e) => setAdmitForm({ ...admitForm, patientId: e.target.value })}
            >
              <option value="">Select patient...</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.mrn})
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Ward" required>
              <select
                required
                className={inputClass}
                value={admitForm.wardId}
                onChange={(e) => setAdmitForm({ ...admitForm, wardId: e.target.value, bedId: '' })}
              >
                <option value="">Select ward...</option>
                {(admissionsData.wards ?? []).map((w: any) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Available Bed" required>
              <select
                required
                className={inputClass}
                value={admitForm.bedId}
                onChange={(e) => setAdmitForm({ ...admitForm, bedId: e.target.value })}
              >
                <option value="">Select available bed...</option>
                {availableBeds.map((b: any) => (
                  <option key={b.id} value={b.id}>
                    {b.bedNumber}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Admission Indication" required>
            <textarea
              required
              rows={3}
              className={inputClass}
              value={admitForm.reason}
              onChange={(e) => setAdmitForm({ ...admitForm, reason: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowAdmitModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Confirm Admission</Button>
          </div>
        </form>
      </Modal>

      {/* Discharge Modal */}
      <Modal
        open={!!dischargeTarget}
        title={`Discharge Patient · ${dischargeTarget?.patient_name ?? ''}`}
        onClose={() => setDischargeTarget(null)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={submitDischarge} className="space-y-4">
          <Field label="Discharge Summary & Follow-up Instructions" required>
            <textarea
              required
              rows={4}
              className={inputClass}
              value={dischargeSummary}
              onChange={(e) => setDischargeSummary(e.target.value)}
              placeholder="Clinical condition at discharge, discharge medications, and follow-up date..."
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDischargeTarget(null)}>
              Cancel
            </Button>
            <Button type="submit">Complete Discharge</Button>
          </div>
        </form>
      </Modal>

      {/* Add Department Modal */}
      <Modal open={showDeptModal} title="Configure Clinical Department" onClose={() => setShowDeptModal(false)} maxWidth="max-w-md">
        <form onSubmit={submitDepartment} className="space-y-4">
          <Field label="Department Name" required>
            <input required className={inputClass} value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} />
          </Field>
          <Field label="Department Code" required>
            <input required className={inputClass} value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value.toUpperCase() })} placeholder="e.g. ENT" />
          </Field>
          <Field label="Department Head">
            <input className={inputClass} value={deptForm.headName} onChange={(e) => setDeptForm({ ...deptForm, headName: e.target.value })} />
          </Field>
          <Field label="Operating Hours">
            <input className={inputClass} value={deptForm.operatingHours} onChange={(e) => setDeptForm({ ...deptForm, operatingHours: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowDeptModal(false)}>Cancel</Button>
            <Button type="submit">Save Department</Button>
          </div>
        </form>
      </Modal>

      {/* Quick-Edit Patient Demographics & Alerts Modal */}
      <Modal
        open={!!editPtTarget}
        title={`Edit Patient Record · ${editPtTarget?.fullName ?? ''}`}
        subtitle={editPtTarget ? `MRN: ${editPtTarget.mrn}` : undefined}
        onClose={() => setEditPtTarget(null)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={submitEditPatient} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Phone Number" required>
              <input required className={inputClass} value={editPtForm.phone} onChange={(e) => setEditPtForm({ ...editPtForm, phone: e.target.value })} />
            </Field>
            <Field label="Portal Email (Google Sign-In)">
              <input type="email" className={inputClass} value={editPtForm.email} onChange={(e) => setEditPtForm({ ...editPtForm, email: e.target.value })} placeholder="patient@example.com" />
            </Field>
            <Field label="National ID / Passport">
              <input className={inputClass} value={editPtForm.nationalId} onChange={(e) => setEditPtForm({ ...editPtForm, nationalId: e.target.value })} />
            </Field>
            <Field label="Next of Kin">
              <input className={inputClass} value={editPtForm.nextOfKin} onChange={(e) => setEditPtForm({ ...editPtForm, nextOfKin: e.target.value })} />
            </Field>
            <Field label="Emergency Contact Name">
              <input className={inputClass} value={editPtForm.emergencyContactName} onChange={(e) => setEditPtForm({ ...editPtForm, emergencyContactName: e.target.value })} />
            </Field>
            <Field label="Emergency Contact Phone">
              <input className={inputClass} value={editPtForm.emergencyContactPhone} onChange={(e) => setEditPtForm({ ...editPtForm, emergencyContactPhone: e.target.value })} />
            </Field>
          </div>
          <Field label="Residential Address">
            <input className={inputClass} value={editPtForm.address} onChange={(e) => setEditPtForm({ ...editPtForm, address: e.target.value })} />
          </Field>
          <Field label="Medical Alerts (Allergies / Chronic Conditions)">
            <input className={inputClass} value={editPtForm.medicalAlerts} onChange={(e) => setEditPtForm({ ...editPtForm, medicalAlerts: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditPtTarget(null)}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Appointment Modal */}
      <Modal
        open={!!rescheduleTarget}
        title={`Reschedule Appointment · ${rescheduleTarget?.patient_name ?? ''}`}
        subtitle={rescheduleTarget ? `${rescheduleTarget.mrn} · ${rescheduleTarget.reason}` : undefined}
        onClose={() => setRescheduleTarget(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={submitReschedule} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="New Date" required>
              <input
                type="date"
                required
                className={inputClass}
                value={rescheduleForm.appointmentDate}
                onChange={(e) => setRescheduleForm({ ...rescheduleForm, appointmentDate: e.target.value })}
              />
            </Field>
            <Field label="New Time Slot" required>
              <input
                type="time"
                required
                className={inputClass}
                value={rescheduleForm.timeSlot}
                onChange={(e) => setRescheduleForm({ ...rescheduleForm, timeSlot: e.target.value })}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
            <Button type="submit">Confirm Reschedule</Button>
          </div>
        </form>
      </Modal>

      {/* Add Ward Modal */}
      <Modal open={showWardModal} title="Add Inpatient Ward" onClose={() => setShowWardModal(false)} maxWidth="max-w-md">
        <form onSubmit={submitWard} className="space-y-4">
          <Field label="Ward Name" required>
            <input required className={inputClass} value={wardForm.name} onChange={(e) => setWardForm({ ...wardForm, name: e.target.value })} placeholder="e.g. Surgical Ward B" />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Ward Type" required>
              <select className={inputClass} value={wardForm.wardType} onChange={(e) => setWardForm({ ...wardForm, wardType: e.target.value })}>
                <option value="General">General</option>
                <option value="ICU / HDU">ICU / HDU</option>
                <option value="Maternity">Maternity</option>
                <option value="Pediatrics">Pediatrics</option>
                <option value="Surgical">Surgical</option>
                <option value="Private Suite">Private Suite</option>
              </select>
            </Field>
            <Field label="Bed Capacity" required>
              <input type="number" min={1} required className={inputClass} value={wardForm.capacity} onChange={(e) => setWardForm({ ...wardForm, capacity: e.target.value })} />
            </Field>
          </div>
          <Field label="Department (Optional)">
            <select className={inputClass} value={wardForm.departmentId} onChange={(e) => setWardForm({ ...wardForm, departmentId: e.target.value })}>
              <option value="">General Facility Ward</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowWardModal(false)}>Cancel</Button>
            <Button type="submit">Create Ward</Button>
          </div>
        </form>
      </Modal>

      {/* Add Bed Modal */}
      <Modal open={showBedModal} title="Add Bed to Ward" onClose={() => setShowBedModal(false)} maxWidth="max-w-md">
        <form onSubmit={submitBed} className="space-y-4">
          <Field label="Target Ward" required>
            <select required className={inputClass} value={bedForm.wardId} onChange={(e) => setBedForm({ ...bedForm, wardId: e.target.value })}>
              <option value="">Select ward...</option>
              {(admissionsData.wards ?? []).map((w: any) => (
                <option key={w.id} value={w.id}>{w.name} ({w.wardType})</option>
              ))}
            </select>
          </Field>
          <Field label="Bed Code / Number" required>
            <input required className={inputClass} value={bedForm.bedNumber} onChange={(e) => setBedForm({ ...bedForm, bedNumber: e.target.value.toUpperCase() })} placeholder="e.g. SURG-B04" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowBedModal(false)}>Cancel</Button>
            <Button type="submit">Add Bed</Button>
          </div>
        </form>
      </Modal>

      {/* Transfer Ward/Bed Modal */}
      <Modal
        open={!!transferTarget}
        title={`Transfer Inpatient · ${transferTarget?.patient_name ?? ''}`}
        subtitle={transferTarget ? `Current: ${transferTarget.ward_name} · Bed ${transferTarget.bed_number}` : undefined}
        onClose={() => setTransferTarget(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={submitTransfer} className="space-y-4">
          <Field label="Destination Ward" required>
            <select
              required
              className={inputClass}
              value={transferForm.wardId}
              onChange={(e) => setTransferForm({ ...transferForm, wardId: e.target.value, bedId: '' })}
            >
              <option value="">Select destination ward...</option>
              {(admissionsData.wards ?? []).map((w: any) => (
                <option key={w.id} value={w.id}>{w.name} ({w.wardType})</option>
              ))}
            </select>
          </Field>
          <Field label="Available Destination Bed" required>
            <select
              required
              className={inputClass}
              value={transferForm.bedId}
              onChange={(e) => setTransferForm({ ...transferForm, bedId: e.target.value })}
            >
              <option value="">Select available bed...</option>
              {transferAvailableBeds.map((b: any) => (
                <option key={b.id} value={b.id}>{b.bedNumber}</option>
              ))}
            </select>
          </Field>
          <Field label="Transfer Reason / Handover Note">
            <input
              className={inputClass}
              value={transferForm.transferReason}
              onChange={(e) => setTransferForm({ ...transferForm, transferReason: e.target.value })}
              placeholder="e.g. Step-down from ICU to Medical Ward"
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setTransferTarget(null)}>Cancel</Button>
            <Button type="submit">Confirm Transfer</Button>
          </div>
        </form>
      </Modal>

      {/* Printable Inpatient Discharge Summary Modal */}
      <Modal
        open={!!dischargeViewTarget}
        title="Inpatient Discharge Summary"
        subtitle={
          dischargeViewTarget
            ? `${dischargeViewTarget.patient_name} (${dischargeViewTarget.mrn}) · ${dischargeViewTarget.ward_name}`
            : undefined
        }
        onClose={() => setDischargeViewTarget(null)}
        maxWidth="max-w-lg"
      >
        {dischargeViewTarget && (
          <div className="space-y-4 text-xs text-[#24332C] dark:text-[#F2FBF6]">
            <div className="p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/70 dark:bg-[#0E1E18]/70 space-y-3">
              <div className="flex items-center justify-between gap-3 border-b border-[#C7D0CC] dark:border-[#26463A] pb-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src={NVA_LOGO_URL}
                    alt="NVA Digital Health Solutions"
                    className="h-9 w-auto object-contain rounded bg-white"
                  />
                  <div>
                    <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">
                      NVA Digital Health Solutions
                    </div>
                    <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                      Official Inpatient Discharge Summary
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono text-[11px]">
                  <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{dischargeViewTarget.mrn}</div>
                  <div className="text-[#55665E] dark:text-[#B4C8BE]">Admission #{dischargeViewTarget.id}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Patient Full Name</div>
                  <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5] mt-0.5">{dischargeViewTarget.patient_name}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Ward & Bed Allocated</div>
                  <div className="font-mono font-medium mt-0.5">
                    {dischargeViewTarget.ward_name} · Bed {dischargeViewTarget.bed_number}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Admitted On</div>
                  <div className="font-mono tabular-nums mt-0.5">
                    {dischargeViewTarget.admission_date
                      ? new Date(dischargeViewTarget.admission_date).toLocaleString()
                      : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Discharged On</div>
                  <div className="font-mono tabular-nums mt-0.5">
                    {dischargeViewTarget.discharge_date
                      ? new Date(dischargeViewTarget.discharge_date).toLocaleString()
                      : '—'}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#C7D0CC]/80 dark:border-[#26463A]/80 space-y-2">
                <div>
                  <div className="text-[11px] font-semibold text-[#123F30] dark:text-[#ECFDF5]">Admission Indication</div>
                  <p className="mt-0.5 text-[#24332C] dark:text-[#F2FBF6] leading-relaxed">{dischargeViewTarget.reason || '—'}</p>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-[#123F30] dark:text-[#ECFDF5]">Discharge Notes & Follow-Up Plan</div>
                  <p className="mt-0.5 text-[#24332C] dark:text-[#F2FBF6] leading-relaxed whitespace-pre-wrap">
                    {dischargeViewTarget.discharge_summary || 'Standard inpatient recovery completed.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 no-print">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const ptId = dischargeViewTarget.patient_id ?? dischargeViewTarget.patientId;
                  setDischargeViewTarget(null);
                  if (ptId) onOpenPatientEhr(ptId);
                }}
              >
                Open Full EHR
              </Button>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" onClick={() => setDischargeViewTarget(null)}>
                  Close
                </Button>
                <Button type="button" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" />
                  Print Discharge Summary
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Inpatient Nursing MAR & Shift Handover Note Modal */}
      <Modal
        open={!!shiftNoteTarget}
        title={`Inpatient Shift Note & MAR · ${shiftNoteTarget?.patient_name ?? ''}`}
        subtitle={
          shiftNoteTarget
            ? `${shiftNoteTarget.mrn} · ${shiftNoteTarget.ward_name} · Bed ${shiftNoteTarget.bed_number}`
            : undefined
        }
        onClose={() => setShiftNoteTarget(null)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={submitShiftNote} className="space-y-4">
          <Field label="Shift / Round Type" required>
            <select
              className={inputClass}
              value={shiftNoteForm.shiftLabel}
              onChange={(e) =>
                setShiftNoteForm({
                  ...shiftNoteForm,
                  shiftLabel: e.target.value as 'Morning Shift' | 'Afternoon Shift' | 'Night Shift' | 'Ward Round',
                })
              }
            >
              <option value="Ward Round">Ward Round</option>
              <option value="Morning Shift">Morning Shift</option>
              <option value="Afternoon Shift">Afternoon Shift</option>
              <option value="Night Shift">Night Shift</option>
            </select>
          </Field>

          <Field label="Medications Administered (MAR)">
            <input
              className={inputClass}
              value={shiftNoteForm.medicationAdministered}
              onChange={(e) => setShiftNoteForm({ ...shiftNoteForm, medicationAdministered: e.target.value })}
              placeholder="e.g. Ceftriaxone 1g IV given at 08:00, Paracetamol 1g PO"
            />
          </Field>

          <Field label="Clinical Shift Observations & Handover Notes" required>
            <textarea
              required
              rows={3}
              className={inputClass}
              value={shiftNoteForm.nursingNotes}
              onChange={(e) => setShiftNoteForm({ ...shiftNoteForm, nursingNotes: e.target.value })}
              placeholder="Document fluid balance, pain score, wound check, or shift handover priorities..."
            />
          </Field>

          <div className="p-3 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A] space-y-2">
            <div className="text-[11px] font-semibold text-[#123F30] dark:text-[#ECFDF5]">Optional Bedside Vitals Check</div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <Field label="Temp (°C)">
                <input
                  className={inputClass}
                  value={shiftNoteForm.temperatureC}
                  onChange={(e) => setShiftNoteForm({ ...shiftNoteForm, temperatureC: e.target.value })}
                  placeholder="37.0"
                />
              </Field>
              <Field label="BP Sys">
                <input
                  type="number"
                  className={inputClass}
                  value={shiftNoteForm.bpSystolic}
                  onChange={(e) => setShiftNoteForm({ ...shiftNoteForm, bpSystolic: e.target.value })}
                  placeholder="120"
                />
              </Field>
              <Field label="BP Dia">
                <input
                  type="number"
                  className={inputClass}
                  value={shiftNoteForm.bpDiastolic}
                  onChange={(e) => setShiftNoteForm({ ...shiftNoteForm, bpDiastolic: e.target.value })}
                  placeholder="80"
                />
              </Field>
              <Field label="Pulse">
                <input
                  type="number"
                  className={inputClass}
                  value={shiftNoteForm.heartRateBpm}
                  onChange={(e) => setShiftNoteForm({ ...shiftNoteForm, heartRateBpm: e.target.value })}
                  placeholder="76"
                />
              </Field>
              <Field label="SpO2 (%)">
                <input
                  type="number"
                  min={30}
                  max={100}
                  className={inputClass}
                  value={shiftNoteForm.spo2Percent}
                  onChange={(e) => setShiftNoteForm({ ...shiftNoteForm, spo2Percent: e.target.value })}
                  placeholder="98"
                />
              </Field>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShiftNoteTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={shiftNoteSaving}>
              {shiftNoteSaving ? 'Saving...' : 'Save to Inpatient EHR'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Appointment Patient Reminders Modal */}
      <Modal
        open={apptReminderOpen}
        title="Send Appointment Reminders"
        subtitle="Queue SMS, Email, or Patient Portal notifications for scheduled visits over the next 48 hours"
        onClose={() => setApptReminderOpen(false)}
        maxWidth="max-w-2xl"
      >
        {apptReminderLoading ? (
          <div className="h-36 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] animate-pulse" />
        ) : (
          <form onSubmit={dispatchApptReminders} className="space-y-4 text-xs">
            <Field label="Delivery Channel" required>
              <select
                className={inputClass}
                value={apptReminderChannel}
                onChange={(e) => setApptReminderChannel(e.target.value as any)}
              >
                <option value="sms_queued">SMS Queue (Patient Phone)</option>
                <option value="email_queued">Email Queue (Patient Email)</option>
                <option value="sms_and_email">SMS + Email (Both Contacts)</option>
                <option value="in_app">In-App Patient Portal Notice</option>
              </select>
            </Field>

            <div className="border border-[#C7D0CC] dark:border-[#26463A] rounded-lg overflow-hidden">
              <div className="px-3 py-2 bg-[#DCE9E1]/60 dark:bg-[#143326]/60 border-b border-[#C7D0CC] dark:border-[#26463A] font-semibold text-[#123F30] dark:text-[#ECFDF5] flex items-center justify-between">
                <span>Scheduled Visits ({apptCandidates.length})</span>
                <span className="font-mono text-[11px]">{selectedApptReminderIds.length} selected</span>
              </div>
              {apptCandidates.length > 0 ? (
                <div className="max-h-56 overflow-y-auto divide-y divide-[#C7D0CC]/50 dark:divide-[#26463A]/50">
                  {apptCandidates.map((c) => (
                    <label key={c.id} className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-[#F3F7F4] dark:hover:bg-[#142B22] cursor-pointer">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={selectedApptReminderIds.includes(c.id)}
                          onChange={(e) =>
                            setSelectedApptReminderIds((prev) =>
                              e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id),
                            )
                          }
                        />
                        <div>
                          <div className="font-medium text-[#24332C] dark:text-[#F2FBF6]">
                            {c.patientName} <span className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">({c.mrn})</span>
                          </div>
                          <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                            {c.appointmentDate} · {c.timeSlot} · {c.departmentName}
                          </div>
                        </div>
                      </div>
                      <div className="text-right font-mono text-[11px]">
                        <div>{c.phone || 'No phone'}</div>
                        <div className="text-[#55665E] dark:text-[#B4C8BE]">
                          {c.alreadyDispatchedToday ? 'Queued today' : c.email || 'No email'}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              ) : (
                <div className="p-3 text-[#55665E] dark:text-[#B4C8BE]">No upcoming appointments found in the next 48 hours.</div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setApptReminderOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={apptReminderSending || selectedApptReminderIds.length === 0}>
                <Send className="h-3.5 w-3.5" />
                {apptReminderSending ? 'Queueing...' : 'Queue Reminders'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Ward Shift Handover Briefing Modal */}
      <Modal
        open={briefingOpen}
        title="Ward Shift Handover & Bed Board Briefing"
        subtitle="Live ward occupancy, flagged abnormal vitals, pending MAR/prescriptions, and recent nursing shift notes"
        onClose={() => setBriefingOpen(false)}
        maxWidth="max-w-4xl"
      >
        {briefingLoading || !briefingData ? (
          <div className="h-48 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] animate-pulse" />
        ) : (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#C7D0CC] dark:border-[#26463A]">
              <div className="flex items-center gap-3">
                <img
                  src={NVA_LOGO_URL}
                  alt="NVA Digital Health Solutions"
                  className="h-10 w-auto object-contain rounded border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] px-1.5 py-0.5"
                />
                <div>
                  <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">
                    {briefingData.facilityName} · Inpatient Handover Sheet
                  </div>
                  <div className="text-[11px] font-mono text-[#55665E] dark:text-[#B4C8BE]">
                    Generated {new Date(briefingData.generatedAt).toLocaleString()}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <select
                  className={`${inputClass} py-1.5 text-xs`}
                  value={briefingWardFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBriefingWardFilter(val);
                    loadShiftBriefing(val);
                  }}
                >
                  <option value="">All Wards</option>
                  {(briefingData.wards ?? []).map((w: any) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.wardType})
                    </option>
                  ))}
                </select>
                <Button size="sm" variant="outline" onClick={() => window.print()}>
                  <Printer className="h-3.5 w-3.5" />
                  Print Sheet
                </Button>
              </div>
            </div>

            {/* Occupancy Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511]">
                <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Active Inpatients</div>
                <div className="font-display text-lg font-bold text-[#123F30] dark:text-[#ECFDF5] tabular-nums">
                  {briefingData.occupancy?.activeInpatients ?? 0}
                </div>
              </div>
              <div className="p-3 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511]">
                <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Occupied / Total Beds</div>
                <div className="font-display text-lg font-bold text-[#123F30] dark:text-[#ECFDF5] tabular-nums">
                  {briefingData.occupancy?.occupiedBeds ?? 0} / {briefingData.occupancy?.totalBeds ?? 0}
                </div>
              </div>
              <div className="p-3 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511]">
                <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Available Beds</div>
                <div className="font-display text-lg font-bold text-[#398653] dark:text-[#6EE7A8] tabular-nums">
                  {briefingData.occupancy?.availableBeds ?? 0}
                </div>
              </div>
              <div className="p-3 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511]">
                <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Abnormal Vitals Watch</div>
                <div
                  className={`font-display text-lg font-bold tabular-nums ${
                    (briefingData.occupancy?.flaggedVitalsCount ?? 0) > 0 ? 'text-[#9F1239] dark:text-[#FDA4AF]' : 'text-[#123F30] dark:text-[#ECFDF5]'
                  }`}
                >
                  {briefingData.occupancy?.flaggedVitalsCount ?? 0}
                </div>
              </div>
            </div>

            {/* Ward Summary */}
            {(briefingData.wardSummary ?? []).length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {briefingData.wardSummary.map((ws: any) => (
                  <div key={ws.wardId} className="p-2.5 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{ws.wardName}</div>
                      <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{ws.wardType}</div>
                    </div>
                    <div className="font-mono text-[11px] tabular-nums text-[#24332C] dark:text-[#F2FBF6]">
                      {ws.occupiedBeds}/{ws.totalBeds} occupied
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Inpatient Handover Cards */}
            {(briefingData.inpatients ?? []).length > 0 ? (
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {briefingData.inpatients.map((pt: any) => (
                  <div
                    key={pt.admissionId}
                    className={`p-3.5 rounded-xl border ${
                      pt.abnormalVitalFlags.length > 0
                        ? 'border-[#E11D48]/50 bg-[#FFF1F2]/40 dark:bg-[#381012]/40'
                        : 'border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-[#123F30] dark:text-[#ECFDF5]">
                          {pt.wardName} · Bed {pt.bedNumber} — {pt.patientName}{' '}
                          <span className="font-mono text-xs font-normal text-[#55665E] dark:text-[#B4C8BE]">({pt.mrn})</span>
                        </div>
                        <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE] mt-0.5">
                          LOS: {pt.lengthOfStayDays}d · Admitted by {pt.admittingDoctor} · Reason: {pt.reason}
                        </div>
                        {pt.medicalAlerts && (
                          <div className="text-[11px] font-semibold text-[#9F1239] dark:text-[#FDA4AF] mt-0.5">
                            Medical Alerts: {pt.medicalAlerts}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 print:hidden">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const matched = (admissionsData.admissions ?? []).find(
                              (a: any) => Number(a.id) === Number(pt.admissionId),
                            );
                            setBriefingOpen(false);
                            setShiftNoteTarget(
                              matched || {
                                id: pt.admissionId,
                                patient_name: pt.patientName,
                                ward_name: pt.wardName,
                                bed_number: pt.bedNumber,
                              },
                            );
                          }}
                        >
                          Shift Note
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setBriefingOpen(false);
                            onOpenPatientEhr(pt.patientId);
                          }}
                        >
                          Open EHR
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3 pt-2.5 border-t border-[#C7D0CC]/60 dark:border-[#26463A]/60 text-[11px]">
                      <div>
                        <div className="font-semibold text-[#55665E] dark:text-[#B4C8BE] uppercase">Latest Vitals</div>
                        {pt.latestVitals ? (
                          <div className="mt-1 font-mono text-[#24332C] dark:text-[#F2FBF6]">
                            T: {pt.latestVitals.temperatureC ?? '--'}°C · BP: {pt.latestVitals.bpSystolic ?? '--'}/
                            {pt.latestVitals.bpDiastolic ?? '--'} · HR: {pt.latestVitals.heartRateBpm ?? '--'} · SpO2:{' '}
                            {pt.latestVitals.spo2Percent ?? '--'}%
                          </div>
                        ) : (
                          <div className="mt-1 text-[#55665E] dark:text-[#B4C8BE]">No vitals charted yet</div>
                        )}
                        {pt.abnormalVitalFlags.length > 0 && (
                          <div className="mt-1 font-semibold text-[#9F1239] dark:text-[#FDA4AF]">
                            Flagged: {pt.abnormalVitalFlags.join(' · ')}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="font-semibold text-[#55665E] dark:text-[#B4C8BE] uppercase">
                          Pending Rx / MAR ({pt.pendingPrescriptionsCount})
                        </div>
                        {pt.pendingPrescriptions.length > 0 ? (
                          <ul className="mt-1 space-y-0.5 text-[#24332C] dark:text-[#F2FBF6]">
                            {pt.pendingPrescriptions.slice(0, 3).map((rx: any) => (
                              <li key={rx.id}>
                                {rx.medicineName} {rx.strength} · {rx.dosage} ({rx.remainingQty} left)
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="mt-1 text-[#55665E] dark:text-[#B4C8BE]">No pending pharmacy items</div>
                        )}
                      </div>

                      <div>
                        <div className="font-semibold text-[#55665E] dark:text-[#B4C8BE] uppercase">Latest Handover Note</div>
                        {pt.latestHandoverNote ? (
                          <div className="mt-1 text-[#24332C] dark:text-[#F2FBF6]">
                            <span className="font-medium">{pt.latestHandoverNote.title}:</span>{' '}
                            {pt.latestHandoverNote.assessment}
                            <div className="text-[#55665E] dark:text-[#B4C8BE] font-mono mt-0.5">
                              By {pt.latestHandoverNote.authorName}
                            </div>
                          </div>
                        ) : (
                          <div className="mt-1 text-[#55665E] dark:text-[#B4C8BE]">No shift handover note recorded yet</div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No active inpatients in selected ward"
                description="Admitted patients and their shift handover notes will appear here."
              />
            )}

            <div className="flex justify-end pt-2 print:hidden">
              <Button variant="outline" onClick={() => setBriefingOpen(false)}>
                Close Briefing
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
