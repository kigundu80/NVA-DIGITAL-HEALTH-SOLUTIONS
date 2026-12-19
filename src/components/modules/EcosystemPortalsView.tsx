import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  CalendarPlus,
  CheckCircle2,
  Database,
  Download,
  FilePlus2,
  FlaskConical,
  Handshake,
  HeartHandshake,
  Lightbulb,
  MapPin,
  Microscope,
  Package,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiRequest } from '../../lib/api.ts';
import { formatUgx, type ModuleKey } from '../../lib/roles.ts';
import {
  Banner,
  Button,
  CenterDonutChart,
  DataTableShell,
  DetailKeyValue,
  EmptyState,
  Field,
  MetricTile,
  Modal,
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

export type EcosystemPortalMode = 'partners_portal' | 'research_portal' | 'communities_portal';

export function EcosystemPortalsView({
  mode,
  currency,
  facilityName,
  onNavigate,
}: {
  mode: EcosystemPortalMode;
  currency: string;
  facilityName: string;
  onNavigate: (mod: ModuleKey) => void;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [partnerTab, setPartnerTab] = useState('directory');
  const [researchTab, setResearchTab] = useState('studies');
  const [communityTab, setCommunityTab] = useState('programs');

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Modals
  const [showPartnerModal, setShowPartnerModal] = useState(false);
  const [partnerForm, setPartnerForm] = useState({
    name: '',
    partnerType: 'Pharmaceutical Supplier',
    registrationNo: '',
    contactPerson: '',
    email: '',
    phone: '',
    country: 'Uganda',
    slaLeadDays: '3',
    paymentTerms: 'Net 30',
  });

  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [catalogForm, setCatalogForm] = useState({
    partnerId: '',
    itemCode: '',
    itemName: '',
    category: 'Pharmaceuticals',
    unit: 'Box',
    unitPriceUgx: '25000',
    leadTimeDays: '2',
    minOrderQty: '5',
  });

  const [showShipmentModal, setShowShipmentModal] = useState(false);
  const [shipmentForm, setShipmentForm] = useState({
    partnerId: '',
    trackingNumber: '',
    itemsSummary: '',
    totalValueUgx: '1000000',
    dispatchDate: new Date().toISOString().slice(0, 10),
    expectedDeliveryDate: new Date(Date.now() + 3 * 86400 * 1000).toISOString().slice(0, 10),
    notes: '',
  });

  const [showCollabModal, setShowCollabModal] = useState(false);
  const [collabForm, setCollabForm] = useState({
    partnerId: '',
    title: '',
    category: 'Supply Contract',
    referenceAmountUgx: '5000000',
    dueDate: new Date(Date.now() + 30 * 86400 * 1000).toISOString().slice(0, 10),
    notes: '',
  });

  const [showStudyModal, setShowStudyModal] = useState(false);
  const [studyForm, setStudyForm] = useState({
    studyCode: '',
    title: '',
    principalInvestigator: '',
    domain: 'Clinical Outcomes',
    ethicsApprovalNo: '',
    sampleSizeTarget: '300',
    startDate: new Date().toISOString().slice(0, 10),
    summary: '',
  });

  const [showDatasetModal, setShowDatasetModal] = useState(false);
  const [datasetForm, setDatasetForm] = useState({
    studyId: '',
    title: '',
    sourceModule: 'EHR Encounters',
    anonymizationLevel: 'Aggregate K-Anonymous',
    recordCount: '250',
  });

  const [showProposalModal, setShowProposalModal] = useState(false);
  const [proposalForm, setProposalForm] = useState({
    title: '',
    proposerName: '',
    category: 'Clinical Decision Support',
    stage: 'sandbox',
    impactScore: '90',
    description: '',
  });

  const [showProgramModal, setShowProgramModal] = useState(false);
  const [programForm, setProgramForm] = useState({
    programCode: '',
    title: '',
    category: 'Immunization',
    districtRegion: '',
    coordinatorName: '',
    targetBeneficiaries: '1000',
    startDate: new Date().toISOString().slice(0, 10),
    summary: '',
  });

  const [showEventModal, setShowEventModal] = useState(false);
  const [eventForm, setEventForm] = useState({
    programId: '',
    title: '',
    location: '',
    eventDate: new Date(Date.now() + 5 * 86400 * 1000).toISOString().slice(0, 10),
    timeWindow: '09:00 - 15:00',
    leadChwName: '',
  });

  const [showReferralModal, setShowReferralModal] = useState(false);
  const [referralForm, setReferralForm] = useState({
    programId: '',
    villageParish: '',
    ageGroup: 'Adult (25-59)',
    urgency: 'Priority',
    chiefComplaint: '',
    chwName: '',
    notes: '',
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const endpoint =
        mode === 'partners_portal'
          ? '/api/ecosystem/partners/overview'
          : mode === 'research_portal'
            ? '/api/ecosystem/research/overview'
            : '/api/ecosystem/communities/overview';
      const res = await apiRequest(endpoint);
      setData(res);
      if (mode === 'partners_portal' && res.partners?.[0]?.id) {
        const pid = String(res.partners[0].id);
        setCatalogForm((prev) => ({ ...prev, partnerId: prev.partnerId || pid }));
        setShipmentForm((prev) => ({ ...prev, partnerId: prev.partnerId || pid }));
        setCollabForm((prev) => ({ ...prev, partnerId: prev.partnerId || pid }));
      }
      if (mode === 'research_portal' && res.studies?.[0]?.id) {
        const sid = String(res.studies[0].id);
        setDatasetForm((prev) => ({ ...prev, studyId: prev.studyId || sid }));
      }
      if (mode === 'communities_portal' && res.programs?.[0]?.id) {
        const prId = String(res.programs[0].id);
        setEventForm((prev) => ({ ...prev, programId: prev.programId || prId }));
        setReferralForm((prev) => ({ ...prev, programId: prev.programId || prId }));
      }
    } catch (err: any) {
      setError(err.message || 'Unable to load ecosystem portal.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelectedId(null);
    setSearch('');
    load();
  }, [mode]);

  const partners = data?.partners ?? [];
  const catalog = data?.catalog ?? [];
  const shipments = data?.shipments ?? [];
  const collaborations = data?.collaborations ?? [];
  const purchaseOrders = data?.purchaseOrders ?? [];

  const studies = data?.studies ?? [];
  const datasets = data?.datasets ?? [];
  const proposals = data?.proposals ?? [];
  const insights = data?.anonymizedInsights ?? {
    totalCohortPatients: 0,
    totalEncounters: 0,
    totalPrescriptions: 0,
    genderDistribution: [],
    topDiagnoses: [],
    labStatusMix: [],
  };

  const programs = data?.programs ?? [];
  const events = data?.events ?? [];
  const referrals = data?.referrals ?? [];

  const filteredPartners = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return partners;
    return partners.filter(
      (p: any) =>
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.partnerType || '').toLowerCase().includes(q) ||
        String(p.contactPerson || '').toLowerCase().includes(q),
    );
  }, [partners, search]);

  const filteredStudies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return studies;
    return studies.filter(
      (s: any) =>
        String(s.title || '').toLowerCase().includes(q) ||
        String(s.studyCode || '').toLowerCase().includes(q) ||
        String(s.domain || '').toLowerCase().includes(q),
    );
  }, [studies, search]);

  const filteredPrograms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return programs;
    return programs.filter(
      (p: any) =>
        String(p.title || '').toLowerCase().includes(q) ||
        String(p.districtRegion || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q),
    );
  }, [programs, search]);

  const partnerPager = usePagination(filteredPartners, 8);
  const catalogPager = usePagination(catalog, 8);
  const shipmentPager = usePagination(shipments, 8);
  const studyPager = usePagination(filteredStudies, 8);
  const programPager = usePagination(filteredPrograms, 8);
  const referralPager = usePagination(referrals, 8);

  const selectedPartner = useMemo(
    () => filteredPartners.find((p: any) => p.id === selectedId) ?? filteredPartners[0] ?? null,
    [filteredPartners, selectedId],
  );
  const selectedStudy = useMemo(
    () => filteredStudies.find((s: any) => s.id === selectedId) ?? filteredStudies[0] ?? null,
    [filteredStudies, selectedId],
  );
  const selectedProgram = useMemo(
    () => filteredPrograms.find((p: any) => p.id === selectedId) ?? filteredPrograms[0] ?? null,
    [filteredPrograms, selectedId],
  );

  if (loading && !data) {
    return <div className="h-64 bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl animate-pulse" />;
  }

  // ─── Action Handlers ──────────────────────────────────────────────────────
  const submitPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/ecosystem/partners/organisations', { method: 'POST', body: partnerForm });
      setNotice(`Partner organisation "${partnerForm.name}" registered.`);
      setShowPartnerModal(false);
      setPartnerForm({
        name: '',
        partnerType: 'Pharmaceutical Supplier',
        registrationNo: '',
        contactPerson: '',
        email: '',
        phone: '',
        country: 'Uganda',
        slaLeadDays: '3',
        paymentTerms: 'Net 30',
      });
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitCatalog = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/ecosystem/partners/catalog', { method: 'POST', body: catalogForm });
      setNotice(`Added "${catalogForm.itemName}" to shared partner supply catalogue.`);
      setShowCatalogModal(false);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/ecosystem/partners/shipments', { method: 'POST', body: shipmentForm });
      setNotice(`Shipment ${shipmentForm.trackingNumber} dispatched and logged.`);
      setShowShipmentModal(false);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const updateShipmentStatus = async (id: number, status: string) => {
    try {
      await apiRequest(`/api/ecosystem/partners/shipments/${id}/status`, {
        method: 'PATCH',
        body: { status },
      });
      setNotice(`Shipment status updated to ${status.replace('_', ' ')}.`);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitCollab = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/ecosystem/partners/collaborations', { method: 'POST', body: collabForm });
      setNotice(`Collaboration agreement "${collabForm.title}" recorded.`);
      setShowCollabModal(false);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitStudy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/ecosystem/research/studies', { method: 'POST', body: studyForm });
      setNotice(`Research protocol "${studyForm.title}" registered.`);
      setShowStudyModal(false);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const advanceStudy = async (id: number, status: string, enrolledCount?: number) => {
    try {
      await apiRequest(`/api/ecosystem/research/studies/${id}/status`, {
        method: 'PATCH',
        body: { status, enrolledCount },
      });
      setNotice('Research study updated.');
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitDataset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/ecosystem/research/datasets', { method: 'POST', body: datasetForm });
      setNotice(`De-identified dataset "${datasetForm.title}" approved for export.`);
      setShowDatasetModal(false);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const downloadAnonymizedCsv = () => {
    const rows = [
      ['Metric', 'Category', 'Aggregate Count'],
      ['Total De-Identified Cohort', 'Patients', String(insights.totalCohortPatients)],
      ['Clinical Encounters', 'EHR', String(insights.totalEncounters)],
      ['Prescriptions Issued', 'Pharmacy', String(insights.totalPrescriptions)],
      ...(insights.genderDistribution ?? []).map((g: any) => ['Gender Split', g.gender, String(g.count)]),
      ...(insights.topDiagnoses ?? []).map((d: any) => [
        'Diagnosis Trend',
        `${d.diagnosis}${d.icdCode ? ` (${d.icdCode})` : ''}`,
        String(d.count),
      ]),
    ];
    const csv = rows.map((r) => r.map((v: unknown) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nva-anonymized-research-metrics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Exported anonymized aggregate research CSV (zero patient PII).');
  };

  const submitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/ecosystem/research/proposals', { method: 'POST', body: proposalForm });
      setNotice(`Innovation proposal "${proposalForm.title}" submitted.`);
      setShowProposalModal(false);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const advanceProposal = async (id: number, stage: string) => {
    try {
      await apiRequest(`/api/ecosystem/research/proposals/${id}/stage`, {
        method: 'PATCH',
        body: { stage },
      });
      setNotice(`Innovation stage updated to ${stage.replace('_', ' ')}.`);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/ecosystem/communities/programs', { method: 'POST', body: programForm });
      setNotice(`Community program "${programForm.title}" launched.`);
      setShowProgramModal(false);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/ecosystem/communities/events', { method: 'POST', body: eventForm });
      setNotice(`Outreach event "${eventForm.title}" scheduled.`);
      setShowEventModal(false);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const markEventCompleted = async (ev: any) => {
    try {
      await apiRequest(`/api/ecosystem/communities/events/${ev.id}`, {
        method: 'PATCH',
        body: {
          status: 'completed',
          screenedCount: Number(ev.screenedCount || 0) + 25,
        },
      });
      setNotice(`Updated outreach telemetry for ${ev.title}.`);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const submitReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/ecosystem/communities/referrals', { method: 'POST', body: referralForm });
      setNotice('Community health worker referral logged for clinic intake.');
      setShowReferralModal(false);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const updateReferralStatus = async (id: number, status: string) => {
    try {
      await apiRequest(`/api/ecosystem/communities/referrals/${id}/status`, {
        method: 'PATCH',
        body: { status },
      });
      setNotice(`Referral status moved to ${status.replace('_', ' ')}.`);
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // ─── PORTAL 1: PARTNERS & SUPPLIERS ───────────────────────────────────────
  if (mode === 'partners_portal') {
    const activePartnersCount = partners.filter((p: any) => p.status === 'active').length;
    const inTransitShipments = shipments.filter((s: any) => ['dispatched', 'in_transit'].includes(s.status)).length;
    const totalCollabUgx = collaborations.reduce((s: number, c: any) => s + Number(c.referenceAmountUgx || 0), 0);

    const partnerMixData = Object.entries(
      partners.reduce((acc: Record<string, number>, p: any) => {
        const k = p.partnerType || 'Supplier';
        acc[k] = (acc[k] || 0) + 1;
        return acc;
      }, {}),
    ).map(([name, value]) => ({ name, value: Number(value) }));

    return (
      <div className="space-y-6">
        <PageHeader
          title="Partners & Suppliers Portal"
          subtitle={`Collaboration for better healthcare · ${facilityName} supply chain, cold-chain SLAs, and partner fulfillment`}
          icon={Handshake}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={load}>
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </Button>
              <Button size="sm" onClick={() => setShowPartnerModal(true)}>
                <Plus className="h-3.5 w-3.5" /> Register Partner
              </Button>
            </div>
          }
        />

        {error && <Banner type="error" message={error} />}
        {notice && <Banner type="success" message={notice} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <MetricTile label="Connected Partners" value={partners.length} icon={Handshake} variant="forest" meta={`${activePartnersCount} verified active`} />
          <MetricTile label="Shared Supply Items" value={catalog.length} icon={Package} variant="leaf" meta="Live contract catalogue" />
          <MetricTile label="Active Shipments" value={inTransitShipments} icon={Truck} variant="warning" meta={`${shipments.length} total dispatches`} />
          <MetricTile label="Purchase Orders" value={purchaseOrders.length} icon={Building2} variant="sage" meta="Linked facility procurement" />
          <MetricTile label="Collaboration Value" value={formatUgx(totalCollabUgx, currency)} icon={ShieldCheck} variant="forest" meta={`${collaborations.length} active agreements`} />
        </div>

        <SegmentedTabs
          value={partnerTab}
          onChange={setPartnerTab}
          tabs={[
            { id: 'directory', label: `Partner Organisations (${partners.length})` },
            { id: 'catalog', label: `Shared Supply Catalogue (${catalog.length})` },
            { id: 'shipments', label: `Shipments & Dispatch (${shipments.length})` },
            { id: 'collaborations', label: `Agreements & POs (${collaborations.length})` },
          ]}
        />

        {partnerTab === 'directory' && (
          <>
            <SearchFilterBar
              search={search}
              onSearchChange={setSearch}
              placeholder="Search partner organisation, type, or contact person..."
              actions={
                <Button size="sm" onClick={() => setShowPartnerModal(true)}>
                  <Plus className="h-3.5 w-3.5" /> Add Partner
                </Button>
              }
            />

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-8">
                <Surface className="p-5">
                  <SectionHeader
                    tone="forest"
                    icon={Handshake}
                    title="Verified Healthcare Partners & Suppliers"
                    subtitle="Select any partner row to inspect SLA terms, credentials, and catalogue links"
                  />
                  {filteredPartners.length === 0 ? (
                    <EmptyState title="No partners registered" description="Register pharmaceutical, lab reagent, or logistics partners to begin collaboration." />
                  ) : (
                    <>
                      <DataTableShell>
                        <table className="nva-table">
                          <thead>
                            <tr>
                              <th>Organisation</th>
                              <th>Partner Type</th>
                              <th>Contact</th>
                              <th>SLA</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {partnerPager.paginated.map((p: any) => (
                              <tr
                                key={p.id}
                                data-selected={selectedPartner?.id === p.id ? 'true' : undefined}
                                className="cursor-pointer"
                                onClick={() => setSelectedId(p.id)}
                              >
                                <td className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{p.name}</td>
                                <td>{p.partnerType}</td>
                                <td className="text-xs">{p.contactPerson} · {p.phone}</td>
                                <td className="font-mono text-xs">{p.slaLeadDays}d · {p.paymentTerms}</td>
                                <td><StatusText status={p.status} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </DataTableShell>
                      <div className="mt-3">
                        <TablePagination {...partnerPager} onPageChange={partnerPager.setPage} />
                      </div>
                    </>
                  )}
                </Surface>
              </div>

              <div className="xl:col-span-4 space-y-5 xl:sticky xl:top-4">
                <Surface className="p-5">
                  <SectionHeader
                    tone="forest"
                    icon={Building2}
                    title="Partner Details"
                    subtitle={selectedPartner ? selectedPartner.name : 'Select a partner'}
                  />
                  {selectedPartner ? (
                    <div className="space-y-4">
                      <DetailKeyValue
                        items={[
                          { label: 'Organisation', value: selectedPartner.name },
                          { label: 'Category', value: selectedPartner.partnerType },
                          { label: 'License / Reg', value: selectedPartner.registrationNo || 'Pending verification' },
                          { label: 'Contact Lead', value: selectedPartner.contactPerson },
                          { label: 'Email', value: selectedPartner.email },
                          { label: 'Phone', value: selectedPartner.phone },
                          { label: 'SLA Lead Time', value: `${selectedPartner.slaLeadDays} day(s)` },
                          { label: 'Payment Terms', value: selectedPartner.paymentTerms },
                        ]}
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#C7D0CC]/60 dark:border-[#26463A]/60">
                        <Button size="sm" onClick={() => setShowShipmentModal(true)}>
                          <Truck className="h-3.5 w-3.5" /> Log Dispatch
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setShowCatalogModal(true)}>
                          <Plus className="h-3.5 w-3.5" /> Add Item
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <EmptyState title="No partner selected" description="Click any partner row to inspect details." />
                  )}
                </Surface>

                <Surface className="p-5">
                  <SectionHeader tone="leaf" icon={Activity} title="Partner Network Mix" />
                  <CenterDonutChart data={partnerMixData} centerValue={partners.length} centerLabel="Partners" />
                </Surface>
              </div>
            </div>
          </>
        )}

        {partnerTab === 'catalog' && (
          <Surface className="p-5">
            <SectionHeader
              tone="forest"
              icon={Package}
              title="Shared Partner Supply Catalogue"
              action={
                <Button variant="secondary" size="xs" onClick={() => setShowCatalogModal(true)}>
                  <Plus className="h-3.5 w-3.5" /> Add Catalogue Item
                </Button>
              }
            />
            <DataTableShell>
              <table className="nva-table">
                <thead>
                  <tr>
                    <th>SKU Code</th>
                    <th>Item Name</th>
                    <th>Category</th>
                    <th>Unit</th>
                    <th>Unit Price</th>
                    <th>Lead Time</th>
                    <th>Min Order</th>
                  </tr>
                </thead>
                <tbody>
                  {catalogPager.paginated.map((it: any) => (
                    <tr key={it.id}>
                      <td className="font-mono text-xs">{it.itemCode}</td>
                      <td className="font-medium">{it.itemName}</td>
                      <td>{it.category}</td>
                      <td>{it.unit}</td>
                      <td className="font-mono">{formatUgx(it.unitPriceUgx, currency)}</td>
                      <td>{it.leadTimeDays} day(s)</td>
                      <td className="font-mono">{it.minOrderQty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTableShell>
            <div className="mt-3">
              <TablePagination {...catalogPager} onPageChange={catalogPager.setPage} />
            </div>
          </Surface>
        )}

        {partnerTab === 'shipments' && (
          <Surface className="p-5">
            <SectionHeader
              tone="forest"
              icon={Truck}
              title="Partner Dispatch & Cold-Chain Shipments"
              action={
                <Button variant="secondary" size="xs" onClick={() => setShowShipmentModal(true)}>
                  <Plus className="h-3.5 w-3.5" /> Dispatch Shipment
                </Button>
              }
            />
            <DataTableShell>
              <table className="nva-table">
                <thead>
                  <tr>
                    <th>Tracking #</th>
                    <th>Items Summary</th>
                    <th>Value</th>
                    <th>Expected Date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {shipmentPager.paginated.map((sh: any) => (
                    <tr key={sh.id}>
                      <td className="font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5]">{sh.trackingNumber}</td>
                      <td className="text-xs">{sh.itemsSummary}</td>
                      <td className="font-mono">{formatUgx(sh.totalValueUgx, currency)}</td>
                      <td className="font-mono text-xs">{sh.expectedDeliveryDate}</td>
                      <td><StatusText status={sh.status} /></td>
                      <td>
                        <div className="flex flex-wrap gap-1.5">
                          {sh.status !== 'delivered' && (
                            <Button size="xs" variant="outline" onClick={() => updateShipmentStatus(sh.id, 'delivered')}>
                              Mark Delivered
                            </Button>
                          )}
                          {sh.status === 'dispatched' && (
                            <Button size="xs" variant="ghost" onClick={() => updateShipmentStatus(sh.id, 'in_transit')}>
                              In Transit
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTableShell>
            <div className="mt-3">
              <TablePagination {...shipmentPager} onPageChange={shipmentPager.setPage} />
            </div>
          </Surface>
        )}

        {partnerTab === 'collaborations' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <Surface className="p-5">
                <SectionHeader
                  tone="forest"
                  icon={ShieldCheck}
                  title="Supply Contracts & Partner Collaborations"
                  action={
                    <Button variant="secondary" size="xs" onClick={() => setShowCollabModal(true)}>
                      <Plus className="h-3.5 w-3.5" /> New Agreement
                    </Button>
                  }
                />
                <DataTableShell>
                  <table className="nva-table">
                    <thead>
                      <tr>
                        <th>Agreement Title</th>
                        <th>Category</th>
                        <th>Value</th>
                        <th>Target Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {collaborations.map((c: any) => (
                        <tr key={c.id}>
                          <td className="font-medium">{c.title}</td>
                          <td>{c.category}</td>
                          <td className="font-mono">{formatUgx(c.referenceAmountUgx, currency)}</td>
                          <td className="font-mono text-xs">{c.dueDate || 'Ongoing'}</td>
                          <td><StatusText status={c.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </DataTableShell>
              </Surface>
            </div>
            <div className="lg:col-span-5">
              <Surface className="p-5">
                <SectionHeader
                  tone="leaf"
                  icon={Package}
                  title="Recent Facility Purchase Orders"
                  action={
                    <Button variant="ghost" size="xs" className="text-white hover:bg-white/15" onClick={() => onNavigate('pharmacy')}>
                      Open Pharmacy Procurement →
                    </Button>
                  }
                />
                {purchaseOrders.length === 0 ? (
                  <EmptyState title="No purchase orders yet" description="Create purchase orders inside Pharmacy Procurement or log a shipment directly." />
                ) : (
                  <DataTableShell>
                    <table className="nva-table">
                      <thead>
                        <tr>
                          <th>PO #</th>
                          <th>Total</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {purchaseOrders.map((po: any) => (
                          <tr key={po.id}>
                            <td className="font-mono font-medium">{po.poNumber}</td>
                            <td className="font-mono">{formatUgx(po.totalAmountUgx, currency)}</td>
                            <td><StatusText status={po.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </DataTableShell>
                )}
              </Surface>
            </div>
          </div>
        )}

        <QuickActionsPanel
          title="Partner & Supply Quick Actions"
          layout="strip"
          headerTone="leaf"
          actions={[
            { label: 'Register Partner', icon: Handshake, onClick: () => setShowPartnerModal(true) },
            { label: 'Add Supply Item', icon: Package, onClick: () => setShowCatalogModal(true) },
            { label: 'Dispatch Shipment', icon: Truck, onClick: () => setShowShipmentModal(true) },
            { label: 'New Collaboration SLA', icon: ShieldCheck, onClick: () => setShowCollabModal(true) },
          ]}
        />

        {/* Modals */}
        <Modal open={showPartnerModal} onClose={() => setShowPartnerModal(false)} title="Register Partner / Supplier Organisation">
          <form onSubmit={submitPartner} className="space-y-3">
            <Field label="Organisation Name" required>
              <input className={inputClass} required value={partnerForm.name} onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })} placeholder="e.g. Nile Medical Supplies Ltd" />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Partner Category" required>
                <select className={inputClass} value={partnerForm.partnerType} onChange={(e) => setPartnerForm({ ...partnerForm, partnerType: e.target.value })}>
                  <option>Pharmaceutical Supplier</option>
                  <option>Diagnostic Partner</option>
                  <option>Medical Equipment</option>
                  <option>Insurance Partner</option>
                  <option>NGO & Logistics</option>
                </select>
              </Field>
              <Field label="Regulatory / NDA Reg #">
                <input className={inputClass} value={partnerForm.registrationNo} onChange={(e) => setPartnerForm({ ...partnerForm, registrationNo: e.target.value })} placeholder="NDA-SUP-..." />
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Contact Person" required>
                <input className={inputClass} required value={partnerForm.contactPerson} onChange={(e) => setPartnerForm({ ...partnerForm, contactPerson: e.target.value })} />
              </Field>
              <Field label="Phone" required>
                <input className={inputClass} required value={partnerForm.phone} onChange={(e) => setPartnerForm({ ...partnerForm, phone: e.target.value })} placeholder="+256 7..." />
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label="Email" required>
                <input type="email" className={inputClass} required value={partnerForm.email} onChange={(e) => setPartnerForm({ ...partnerForm, email: e.target.value })} />
              </Field>
              <Field label="SLA Lead Days" required>
                <input type="number" min="1" className={inputClass} required value={partnerForm.slaLeadDays} onChange={(e) => setPartnerForm({ ...partnerForm, slaLeadDays: e.target.value })} />
              </Field>
              <Field label="Payment Terms" required>
                <input className={inputClass} required value={partnerForm.paymentTerms} onChange={(e) => setPartnerForm({ ...partnerForm, paymentTerms: e.target.value })} />
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowPartnerModal(false)}>Cancel</Button>
              <Button type="submit">Save Partner</Button>
            </div>
          </form>
        </Modal>

        <Modal open={showCatalogModal} onClose={() => setShowCatalogModal(false)} title="Publish Shared Supply Catalogue Item">
          <form onSubmit={submitCatalog} className="space-y-3">
            <Field label="Partner / Supplier" required>
              <select className={inputClass} required value={catalogForm.partnerId} onChange={(e) => setCatalogForm({ ...catalogForm, partnerId: e.target.value })}>
                <option value="">Select partner...</option>
                {partners.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="SKU Code" required>
                <input className={inputClass} required value={catalogForm.itemCode} onChange={(e) => setCatalogForm({ ...catalogForm, itemCode: e.target.value })} placeholder="SUP-..." />
              </Field>
              <Field label="Category" required>
                <select className={inputClass} value={catalogForm.category} onChange={(e) => setCatalogForm({ ...catalogForm, category: e.target.value })}>
                  <option>Pharmaceuticals</option>
                  <option>Lab Reagents</option>
                  <option>Consumables</option>
                  <option>Medical Devices</option>
                  <option>Cold Chain</option>
                </select>
              </Field>
            </div>
            <Field label="Item Name & Strength" required>
              <input className={inputClass} required value={catalogForm.itemName} onChange={(e) => setCatalogForm({ ...catalogForm, itemName: e.target.value })} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label={`Unit Price (${currency})`} required>
                <input type="number" min="0" className={inputClass} required value={catalogForm.unitPriceUgx} onChange={(e) => setCatalogForm({ ...catalogForm, unitPriceUgx: e.target.value })} />
              </Field>
              <Field label="Unit" required>
                <input className={inputClass} required value={catalogForm.unit} onChange={(e) => setCatalogForm({ ...catalogForm, unit: e.target.value })} />
              </Field>
              <Field label="Lead Time (Days)" required>
                <input type="number" min="1" className={inputClass} required value={catalogForm.leadTimeDays} onChange={(e) => setCatalogForm({ ...catalogForm, leadTimeDays: e.target.value })} />
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowCatalogModal(false)}>Cancel</Button>
              <Button type="submit">Publish Item</Button>
            </div>
          </form>
        </Modal>

        <Modal open={showShipmentModal} onClose={() => setShowShipmentModal(false)} title="Dispatch Partner Shipment">
          <form onSubmit={submitShipment} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Partner / Supplier" required>
                <select className={inputClass} required value={shipmentForm.partnerId} onChange={(e) => setShipmentForm({ ...shipmentForm, partnerId: e.target.value })}>
                  <option value="">Select partner...</option>
                  {partners.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
              <Field label="Tracking Number" required>
                <input className={inputClass} required value={shipmentForm.trackingNumber} onChange={(e) => setShipmentForm({ ...shipmentForm, trackingNumber: e.target.value })} placeholder="SHP-2026-..." />
              </Field>
            </div>
            <Field label="Items & Quantities Summary" required>
              <input className={inputClass} required value={shipmentForm.itemsSummary} onChange={(e) => setShipmentForm({ ...shipmentForm, itemsSummary: e.target.value })} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label={`Total Value (${currency})`} required>
                <input type="number" min="0" className={inputClass} required value={shipmentForm.totalValueUgx} onChange={(e) => setShipmentForm({ ...shipmentForm, totalValueUgx: e.target.value })} />
              </Field>
              <Field label="Dispatch Date" required>
                <input type="date" className={inputClass} required value={shipmentForm.dispatchDate} onChange={(e) => setShipmentForm({ ...shipmentForm, dispatchDate: e.target.value })} />
              </Field>
              <Field label="Expected Delivery" required>
                <input type="date" className={inputClass} required value={shipmentForm.expectedDeliveryDate} onChange={(e) => setShipmentForm({ ...shipmentForm, expectedDeliveryDate: e.target.value })} />
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowShipmentModal(false)}>Cancel</Button>
              <Button type="submit">Dispatch Shipment</Button>
            </div>
          </form>
        </Modal>

        <Modal open={showCollabModal} onClose={() => setShowCollabModal(false)} title="Create Partner Collaboration Agreement">
          <form onSubmit={submitCollab} className="space-y-3">
            <Field label="Partner Organisation" required>
              <select className={inputClass} required value={collabForm.partnerId} onChange={(e) => setCollabForm({ ...collabForm, partnerId: e.target.value })}>
                <option value="">Select partner...</option>
                {partners.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
            <Field label="Agreement Title" required>
              <input className={inputClass} required value={collabForm.title} onChange={(e) => setCollabForm({ ...collabForm, title: e.target.value })} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label="Category" required>
                <select className={inputClass} value={collabForm.category} onChange={(e) => setCollabForm({ ...collabForm, category: e.target.value })}>
                  <option>Supply Contract</option>
                  <option>Cold-Chain SLA</option>
                  <option>Insurance Settlement</option>
                  <option>Co-Funded Campaign</option>
                </select>
              </Field>
              <Field label={`Amount (${currency})`} required>
                <input type="number" min="0" className={inputClass} required value={collabForm.referenceAmountUgx} onChange={(e) => setCollabForm({ ...collabForm, referenceAmountUgx: e.target.value })} />
              </Field>
              <Field label="Review / Due Date">
                <input type="date" className={inputClass} value={collabForm.dueDate} onChange={(e) => setCollabForm({ ...collabForm, dueDate: e.target.value })} />
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowCollabModal(false)}>Cancel</Button>
              <Button type="submit">Create Agreement</Button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // ─── PORTAL 2: RESEARCHERS & INNOVATORS ───────────────────────────────────
  if (mode === 'research_portal') {
    const activeStudiesCount = studies.filter((s: any) => s.status === 'active').length;
    const totalEnrolled = studies.reduce((s: number, st: any) => s + Number(st.enrolledCount || 0), 0);
    const genderChart = (insights.genderDistribution ?? []).map((g: any) => ({
      name: g.gender || 'Unspecified',
      value: Number(g.count || 0),
    }));
    const diagnosisBar = (insights.topDiagnoses ?? []).map((d: any) => ({
      name: String(d.icdCode || d.diagnosis || 'Dx').slice(0, 14),
      cases: Number(d.count || 0),
    }));

    return (
      <div className="space-y-6">
        <PageHeader
          title="Researchers & Innovators Portal"
          subtitle={`Advancing healthcare through innovation · De-identified population health analytics, IRB studies, and clinical pilots for ${facilityName}`}
          icon={Microscope}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={downloadAnonymizedCsv}>
                <Download className="h-3.5 w-3.5" /> Export Anonymized CSV
              </Button>
              <Button size="sm" onClick={() => setShowStudyModal(true)}>
                <Plus className="h-3.5 w-3.5" /> New Research Study
              </Button>
            </div>
          }
        />

        {error && <Banner type="error" message={error} />}
        {notice && <Banner type="success" message={notice} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <MetricTile label="IRB / Active Studies" value={studies.length} icon={Microscope} variant="forest" meta={`${activeStudiesCount} actively enrolling`} />
          <MetricTile label="Study Participants" value={totalEnrolled} icon={Users} variant="leaf" meta="De-identified cohort total" />
          <MetricTile label="Anonymized Datasets" value={datasets.length} icon={Database} variant="sage" meta="Zero PII exposed" />
          <MetricTile label="Innovation Pilots" value={proposals.length} icon={Lightbulb} variant="warning" meta="Sandbox & clinical pilots" />
          <MetricTile label="Clinical Encounters" value={insights.totalEncounters} icon={Activity} variant="forest" meta={`${insights.totalCohortPatients} cohort patients`} />
        </div>

        <SegmentedTabs
          value={researchTab}
          onChange={setResearchTab}
          tabs={[
            { id: 'studies', label: `Clinical Studies & IRB (${studies.length})` },
            { id: 'insights', label: 'De-Identified Surveillance' },
            { id: 'datasets', label: `Anonymized Datasets (${datasets.length})` },
            { id: 'innovations', label: `Innovation Sandbox (${proposals.length})` },
          ]}
        />

        {researchTab === 'studies' && (
          <>
            <SearchFilterBar
              search={search}
              onSearchChange={setSearch}
              placeholder="Search study code, title, or clinical domain..."
              actions={
                <Button size="sm" onClick={() => setShowStudyModal(true)}>
                  <Plus className="h-3.5 w-3.5" /> Register Study
                </Button>
              }
            />
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-8">
                <Surface className="p-5">
                  <SectionHeader
                    tone="forest"
                    icon={Microscope}
                    title="Ethics-Approved Studies & Clinical Trials"
                    subtitle="Select any study row to inspect enrollment target and ethics governance"
                  />
                  <DataTableShell>
                    <table className="nva-table">
                      <thead>
                        <tr>
                          <th>Study Code</th>
                          <th>Title</th>
                          <th>Domain</th>
                          <th>Enrolled</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {studyPager.paginated.map((st: any) => (
                          <tr
                            key={st.id}
                            data-selected={selectedStudy?.id === st.id ? 'true' : undefined}
                            className="cursor-pointer"
                            onClick={() => setSelectedId(st.id)}
                          >
                            <td className="font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5]">{st.studyCode}</td>
                            <td className="font-medium">{st.title}</td>
                            <td>{st.domain}</td>
                            <td className="font-mono text-xs">{st.enrolledCount} / {st.sampleSizeTarget}</td>
                            <td><StatusText status={st.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </DataTableShell>
                  <div className="mt-3">
                    <TablePagination {...studyPager} onPageChange={studyPager.setPage} />
                  </div>
                </Surface>
              </div>
              <div className="xl:col-span-4 xl:sticky xl:top-4">
                <Surface className="p-5">
                  <SectionHeader tone="forest" icon={FlaskConical} title="Study Protocol Details" />
                  {selectedStudy ? (
                    <div className="space-y-4">
                      <DetailKeyValue
                        items={[
                          { label: 'Code', value: selectedStudy.studyCode },
                          { label: 'Investigator', value: selectedStudy.principalInvestigator },
                          { label: 'Ethics / IRB #', value: selectedStudy.ethicsApprovalNo || 'Pending IRB' },
                          { label: 'Domain', value: selectedStudy.domain },
                          { label: 'Start Date', value: selectedStudy.startDate },
                          { label: 'Enrollment', value: `${selectedStudy.enrolledCount} / ${selectedStudy.sampleSizeTarget}` },
                          { label: 'Status', value: <StatusText status={selectedStudy.status} /> },
                        ]}
                      />
                      <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">{selectedStudy.summary}</p>
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-[#C7D0CC]/60 dark:border-[#26463A]/60">
                        <Button
                          size="xs"
                          onClick={() => advanceStudy(selectedStudy.id, 'active', Number(selectedStudy.enrolledCount || 0) + 10)}
                        >
                          +10 Cohort Enrolled
                        </Button>
                        {selectedStudy.status !== 'published' && (
                          <Button variant="outline" size="xs" onClick={() => advanceStudy(selectedStudy.id, 'published')}>
                            Mark Published
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <EmptyState title="Select a study" description="Click any study row to inspect protocol details." />
                  )}
                </Surface>
              </div>
            </div>
          </>
        )}

        {researchTab === 'insights' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7">
              <Surface className="p-5">
                <SectionHeader
                  tone="forest"
                  icon={Activity}
                  title="De-Identified ICD Diagnosis Surveillance"
                  subtitle="Aggregate non-PII diagnostic distribution computed directly from facility EHR records"
                />
                {diagnosisBar.length === 0 ? (
                  <EmptyState title="No diagnosis aggregates yet" description="Signed EHR diagnoses appear here in strictly anonymized aggregate form." />
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={diagnosisBar}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--nva-silver)" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--nva-muted)' }} />
                        <YAxis tick={{ fontSize: 11, fill: 'var(--nva-muted)' }} />
                        <Tooltip contentStyle={{ backgroundColor: 'var(--nva-surface)', borderColor: 'var(--nva-silver)', color: 'var(--nva-charcoal)', borderRadius: '10px', fontSize: '12px' }} />
                        <Bar dataKey="cases" fill="#398653" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Surface>
            </div>
            <div className="lg:col-span-5">
              <Surface className="p-5">
                <SectionHeader tone="leaf" icon={Users} title="Cohort Demographic Split" />
                <CenterDonutChart data={genderChart} centerValue={insights.totalCohortPatients} centerLabel="Patients" />
              </Surface>
            </div>
          </div>
        )}

        {researchTab === 'datasets' && (
          <Surface className="p-5">
            <SectionHeader
              tone="forest"
              icon={Database}
              title="De-Identified Research Datasets"
              action={
                <Button variant="secondary" size="xs" onClick={() => setShowDatasetModal(true)}>
                  <Plus className="h-3.5 w-3.5" /> Request Dataset
                </Button>
              }
            />
            <DataTableShell>
              <table className="nva-table">
                <thead>
                  <tr>
                    <th>Dataset Title</th>
                    <th>Source Module</th>
                    <th>Privacy Level</th>
                    <th>Records</th>
                    <th>Requested By</th>
                    <th>Status</th>
                    <th>Export</th>
                  </tr>
                </thead>
                <tbody>
                  {datasets.map((d: any) => (
                    <tr key={d.id}>
                      <td className="font-medium">{d.title}</td>
                      <td>{d.sourceModule}</td>
                      <td className="text-xs">{d.anonymizationLevel}</td>
                      <td className="font-mono">{d.recordCount}</td>
                      <td className="text-xs">{d.requestedBy}</td>
                      <td><StatusText status={d.accessStatus} /></td>
                      <td>
                        <Button size="xs" variant="outline" onClick={downloadAnonymizedCsv}>
                          <Download className="h-3 w-3" /> CSV
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTableShell>
          </Surface>
        )}

        {researchTab === 'innovations' && (
          <Surface className="p-5">
            <SectionHeader
              tone="forest"
              icon={Lightbulb}
              title="Health-Tech Innovation Proposals & Pilots"
              action={
                <Button variant="secondary" size="xs" onClick={() => setShowProposalModal(true)}>
                  <Plus className="h-3.5 w-3.5" /> Submit Innovation
                </Button>
              }
            />
            <DataTableShell>
              <table className="nva-table">
                <thead>
                  <tr>
                    <th>Innovation Title</th>
                    <th>Proposer</th>
                    <th>Category</th>
                    <th>Impact Score</th>
                    <th>Stage</th>
                    <th>Advance Stage</th>
                  </tr>
                </thead>
                <tbody>
                  {proposals.map((p: any) => (
                    <tr key={p.id}>
                      <td className="font-medium">{p.title}</td>
                      <td className="text-xs">{p.proposerName}</td>
                      <td>{p.category}</td>
                      <td className="font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5]">{p.impactScore}/100</td>
                      <td><StatusText status={p.stage} /></td>
                      <td>
                        <div className="flex gap-1.5">
                          {p.stage === 'sandbox' && (
                            <Button size="xs" variant="outline" onClick={() => advanceProposal(p.id, 'clinical_pilot')}>
                              Start Clinical Pilot
                            </Button>
                          )}
                          {p.stage === 'clinical_pilot' && (
                            <Button size="xs" onClick={() => advanceProposal(p.id, 'production')}>
                              Promote to Production
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTableShell>
          </Surface>
        )}

        <QuickActionsPanel
          title="Research & Innovation Quick Actions"
          layout="strip"
          headerTone="leaf"
          actions={[
            { label: 'New Study Protocol', icon: Microscope, onClick: () => setShowStudyModal(true) },
            { label: 'Request Anonymized Dataset', icon: Database, onClick: () => setShowDatasetModal(true) },
            { label: 'Submit Innovation Pilot', icon: Lightbulb, onClick: () => setShowProposalModal(true) },
            { label: 'Export Aggregate CSV', icon: Download, onClick: downloadAnonymizedCsv },
          ]}
        />

        {/* Research Modals */}
        <Modal open={showStudyModal} onClose={() => setShowStudyModal(false)} title="Register Clinical Research Study">
          <form onSubmit={submitStudy} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Study Code" required>
                <input className={inputClass} required value={studyForm.studyCode} onChange={(e) => setStudyForm({ ...studyForm, studyCode: e.target.value })} placeholder="NVA-IRB-2026-03" />
              </Field>
              <Field label="Domain" required>
                <select className={inputClass} value={studyForm.domain} onChange={(e) => setStudyForm({ ...studyForm, domain: e.target.value })}>
                  <option>Clinical Outcomes</option>
                  <option>Maternal Health</option>
                  <option>Infectious Disease</option>
                  <option>Pharmacy Outcomes</option>
                  <option>Digital Health AI</option>
                </select>
              </Field>
            </div>
            <Field label="Study Title" required>
              <input className={inputClass} required value={studyForm.title} onChange={(e) => setStudyForm({ ...studyForm, title: e.target.value })} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Principal Investigator" required>
                <input className={inputClass} required value={studyForm.principalInvestigator} onChange={(e) => setStudyForm({ ...studyForm, principalInvestigator: e.target.value })} />
              </Field>
              <Field label="Ethics / IRB Approval #">
                <input className={inputClass} value={studyForm.ethicsApprovalNo} onChange={(e) => setStudyForm({ ...studyForm, ethicsApprovalNo: e.target.value })} placeholder="UNCST-HS-..." />
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Target Cohort Size" required>
                <input type="number" min="5" className={inputClass} required value={studyForm.sampleSizeTarget} onChange={(e) => setStudyForm({ ...studyForm, sampleSizeTarget: e.target.value })} />
              </Field>
              <Field label="Start Date" required>
                <input type="date" className={inputClass} required value={studyForm.startDate} onChange={(e) => setStudyForm({ ...studyForm, startDate: e.target.value })} />
              </Field>
            </div>
            <Field label="Protocol Summary" required>
              <textarea rows={2} className={inputClass} required value={studyForm.summary} onChange={(e) => setStudyForm({ ...studyForm, summary: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowStudyModal(false)}>Cancel</Button>
              <Button type="submit">Register Study</Button>
            </div>
          </form>
        </Modal>

        <Modal open={showDatasetModal} onClose={() => setShowDatasetModal(false)} title="Request De-Identified Dataset">
          <form onSubmit={submitDataset} className="space-y-3">
            <Field label="Linked Study (Optional)">
              <select className={inputClass} value={datasetForm.studyId} onChange={(e) => setDatasetForm({ ...datasetForm, studyId: e.target.value })}>
                <option value="">General Epidemiological Cohort</option>
                {studies.map((s: any) => <option key={s.id} value={s.id}>{s.studyCode} — {s.title}</option>)}
              </select>
            </Field>
            <Field label="Dataset Title" required>
              <input className={inputClass} required value={datasetForm.title} onChange={(e) => setDatasetForm({ ...datasetForm, title: e.target.value })} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Source Module" required>
                <select className={inputClass} value={datasetForm.sourceModule} onChange={(e) => setDatasetForm({ ...datasetForm, sourceModule: e.target.value })}>
                  <option>EHR Encounters</option>
                  <option>Laboratory LIMS</option>
                  <option>Pharmacy FEFO</option>
                  <option>Admissions</option>
                </select>
              </Field>
              <Field label="Anonymization Standard" required>
                <select className={inputClass} value={datasetForm.anonymizationLevel} onChange={(e) => setDatasetForm({ ...datasetForm, anonymizationLevel: e.target.value })}>
                  <option>Aggregate K-Anonymous</option>
                  <option>De-Identified Cohort</option>
                </select>
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowDatasetModal(false)}>Cancel</Button>
              <Button type="submit">Generate Snapshot</Button>
            </div>
          </form>
        </Modal>

        <Modal open={showProposalModal} onClose={() => setShowProposalModal(false)} title="Submit Health-Tech Innovation Proposal">
          <form onSubmit={submitProposal} className="space-y-3">
            <Field label="Innovation Title" required>
              <input className={inputClass} required value={proposalForm.title} onChange={(e) => setProposalForm({ ...proposalForm, title: e.target.value })} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Lead Innovator" required>
                <input className={inputClass} required value={proposalForm.proposerName} onChange={(e) => setProposalForm({ ...proposalForm, proposerName: e.target.value })} />
              </Field>
              <Field label="Category" required>
                <select className={inputClass} value={proposalForm.category} onChange={(e) => setProposalForm({ ...proposalForm, category: e.target.value })}>
                  <option>Clinical Decision Support</option>
                  <option>Telehealth</option>
                  <option>Point-of-Care Lab</option>
                  <option>Supply Chain Automation</option>
                </select>
              </Field>
            </div>
            <Field label="Expected Clinical / Operational Impact" required>
              <textarea rows={2} className={inputClass} required value={proposalForm.description} onChange={(e) => setProposalForm({ ...proposalForm, description: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowProposalModal(false)}>Cancel</Button>
              <Button type="submit">Submit Proposal</Button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // ─── PORTAL 3: COMMUNITIES ────────────────────────────────────────────────
  const totalTarget = programs.reduce((s: number, p: any) => s + Number(p.targetBeneficiaries || 0), 0);
  const totalReached = programs.reduce((s: number, p: any) => s + Number(p.reachedBeneficiaries || 0), 0);
  const totalScreened = events.reduce((s: number, e: any) => s + Number(e.screenedCount || 0), 0);
  const pendingReferrals = referrals.filter((r: any) => r.status === 'pending_intake').length;

  const referralMix = Object.entries(
    referrals.reduce((acc: Record<string, number>, r: any) => {
      const k = r.urgency || 'Priority';
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {}),
  ).map(([name, value]) => ({ name, value: Number(value) }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Communities Health Portal"
        subtitle={`Healthier and stronger communities · ${facilityName} outreach drives, screening camps, and CHW triage referrals`}
        icon={HeartHandshake}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowReferralModal(true)}>
              <Send className="h-3.5 w-3.5" /> Log CHW Referral
            </Button>
            <Button size="sm" onClick={() => setShowProgramModal(true)}>
              <Plus className="h-3.5 w-3.5" /> New Health Program
            </Button>
          </div>
        }
      />

      {error && <Banner type="error" message={error} />}
      {notice && <Banner type="success" message={notice} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricTile label="Community Programs" value={programs.length} icon={HeartHandshake} variant="forest" meta="Active district initiatives" />
        <MetricTile label="Citizens Reached" value={totalReached.toLocaleString()} icon={Users} variant="leaf" meta={`Target: ${totalTarget.toLocaleString()}`} />
        <MetricTile label="Outreach Camps" value={events.length} icon={MapPin} variant="sage" meta={`${totalScreened} field screenings`} />
        <MetricTile label="CHW Referrals" value={referrals.length} icon={Send} variant="warning" meta={`${pendingReferrals} awaiting intake`} />
        <MetricTile label="Program Coverage" value={`${totalTarget > 0 ? Math.round((totalReached / totalTarget) * 100) : 0}%`} icon={CheckCircle2} variant="forest" meta="Beneficiary reach rate" />
      </div>

      <SegmentedTabs
        value={communityTab}
        onChange={setCommunityTab}
        tabs={[
          { id: 'programs', label: `Community Programs (${programs.length})` },
          { id: 'events', label: `Outreach Camps (${events.length})` },
          { id: 'referrals', label: `CHW Triage Referrals (${referrals.length})` },
        ]}
      />

      {communityTab === 'programs' && (
        <>
          <SearchFilterBar
            search={search}
            onSearchChange={setSearch}
            placeholder="Search program title, district, or health category..."
            actions={
              <Button size="sm" onClick={() => setShowProgramModal(true)}>
                <Plus className="h-3.5 w-3.5" /> Launch Program
              </Button>
            }
          />
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-8">
              <Surface className="p-5">
                <SectionHeader
                  tone="forest"
                  icon={HeartHandshake}
                  title="District & Community Health Drives"
                  subtitle="Click any program to inspect district impact and schedule field outreach camps"
                />
                <DataTableShell>
                  <table className="nva-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Program Title</th>
                        <th>District / Region</th>
                        <th>Reached</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {programPager.paginated.map((p: any) => (
                        <tr
                          key={p.id}
                          data-selected={selectedProgram?.id === p.id ? 'true' : undefined}
                          className="cursor-pointer"
                          onClick={() => setSelectedId(p.id)}
                        >
                          <td className="font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5]">{p.programCode}</td>
                          <td className="font-medium">{p.title}</td>
                          <td className="text-xs">{p.districtRegion}</td>
                          <td className="font-mono text-xs">{p.reachedBeneficiaries} / {p.targetBeneficiaries}</td>
                          <td><StatusText status={p.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </DataTableShell>
                <div className="mt-3">
                  <TablePagination {...programPager} onPageChange={programPager.setPage} />
                </div>
              </Surface>
            </div>
            <div className="xl:col-span-4 space-y-5 xl:sticky xl:top-4">
              <Surface className="p-5">
                <SectionHeader tone="forest" icon={MapPin} title="Program Details" />
                {selectedProgram ? (
                  <div className="space-y-4">
                    <DetailKeyValue
                      items={[
                        { label: 'Program Code', value: selectedProgram.programCode },
                        { label: 'Category', value: selectedProgram.category },
                        { label: 'District / Area', value: selectedProgram.districtRegion },
                        { label: 'Lead Coordinator', value: selectedProgram.coordinatorName },
                        { label: 'Citizens Reached', value: `${selectedProgram.reachedBeneficiaries} / ${selectedProgram.targetBeneficiaries}` },
                        { label: 'Start Date', value: selectedProgram.startDate },
                      ]}
                    />
                    <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">{selectedProgram.summary}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#C7D0CC]/60 dark:border-[#26463A]/60">
                      <Button size="sm" onClick={() => setShowEventModal(true)}>
                        <CalendarPlus className="h-3.5 w-3.5" /> Schedule Camp
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setShowReferralModal(true)}>
                        <Send className="h-3.5 w-3.5" /> Log Referral
                      </Button>
                    </div>
                  </div>
                ) : (
                  <EmptyState title="Select a program" description="Click any community program row to inspect details." />
                )}
              </Surface>
              <Surface className="p-5">
                <SectionHeader tone="leaf" icon={Activity} title="CHW Referral Urgency Mix" />
                <CenterDonutChart data={referralMix} centerValue={referrals.length} centerLabel="Referrals" />
              </Surface>
            </div>
          </div>
        </>
      )}

      {communityTab === 'events' && (
        <Surface className="p-5">
          <SectionHeader
            tone="forest"
            icon={MapPin}
            title="Scheduled Community Outreach Camps & Mobile Clinics"
            action={
              <Button variant="secondary" size="xs" onClick={() => setShowEventModal(true)}>
                <Plus className="h-3.5 w-3.5" /> Schedule Outreach Camp
              </Button>
            }
          />
          <DataTableShell>
            <table className="nva-table">
              <thead>
                <tr>
                  <th>Event Title</th>
                  <th>Location</th>
                  <th>Date & Time</th>
                  <th>Lead CHW</th>
                  <th>Screened</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev: any) => (
                  <tr key={ev.id}>
                    <td className="font-medium">{ev.title}</td>
                    <td className="text-xs">{ev.location}</td>
                    <td className="font-mono text-xs">{ev.eventDate} · {ev.timeWindow}</td>
                    <td className="text-xs">{ev.leadChwName}</td>
                    <td className="font-mono">{ev.screenedCount}</td>
                    <td><StatusText status={ev.status} /></td>
                    <td>
                      {ev.status !== 'completed' && (
                        <Button size="xs" variant="outline" onClick={() => markEventCompleted(ev)}>
                          Log Outreach Results
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTableShell>
        </Surface>
      )}

      {communityTab === 'referrals' && (
        <Surface className="p-5">
          <SectionHeader
            tone="forest"
            icon={Send}
            title="Community Health Worker (CHW) Field Referrals"
            action={
              <Button variant="secondary" size="xs" onClick={() => setShowReferralModal(true)}>
                <Plus className="h-3.5 w-3.5" /> Log Field Referral
              </Button>
            }
          />
          <DataTableShell>
            <table className="nva-table">
              <thead>
                <tr>
                  <th>Referral #</th>
                  <th>Village / Parish</th>
                  <th>Cohort</th>
                  <th>Urgency</th>
                  <th>Clinical Presentation</th>
                  <th>Status</th>
                  <th>Clinic Intake</th>
                </tr>
              </thead>
              <tbody>
                {referralPager.paginated.map((r: any) => (
                  <tr key={r.id}>
                    <td className="font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5]">{r.referralCode}</td>
                    <td className="text-xs">{r.villageParish}</td>
                    <td className="text-xs">{r.ageGroup}</td>
                    <td><StatusText status={r.urgency} /></td>
                    <td className="text-xs max-w-xs">{r.chiefComplaint}</td>
                    <td><StatusText status={r.status} /></td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        {r.status === 'pending_intake' && (
                          <Button size="xs" onClick={() => updateReferralStatus(r.id, 'booked')}>
                            Book Appointment
                          </Button>
                        )}
                        {r.status === 'booked' && (
                          <Button size="xs" variant="outline" onClick={() => updateReferralStatus(r.id, 'completed')}>
                            Complete Intake
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTableShell>
          <div className="mt-3">
            <TablePagination {...referralPager} onPageChange={referralPager.setPage} />
          </div>
        </Surface>
      )}

      <QuickActionsPanel
        title="Communities Portal Quick Actions"
        layout="strip"
        headerTone="leaf"
        actions={[
          { label: 'New Health Program', icon: HeartHandshake, onClick: () => setShowProgramModal(true) },
          { label: 'Schedule Outreach Camp', icon: CalendarPlus, onClick: () => setShowEventModal(true) },
          { label: 'Log CHW Field Referral', icon: Send, onClick: () => setShowReferralModal(true) },
          { label: 'Open Facility Appointments', icon: FilePlus2, onClick: () => onNavigate('appointments') },
        ]}
      />

      {/* Community Modals */}
      <Modal open={showProgramModal} onClose={() => setShowProgramModal(false)} title="Launch Community Health Program">
        <form onSubmit={submitProgram} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Program Code" required>
              <input className={inputClass} required value={programForm.programCode} onChange={(e) => setProgramForm({ ...programForm, programCode: e.target.value })} placeholder="COMM-..." />
            </Field>
            <Field label="Category" required>
              <select className={inputClass} value={programForm.category} onChange={(e) => setProgramForm({ ...programForm, category: e.target.value })}>
                <option>Immunization</option>
                <option>Maternal & Child</option>
                <option>Malaria Screening</option>
                <option>NCD Prevention</option>
                <option>Youth Wellness</option>
              </select>
            </Field>
          </div>
          <Field label="Program Title" required>
            <input className={inputClass} required value={programForm.title} onChange={(e) => setProgramForm({ ...programForm, title: e.target.value })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="District / Region" required>
              <input className={inputClass} required value={programForm.districtRegion} onChange={(e) => setProgramForm({ ...programForm, districtRegion: e.target.value })} />
            </Field>
            <Field label="Lead Coordinator" required>
              <input className={inputClass} required value={programForm.coordinatorName} onChange={(e) => setProgramForm({ ...programForm, coordinatorName: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Target Beneficiaries" required>
              <input type="number" min="10" className={inputClass} required value={programForm.targetBeneficiaries} onChange={(e) => setProgramForm({ ...programForm, targetBeneficiaries: e.target.value })} />
            </Field>
            <Field label="Start Date" required>
              <input type="date" className={inputClass} required value={programForm.startDate} onChange={(e) => setProgramForm({ ...programForm, startDate: e.target.value })} />
            </Field>
          </div>
          <Field label="Program Overview" required>
            <textarea rows={2} className={inputClass} required value={programForm.summary} onChange={(e) => setProgramForm({ ...programForm, summary: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowProgramModal(false)}>Cancel</Button>
            <Button type="submit">Launch Program</Button>
          </div>
        </form>
      </Modal>

      <Modal open={showEventModal} onClose={() => setShowEventModal(false)} title="Schedule Community Outreach Camp">
        <form onSubmit={submitEvent} className="space-y-3">
          <Field label="Community Program" required>
            <select className={inputClass} required value={eventForm.programId} onChange={(e) => setEventForm({ ...eventForm, programId: e.target.value })}>
              <option value="">Select program...</option>
              {programs.map((p: any) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </Field>
          <Field label="Outreach Camp Title" required>
            <input className={inputClass} required value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Venue / Parish Location" required>
              <input className={inputClass} required value={eventForm.location} onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })} />
            </Field>
            <Field label="Lead CHW / Nurse" required>
              <input className={inputClass} required value={eventForm.leadChwName} onChange={(e) => setEventForm({ ...eventForm, leadChwName: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Event Date" required>
              <input type="date" className={inputClass} required value={eventForm.eventDate} onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })} />
            </Field>
            <Field label="Time Window" required>
              <input className={inputClass} required value={eventForm.timeWindow} onChange={(e) => setEventForm({ ...eventForm, timeWindow: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowEventModal(false)}>Cancel</Button>
            <Button type="submit">Schedule Camp</Button>
          </div>
        </form>
      </Modal>

      <Modal open={showReferralModal} onClose={() => setShowReferralModal(false)} title="Log CHW Community Triage Referral">
        <form onSubmit={submitReferral} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Village / Parish" required>
              <input className={inputClass} required value={referralForm.villageParish} onChange={(e) => setReferralForm({ ...referralForm, villageParish: e.target.value })} />
            </Field>
            <Field label="Community Health Worker" required>
              <input className={inputClass} required value={referralForm.chwName} onChange={(e) => setReferralForm({ ...referralForm, chwName: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Age Group" required>
              <select className={inputClass} value={referralForm.ageGroup} onChange={(e) => setReferralForm({ ...referralForm, ageGroup: e.target.value })}>
                <option>Child (0-12)</option>
                <option>Youth (13-24)</option>
                <option>Adult (25-59)</option>
                <option>Senior (60+)</option>
              </select>
            </Field>
            <Field label="Triage Urgency" required>
              <select className={inputClass} value={referralForm.urgency} onChange={(e) => setReferralForm({ ...referralForm, urgency: e.target.value })}>
                <option>Routine</option>
                <option>Priority</option>
                <option>Urgent</option>
              </select>
            </Field>
          </div>
          <Field label="Chief Complaint / Field Screening Note" required>
            <textarea rows={2} className={inputClass} required value={referralForm.chiefComplaint} onChange={(e) => setReferralForm({ ...referralForm, chiefComplaint: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowReferralModal(false)}>Cancel</Button>
            <Button type="submit">Send Referral to Clinic</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
