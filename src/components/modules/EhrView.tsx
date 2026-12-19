import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ClipboardList,
  FileEdit,
  FlaskConical,
  HeartPulse,
  Lock,
  Pill,
  Plus,
  Printer,
  Scan,
  Stethoscope,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiRequest } from '../../lib/api.ts';
import { checkMedicineAllergyConflict, evaluateVitalsFlags } from '../../lib/clinicalSafety.ts';
import { clearFormDraft, loadFormDraft, saveFormDraft } from '../../lib/localStore.ts';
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
  QuickActionsPanel,
  SectionHeader,
  SegmentedTabs,
  StatusText,
  Surface,
  inputClass,
} from '../ui/Primitives.tsx';

interface RxDraftRow {
  medicineId: string;
  dosage: string;
  frequency: string;
  durationDays: string;
  quantityPrescribed: string;
  instructions: string;
}

const emptyRxRow = (): RxDraftRow => ({
  medicineId: '',
  dosage: '1 tablet',
  frequency: 'Twice daily (BD)',
  durationDays: '5',
  quantityPrescribed: '10',
  instructions: '',
});

const createEmptyEncounterForm = () => ({
  chiefComplaint: '',
  examinationFindings: '',
  assessment: '',
  treatmentPlan: '',
  followUpDate: '',
  status: 'signed',
  temperatureC: '',
  bpSystolic: '',
  bpDiastolic: '',
  heartRateBpm: '',
  respiratoryRate: '',
  spo2Percent: '',
  weightKg: '',
  icdCode: '',
  diagnosisDesc: '',
  allergen: '',
  allergyReaction: '',
  allergySeverity: 'Moderate',
  prescriptionRows: [emptyRxRow()] as RxDraftRow[],
  selectedLabTestIds: [] as number[],
});

