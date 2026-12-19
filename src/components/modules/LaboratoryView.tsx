import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FlaskConical,
  Plus,
  Printer,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../../lib/api.ts';
import { formatUgx } from '../../lib/roles.ts';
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
  SearchFilterBar,
  SectionHeader,
  SegmentedTabs,
  StatusText,
  Surface,
  TablePagination,
  inputClass,
  usePagination,
} from '../ui/Primitives.tsx';

export function LaboratoryView({ currency }: { currency: string }) {
  const [data, setData] = useState<any>({ tests: [], orders: [] });
  const [qcRecords, setQcRecords] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [tab, setTab] = useState<'worklist' | 'qc'>('worklist');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [labSearch, setLabSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderForm, setOrderForm] = useState({
    patientId: '',
    labTestId: '',
    priority: 'Routine',
    clinicalNotes: '',
  });

  const [resultTarget, setResultTarget] = useState<any>(null);
  const [resultForm, setResultForm] = useState({
    resultValue: '',
    interpretation: '',
    flag: 'normal',
    remarks: '',
  });

  const [showQcModal, setShowQcModal] = useState(false);
  const [qcForm, setQcForm] = useState({
    analyzerName: 'Mindray BC-3000Plus Hematology',
    testCategory: 'Hematology',
    controlLevel: 'Normal Control',
    measuredValue: '',
    expectedRange: '',
    status: 'pass',
  });

  const [showTestModal, setShowTestModal] = useState(false);
  const [testForm, setTestForm] = useState({
    code: '',
    name: '',
    category: 'Hematology',
    sampleType: 'Whole Blood (EDTA)',
    referenceRange: '',
    unit: '',
    priceUgx: '',
  });

  const [rejectTarget, setRejectTarget] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [reportTarget, setReportTarget] = useState<any>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [labRes, ptRes, qcRes] = await Promise.all([
        apiRequest('/api/lab/overview'),
        apiRequest('/api/patients'),
        apiRequest('/api/lab/qc'),
      ]);
      setData(labRes);
      setPatients(ptRes.patients ?? []);
      setQcRecords(qcRes.qcRecords ?? []);
    } catch (err: any) {
      setError(err.message || 'Unable to load laboratory worklist.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/lab/orders', { method: 'POST', body: orderForm });
      setNotice('Laboratory investigation ordered.');
      setShowOrderModal(false);
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to submit lab order.');
    }
  };

  const collectSpecimen = async (orderId: number) => {
    try {
      const res = await apiRequest(`/api/lab/orders/${orderId}/collect`, { method: 'POST', body: {} });
      setNotice(`Specimen collected with barcode ${res.specimen.specimenBarcode}.`);
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to record specimen collection.');
    }
  };

  const submitResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resultTarget) return;
    try {
      await apiRequest(`/api/lab/orders/${resultTarget.id}/result`, {
        method: 'POST',
        body: resultForm,
      });
      setNotice('Result saved and queued for verifier sign-off.');
      setResultTarget(null);
      setResultForm({ resultValue: '', interpretation: '', flag: 'normal', remarks: '' });
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to enter result.');
    }
  };

  const verifyResult = async (orderId: number) => {
    try {
      await apiRequest(`/api/lab/orders/${orderId}/verify`, { method: 'POST', body: {} });
      setNotice('Laboratory result verified and released to clinician EHR & Patient Portal.');
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to verify result.');
    }
  };

  const submitQc = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/lab/qc', { method: 'POST', body: qcForm });
      setNotice(`Recorded laboratory QC run (${qcForm.status.toUpperCase()}).`);
      setShowQcModal(false);
      setQcForm({
        analyzerName: 'Mindray BC-3000Plus Hematology',
        testCategory: 'Hematology',
        controlLevel: 'Normal Control',
        measuredValue: '',
        expectedRange: '',
        status: 'pass',
      });
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to save QC log.');
    }
  };

  const submitNewTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/lab/tests', {
        method: 'POST',
        body: { ...testForm, priceUgx: Number(testForm.priceUgx) },
      });
      setNotice(`Added laboratory test ${testForm.name} (${testForm.code}) to catalogue.`);
      setShowTestModal(false);
      setTestForm({
        code: '',
        name: '',
        category: 'Hematology',
        sampleType: 'Whole Blood (EDTA)',
        referenceRange: '',
        unit: '',
        priceUgx: '',
      });
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to add laboratory test.');
    }
  };

  const submitRejectOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setError(null);
    try {
      await apiRequest(`/api/lab/orders/${rejectTarget.id}/reject`, {
        method: 'POST',
        body: { reason: rejectReason },
      });
      setNotice(`Rejected laboratory order #${rejectTarget.id} and logged audit reason.`);
      setRejectTarget(null);
      setRejectReason('');
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to reject laboratory specimen/order.');
    }
  };

  const allOrders: any[] = data.orders ?? [];
  const filteredOrders = allOrders.filter((o: any) => {
    const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
    const q = labSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      String(o.patient_name || '').toLowerCase().includes(q) ||
      String(o.mrn || '').toLowerCase().includes(q) ||
      String(o.test_name || '').toLowerCase().includes(q) ||
      String(o.test_code || '').toLowerCase().includes(q) ||
      String(o.specimen_barcode || '').toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const worklistPagination = usePagination(filteredOrders, 10);
  const qcPagination = usePagination(qcRecords, 10);

  const pendingSpecimenCount = allOrders.filter((o) => o.status === 'ordered' || o.status === 'processing').length;
  const awaitingVerifyCount = allOrders.filter((o) => o.status === 'awaiting_verification').length;
  const verifiedCount = allOrders.filter((o) => o.status === 'verified').length;
  const qcPassCount = qcRecords.filter((q) => q.status === 'pass').length;

  const selectedOrder =
    filteredOrders.find((o: any) => o.id === selectedOrderId) ??
    worklistPagination.paginated[0] ??
    null;

  return (
    <div className="space-y-5">
      {notice && <Banner type="success" message={notice} onDismiss={() => setNotice(null)} />}
      {error && <Banner type="error" message={error} onDismiss={() => setError(null)} />}

      <PageHeader
        icon={FlaskConical}
        title="Laboratory Information Management (LIMS)"
        subtitle="Track specimen barcodes, process investigations, verify analyzer QC runs, and release signed reports"
        actions={
          <div className="flex flex-wrap items-center gap-2 no-print">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print Lab Report
            </Button>
            {tab === 'qc' ? (
              <Button size="sm" onClick={() => setShowQcModal(true)}>
                <ClipboardCheck className="h-4 w-4" />
                Log QC Run
              </Button>
            ) : (
              <Button size="sm" onClick={() => setShowOrderModal(true)}>
                <Plus className="h-4 w-4" />
                New Lab Order
              </Button>
            )}
          </div>
        }
      />

      {/* Live LIMS KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          variant="forest"
          icon={FlaskConical}
          label="Total Lab Requests"
          value={allOrders.length}
          meta={`${(data.tests ?? []).length} catalogue tests configured`}
        />
        <MetricTile
          variant="sage"
          icon={Activity}
          label="Pending Specimen / Processing"
          value={pendingSpecimenCount}
          meta="Awaiting sample or analysis"
          onClick={() => {
            setTab('worklist');
            setStatusFilter('processing');
          }}
        />
        <MetricTile
          variant={awaitingVerifyCount > 0 ? 'warning' : 'surface'}
          icon={ShieldCheck}
          label="Awaiting Verification"
          value={awaitingVerifyCount}
          meta="Requires verifier sign-off"
          onClick={() => {
            setTab('worklist');
            setStatusFilter('awaiting_verification');
          }}
        />
        <MetricTile
          variant="leaf"
          icon={CheckCircle2}
          label="Verified & Released"
          value={verifiedCount}
          meta={
            qcRecords.length > 0
              ? `QC Pass Rate: ${qcPassCount}/${qcRecords.length} runs`
              : 'Synced to clinician EHR'
          }
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <SegmentedTabs
          activeId={tab}
          onChange={(id) => setTab(id as any)}
          tabs={[
            { id: 'worklist', label: 'Lab Worklist & Catalogue', count: allOrders.length, icon: FlaskConical },
            { id: 'qc', label: 'Quality Control (QC)', count: qcRecords.length, icon: ClipboardCheck },
          ]}
        />

        {tab === 'worklist' && (
          <SegmentedTabs
            activeId={statusFilter}
            onChange={setStatusFilter}
            tabs={[
              { id: 'all', label: 'All' },
              { id: 'ordered', label: 'Ordered' },
              { id: 'processing', label: 'Processing' },
              { id: 'awaiting_verification', label: 'Verify', count: awaitingVerifyCount },
              { id: 'verified', label: 'Released' },
            ]}
          />
        )}
      </div>

      {tab === 'worklist' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <Surface className="p-5 space-y-4 xl:col-span-8">
              <SectionHeader
                tone="forest"
                icon={FlaskConical}
                title="Laboratory Specimen & Verification Worklist"
                subtitle="Ordered → Specimen Barcode Collection → Result Entry → Authorized Verification & Release"
                action={
                  <Button size="xs" variant="secondary" onClick={() => setShowOrderModal(true)}>
                    <Plus className="h-3.5 w-3.5" />
                    New Lab Order
                  </Button>
                }
              />
              <SearchFilterBar
                value={labSearch}
                onChange={setLabSearch}
                placeholder="Search patient name, MRN, test code, or specimen barcode..."
                className="no-print"
              />

              {loading ? (
                <div className="h-48 bg-[#F3F7F4] dark:bg-[#0B1511] rounded-xl animate-pulse" />
              ) : filteredOrders.length > 0 ? (
                <DataTableShell
                  footer={
                    <TablePagination
                      page={worklistPagination.page}
                      totalPages={worklistPagination.totalPages}
                      totalItems={worklistPagination.totalItems}
                      pageSize={worklistPagination.pageSize}
                      onPageChange={worklistPagination.setPage}
                    />
                  }
                >
                  <table className="nva-table w-full text-left border-collapse text-xs">
                    <thead>
                      <tr>
                        <th>Patient</th>
                        <th>Test · Sample</th>
                        <th>Barcode</th>
                        <th>Result</th>
                        <th>Status</th>
                        <th className="text-right no-print">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {worklistPagination.paginated.map((o: any) => {
                        const isSelected = selectedOrder?.id === o.id;
                        return (
                          <tr
                            key={o.id}
                            onClick={() => setSelectedOrderId(o.id)}
                            className={`cursor-pointer ${isSelected ? 'bg-[#EEF5F0] dark:bg-[#0E2019]' : ''}`}
                          >
                            <td>
                              <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{o.patient_name}</div>
                              <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{o.mrn}</div>
                            </td>
                            <td>
                              <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{o.test_name}</div>
                              <div className="text-[#55665E] dark:text-[#B4C8BE]">
                                {o.sample_type} · {o.priority}
                              </div>
                            </td>
                            <td className="font-mono text-[#24332C] dark:text-[#F2FBF6]">
                              {o.specimen_barcode || <span className="text-[#55665E] dark:text-[#B4C8BE]">Not collected</span>}
                            </td>
                            <td>
                              {o.result_value ? (
                                <div>
                                  <span className="font-mono font-semibold text-[#24332C] dark:text-[#F2FBF6]">{o.result_value}</span>
                                  <span className="ml-2">
                                    <StatusText status={o.flag || 'normal'} />
                                  </span>
                                </div>
                              ) : (
                                <span className="text-[#55665E] dark:text-[#B4C8BE]">Pending analysis</span>
                              )}
                            </td>
                            <td>
                              <StatusText status={o.status} />
                            </td>
                            <td
                              className="text-right whitespace-nowrap no-print"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1.5">
                                {o.status === 'ordered' && (
                                  <Button size="xs" variant="outline" onClick={() => collectSpecimen(o.id)}>
                                    Collect
                                  </Button>
                                )}
                                {o.status === 'processing' && (
                                  <Button size="xs" onClick={() => setResultTarget(o)}>
                                    Enter Result
                                  </Button>
                                )}
                                {o.status === 'awaiting_verification' && (
                                  <Button size="xs" variant="secondary" onClick={() => verifyResult(o.id)}>
                                    Verify
                                  </Button>
                                )}
                                {o.status === 'verified' && (
                                  <Button size="xs" variant="outline" onClick={() => setReportTarget(o)}>
                                    Report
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
              ) : (
                <EmptyState
                  title="No laboratory orders in this view"
                  description="Orders from doctors or new manual lab requests appear here."
                />
              )}
            </Surface>

            {/* Right: Lab Order & Specimen Inspection Card */}
            <Surface className="p-5 space-y-4 xl:col-span-4 xl:sticky xl:top-20 no-print">
              <SectionHeader tone="forest" icon={FlaskConical} title="Lab Order & Specimen Details" />
              {selectedOrder ? (
                <div className="space-y-4 text-xs">
                  <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC]/80 dark:border-[#26463A]/80">
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5] truncate">
                        {selectedOrder.patient_name}
                      </div>
                      <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                        {selectedOrder.mrn} · Order #{selectedOrder.id}
                      </div>
                    </div>
                    <StatusText status={selectedOrder.status} />
                  </div>

                  <DetailKeyValue
                    items={[
                      { label: 'Investigation', value: selectedOrder.test_name },
                      { label: 'Sample Type', value: selectedOrder.sample_type || 'Standard' },
                      { label: 'Priority', value: selectedOrder.priority || 'Routine' },
                      { label: 'Barcode', value: selectedOrder.specimen_barcode || 'Not collected', mono: true },
                      { label: 'Measured Result', value: selectedOrder.result_value || 'Pending', mono: true },
                      {
                        label: 'Reference Range',
                        value: selectedOrder.reference_range
                          ? `${selectedOrder.reference_range} ${selectedOrder.unit || ''}`
                          : '—',
                        mono: true,
                      },
                      { label: 'Ordered By', value: selectedOrder.ordered_by_name || 'Clinician' },
                    ]}
                  />

                  <div className="flex flex-wrap gap-2 pt-1">
                    {selectedOrder.status === 'ordered' && (
                      <Button size="sm" onClick={() => collectSpecimen(selectedOrder.id)}>
                        <FlaskConical className="h-3.5 w-3.5" />
                        Collect Sample
                      </Button>
                    )}
                    {selectedOrder.status === 'processing' && (
                      <Button size="sm" onClick={() => setResultTarget(selectedOrder)}>
                        Enter Result
                      </Button>
                    )}
                    {selectedOrder.status === 'awaiting_verification' && (
                      <Button size="sm" variant="secondary" onClick={() => verifyResult(selectedOrder.id)}>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verify & Release
                      </Button>
                    )}
                    {selectedOrder.status === 'verified' && (
                      <Button size="sm" variant="outline" onClick={() => setReportTarget(selectedOrder)}>
                        <FileText className="h-3.5 w-3.5" />
                        Open Report
                      </Button>
                    )}
                    {(selectedOrder.status === 'ordered' || selectedOrder.status === 'processing') && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setRejectTarget(selectedOrder);
                          setRejectReason('Hemolyzed or insufficient specimen volume — recollect required');
                        }}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject Specimen
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <EmptyState
                  title="Select a lab request"
                  description="Click any order row to inspect specimen status, reference limits, and verification actions."
                />
              )}
            </Surface>
          </div>

          <QuickActionsPanel
            layout="strip"
            actions={[
              {
                label: 'New Lab Order',
                icon: Plus,
                tone: 'forest',
                onClick: () => setShowOrderModal(true),
              },
              {
                label: 'Add Lab Test',
                icon: ClipboardCheck,
                tone: 'leaf',
                onClick: () => setShowTestModal(true),
              },
              {
                label: 'Open QC Log',
                icon: ShieldCheck,
                tone: 'sage',
                onClick: () => setTab('qc'),
              },
              {
                label: 'Print Worklist',
                icon: Printer,
                tone: 'surface',
                onClick: () => window.print(),
              },
            ]}
          />

          <Surface className="p-5 no-print">
            <SectionHeader
              tone="forest"
              icon={ClipboardCheck}
              title="Configured Laboratory Test Catalogue"
              subtitle="Standardized reference ranges, units, and test fees"
              action={
                <Button size="xs" variant="secondary" onClick={() => setShowTestModal(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Lab Test
                </Button>
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(data.tests ?? []).map((t: any) => (
                <div key={t.id} className="p-3.5 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/55 dark:bg-[#0E1E18]/55 text-xs">
                  <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{t.name}</div>
                  <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE] mt-0.5">
                    {t.code} · {t.category} · {formatUgx(t.priceUgx, currency)}
                  </div>
                  <div className="text-[#24332C] dark:text-[#F2FBF6] mt-1">
                    Ref: {t.referenceRange} ({t.unit})
                  </div>
                </div>
              ))}
            </div>
          </Surface>
        </div>
      ) : (
        <Surface className="p-5 space-y-4">
          <SectionHeader
            tone="forest"
            icon={ClipboardCheck}
            title="Laboratory Quality Control (QC) Log"
            subtitle="Daily analyzer calibration controls, reference limits, and pass/fail verification"
            action={
              <Button size="xs" variant="secondary" onClick={() => setShowQcModal(true)}>
                <Plus className="h-3.5 w-3.5" />
                Log QC Run
              </Button>
            }
          />
          {qcRecords.length > 0 ? (
            <DataTableShell
              footer={
                <TablePagination
                  page={qcPagination.page}
                  totalPages={qcPagination.totalPages}
                  totalItems={qcPagination.totalItems}
                  pageSize={qcPagination.pageSize}
                  onPageChange={qcPagination.setPage}
                />
              }
            >
              <table className="nva-table w-full text-left border-collapse text-xs">
                <thead>
                  <tr>
                    <th>Analyzer</th>
                    <th>Category · Control</th>
                    <th>Measured Value</th>
                    <th>Expected Range</th>
                    <th>Status</th>
                    <th>Performed By</th>
                  </tr>
                </thead>
                <tbody>
                  {qcPagination.paginated.map((qc: any) => (
                    <tr key={qc.id}>
                      <td className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{qc.analyzer_name ?? qc.analyzerName}</td>
                      <td className="text-[#55665E] dark:text-[#B4C8BE]">
                        {qc.test_category ?? qc.testCategory} · {qc.control_level ?? qc.controlLevel}
                      </td>
                      <td className="font-mono">{qc.measured_value ?? qc.measuredValue}</td>
                      <td className="font-mono text-[#55665E] dark:text-[#B4C8BE]">{qc.expected_range ?? qc.expectedRange}</td>
                      <td>
                        <StatusText status={qc.status === 'fail' ? 'critical' : 'verified'} />
                      </td>
                      <td className="text-[#55665E] dark:text-[#B4C8BE]">{qc.performed_by_name ?? 'Lab Technician'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTableShell>
          ) : (
            <EmptyState
              title="No QC records logged yet"
              description="Record daily control measurements prior to releasing patient results."
            />
          )}
        </Surface>
      )}

      {/* New Lab Order Modal */}
      <Modal open={showOrderModal} title="Create Laboratory Request" onClose={() => setShowOrderModal(false)} maxWidth="max-w-md">
        <form onSubmit={submitOrder} className="space-y-4">
          <Field label="Patient" required>
            <select required className={inputClass} value={orderForm.patientId} onChange={(e) => setOrderForm({ ...orderForm, patientId: e.target.value })}>
              <option value="">Select patient...</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.fullName} ({p.mrn})</option>
              ))}
            </select>
          </Field>
          <Field label="Laboratory Test" required>
            <select required className={inputClass} value={orderForm.labTestId} onChange={(e) => setOrderForm({ ...orderForm, labTestId: e.target.value })}>
              <option value="">Select test...</option>
              {data.tests.map((t: any) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Priority">
            <select className={inputClass} value={orderForm.priority} onChange={(e) => setOrderForm({ ...orderForm, priority: e.target.value })}>
              <option value="Routine">Routine</option>
              <option value="Urgent">Urgent</option>
              <option value="STAT">STAT</option>
            </select>
          </Field>
          <Field label="Clinical Notes">
            <input className={inputClass} value={orderForm.clinicalNotes} onChange={(e) => setOrderForm({ ...orderForm, clinicalNotes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowOrderModal(false)}>Cancel</Button>
            <Button type="submit">Submit Request</Button>
          </div>
        </form>
      </Modal>

      {/* Enter Result Modal */}
      <Modal
        open={!!resultTarget}
        title={`Enter Result · ${resultTarget?.test_name ?? ''}`}
        subtitle={`Specimen: ${resultTarget?.specimen_barcode ?? ''} · Ref: ${resultTarget?.reference_range ?? ''}`}
        onClose={() => setResultTarget(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={submitResult} className="space-y-4">
          <Field label="Measured Result Value" required>
            <input required className={inputClass} value={resultForm.resultValue} onChange={(e) => setResultForm({ ...resultForm, resultValue: e.target.value })} placeholder="e.g. 5.1 mmol/L or Negative" />
          </Field>
          <Field label="Result Flag" required>
            <select className={inputClass} value={resultForm.flag} onChange={(e) => setResultForm({ ...resultForm, flag: e.target.value })}>
              <option value="normal">Normal</option>
              <option value="abnormal">Abnormal</option>
              <option value="critical">Critical</option>
            </select>
          </Field>
          <Field label="Interpretation">
            <textarea rows={2} className={inputClass} value={resultForm.interpretation} onChange={(e) => setResultForm({ ...resultForm, interpretation: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setResultTarget(null)}>Cancel</Button>
            <Button type="submit">Save Result</Button>
          </div>
        </form>
      </Modal>

      {/* Log QC Modal */}
      <Modal open={showQcModal} title="Log Analyzer Quality Control Run" onClose={() => setShowQcModal(false)} maxWidth="max-w-md">
        <form onSubmit={submitQc} className="space-y-4">
          <Field label="Analyzer / Instrument" required>
            <input required className={inputClass} value={qcForm.analyzerName} onChange={(e) => setQcForm({ ...qcForm, analyzerName: e.target.value })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Category" required>
              <select className={inputClass} value={qcForm.testCategory} onChange={(e) => setQcForm({ ...qcForm, testCategory: e.target.value })}>
                <option value="Hematology">Hematology</option>
                <option value="Biochemistry">Biochemistry</option>
                <option value="Microbiology">Microbiology</option>
                <option value="Parasitology">Parasitology</option>
              </select>
            </Field>
            <Field label="Control Level" required>
              <select className={inputClass} value={qcForm.controlLevel} onChange={(e) => setQcForm({ ...qcForm, controlLevel: e.target.value })}>
                <option value="Normal Control">Normal Control</option>
                <option value="Low Control">Low Control</option>
                <option value="High Control">High Control</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Measured Value" required>
              <input required className={inputClass} value={qcForm.measuredValue} onChange={(e) => setQcForm({ ...qcForm, measuredValue: e.target.value })} placeholder="e.g. 6.9 x10^9/L" />
            </Field>
            <Field label="Expected Range" required>
              <input required className={inputClass} value={qcForm.expectedRange} onChange={(e) => setQcForm({ ...qcForm, expectedRange: e.target.value })} placeholder="e.g. 5.5 - 8.2" />
            </Field>
          </div>
          <Field label="QC Outcome" required>
            <select className={inputClass} value={qcForm.status} onChange={(e) => setQcForm({ ...qcForm, status: e.target.value })}>
              <option value="pass">Pass (Within Control Limits)</option>
              <option value="fail">Fail (Requires Recalibration)</option>
            </select>
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowQcModal(false)}>Cancel</Button>
            <Button type="submit">Save QC Record</Button>
          </div>
        </form>
      </Modal>

      {/* Add Lab Test Modal */}
      <Modal open={showTestModal} title="Add Laboratory Test to Catalogue" onClose={() => setShowTestModal(false)} maxWidth="max-w-md">
        <form onSubmit={submitNewTest} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Test Code" required>
              <input required className={inputClass} value={testForm.code} onChange={(e) => setTestForm({ ...testForm, code: e.target.value.toUpperCase() })} placeholder="e.g. LFT-01" />
            </Field>
            <Field label="Category" required>
              <select className={inputClass} value={testForm.category} onChange={(e) => setTestForm({ ...testForm, category: e.target.value })}>
                <option value="Hematology">Hematology</option>
                <option value="Biochemistry">Biochemistry</option>
                <option value="Microbiology">Microbiology</option>
                <option value="Parasitology">Parasitology</option>
                <option value="Serology">Serology</option>
                <option value="Urinalysis">Urinalysis</option>
              </select>
            </Field>
          </div>
          <Field label="Test Name" required>
            <input required className={inputClass} value={testForm.name} onChange={(e) => setTestForm({ ...testForm, name: e.target.value })} placeholder="e.g. Liver Function Panel (ALT/AST)" />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Sample Type" required>
              <input required className={inputClass} value={testForm.sampleType} onChange={(e) => setTestForm({ ...testForm, sampleType: e.target.value })} />
            </Field>
            <Field label={`Fee (${currency})`} required>
              <input type="number" min={0} required className={inputClass} value={testForm.priceUgx} onChange={(e) => setTestForm({ ...testForm, priceUgx: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Reference Range">
              <input className={inputClass} value={testForm.referenceRange} onChange={(e) => setTestForm({ ...testForm, referenceRange: e.target.value })} placeholder="e.g. 7 - 56" />
            </Field>
            <Field label="Unit">
              <input className={inputClass} value={testForm.unit} onChange={(e) => setTestForm({ ...testForm, unit: e.target.value })} placeholder="e.g. U/L" />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowTestModal(false)}>Cancel</Button>
            <Button type="submit">Add Test</Button>
          </div>
        </form>
      </Modal>

      {/* Reject Specimen / Order Modal */}
      <Modal
        open={!!rejectTarget}
        title={`Reject Specimen / Order · ${rejectTarget?.test_name ?? ''}`}
        subtitle={rejectTarget ? `${rejectTarget.patient_name} (${rejectTarget.mrn})` : undefined}
        onClose={() => setRejectTarget(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={submitRejectOrder} className="space-y-4">
          <Field label="Specimen Rejection / Cancellation Reason" required>
            <textarea
              required
              rows={3}
              className={inputClass}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button type="submit">Confirm Specimen Rejection</Button>
          </div>
        </form>
      </Modal>

      {/* Printable Verified Lab Report Modal */}
      <Modal
        open={!!reportTarget}
        title="Verified Laboratory Investigation Report"
        onClose={() => setReportTarget(null)}
        maxWidth="max-w-lg"
      >
        {reportTarget && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3 pb-3 border-b border-[#C7D0CC] dark:border-[#26463A]">
              <img src={NVA_LOGO_URL} alt="NVA Digital Health Solutions" className="h-12 w-auto object-contain rounded bg-white" />
              <div>
                <div className="font-display font-bold text-sm text-[#123F30] dark:text-[#ECFDF5]">NVA Digital Health Solutions · LIMS Report</div>
                <div className="text-[#55665E] dark:text-[#B4C8BE]">Authorized Diagnostic Release · Better Care. Healthier Tomorrow.</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A]">
              <div>
                <div className="text-[#55665E] dark:text-[#B4C8BE]">Patient Name</div>
                <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{reportTarget.patient_name}</div>
                <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{reportTarget.mrn}</div>
              </div>
              <div>
                <div className="text-[#55665E] dark:text-[#B4C8BE]">Specimen Barcode</div>
                <div className="font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5]">{reportTarget.specimen_barcode || 'N/A'}</div>
                <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{reportTarget.sample_type}</div>
              </div>
            </div>

            <div className="p-4 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">{reportTarget.test_name}</span>
                <StatusText status={reportTarget.flag || 'normal'} />
              </div>
              <div className="font-mono text-base font-bold text-[#24332C] dark:text-[#F2FBF6]">
                {reportTarget.result_value} <span className="text-xs font-normal text-[#55665E] dark:text-[#B4C8BE]">{reportTarget.unit}</span>
              </div>
              <div className="text-[#55665E] dark:text-[#B4C8BE]">
                Reference Range: <span className="font-mono">{reportTarget.reference_range} {reportTarget.unit}</span>
              </div>
              {reportTarget.interpretation && (
                <div className="pt-2 border-t border-[#C7D0CC] dark:border-[#26463A] text-[#24332C] dark:text-[#F2FBF6]">
                  <span className="font-semibold">Interpretation: </span>
                  {reportTarget.interpretation}
                </div>
              )}
              <div className="pt-2 border-t border-[#C7D0CC] dark:border-[#26463A] flex justify-between text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                <span>Ordered by: {reportTarget.ordered_by_name || 'Clinician'}</span>
                <span>Verified by: {reportTarget.verified_by_name || 'Lab Verifier'}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 no-print">
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" />
                Print Lab Report
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