function getInitials(name: string): string {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function EhrView({
  selectedPatientId,
  onSelectPatientId,
}: {
  selectedPatientId: number | null;
  onSelectPatientId: (id: number) => void;
}) {
  const [patients, setPatients] = useState<any[]>([]);
  const [medicines, setMedicines] = useState<any[]>([]);
  const [labTests, setLabTests] = useState<any[]>([]);
  const [ehr, setEhr] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [ehrTab, setEhrTab] = useState<'summary' | 'encounters' | 'vitals' | 'diagnoses' | 'medications' | 'labs'>('summary');
  const [encounterFilter, setEncounterFilter] = useState<'all' | 'draft' | 'signed'>('all');
  const [encounterSearch, setEncounterSearch] = useState('');

  const [showEncounterModal, setShowEncounterModal] = useState(false);
  const [editingDraft, setEditingDraft] = useState<any>(null);
  const [draftForm, setDraftForm] = useState({
    chiefComplaint: '',
    examinationFindings: '',
    assessment: '',
    treatmentPlan: '',
    followUpDate: '',
    status: 'signed',
  });

  const [showVitalsModal, setShowVitalsModal] = useState(false);
  const [vitalsForm, setVitalsForm] = useState({
    temperatureC: '',
    bpSystolic: '',
    bpDiastolic: '',
    heartRateBpm: '',
    respiratoryRate: '',
    spo2Percent: '',
    weightKg: '',
  });

  const [showAllergyModal, setShowAllergyModal] = useState(false);
  const [allergyForm, setAllergyForm] = useState({
    allergen: '',
    reaction: '',
    severity: 'Moderate',
  });

  const [amendTarget, setAmendTarget] = useState<any>(null);
  const [amendForm, setAmendForm] = useState({ reason: '', amendmentNote: '' });

  const [vitalsMetric, setVitalsMetric] = useState<'bp' | 'temp' | 'hr_spo2'>('bp');
  const [showRxPrintModal, setShowRxPrintModal] = useState(false);

  const [encForm, setEncForm] = useState(createEmptyEncounterForm);

  useEffect(() => {
    Promise.all([
      apiRequest('/api/patients'),
      apiRequest('/api/pharmacy/overview'),
      apiRequest('/api/lab/overview'),
    ])
      .then(([ptRes, phRes, lbRes]) => {
        const list = ptRes.patients ?? [];
        setPatients(list);
        setMedicines(phRes.inventory ?? []);
        setLabTests(lbRes.tests ?? []);
        if (!selectedPatientId && list.length > 0) {
          onSelectPatientId(list[0].id);
        }
      })
      .catch((err) => setError(err.message || 'Unable to load EHR prerequisites.'));
  }, []);

  const loadEhr = async (pid: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest(`/api/ehr/patient/${pid}`);
      setEhr(res);
      const savedDraft = loadFormDraft<any>(`ehr_enc_${pid}`);
      if (savedDraft) {
        const base = createEmptyEncounterForm();
        const migratedRows: RxDraftRow[] = Array.isArray(savedDraft.prescriptionRows)
          ? savedDraft.prescriptionRows
          : savedDraft.rxMedicineId
            ? [
                {
                  medicineId: String(savedDraft.rxMedicineId),
                  dosage: String(savedDraft.rxDosage || '1 tablet'),
                  frequency: String(savedDraft.rxFrequency || 'Twice daily (BD)'),
                  durationDays: String(savedDraft.rxDurationDays || '5'),
                  quantityPrescribed: String(savedDraft.rxQuantity || '10'),
                  instructions: String(savedDraft.rxInstructions || ''),
                },
              ]
            : [emptyRxRow()];
        setEncForm({ ...base, ...savedDraft, prescriptionRows: migratedRows });
      }
    } catch (err: any) {
      setError(err.message || 'Unable to load patient EHR.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedPatientId) {
      loadEhr(selectedPatientId);
    } else {
      setLoading(false);
    }
  }, [selectedPatientId]);

  useEffect(() => {
    if (selectedPatientId && showEncounterModal) {
      saveFormDraft(`ehr_enc_${selectedPatientId}`, encForm);
    }
  }, [encForm, selectedPatientId, showEncounterModal]);

  const submitEncounter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) return;
    setError(null);
    try {
      const prescriptionItems = encForm.prescriptionRows
        .filter((row) => row.medicineId && Number(row.quantityPrescribed) > 0)
        .map((row) => ({
          medicineId: Number(row.medicineId),
          dosage: row.dosage,
          frequency: row.frequency,
          durationDays: Number(row.durationDays || 5),
          quantityPrescribed: Number(row.quantityPrescribed),
          instructions: row.instructions,
        }));

      await apiRequest('/api/ehr/encounters', {
        method: 'POST',
        body: {
          patientId: selectedPatientId,
          chiefComplaint: encForm.chiefComplaint,
          examinationFindings: encForm.examinationFindings,
          assessment: encForm.assessment,
          treatmentPlan: encForm.treatmentPlan,
          followUpDate: encForm.followUpDate,
          status: encForm.status,
          vitals: {
            temperatureC: encForm.temperatureC,
            bpSystolic: encForm.bpSystolic,
            bpDiastolic: encForm.bpDiastolic,
            heartRateBpm: encForm.heartRateBpm,
            respiratoryRate: encForm.respiratoryRate,
            spo2Percent: encForm.spo2Percent,
            weightKg: encForm.weightKg,
          },
          diagnosis: encForm.diagnosisDesc
            ? { icdCode: encForm.icdCode, description: encForm.diagnosisDesc }
            : undefined,
          allergy: encForm.allergen
            ? {
                allergen: encForm.allergen,
                reaction: encForm.allergyReaction,
                severity: encForm.allergySeverity,
              }
            : undefined,
          prescriptionItems,
          labTestIds: encForm.selectedLabTestIds,
        },
      });
      clearFormDraft(`ehr_enc_${selectedPatientId}`);
      setNotice(`Clinical encounter saved (${encForm.status}). Orders forwarded to Lab and Pharmacy.`);
      setShowEncounterModal(false);
      setEncForm(createEmptyEncounterForm());
      await loadEhr(selectedPatientId);
    } catch (err: any) {
      setError(err.message || 'Unable to save clinical encounter.');
    }
  };

  const openDraftEditor = (enc: any) => {
    setEditingDraft(enc);
    setDraftForm({
      chiefComplaint: enc.chief_complaint ?? enc.chiefComplaint ?? '',
      examinationFindings: enc.examination_findings ?? enc.examinationFindings ?? '',
      assessment: enc.assessment ?? '',
      treatmentPlan: enc.treatment_plan ?? enc.treatmentPlan ?? '',
      followUpDate: enc.follow_up_date ?? enc.followUpDate ?? '',
      status: 'signed',
    });
  };

  const submitDraftUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDraft || !selectedPatientId) return;
    setError(null);
    try {
      await apiRequest(`/api/ehr/encounters/${editingDraft.id}`, {
        method: 'PATCH',
        body: draftForm,
      });
      setNotice(
        draftForm.status === 'draft'
          ? 'Clinical draft updated in PostgreSQL.'
          : `Clinical encounter signed and locked (${draftForm.status}).`,
      );
      setEditingDraft(null);
      await loadEhr(selectedPatientId);
    } catch (err: any) {
      setError(err.message || 'Unable to update clinical draft.');
    }
  };

  const submitAmendment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amendTarget || !selectedPatientId) return;
    try {
      await apiRequest(`/api/ehr/encounters/${amendTarget.id}/amendments`, {
        method: 'POST',
        body: amendForm,
      });
      setNotice('Traceable clinical amendment recorded.');
      setAmendTarget(null);
      setAmendForm({ reason: '', amendmentNote: '' });
      await loadEhr(selectedPatientId);
    } catch (err: any) {
      setError(err.message || 'Unable to save amendment.');
    }
  };

  const submitTriageVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) return;
    setError(null);
    try {
      await apiRequest('/api/ehr/vitals', {
        method: 'POST',
        body: {
          patientId: selectedPatientId,
          ...vitalsForm,
        },
      });
      setNotice(`Triage vital signs recorded for ${ehr?.patient?.fullName ?? 'patient'}.`);
      setShowVitalsModal(false);
      setVitalsForm({
        temperatureC: '',
        bpSystolic: '',
        bpDiastolic: '',
        heartRateBpm: '',
        respiratoryRate: '',
        spo2Percent: '',
        weightKg: '',
      });
      await loadEhr(selectedPatientId);
    } catch (err: any) {
      setError(err.message || 'Unable to save triage vital signs.');
    }
  };

  const submitAllergy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) return;
    setError(null);
    try {
      await apiRequest('/api/ehr/allergies', {
        method: 'POST',
        body: {
          patientId: selectedPatientId,
          ...allergyForm,
        },
      });
      setNotice(`Allergy alert flagged for ${ehr?.patient?.fullName ?? 'patient'}.`);
      setShowAllergyModal(false);
      setAllergyForm({ allergen: '', reaction: '', severity: 'Moderate' });
      await loadEhr(selectedPatientId);
    } catch (err: any) {
      setError(err.message || 'Unable to record allergy alert.');
    }
  };

  const toggleLabSelection = (testId: number) => {
    setEncForm((prev) => ({
      ...prev,
      selectedLabTestIds: prev.selectedLabTestIds.includes(testId)
        ? prev.selectedLabTestIds.filter((id) => id !== testId)
        : [...prev.selectedLabTestIds, testId],
    }));
  };

  const updateRxRow = (idx: number, patch: Partial<RxDraftRow>) => {
    setEncForm((prev) => ({
      ...prev,
      prescriptionRows: prev.prescriptionRows.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
    }));
  };

  const addRxRow = () => {
    setEncForm((prev) => ({
      ...prev,
      prescriptionRows: [...prev.prescriptionRows, emptyRxRow()],
    }));
  };

  const removeRxRow = (idx: number) => {
    setEncForm((prev) => ({
      ...prev,
      prescriptionRows:
        prev.prescriptionRows.length > 1
          ? prev.prescriptionRows.filter((_, i) => i !== idx)
          : [emptyRxRow()],
    }));
  };

  const pt = ehr?.patient;
  const encQ = encounterSearch.trim().toLowerCase();
  const filteredEncounters = (ehr?.encounters ?? []).filter((enc: any) => {
    if (encounterFilter === 'draft' && enc.status !== 'draft') return false;
    if (encounterFilter === 'signed' && enc.status === 'draft') return false;
    if (!encQ) return true;
    return (
      String(enc.chief_complaint ?? enc.chiefComplaint ?? '').toLowerCase().includes(encQ) ||
      String(enc.assessment ?? '').toLowerCase().includes(encQ) ||
      String(enc.treatment_plan ?? enc.treatmentPlan ?? '').toLowerCase().includes(encQ) ||
      String(enc.doctor_name ?? '').toLowerCase().includes(encQ)
    );
  });

  const latestVitals = (ehr?.vitals ?? [])[0];
  const latestEncounter = (ehr?.encounters ?? [])[0];
  const pendingLabCount = (ehr?.labOrders ?? []).filter(
    (l: any) => l.status !== 'verified' && l.status !== 'reported',
  ).length;
  const pendingImagingCount = (ehr?.imagingRequests ?? []).filter(
    (i: any) => i.status !== 'reported' && i.status !== 'verified',
  ).length;

  const renderVitalsCard = () => (
    <Surface className="p-5">
      <SectionHeader
        tone="forest"
        icon={HeartPulse}
        title="Vital Signs & Physiological Trends"
        subtitle="Captured during nursing triage & consultations"
        action={
          (ehr?.vitals ?? []).length > 0 ? (
            <div className="inline-flex items-center gap-1 p-0.5 bg-white/15 rounded-lg border border-white/20 no-print">
              {([
                { k: 'bp', l: 'BP' },
                { k: 'temp', l: 'Temp' },
                { k: 'hr_spo2', l: 'Pulse / SpO2' },
              ] as const).map((tab) => (
                <button
                  key={tab.k}
                  type="button"
                  onClick={() => setVitalsMetric(tab.k)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    vitalsMetric === tab.k ? 'bg-white dark:bg-[#0C1713] text-[#123F30] dark:text-[#ECFDF5] shadow-xs' : 'text-white/90 hover:bg-white/10'
                  }`}
                >
                  {tab.l}
                </button>
              ))}
            </div>
          ) : undefined
        }
      />

      {(ehr?.vitals ?? []).length >= 2 && (() => {
        const chartRows = [...(ehr?.vitals ?? [])]
          .slice(0, 10)
          .reverse()
          .map((v: any, idx: number) => {
            const dt = v.recordedAt ?? v.recorded_at ?? v.created_at ?? v.createdAt;
            const label = dt
              ? new Date(dt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
              : `#${idx + 1}`;
            return {
              label,
              temp: Number(v.temperatureC ?? v.temperature_c) || null,
              sys: Number(v.bpSystolic ?? v.bp_systolic) || null,
              dia: Number(v.bpDiastolic ?? v.bp_diastolic) || null,
              hr: Number(v.heartRateBpm ?? v.heart_rate_bpm) || null,
              spo2: Number(v.spo2Percent ?? v.spo2_percent) || null,
            };
          });

        return (
          <div className="h-44 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--nva-silver)" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--nva-muted)' }} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--nva-muted)' }} width={34} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ borderRadius: '10px', backgroundColor: 'var(--nva-surface)', borderColor: 'var(--nva-silver)', color: 'var(--nva-charcoal)', fontSize: '12px' }} />
                {vitalsMetric === 'bp' && (
                  <>
                    <Line type="monotone" dataKey="sys" name="BP Sys" stroke="#123F30" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                    <Line type="monotone" dataKey="dia" name="BP Dia" stroke="#398653" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                  </>
                )}
                {vitalsMetric === 'temp' && (
                  <Line type="monotone" dataKey="temp" name="Temp (°C)" stroke="#D97706" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                )}
                {vitalsMetric === 'hr_spo2' && (
                  <>
                    <Line type="monotone" dataKey="hr" name="Pulse (bpm)" stroke="#123F30" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                    <Line type="monotone" dataKey="spo2" name="SpO2 (%)" stroke="#398653" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                  </>
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        );
      })()}

      <div className="mt-4">
        {(ehr?.vitals ?? []).length > 0 ? (
          <DataTableShell>
            <table className="nva-table w-full text-left border-collapse text-xs">
              <thead>
                <tr>
                  <th>Temp</th>
                  <th>BP</th>
                  <th>HR</th>
                  <th>SpO2</th>
                  <th>Weight</th>
                  <th>Triage Status</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {ehr.vitals.map((v: any) => {
                  const flags = evaluateVitalsFlags(v);
                  return (
                    <tr key={v.id}>
                      <td className="py-2 px-3">{(v.temperatureC ?? v.temperature_c) ? `${v.temperatureC ?? v.temperature_c} °C` : '—'}</td>
                      <td className="py-2 px-3">{(v.bpSystolic ?? v.bp_systolic) ? `${v.bpSystolic ?? v.bp_systolic}/${v.bpDiastolic ?? v.bp_diastolic}` : '—'}</td>
                      <td className="py-2 px-3">{(v.heartRateBpm ?? v.heart_rate_bpm) ? `${v.heartRateBpm ?? v.heart_rate_bpm} bpm` : '—'}</td>
                      <td className="py-2 px-3">{(v.spo2Percent ?? v.spo2_percent) ? `${v.spo2Percent ?? v.spo2_percent}%` : '—'}</td>
                      <td className="py-2 px-3">{(v.weightKg ?? v.weight_kg) ? `${v.weightKg ?? v.weight_kg} kg` : '—'}</td>
                      <td className="py-2 px-3 font-sans text-[11px]">
                        {flags.length === 0 ? (
                          <StatusText status="Nominal" tone="success" />
                        ) : (
                          <StatusText
                            status={flags.map((f) => f.label).join(' · ')}
                            tone={flags.some((f) => f.tone === 'danger') ? 'danger' : 'warning'}
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </DataTableShell>
        ) : (
          <EmptyState title="No vital signs recorded" description="Use Record Triage Vitals to capture temperature, BP, heart rate, and SpO2." />
        )}
      </div>
    </Surface>
  );

  const renderEncountersCard = () => (
    <Surface className="p-5">
      <SectionHeader
        tone="forest"
        icon={ClipboardList}
        title="Clinical Encounters & Progress Notes"
        subtitle="Drafts can be edited and signed; locked clinical notes preserve integrity via traceable amendments"
        action={
          <div className="flex flex-wrap items-center gap-2 no-print">
            <input
              className="w-44 sm:w-48 rounded-lg border border-white/25 bg-white dark:bg-[#0C1713] px-2.5 py-1 text-xs text-[#24332C] dark:text-[#F2FBF6] placeholder:text-[#55665E]/70 dark:placeholder:text-[#96B0A4]/70 focus:outline-none focus:ring-2 focus:ring-[#DCE9E1]"
              value={encounterSearch}
              onChange={(e) => setEncounterSearch(e.target.value)}
              placeholder="Filter clinical notes..."
            />
            <select
              className="w-36 rounded-lg border border-white/25 bg-white dark:bg-[#0C1713] px-2.5 py-1 text-xs text-[#24332C] dark:text-[#F2FBF6] focus:outline-none focus:ring-2 focus:ring-[#DCE9E1]"
              value={encounterFilter}
              onChange={(e) => setEncounterFilter(e.target.value as 'all' | 'draft' | 'signed')}
            >
              <option value="all">All Notes</option>
              <option value="draft">Drafts Only</option>
              <option value="signed">Signed / Finalised</option>
            </select>
          </div>
        }
      />
      <div className="mt-4 space-y-4">
        {filteredEncounters.length > 0 ? (
          filteredEncounters.map((enc: any) => {
            const encAmends = (ehr?.amendments ?? []).filter(
              (a: any) => a.encounter_id === enc.id || a.encounterId === enc.id,
            );
            const followUp = enc.follow_up_date ?? enc.followUpDate;
            return (
              <div
                key={enc.id}
                className="p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/45 dark:bg-[#0E1E18]/45 space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#C7D0CC] dark:border-[#26463A]">
                  <div className="flex items-center gap-2">
                    {enc.status !== 'draft' && <Lock className="h-3.5 w-3.5 text-[#398653] dark:text-[#6EE7A8]" />}
                    <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                      {enc.doctor_name || 'Attending Clinician'}
                    </span>
                    <span className="text-[#55665E] dark:text-[#B4C8BE]">·</span>
                    <span className="font-mono text-[#55665E] dark:text-[#B4C8BE]">
                      {new Date(enc.created_at ?? enc.createdAt).toLocaleString()}
                    </span>
                    {followUp && (
                      <span className="font-mono text-[#123F30] dark:text-[#ECFDF5]">· Follow-up: {followUp}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusText status={enc.status} />
                    {enc.status === 'draft' ? (
                      <Button
                        size="xs"
                        variant="secondary"
                        onClick={() => openDraftEditor(enc)}
                        className="no-print"
                      >
                        <FileEdit className="h-3 w-3" />
                        Edit / Sign Draft
                      </Button>
                    ) : (
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => setAmendTarget(enc)}
                        className="no-print"
                      >
                        <FileEdit className="h-3 w-3" />
                        Add Amendment
                      </Button>
                    )}
                  </div>
                </div>
                <div>
                  <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Chief Complaint: </span>
                  {enc.chief_complaint ?? enc.chiefComplaint}
                </div>
                {(enc.examination_findings ?? enc.examinationFindings) && (
                  <div>
                    <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Examination: </span>
                    {enc.examination_findings ?? enc.examinationFindings}
                  </div>
                )}
                {enc.assessment && (
                  <div>
                    <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Assessment: </span>
                    {enc.assessment}
                  </div>
                )}
                {(enc.treatment_plan ?? enc.treatmentPlan) && (
                  <div>
                    <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Treatment Plan: </span>
                    {enc.treatment_plan ?? enc.treatmentPlan}
                  </div>
                )}
                {encAmends.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-[#C7D0CC] dark:border-[#26463A] space-y-1.5">
                    {encAmends.map((am: any) => (
                      <div key={am.id} className="p-2.5 rounded-lg bg-[#DCE9E1]/65 dark:bg-[#143326]/65 text-[#123F30] dark:text-[#ECFDF5]">
                        <div className="font-semibold">
                          Traceable Amendment ({am.reason}) · {am.author_name || 'Clinician'}
                        </div>
                        <div className="mt-0.5">{am.amendment_note ?? am.amendmentNote}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <EmptyState
            title="No matching clinical encounters"
            description="Start a new clinical encounter or adjust your note filter to review patient documentation."
          />
        )}
      </div>
    </Surface>
  );

  return (
    <div className="space-y-5">
      {notice && <Banner type="success" message={notice} onDismiss={() => setNotice(null)} />}
      {error && <Banner type="error" message={error} onDismiss={() => setError(null)} />}

      <PageHeader
        icon={Stethoscope}
        title="Electronic Health Records"
        subtitle="Longitudinal clinical chart, SOAP encounters, triage vitals, allergies, and diagnostic orders"
        meta={
          <select
            className={`${inputClass} w-64 sm:w-72 py-1.5 text-xs no-print`}
            value={selectedPatientId ?? ''}
            onChange={(e) => onSelectPatientId(Number(e.target.value))}
          >
            <option value="">Select patient chart...</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName} · {p.mrn} ({p.gender})
              </option>
            ))}
          </select>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2 no-print">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print Summary
            </Button>
            {pt && (
              <Button size="sm" onClick={() => setShowEncounterModal(true)}>
                <Plus className="h-3.5 w-3.5" />
                New Encounter
              </Button>
            )}
          </div>
        }
      />

      {loading ? (
        <div className="space-y-4">
          <div className="h-36 bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl animate-pulse" />
          <div className="h-64 bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl animate-pulse" />
        </div>
      ) : !pt ? (
        <EmptyState
          icon={UserCheck}
          title="Select a patient to view their Electronic Health Record"
          description="Choose a registered patient above to inspect clinical encounters, vitals, allergies, diagnoses, prescriptions, imaging, and laboratory results."
        />
      ) : (
        <>
          {/* Print Header (visible on print) */}
          <div className="hidden print-only border-b border-[#C7D0CC] dark:border-[#26463A] pb-4 mb-4">
            <div className="flex items-center gap-3">
              <img src={NVA_LOGO_URL} alt="NVA Digital Health Solutions" className="h-12 w-auto object-contain rounded bg-white" />
              <div>
                <div className="font-display font-bold text-base">
                  NVA Digital Health Solutions — Clinical Record Summary
                </div>
                <div className="text-xs text-[#55665E] dark:text-[#B4C8BE]">Better Care. Healthier Tomorrow.</div>
              </div>
            </div>
          </div>

          {/* Patient Clinical Hero Card + 4 Summary KPI Tiles (Picture6 layout) */}
          <Surface className="p-5">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-center">
              <div className="xl:col-span-5 flex items-start gap-4 min-w-0">
                <div className="h-16 w-16 rounded-2xl bg-[#123F30] text-white font-display text-xl font-bold flex items-center justify-center shrink-0">
                  {getInitials(pt.fullName)}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg sm:text-xl font-bold text-[#123F30] dark:text-[#ECFDF5] truncate">
                      {pt.fullName}
                    </h2>
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-[#DCE9E1] dark:bg-[#143326] text-[#123F30] dark:text-[#ECFDF5]">
                      {pt.mrn}
                    </span>
                  </div>
                  <div className="text-xs text-[#55665E] dark:text-[#B4C8BE] flex flex-wrap gap-x-3 gap-y-0.5">
                    <span>{pt.gender}</span>
                    <span className="font-mono">DOB {pt.dateOfBirth}</span>
                    <span className="font-mono">{pt.phone}</span>
                  </div>
                  <div className="text-xs text-[#55665E] dark:text-[#B4C8BE] truncate">
                    Address: {pt.address || 'Not recorded'} · Next of Kin: {pt.nextOfKin || 'Not recorded'}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {pt.medicalAlerts && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEE2E2] dark:bg-[#381012] border border-[#DC2626]/35 text-[11px] font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                        Alert: {pt.medicalAlerts}
                      </span>
                    )}
                    {(ehr.allergies ?? []).length > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEF3C7] dark:bg-[#332206] border border-[#D97706]/35 text-[11px] font-medium text-[#92400E] dark:text-[#FDE68A]">
                        Allergies:{' '}
                        {ehr.allergies
                          .map((a: any) => `${a.allergen} (${a.severity})`)
                          .join(', ')}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="xl:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <MetricTile
                  variant="forest"
                  icon={ClipboardList}
                  label="Encounters"
                  value={(ehr.encounters ?? []).length}
                  meta="Total SOAP visits"
                  onClick={() => setEhrTab('encounters')}
                />
                <MetricTile
                  variant="sage"
                  icon={Stethoscope}
                  label="Diagnoses"
                  value={(ehr.diagnoses ?? []).length}
                  meta="ICD-coded entries"
                  onClick={() => setEhrTab('diagnoses')}
                />
                <MetricTile
                  variant="leaf"
                  icon={FlaskConical}
                  label="Pending Labs"
                  value={pendingLabCount}
                  meta={`${(ehr.labOrders ?? []).length} total ordered`}
                  onClick={() => setEhrTab('labs')}
                />
                <MetricTile
                  variant="info"
                  icon={Scan}
                  label="Pending Imaging"
                  value={pendingImagingCount}
                  meta={`${(ehr.prescriptions ?? []).length} active Rx`}
                  onClick={() => setEhrTab('medications')}
                />
              </div>
            </div>
          </Surface>

          {/* Clinical Chart Sub-Navigation Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 no-print">
            <SegmentedTabs
              activeId={ehrTab}
              onChange={(id) => setEhrTab(id as any)}
              tabs={[
                { id: 'summary', label: 'Patient Summary', icon: UserCheck },
                { id: 'encounters', label: 'Encounters', count: (ehr.encounters ?? []).length, icon: ClipboardList },
                { id: 'vitals', label: 'Vitals & Trends', count: (ehr.vitals ?? []).length, icon: HeartPulse },
                { id: 'diagnoses', label: 'Diagnoses', count: (ehr.diagnoses ?? []).length, icon: Stethoscope },
                { id: 'medications', label: 'Medications', count: (ehr.prescriptions ?? []).length, icon: Pill },
                {
                  id: 'labs',
                  label: 'Lab & Imaging',
                  count: (ehr.labOrders ?? []).length + (ehr.imagingRequests ?? []).length,
                  icon: FlaskConical,
                },
              ]}
            />
          </div>

          {/* SUMMARY TAB (mirrors Picture6 layout) */}
          {ehrTab === 'summary' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left Column: Patient Overview + Latest Vitals */}
                <div className="lg:col-span-4 space-y-5">
                  <Surface className="p-4 sm:p-5 space-y-2">
                    <SectionHeader tone="forest" icon={UserCheck} title="Patient Overview" />
                    <div className="pt-1">
                      <DetailKeyValue label="MRN" value={pt.mrn} mono />
                      <DetailKeyValue label="Gender" value={pt.gender} />
                      <DetailKeyValue label="Date of Birth" value={pt.dateOfBirth} mono />
                      <DetailKeyValue label="Phone" value={pt.phone} mono />
                      <DetailKeyValue
                        label="Allergies"
                        value={
                          (ehr.allergies ?? []).length > 0
                            ? ehr.allergies.map((a: any) => a.allergen).join(', ')
                            : 'None recorded'
                        }
                      />
                      <DetailKeyValue
                        label="Medical Alerts"
                        value={pt.medicalAlerts || 'None recorded'}
                      />
                    </div>
                  </Surface>

                  <Surface className="p-4 sm:p-5 space-y-3">
                    <SectionHeader
                      tone="forest"
                      icon={HeartPulse}
                      title="Latest Vital Signs"
                      action={
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-white/90 hover:text-white hover:bg-white/15"
                          onClick={() => setEhrTab('vitals')}
                        >
                          View Trends →
                        </Button>
                      }
                    />
                    {latestVitals ? (
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="p-2.5 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC]/80 dark:border-[#26463A]/80">
                          <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Temp</div>
                          <div className="font-mono tabular-nums text-sm font-bold text-[#123F30] dark:text-[#ECFDF5] mt-0.5">
                            {(latestVitals.temperatureC ?? latestVitals.temperature_c)
                              ? `${latestVitals.temperatureC ?? latestVitals.temperature_c} °C`
                              : '—'}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC]/80 dark:border-[#26463A]/80">
                          <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Blood Pressure</div>
                          <div className="font-mono tabular-nums text-sm font-bold text-[#123F30] dark:text-[#ECFDF5] mt-0.5">
                            {(latestVitals.bpSystolic ?? latestVitals.bp_systolic)
                              ? `${latestVitals.bpSystolic ?? latestVitals.bp_systolic}/${latestVitals.bpDiastolic ?? latestVitals.bp_diastolic}`
                              : '—'}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC]/80 dark:border-[#26463A]/80">
                          <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Pulse</div>
                          <div className="font-mono tabular-nums text-sm font-bold text-[#123F30] dark:text-[#ECFDF5] mt-0.5">
                            {(latestVitals.heartRateBpm ?? latestVitals.heart_rate_bpm)
                              ? `${latestVitals.heartRateBpm ?? latestVitals.heart_rate_bpm} bpm`
                              : '—'}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC]/80 dark:border-[#26463A]/80">
                          <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">SpO2 / Weight</div>
                          <div className="font-mono tabular-nums text-sm font-bold text-[#123F30] dark:text-[#ECFDF5] mt-0.5">
                            {(latestVitals.spo2Percent ?? latestVitals.spo2_percent)
                              ? `${latestVitals.spo2Percent ?? latestVitals.spo2_percent}%`
                              : '—'}
                            {(latestVitals.weightKg ?? latestVitals.weight_kg)
                              ? ` · ${latestVitals.weightKg ?? latestVitals.weight_kg}kg`
                              : ''}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] py-2">No vital signs charted yet.</p>
                    )}
                  </Surface>
                </div>

                {/* Middle Column: Latest Visit Notes & Clinical History */}
                <div className="lg:col-span-5 space-y-5">
                  <Surface className="p-5 space-y-3">
                    <SectionHeader
                      tone="forest"
                      icon={ClipboardList}
                      title="Latest Clinical Visit Note"
                      action={
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-white/90 hover:text-white hover:bg-white/15"
                          onClick={() => setEhrTab('encounters')}
                        >
                          All Encounters →
                        </Button>
                      }
                    />
                    {latestEncounter ? (
                      <div className="space-y-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2 text-[#55665E] dark:text-[#B4C8BE]">
                          <span className="font-medium text-[#123F30] dark:text-[#ECFDF5]">
                            {latestEncounter.doctor_name || 'Attending Clinician'}
                          </span>
                          <span className="font-mono">
                            {new Date(latestEncounter.created_at ?? latestEncounter.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="p-3 rounded-xl bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC]/80 dark:border-[#26463A]/80 space-y-1.5">
                          <div>
                            <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Chief Complaint: </span>
                            {latestEncounter.chief_complaint ?? latestEncounter.chiefComplaint}
                          </div>
                          {latestEncounter.assessment && (
                            <div>
                              <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Assessment: </span>
                              {latestEncounter.assessment}
                            </div>
                          )}
                          {(latestEncounter.treatment_plan ?? latestEncounter.treatmentPlan) && (
                            <div>
                              <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Plan: </span>
                              {latestEncounter.treatment_plan ?? latestEncounter.treatmentPlan}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <EmptyState
                        title="No encounters charted"
                        description="Record a new clinical encounter to document consultation notes and orders."
                      />
                    )}
                  </Surface>

                  <Surface className="p-5 space-y-3">
                    <SectionHeader
                      tone="forest"
                      icon={FlaskConical}
                      title="Recent Lab & Imaging Results"
                      action={
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-white/90 hover:text-white hover:bg-white/15"
                          onClick={() => setEhrTab('labs')}
                        >
                          View All →
                        </Button>
                      }
                    />
                    <div className="space-y-2 text-xs">
                      {(ehr.labOrders ?? []).slice(0, 3).map((lo: any) => (
                        <div key={`l-${lo.id}`} className="p-2.5 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5] truncate">{lo.test_name}</div>
                            {lo.result_value && (
                              <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                                {lo.result_value} ({lo.flag})
                              </div>
                            )}
                          </div>
                          <StatusText status={lo.status} />
                        </div>
                      ))}
                      {(ehr.imagingRequests ?? []).slice(0, 2).map((im: any) => (
                        <div key={`i-${im.id}`} className="p-2.5 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] flex items-center justify-between gap-2">
                          <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5] truncate">
                            {im.modality} · {im.bodyPart ?? im.body_part}
                          </div>
                          <StatusText status={im.status} />
                        </div>
                      ))}
                      {(ehr.labOrders ?? []).length === 0 && (ehr.imagingRequests ?? []).length === 0 && (
                        <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] py-2">No diagnostic investigations ordered.</p>
                      )}
                    </div>
                  </Surface>
                </div>

                {/* Right Column: Clinical Quick Actions + Current Prescriptions */}
                <div className="lg:col-span-3 space-y-5">
                  <QuickActionsPanel
                    title="Clinical Quick Actions"
                    columns={1}
                    actions={[
                      {
                        id: 'ehr-new-enc',
                        label: 'New Clinical Encounter',
                        description: 'SOAP, labs & Rx',
                        icon: Plus,
                        tone: 'forest',
                        onClick: () => setShowEncounterModal(true),
                      },
                      {
                        id: 'ehr-vitals',
                        label: 'Record Triage Vitals',
                        description: 'BP, temp, pulse, SpO2',
                        icon: Activity,
                        tone: 'leaf',
                        onClick: () => setShowVitalsModal(true),
                      },
                      {
                        id: 'ehr-allergy',
                        label: 'Flag Patient Allergy',
                        description: 'Add clinical safety alert',
                        icon: AlertTriangle,
                        tone: 'sage',
                        onClick: () => setShowAllergyModal(true),
                      },
                      {
                        id: 'ehr-rx-print',
                        label: 'Print Rx Sheet',
                        description: 'Outpatient prescriptions',
                        icon: Printer,
                        tone: 'surface',
                        onClick: () => setShowRxPrintModal(true),
                      },
                    ]}
                  />

                  <Surface className="p-4 sm:p-5 space-y-2.5">
                    <SectionHeader
                      tone="forest"
                      icon={Pill}
                      title="Current Medications"
                      action={
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-white/90 hover:text-white hover:bg-white/15"
                          onClick={() => setEhrTab('medications')}
                        >
                          All ({(ehr.prescriptions ?? []).length}) →
                        </Button>
                      }
                    />
                    <div className="space-y-2 text-xs">
                      {(ehr.prescriptions ?? []).slice(0, 4).map((rx: any) => (
                        <div key={rx.id} className="p-2.5 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5] truncate">{rx.medicine_name}</div>
                            <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE] truncate">
                              {rx.dosage} · {rx.frequency}
                            </div>
                          </div>
                          <StatusText status={rx.status} />
                        </div>
                      ))}
                      {(ehr.prescriptions ?? []).length === 0 && (
                        <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] py-2">No active prescriptions.</p>
                      )}
                    </div>
                  </Surface>
                </div>
              </div>
            </div>
          )}

          {ehrTab === 'vitals' && renderVitalsCard()}

          {ehrTab === 'encounters' && renderEncountersCard()}

          {ehrTab === 'diagnoses' && (
            <Surface className="p-5">
              <SectionHeader tone="forest" icon={Stethoscope} title="Recorded Diagnoses" subtitle="ICD-coded assessments across encounters" />
              <div className="space-y-2.5">
                {(ehr.diagnoses ?? []).length > 0 ? (
                  ehr.diagnoses.map((d: any) => (
                    <div key={d.id} className="p-3.5 rounded-xl bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A] text-xs flex justify-between gap-2">
                      <div>
                        <span className="font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5] mr-2">
                          {d.icdCode ?? d.icd_code ?? 'ICD'}
                        </span>
                        <span className="font-medium text-[#24332C] dark:text-[#F2FBF6]">{d.description}</span>
                      </div>
                      <span className="text-[#55665E] dark:text-[#B4C8BE]">{d.diagnosisType ?? d.diagnosis_type}</span>
                    </div>
                  ))
                ) : (
                  <EmptyState title="No diagnoses entered yet" description="ICD-10 diagnoses added during clinical encounters will appear here." />
                )}
              </div>
            </Surface>
          )}

          {ehrTab === 'medications' && (
            <Surface className="p-5">
              <SectionHeader
                tone="forest"
                icon={Pill}
                title="Medication Prescriptions"
                subtitle="Linked to Pharmacy Dispensing"
                action={
                  (ehr.prescriptions ?? []).length > 0 ? (
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => setShowRxPrintModal(true)}
                      className="no-print"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print Rx Sheet
                    </Button>
                  ) : undefined
                }
              />
              <div className="space-y-2.5 text-xs">
                {(ehr.prescriptions ?? []).length > 0 ? (
                  ehr.prescriptions.map((rx: any) => (
                    <div key={rx.id} className="p-3.5 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] flex items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{rx.medicine_name}</div>
                        <div className="text-[#55665E] dark:text-[#B4C8BE]">
                          {rx.dosage} · {rx.frequency} · Qty {rx.quantity_prescribed ?? rx.quantityPrescribed}
                        </div>
                      </div>
                      <StatusText status={rx.status} />
                    </div>
                  ))
                ) : (
                  <EmptyState title="No prescriptions issued" description="Medications prescribed in clinical encounters appear here." />
                )}
              </div>
            </Surface>
          )}

          {ehrTab === 'labs' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Surface className="p-5">
                <SectionHeader tone="forest" icon={FlaskConical} title="Laboratory Investigations" subtitle="Linked to LIMS Specimen & Verification" />
                <div className="space-y-2.5 text-xs">
                  {(ehr.labOrders ?? []).length > 0 ? (
                    ehr.labOrders.map((lo: any) => (
                      <div key={lo.id} className="p-3.5 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{lo.test_name}</span>
                          <StatusText status={lo.status} />
                        </div>
                        {lo.result_value && (
                          <div className="text-[#123F30] dark:text-[#ECFDF5] font-mono">
                            Result: {lo.result_value} ({lo.flag})
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <EmptyState title="No laboratory tests ordered" description="Lab orders submitted during encounters appear here." />
                  )}
                </div>
              </Surface>

              <Surface className="p-5">
                <SectionHeader tone="forest" icon={Scan} title="Diagnostic Imaging & Reports" subtitle="Linked to Radiology & PACS" />
                <div className="space-y-2.5 text-xs">
                  {(ehr.imagingRequests ?? []).length > 0 ? (
                    ehr.imagingRequests.map((im: any) => (
                      <div key={im.id} className="p-3.5 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                            {im.modality} · {im.bodyPart ?? im.body_part}
                          </span>
                          <StatusText status={im.status} />
                        </div>
                        {(im.clinicalIndication ?? im.clinical_indication) && (
                          <div className="text-[#55665E] dark:text-[#B4C8BE]">{im.clinicalIndication ?? im.clinical_indication}</div>
                        )}
                        {(im.radiologistReport ?? im.radiologist_report) && (
                          <div className="p-2.5 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] text-[#123F30] dark:text-[#ECFDF5]">
                            Report: {im.radiologistReport ?? im.radiologist_report}
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <EmptyState title="No imaging studies requested" description="Radiology studies ordered for this patient appear here." />
                  )}
                </div>
              </Surface>
            </div>
          )}
        </>
      )}

      {/* New Clinical Encounter Modal */}
      <Modal
        open={showEncounterModal}
        title={`Clinical Encounter · ${pt?.fullName ?? ''}`}
        subtitle="Drafts are auto-saved locally in your browser until submitted to PostgreSQL"
        onClose={() => setShowEncounterModal(false)}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={submitEncounter} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 p-3 rounded-xl bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A]">
            <Field label="Temp (°C)">
              <input className={inputClass} value={encForm.temperatureC} onChange={(e) => setEncForm({ ...encForm, temperatureC: e.target.value })} placeholder="37.2" />
            </Field>
            <Field label="BP Sys">
              <input type="number" className={inputClass} value={encForm.bpSystolic} onChange={(e) => setEncForm({ ...encForm, bpSystolic: e.target.value })} placeholder="120" />
            </Field>
            <Field label="BP Dia">
              <input type="number" className={inputClass} value={encForm.bpDiastolic} onChange={(e) => setEncForm({ ...encForm, bpDiastolic: e.target.value })} placeholder="80" />
            </Field>
            <Field label="Pulse">
              <input type="number" className={inputClass} value={encForm.heartRateBpm} onChange={(e) => setEncForm({ ...encForm, heartRateBpm: e.target.value })} placeholder="76" />
            </Field>
            <Field label="RR (/m)">
              <input type="number" className={inputClass} value={encForm.respiratoryRate} onChange={(e) => setEncForm({ ...encForm, respiratoryRate: e.target.value })} placeholder="18" />
            </Field>
            <Field label="SpO2 (%)">
              <input type="number" className={inputClass} value={encForm.spo2Percent} onChange={(e) => setEncForm({ ...encForm, spo2Percent: e.target.value })} placeholder="98" />
            </Field>
            <Field label="Weight (kg)">
              <input className={inputClass} value={encForm.weightKg} onChange={(e) => setEncForm({ ...encForm, weightKg: e.target.value })} placeholder="68" />
            </Field>
          </div>

          <Field label="Presenting Complaints" required>
            <textarea required rows={2} className={inputClass} value={encForm.chiefComplaint} onChange={(e) => setEncForm({ ...encForm, chiefComplaint: e.target.value })} />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Physical Examination Findings">
              <textarea rows={2} className={inputClass} value={encForm.examinationFindings} onChange={(e) => setEncForm({ ...encForm, examinationFindings: e.target.value })} />
            </Field>
            <Field label="Clinical Assessment">
              <textarea rows={2} className={inputClass} value={encForm.assessment} onChange={(e) => setEncForm({ ...encForm, assessment: e.target.value })} />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <Field label="Treatment & Follow-up Plan">
                <textarea rows={2} className={inputClass} value={encForm.treatmentPlan} onChange={(e) => setEncForm({ ...encForm, treatmentPlan: e.target.value })} />
              </Field>
            </div>
            <Field label="Follow-Up Date (Optional)">
              <input type="date" className={inputClass} value={encForm.followUpDate} onChange={(e) => setEncForm({ ...encForm, followUpDate: e.target.value })} />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="ICD-10 Code">
              <input className={inputClass} value={encForm.icdCode} onChange={(e) => setEncForm({ ...encForm, icdCode: e.target.value })} placeholder="e.g. B50.9" />
            </Field>
            <Field label="Primary Diagnosis">
              <input className={inputClass} value={encForm.diagnosisDesc} onChange={(e) => setEncForm({ ...encForm, diagnosisDesc: e.target.value })} placeholder="Diagnosis description" />
            </Field>
            <Field label="New Allergy (Optional)">
              <input className={inputClass} value={encForm.allergen} onChange={(e) => setEncForm({ ...encForm, allergen: e.target.value })} placeholder="e.g. Sulfa drugs" />
            </Field>
          </div>

          <div className="p-3 rounded-xl border border-[#C7D0CC] dark:border-[#26463A]">
            <div className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5] mb-2">Order Laboratory Investigations</div>
            <div className="flex flex-wrap gap-2">
              {labTests.map((t) => {
                const selected = encForm.selectedLabTestIds.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleLabSelection(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#123F30] text-white border-[#123F30]'
                        : 'bg-white dark:bg-[#0C1713] text-[#24332C] dark:text-[#F2FBF6] border-[#C7D0CC] dark:border-[#26463A] hover:bg-[#F3F7F4] dark:hover:bg-[#142B22]'
                    }`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5]">Issue Electronic Prescriptions (Optional)</div>
              <Button type="button" size="sm" variant="outline" onClick={addRxRow}>
                <Plus className="h-3.5 w-3.5" />
                Add Medication
              </Button>
            </div>
            {(() => {
              const allPatientAllergies = [
                ...(ehr?.allergies ?? []),
                ...(encForm.allergen.trim() ? [{ allergen: encForm.allergen.trim(), severity: encForm.allergySeverity }] : []),
              ];
              const conflicts = encForm.prescriptionRows
                .map((row) => {
                  const med = medicines.find((m) => String(m.id) === String(row.medicineId));
                  const conflict = checkMedicineAllergyConflict(med, allPatientAllergies, pt?.medicalAlerts);
                  return conflict && med ? `${med.name}: ${conflict.reason}` : null;
                })
                .filter(Boolean) as string[];
              if (conflicts.length === 0) return null;
              return (
                <Banner
                  type="warning"
                  message={`Clinical Allergy Safety Alert — ${conflicts.join(' | ')}`}
                />
              );
            })()}
            <div className="space-y-2.5">
              {encForm.prescriptionRows.map((row, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end p-2.5 rounded-lg bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60 border border-[#C7D0CC]/80 dark:border-[#26463A]/80">
                  <div className="sm:col-span-4">
                    <Field label={idx === 0 ? 'Medicine' : ''}>
                      <select className={inputClass} value={row.medicineId} onChange={(e) => updateRxRow(idx, { medicineId: e.target.value })}>
                        <option value="">None / Select medicine...</option>
                        {medicines.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.availableStock} avail)
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label={idx === 0 ? 'Dosage' : ''}>
                      <input className={inputClass} value={row.dosage} onChange={(e) => updateRxRow(idx, { dosage: e.target.value })} placeholder="1 tab" />
                    </Field>
                  </div>
                  <div className="sm:col-span-3">
                    <Field label={idx === 0 ? 'Frequency' : ''}>
                      <input className={inputClass} value={row.frequency} onChange={(e) => updateRxRow(idx, { frequency: e.target.value })} placeholder="BD" />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label={idx === 0 ? 'Qty' : ''}>
                      <input type="number" min={1} className={inputClass} value={row.quantityPrescribed} onChange={(e) => updateRxRow(idx, { quantityPrescribed: e.target.value })} />
                    </Field>
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <Button type="button" size="sm" variant="ghost" onClick={() => removeRxRow(idx)} title="Remove medication">
                      <Trash2 className="h-3.5 w-3.5 text-[#DC2626] dark:text-[#FCA5A5]" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Field label="Documentation Status">
              <select className={inputClass} value={encForm.status} onChange={(e) => setEncForm({ ...encForm, status: e.target.value })}>
                <option value="draft">Save as Draft (Editable)</option>
                <option value="signed">Sign & Lock Encounter</option>
                <option value="finalised">Finalise Encounter</option>
              </select>
            </Field>
            <div className="flex items-center gap-2 self-end">
              <Button type="button" variant="outline" onClick={() => setShowEncounterModal(false)}>
                Cancel
              </Button>
              <Button type="submit">Save Clinical Encounter</Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Edit / Sign Saved Draft Modal */}
      <Modal
        open={!!editingDraft}
        title="Edit or Sign Draft Clinical Encounter"
        subtitle="Update clinical notes or sign to lock the record against silent editing"
        onClose={() => setEditingDraft(null)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={submitDraftUpdate} className="space-y-4">
          <Field label="Presenting Complaints" required>
            <textarea required rows={2} className={inputClass} value={draftForm.chiefComplaint} onChange={(e) => setDraftForm({ ...draftForm, chiefComplaint: e.target.value })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Physical Examination Findings">
              <textarea rows={2} className={inputClass} value={draftForm.examinationFindings} onChange={(e) => setDraftForm({ ...draftForm, examinationFindings: e.target.value })} />
            </Field>
            <Field label="Clinical Assessment">
              <textarea rows={2} className={inputClass} value={draftForm.assessment} onChange={(e) => setDraftForm({ ...draftForm, assessment: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <Field label="Treatment Plan">
                <textarea rows={2} className={inputClass} value={draftForm.treatmentPlan} onChange={(e) => setDraftForm({ ...draftForm, treatmentPlan: e.target.value })} />
              </Field>
            </div>
            <Field label="Follow-Up Date">
              <input type="date" className={inputClass} value={draftForm.followUpDate} onChange={(e) => setDraftForm({ ...draftForm, followUpDate: e.target.value })} />
            </Field>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Field label="Target Status">
              <select className={inputClass} value={draftForm.status} onChange={(e) => setDraftForm({ ...draftForm, status: e.target.value })}>
                <option value="draft">Keep as Draft</option>
                <option value="signed">Sign & Lock Encounter</option>
                <option value="finalised">Finalise Encounter</option>
              </select>
            </Field>
            <div className="flex items-center gap-2 self-end">
              <Button type="button" variant="outline" onClick={() => setEditingDraft(null)}>
                Cancel
              </Button>
              <Button type="submit">
                {draftForm.status === 'draft' ? 'Save Draft Changes' : 'Sign & Lock Encounter'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Traceable Amendment Modal */}
      <Modal
        open={!!amendTarget}
        title="Record Traceable Clinical Amendment"
        subtitle="Signed records remain preserved; amendments append an author-attributed addendum"
        onClose={() => setAmendTarget(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={submitAmendment} className="space-y-4">
          <Field label="Reason for Amendment" required>
            <input required className={inputClass} value={amendForm.reason} onChange={(e) => setAmendForm({ ...amendForm, reason: e.target.value })} placeholder="e.g. Updated culture sensitivity" />
          </Field>
          <Field label="Clinical Addendum" required>
            <textarea required rows={3} className={inputClass} value={amendForm.amendmentNote} onChange={(e) => setAmendForm({ ...amendForm, amendmentNote: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAmendTarget(null)}>Cancel</Button>
            <Button type="submit">Append Amendment</Button>
          </div>
        </form>
      </Modal>

      {/* Standalone Allergy Alert Modal */}
      <Modal
        open={showAllergyModal}
        title={`Flag Patient Allergy · ${pt?.fullName ?? ''}`}
        subtitle="Record drug, food, or environmental hypersensitivity directly on the clinical banner"
        onClose={() => setShowAllergyModal(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={submitAllergy} className="space-y-4">
          <Field label="Allergen / Substance" required>
            <input required className={inputClass} value={allergyForm.allergen} onChange={(e) => setAllergyForm({ ...allergyForm, allergen: e.target.value })} placeholder="e.g. Penicillin, Sulfa drugs, Latex" />
          </Field>
          <Field label="Severity" required>
            <select className={inputClass} value={allergyForm.severity} onChange={(e) => setAllergyForm({ ...allergyForm, severity: e.target.value })}>
              <option value="Mild">Mild</option>
              <option value="Moderate">Moderate</option>
              <option value="Severe">Severe</option>
            </select>
          </Field>
          <Field label="Observed Reaction">
            <input className={inputClass} value={allergyForm.reaction} onChange={(e) => setAllergyForm({ ...allergyForm, reaction: e.target.value })} placeholder="e.g. Generalized urticaria, bronchospasm" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowAllergyModal(false)}>Cancel</Button>
            <Button type="submit">Save Allergy Alert</Button>
          </div>
        </form>
      </Modal>

      {/* Triage Vital Signs Modal */}
      <Modal
        open={showVitalsModal}
        title={`Record Triage Vitals · ${pt?.fullName ?? ''}`}
        subtitle="Capture standalone nursing triage observations prior to consultation"
        onClose={() => setShowVitalsModal(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={submitTriageVitals} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Field label="Temperature (°C)">
              <input className={inputClass} value={vitalsForm.temperatureC} onChange={(e) => setVitalsForm({ ...vitalsForm, temperatureC: e.target.value })} placeholder="37.0" />
            </Field>
            <Field label="BP Systolic (mmHg)">
              <input type="number" className={inputClass} value={vitalsForm.bpSystolic} onChange={(e) => setVitalsForm({ ...vitalsForm, bpSystolic: e.target.value })} placeholder="120" />
            </Field>
            <Field label="BP Diastolic (mmHg)">
              <input type="number" className={inputClass} value={vitalsForm.bpDiastolic} onChange={(e) => setVitalsForm({ ...vitalsForm, bpDiastolic: e.target.value })} placeholder="80" />
            </Field>
            <Field label="Heart Rate (bpm)">
              <input type="number" className={inputClass} value={vitalsForm.heartRateBpm} onChange={(e) => setVitalsForm({ ...vitalsForm, heartRateBpm: e.target.value })} placeholder="76" />
            </Field>
            <Field label="Respiratory Rate (/m)">
              <input type="number" className={inputClass} value={vitalsForm.respiratoryRate} onChange={(e) => setVitalsForm({ ...vitalsForm, respiratoryRate: e.target.value })} placeholder="18" />
            </Field>
            <Field label="SpO2 (%)">
              <input type="number" min={1} max={100} className={inputClass} value={vitalsForm.spo2Percent} onChange={(e) => setVitalsForm({ ...vitalsForm, spo2Percent: e.target.value })} placeholder="98" />
            </Field>
            <Field label="Weight (kg)">
              <input className={inputClass} value={vitalsForm.weightKg} onChange={(e) => setVitalsForm({ ...vitalsForm, weightKg: e.target.value })} placeholder="68.5" />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowVitalsModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Triage Vitals</Button>
          </div>
        </form>
      </Modal>

      {/* Printable Official Outpatient Prescription Sheet */}
      <Modal
        open={showRxPrintModal}
        title="Official Electronic Prescription Sheet"
        subtitle={pt ? `${pt.fullName} · ${pt.mrn}` : undefined}
        onClose={() => setShowRxPrintModal(false)}
        maxWidth="max-w-lg"
      >
        {pt && (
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
                    <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Outpatient Medication Prescription</div>
                  </div>
                </div>
                <div className="text-right font-mono text-[11px]">
                  <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{pt.mrn}</div>
                  <div className="text-[#55665E] dark:text-[#B4C8BE]">{new Date().toLocaleDateString()}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <span className="text-[#55665E] dark:text-[#B4C8BE]">Patient: </span>
                  <span className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{pt.fullName}</span>
                </div>
                <div>
                  <span className="text-[#55665E] dark:text-[#B4C8BE]">DOB / Gender: </span>
                  <span className="font-mono">{pt.dateOfBirth} · {pt.gender}</span>
                </div>
              </div>

              {(ehr?.allergies ?? []).length > 0 && (
                <div className="p-2 rounded bg-[#FEF3C7] dark:bg-[#332206] border border-[#D97706]/40 text-[#92400E] dark:text-[#FDE68A] font-medium">
                  Documented Allergies: {ehr.allergies.map((a: any) => `${a.allergen} (${a.severity})`).join(', ')}
                </div>
              )}

              <div className="border-t border-[#C7D0CC] dark:border-[#26463A] pt-2.5 space-y-2">
                {(ehr?.prescriptions ?? []).map((rx: any, idx: number) => (
                  <div key={rx.id} className="flex items-start justify-between gap-2 pb-2 border-b border-[#C7D0CC]/50 dark:border-[#26463A]/50 last:border-b-0">
                    <div>
                      <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                        {idx + 1}. {rx.medicine_name}
                      </div>
                      <div className="text-[#55665E] dark:text-[#B4C8BE]">
                        {rx.dosage} · {rx.frequency} · {rx.duration_days ?? rx.durationDays ?? 5} days
                        {rx.instructions ? ` · ${rx.instructions}` : ''}
                      </div>
                    </div>
                    <div className="text-right font-mono shrink-0">
                      <div>Qty {rx.quantity_prescribed ?? rx.quantityPrescribed}</div>
                      <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE] capitalize">
                        {String(rx.status || '').replace(/_/g, ' ')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 no-print">
              <Button type="button" variant="outline" onClick={() => setShowRxPrintModal(false)}>
                Close
              </Button>
              <Button type="button" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print Prescription Sheet
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
