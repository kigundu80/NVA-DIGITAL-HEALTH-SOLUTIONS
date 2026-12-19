import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Handshake,
  History,
  Package,
  PackagePlus,
  Pill,
  Plus,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  Truck,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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

export function PharmacyView({
  currency,
  onNavigate,
}: {
  currency: string;
  onNavigate?: (mod: ModuleKey) => void;
}) {
  const [data, setData] = useState<any>({ inventory: [], suppliers: [], prescriptions: [], movements: [] });
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [tab, setTab] = useState<'dispensing' | 'inventory' | 'procurement' | 'movements'>('dispensing');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedRxId, setSelectedRxId] = useState<number | null>(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(null);
  const [dispenseTarget, setDispenseTarget] = useState<any>(null);
  const [dispenseBatchId, setDispenseBatchId] = useState('');
  const [dispenseQty, setDispenseQty] = useState('1');

  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [receiveForm, setReceiveForm] = useState({
    medicineId: '',
    supplierId: '',
    newName: '',
    newGeneric: '',
    newCategory: 'Antibiotic',
    newStrength: '500mg',
    newForm: 'Tablet',
    batchNumber: '',
    expiryDate: '',
    quantity: '100',
    purchasePriceUgx: '500',
    sellingPriceUgx: '1000',
  });

  const [adjustBatch, setAdjustBatch] = useState<any>(null);
  const [adjustDelta, setAdjustDelta] = useState('-1');
  const [adjustReason, setAdjustReason] = useState('Physical stock count reconciliation');

  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [supplierForm, setSupplierForm] = useState({ name: '', contactPerson: '', phone: '', email: '' });

  const [showPoModal, setShowPoModal] = useState(false);
  const [poSupplierId, setPoSupplierId] = useState('');
  const [poItems, setPoItems] = useState<Array<{ medicineId: string; quantityOrdered: string; unitCostUgx: string }>>([
    { medicineId: '', quantityOrdered: '50', unitCostUgx: '10000' },
  ]);

  const [rxSearch, setRxSearch] = useState('');
  const [rxStatusFilter, setRxStatusFilter] = useState<'all' | 'pending' | 'partially_dispensed' | 'dispensed' | 'cancelled'>('all');
  const [invSearch, setInvSearch] = useState('');
  const [invFilter, setInvFilter] = useState<'all' | 'low_stock' | 'near_expiry' | 'expired'>('all');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, poRes] = await Promise.all([
        apiRequest('/api/pharmacy/overview'),
        apiRequest('/api/pharmacy/purchase-orders'),
      ]);
      setData(res);
      setPurchaseOrders(poRes.purchaseOrders ?? []);
    } catch (err: any) {
      setError(err.message || 'Unable to load pharmacy data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openDispense = (rx: any) => {
    setDispenseTarget(rx);
    setDispenseQty(
      String(
        Math.max(
          1,
          (rx.quantity_prescribed ?? rx.quantityPrescribed) -
            (rx.quantity_dispensed ?? rx.quantityDispensed ?? 0),
        ),
      ),
    );
    const med = data.inventory.find((m: any) => m.id === (rx.medicine_id ?? rx.medicineId));
    const validBatch = med?.batches?.find((b: any) => !b.isExpired && b.quantityOnHand > 0);
    setDispenseBatchId(validBatch ? String(validBatch.id) : '');
  };

  const submitDispense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispenseTarget) return;
    setError(null);
    try {
      await apiRequest(`/api/pharmacy/dispense/${dispenseTarget.id}`, {
        method: 'POST',
        body: {
          batchId: Number(dispenseBatchId),
          quantityToDispense: Number(dispenseQty),
        },
      });
      setNotice('Medication dispensed, stock updated, and patient invoice updated.');
      setDispenseTarget(null);
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to dispense prescription.');
    }
  };

  const submitGoodsReceived = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/pharmacy/batches', {
        method: 'POST',
        body: {
          medicineId: receiveForm.medicineId ? Number(receiveForm.medicineId) : null,
          supplierId: receiveForm.supplierId ? Number(receiveForm.supplierId) : null,
          newMedicine: !receiveForm.medicineId
            ? {
                name: receiveForm.newName,
                genericName: receiveForm.newGeneric || receiveForm.newName,
                category: receiveForm.newCategory,
                strength: receiveForm.newStrength,
                dosageForm: receiveForm.newForm,
              }
            : undefined,
          batchNumber: receiveForm.batchNumber,
          expiryDate: receiveForm.expiryDate,
          quantity: Number(receiveForm.quantity),
          purchasePriceUgx: Number(receiveForm.purchasePriceUgx),
          sellingPriceUgx: Number(receiveForm.sellingPriceUgx),
        },
      });
      setNotice(`Received batch ${receiveForm.batchNumber} into pharmacy inventory.`);
      setShowReceiveModal(false);
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to receive stock batch.');
    }
  };

  const submitAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustBatch) return;
    setError(null);
    try {
      await apiRequest('/api/pharmacy/adjustments', {
        method: 'POST',
        body: {
          batchId: adjustBatch.id,
          quantityDelta: Number(adjustDelta),
          reason: adjustReason,
        },
      });
      setNotice(`Adjusted batch ${adjustBatch.batchNumber} stock by ${adjustDelta}.`);
      setAdjustBatch(null);
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to adjust stock.');
    }
  };

  const submitSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/pharmacy/suppliers', { method: 'POST', body: supplierForm });
      setNotice(`Registered supplier ${supplierForm.name}.`);
      setSupplierForm({ name: '', contactPerson: '', phone: '', email: '' });
      setShowSupplierModal(false);
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to register supplier.');
    }
  };

  const cancelRx = async (rxId: number) => {
    setError(null);
    try {
      await apiRequest(`/api/pharmacy/prescriptions/${rxId}/cancel`, { method: 'PATCH', body: {} });
      setNotice(`Prescription #${rxId} cancelled.`);
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to cancel prescription.');
    }
  };

  const submitPo = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = poItems
      .filter((it) => it.medicineId && Number(it.quantityOrdered) > 0)
      .map((it) => ({
        medicineId: Number(it.medicineId),
        quantityOrdered: Number(it.quantityOrdered),
        unitCostUgx: Number(it.unitCostUgx || 0),
      }));
    if (!poSupplierId || validItems.length === 0) {
      setError('Select a supplier and at least one medicine line item.');
      return;
    }
    setError(null);
    try {
      await apiRequest('/api/pharmacy/purchase-orders', {
        method: 'POST',
        body: {
          supplierId: Number(poSupplierId),
          items: validItems,
        },
      });
      setNotice(`Purchase order issued with ${validItems.length} medicine line(s).`);
      setShowPoModal(false);
      setPoSupplierId('');
      setPoItems([{ medicineId: '', quantityOrdered: '50', unitCostUgx: '10000' }]);
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to create purchase order.');
    }
  };

  const receivePo = async (poId: number) => {
    setError(null);
    try {
      await apiRequest(`/api/pharmacy/purchase-orders/${poId}/receive`, { method: 'POST', body: {} });
      setNotice('Purchase order received into valid stock batches.');
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to receive purchase order.');
    }
  };

  const selectedRxMed = dispenseTarget
    ? data.inventory.find((m: any) => m.id === (dispenseTarget.medicine_id ?? dispenseTarget.medicineId))
    : null;

  const filteredPrescriptions = (data.prescriptions ?? []).filter((rx: any) => {
    const matchesStatus = rxStatusFilter === 'all' || rx.status === rxStatusFilter;
    const q = rxSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      String(rx.patient_name || '').toLowerCase().includes(q) ||
      String(rx.mrn || '').toLowerCase().includes(q) ||
      String(rx.medicine_name || '').toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const filteredInventory = (data.inventory ?? []).filter((med: any) => {
    const q = invSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      String(med.name || '').toLowerCase().includes(q) ||
      String(med.genericName || '').toLowerCase().includes(q) ||
      String(med.category || '').toLowerCase().includes(q) ||
      (med.batches ?? []).some((b: any) => String(b.batchNumber || '').toLowerCase().includes(q));
    if (!matchesQuery) return false;
    if (invFilter === 'low_stock') return !!med.isLowStock;
    if (invFilter === 'near_expiry')
      return (med.batches ?? []).some((b: any) => b.isNearExpiry && b.quantityOnHand > 0);
    if (invFilter === 'expired') return Number(med.expiredStock || 0) > 0;
    return true;
  });

  const rxPagination = usePagination(filteredPrescriptions, 8);
  const invPagination = usePagination(filteredInventory, 8);
  const movementsPagination = usePagination(data.movements ?? [], 12);

  const inventoryList: any[] = data.inventory ?? [];
  const rxList: any[] = data.prescriptions ?? [];
  const totalStockUnits = inventoryList.reduce((sum, m) => sum + Number(m.availableStock || 0), 0);
  const pendingRxCount = rxList.filter(
    (r) => r.status === 'pending' || r.status === 'partially_dispensed',
  ).length;
  const dispensedRxCount = rxList.filter((r) => r.status === 'dispensed').length;
  const lowStockCount = inventoryList.filter((m) => !!m.isLowStock).length;
  const nearExpiryCount = inventoryList.reduce(
    (sum, m) =>
      sum + (m.batches ?? []).filter((b: any) => b.isNearExpiry && b.quantityOnHand > 0).length,
    0,
  );
  const expiredBatchCount = inventoryList.reduce(
    (sum, m) => sum + (m.batches ?? []).filter((b: any) => b.isExpired && b.quantityOnHand > 0).length,
    0,
  );

  const selectedRx =
    filteredPrescriptions.find((r: any) => r.id === selectedRxId) ??
    filteredPrescriptions[0] ??
    null;

  const suppliersList: any[] = data.suppliers ?? [];
  const selectedSupplier =
    suppliersList.find((s: any) => s.id === selectedSupplierId) ??
    suppliersList[0] ??
    null;

  const stockHealthChart = useMemo(() => {
    const healthy = inventoryList.filter((m) => !m.isLowStock && Number(m.availableStock) > 0).length;
    const low = inventoryList.filter((m) => m.isLowStock && Number(m.availableStock) > 0).length;
    const empty = inventoryList.filter((m) => Number(m.availableStock) <= 0).length;
    return [
      { name: 'Healthy Stock', value: healthy, color: '#398653' },
      { name: 'Low Stock', value: low, color: '#D97706' },
      { name: 'Out of Stock', value: empty, color: '#DC2626' },
    ].filter((d) => d.value > 0);
  }, [inventoryList]);

  const healthyStockPct = useMemo(() => {
    if (inventoryList.length === 0) return 100;
    const healthy = inventoryList.filter((m) => !m.isLowStock && Number(m.availableStock) > 0).length;
    return Math.round((healthy / inventoryList.length) * 100);
  }, [inventoryList]);

  const stockByCategoryChart = useMemo(() => {
    const map: Record<string, number> = {};
    inventoryList.forEach((m) => {
      const cat = m.category || 'General';
      map[cat] = (map[cat] || 0) + Number(m.availableStock || 0);
    });
    return Object.entries(map)
      .map(([category, units]) => ({ category, units }))
      .sort((a, b) => b.units - a.units)
      .slice(0, 6);
  }, [inventoryList]);

  return (
    <div className="space-y-5">
      {notice && <Banner type="success" message={notice} onDismiss={() => setNotice(null)} />}
      {error && <Banner type="error" message={error} onDismiss={() => setError(null)} />}

      <PageHeader
        icon={Pill}
        title="Pharmacy, Inventory & Procurement Control"
        subtitle="Dispense outpatient & inpatient prescriptions with automatic FEFO expiry enforcement, batch adjustments, and supplier procurement"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowSupplierModal(true)}>
              <Truck className="h-3.5 w-3.5" />
              Add Supplier
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowPoModal(true)}>
              <ClipboardCheck className="h-3.5 w-3.5" />
              Issue PO
            </Button>
            <Button size="sm" onClick={() => setShowReceiveModal(true)}>
              <PackagePlus className="h-4 w-4" />
              Receive Stock
            </Button>
          </>
        }
      />

      {/* Live 5-Tile Pharmacy KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <MetricTile
          variant="forest"
          icon={Pill}
          label="Medicine Formulary"
          value={inventoryList.length}
          meta={`${totalStockUnits.toLocaleString()} valid units`}
        />
        <MetricTile
          variant="leaf"
          icon={CheckCircle2}
          label="Dispensed Prescriptions"
          value={dispensedRxCount}
          meta={`Of ${rxList.length} total Rx`}
        />
        <MetricTile
          variant="sage"
          icon={ClipboardCheck}
          label="Pending Queue"
          value={pendingRxCount}
          meta="Ready for dispensing"
          onClick={() => {
            setTab('dispensing');
            setRxStatusFilter('pending');
          }}
        />
        <MetricTile
          variant={lowStockCount > 0 ? 'warning' : 'surface'}
          icon={AlertTriangle}
          label="Low Stock Alerts"
          value={lowStockCount}
          meta="Below reorder threshold"
          onClick={() => {
            setTab('inventory');
            setInvFilter('low_stock');
          }}
        />
        <MetricTile
          variant={nearExpiryCount + expiredBatchCount > 0 ? 'danger' : 'surface'}
          icon={ShieldAlert}
          label="Expiry Watch"
          value={nearExpiryCount + expiredBatchCount}
          meta={`${nearExpiryCount} near · ${expiredBatchCount} expired`}
          onClick={() => {
            setTab('inventory');
            setInvFilter(expiredBatchCount > 0 ? 'expired' : 'near_expiry');
          }}
        />
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          activeId={tab}
          onChange={(id) => setTab(id as any)}
          tabs={[
            { id: 'dispensing', label: 'Prescription Queue', count: pendingRxCount, icon: Pill },
            { id: 'inventory', label: 'Inventory & Batches', count: inventoryList.length, icon: Package },
            { id: 'procurement', label: 'Suppliers & Purchase Orders', count: purchaseOrders.length, icon: Truck },
            { id: 'movements', label: 'Stock Movements', count: (data.movements ?? []).length, icon: History },
          ]}
        />
      </div>

      {loading ? (
        <div className="h-64 bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl animate-pulse" />
      ) : tab === 'dispensing' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Left: Paginated Prescription Table */}
            <Surface className="p-5 xl:col-span-8 space-y-4">
              <SectionHeader
                tone="forest"
                icon={Pill}
                title="Prescription Dispensing Queue"
                subtitle="Batch selection enforces expiry validation so expired medicines cannot be dispensed"
                action={
                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={() => {
                      if (selectedRx && selectedRx.status !== 'dispensed' && selectedRx.status !== 'cancelled') {
                        openDispense(selectedRx);
                      } else {
                        setShowReceiveModal(true);
                      }
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {selectedRx && selectedRx.status !== 'dispensed' && selectedRx.status !== 'cancelled'
                      ? 'Dispense Selected'
                      : 'Receive Stock'}
                  </Button>
                }
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <SegmentedTabs
                  activeId={rxStatusFilter}
                  onChange={(id) => setRxStatusFilter(id as any)}
                  tabs={[
                    { id: 'all', label: 'All', count: rxList.length },
                    { id: 'pending', label: 'Pending' },
                    { id: 'partially_dispensed', label: 'Partial' },
                    { id: 'dispensed', label: 'Dispensed' },
                    { id: 'cancelled', label: 'Cancelled' },
                  ]}
                />
              </div>

              <SearchFilterBar
                value={rxSearch}
                onChange={setRxSearch}
                placeholder="Search by patient name, MRN, or medicine..."
              />

              {filteredPrescriptions.length > 0 ? (
                <DataTableShell
                  footer={
                    <TablePagination
                      page={rxPagination.page}
                      totalPages={rxPagination.totalPages}
                      totalItems={rxPagination.totalItems}
                      pageSize={rxPagination.pageSize}
                      onPageChange={rxPagination.setPage}
                    />
                  }
                >
                  <table className="nva-table w-full text-left border-collapse text-xs">
                    <thead>
                      <tr>
                        <th>Patient</th>
                        <th>Medicine · Strength</th>
                        <th>Dosage & Instructions</th>
                        <th className="text-right">Disp / Rx</th>
                        <th>Status</th>
                        <th className="text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rxPagination.paginated.map((rx: any) => {
                        const isSelected = selectedRx?.id === rx.id;
                        return (
                          <tr
                            key={rx.id}
                            onClick={() => setSelectedRxId(rx.id)}
                            className={`cursor-pointer ${isSelected ? 'bg-[#EEF5F0] dark:bg-[#0E2019]' : ''}`}
                          >
                            <td>
                              <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{rx.patient_name}</div>
                              <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{rx.mrn}</div>
                            </td>
                            <td className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                              <div>
                                {rx.medicine_name}{' '}
                                <span className="font-normal text-[#55665E] dark:text-[#B4C8BE]">{rx.strength}</span>
                              </div>
                              {rx.allergyConflict && (
                                <div className="text-[11px] font-medium text-[#DC2626] dark:text-[#FCA5A5] mt-0.5">
                                  Allergy Alert: {rx.allergyConflict.allergen} ({rx.allergyConflict.severity})
                                </div>
                              )}
                            </td>
                            <td className="text-[#55665E] dark:text-[#B4C8BE]">
                              {rx.dosage} · {rx.frequency}
                            </td>
                            <td className="text-right font-mono tabular-nums">
                              {rx.quantity_dispensed ?? rx.quantityDispensed ?? 0} /{' '}
                              {rx.quantity_prescribed ?? rx.quantityPrescribed}
                            </td>
                            <td>
                              <StatusText status={rx.status} />
                            </td>
                            <td
                              className="text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {rx.status !== 'dispensed' && rx.status !== 'cancelled' && (
                                <div className="inline-flex items-center gap-1.5">
                                  <Button size="xs" onClick={() => openDispense(rx)}>
                                    Dispense
                                  </Button>
                                  <Button size="xs" variant="ghost" onClick={() => cancelRx(rx.id)}>
                                    <XCircle className="h-3.5 w-3.5" />
                                    Cancel
                                  </Button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </DataTableShell>
              ) : (
                <EmptyState
                  title="No matching prescriptions"
                  description="Prescriptions issued in Clinical Encounters appear here or try clearing filters."
                />
              )}
            </Surface>

            {/* Right: Selected Prescription Details + Quick Actions */}
            <div className="xl:col-span-4 space-y-5">
              <Surface className="p-4 sm:p-5 space-y-3">
                <SectionHeader tone="forest" icon={Pill} title="Prescription Details" />
                {selectedRx ? (
                  <div className="space-y-3">
                    <div className="p-3 rounded-xl bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC]/80 dark:border-[#26463A]/80">
                      <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">
                        {selectedRx.patient_name}
                      </div>
                      <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE] mt-0.5">
                        {selectedRx.mrn} · Rx #{selectedRx.id}
                      </div>
                    </div>
                    {selectedRx.allergyConflict && (
                      <Banner
                        type="warning"
                        message={`Allergy conflict: ${selectedRx.allergyConflict.allergen} (${selectedRx.allergyConflict.severity})`}
                      />
                    )}
                    <div>
                      <DetailKeyValue label="Medicine" value={`${selectedRx.medicine_name} ${selectedRx.strength || ''}`} />
                      <DetailKeyValue label="Dosage" value={selectedRx.dosage} />
                      <DetailKeyValue label="Frequency" value={selectedRx.frequency} />
                      <DetailKeyValue
                        label="Quantity"
                        value={`${selectedRx.quantity_dispensed ?? selectedRx.quantityDispensed ?? 0} / ${selectedRx.quantity_prescribed ?? selectedRx.quantityPrescribed}`}
                        mono
                      />
                      <DetailKeyValue label="Status" value={<StatusText status={selectedRx.status} />} />
                    </div>
                    {selectedRx.status !== 'dispensed' && selectedRx.status !== 'cancelled' && (
                      <div className="flex gap-2 pt-1">
                        <Button className="flex-1" size="sm" onClick={() => openDispense(selectedRx)}>
                          Dispense Medication
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => cancelRx(selectedRx.id)}>
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] py-3">
                    Select any prescription row to inspect dosage details and batch availability.
                  </p>
                )}
              </Surface>

              <QuickActionsPanel
                title="Pharmacy Quick Actions"
                headerTone="leaf"
                columns={1}
                actions={[
                  {
                    id: 'ph-receive',
                    label: 'Receive Goods (GRN)',
                    description: 'Post new medicine batch',
                    icon: PackagePlus,
                    tone: 'forest',
                    onClick: () => setShowReceiveModal(true),
                  },
                  {
                    id: 'ph-po',
                    label: 'Issue Purchase Order',
                    description: 'Order stock from supplier',
                    icon: ClipboardCheck,
                    tone: 'sage',
                    onClick: () => setShowPoModal(true),
                  },
                  {
                    id: 'ph-low',
                    label: 'Review Low Stock Items',
                    description: `${lowStockCount} item(s) below reorder`,
                    icon: AlertTriangle,
                    tone: 'surface',
                    onClick: () => {
                      setTab('inventory');
                      setInvFilter('low_stock');
                    },
                  },
                  ...(onNavigate
                    ? [
                        {
                          id: 'ph-partners',
                          label: 'Partners & Suppliers Portal',
                          description: 'Catalogues, shipments & SLAs',
                          icon: Handshake,
                          tone: 'leaf' as const,
                          onClick: () => onNavigate('partners_portal'),
                        },
                      ]
                    : []),
                ]}
              />
            </div>
          </div>

          <QuickActionsPanel
            layout="strip"
            actions={[
              {
                label: 'Dispense Selected',
                icon: Pill,
                tone: 'forest',
                onClick: () => {
                  if (selectedRx && selectedRx.status !== 'dispensed' && selectedRx.status !== 'cancelled') {
                    openDispense(selectedRx);
                  }
                },
              },
              {
                label: 'Receive Stock (GRN)',
                icon: PackagePlus,
                tone: 'leaf',
                onClick: () => setShowReceiveModal(true),
              },
              {
                label: 'Issue Purchase Order',
                icon: ClipboardCheck,
                tone: 'sage',
                onClick: () => setShowPoModal(true),
              },
              {
                label: 'Inspect Low Stock',
                icon: AlertTriangle,
                tone: 'surface',
                onClick: () => {
                  setTab('inventory');
                  setInvFilter('low_stock');
                },
              },
            ]}
          />
        </div>
      ) : tab === 'inventory' ? (
        <div className="space-y-5">
          {/* Analytics Row (mirrors Picture9 / Picture13) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Surface className="p-5 lg:col-span-5">
              <SectionHeader tone="forest" icon={Package} title="Inventory Health Overview" subtitle="Live formulary stock status" />
              {stockHealthChart.length > 0 ? (
                <div className="pt-2">
                  <CenterDonutChart
                    data={stockHealthChart}
                    centerValue={`${healthyStockPct}%`}
                    centerLabel="Stock Health"
                  />
                </div>
              ) : (
                <EmptyState title="No inventory items" description="Receive stock batches to populate inventory health metrics." />
              )}
            </Surface>

            <Surface className="p-5 lg:col-span-7">
              <SectionHeader tone="forest" icon={Pill} title="Valid Stock Units by Category" subtitle="Available units across therapeutic classes" />
              <div className="h-56">
                {stockByCategoryChart.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stockByCategoryChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--nva-silver)" />
                      <XAxis dataKey="category" tick={{ fontSize: 11, fill: 'var(--nva-muted)' }} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--nva-muted)' }} />
                      <Tooltip contentStyle={{ borderRadius: '10px', backgroundColor: 'var(--nva-surface)', borderColor: 'var(--nva-silver)', color: 'var(--nva-charcoal)', fontSize: '12px' }} />
                      <Bar dataKey="units" name="Valid Units" fill="var(--nva-chart-primary)" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState title="No stock data" description="Receive batches to visualize stock units by category." />
                )}
              </div>
            </Surface>
          </div>

          <Surface className="p-5 space-y-4">
            <SectionHeader
              tone="forest"
              icon={Package}
              title="Medicine Inventory & Batch Expiry Control"
              subtitle="Tracks valid stock, reorder levels, stock count adjustments, near-expiry batches, and quarantined expired stock"
              action={
                <Button size="xs" variant="secondary" onClick={() => setShowReceiveModal(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Medicine / Batch
                </Button>
              }
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedTabs
                activeId={invFilter}
                onChange={(id) => setInvFilter(id as any)}
                tabs={[
                  { id: 'all', label: 'All Stock', count: inventoryList.length },
                  { id: 'low_stock', label: 'Low Stock', count: lowStockCount },
                  { id: 'near_expiry', label: 'Near Expiry', count: nearExpiryCount },
                  { id: 'expired', label: 'Expired Quarantine', count: expiredBatchCount },
                ]}
              />
            </div>

            <SearchFilterBar
              value={invSearch}
              onChange={setInvSearch}
              placeholder="Search medicine name, generic, category, or batch #..."
            />

            <div className="space-y-4">
              {invPagination.paginated.length > 0 ? (
                <>
                  {invPagination.paginated.map((med: any) => (
                    <div key={med.id} className="p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/45 dark:bg-[#0E1E18]/45">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div>
                          <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">
                            {med.name} ·{' '}
                            <span className="font-normal text-[#55665E] dark:text-[#B4C8BE]">
                              {med.category} · {med.storageLocation}
                            </span>
                          </div>
                          <div className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-0.5">
                            Generic: {med.genericName} · Unit Price:{' '}
                            <span className="font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                              {formatUgx(med.sellingPriceUgx, currency)}
                            </span>
                          </div>
                        </div>
                        <div className="text-xs font-mono tabular-nums flex flex-wrap items-center gap-3">
                          <span>
                            Valid Stock:{' '}
                            <strong className={med.isLowStock ? 'text-[#D97706] dark:text-[#FCD34D]' : 'text-[#398653] dark:text-[#6EE7A8]'}>
                              {med.availableStock}
                            </strong>
                          </span>
                          <span className="text-[#55665E] dark:text-[#B4C8BE]">Reorder: {med.reorderLevel}</span>
                          {med.expiredStock > 0 && (
                            <span className="text-[#DC2626] dark:text-[#FCA5A5] font-semibold">
                              Expired (Blocked): {med.expiredStock}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {med.batches.map((b: any) => (
                          <div
                            key={b.id}
                            className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                              b.isExpired
                                ? 'bg-[#FEE2E2]/65 dark:bg-[#381012]/65 border-[#DC2626]/45 text-[#991B1B] dark:text-[#FCA5A5]'
                                : b.isNearExpiry
                                  ? 'bg-[#FEF3C7]/65 dark:bg-[#332206]/65 border-[#D97706]/45 text-[#92400E] dark:text-[#FDE68A]'
                                  : 'bg-white dark:bg-[#0C1713] border-[#C7D0CC] dark:border-[#26463A] text-[#24332C] dark:text-[#F2FBF6]'
                            }`}
                          >
                            <div>
                              <div className="font-mono font-semibold">{b.batchNumber}</div>
                              <div className="text-[11px]">Exp: {b.expiryDate}</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="text-right font-mono tabular-nums">
                                <div className="font-semibold">Qty {b.quantityOnHand}</div>
                                <div className="text-[11px]">
                                  {b.isExpired ? 'Expired (Blocked)' : b.isNearExpiry ? 'Near Expiry' : 'Valid'}
                                </div>
                              </div>
                              <button
                                type="button"
                                title="Adjust stock count or write off damaged units"
                                onClick={() => {
                                  setAdjustBatch(b);
                                  setAdjustDelta('-1');
                                  setAdjustReason(
                                    b.isExpired
                                      ? 'Expired batch quarantine write-off'
                                      : 'Physical stock count reconciliation',
                                  );
                                }}
                                className="p-1.5 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-white text-[#123F30] dark:text-[#ECFDF5] hover:bg-[#DCE9E1] dark:hover:bg-[#1B4232] cursor-pointer"
                              >
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div className="pt-2">
                    <TablePagination
                      page={invPagination.page}
                      totalPages={invPagination.totalPages}
                      totalItems={invPagination.totalItems}
                      pageSize={invPagination.pageSize}
                      onPageChange={invPagination.setPage}
                    />
                  </div>
                </>
              ) : (
                <EmptyState
                  title="No matching inventory items"
                  description="Adjust your stock alert filter or search term."
                />
              )}
            </div>
          </Surface>
        </div>
      ) : tab === 'procurement' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <Surface className="p-5 lg:col-span-7 space-y-4">
              <SectionHeader
                tone="forest"
                icon={ClipboardCheck}
                title="Pharmacy Purchase Orders"
                subtitle="Track supplier orders and post received goods directly into batch inventory"
                action={
                  <Button size="xs" variant="secondary" onClick={() => setShowPoModal(true)}>
                    <Plus className="h-3.5 w-3.5" />
                    New PO
                  </Button>
                }
              />
              <div className="space-y-3">
                {purchaseOrders.length > 0 ? (
                  purchaseOrders.map((po: any) => (
                    <div key={po.id} className="p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/45 dark:bg-[#0E1E18]/45 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-bold text-[#123F30] dark:text-[#ECFDF5]">{po.po_number ?? po.poNumber}</span>
                          <span className="mx-2 text-[#C7D0CC] dark:text-[#3A5F50]">·</span>
                          <span className="font-semibold text-[#24332C] dark:text-[#F2FBF6]">{po.supplier_name}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-semibold tabular-nums text-[#123F30] dark:text-[#ECFDF5]">
                            {formatUgx(po.total_amount_ugx ?? po.totalAmountUgx, currency)}
                          </span>
                          <StatusText status={po.status} />
                          {po.status === 'ordered' && (
                            <Button size="xs" variant="secondary" onClick={() => receivePo(po.id)}>
                              Receive into Stock
                            </Button>
                          )}
                        </div>
                      </div>
                      <div className="mt-2.5 space-y-1 text-[#55665E] dark:text-[#B4C8BE]">
                        {(po.items ?? []).map((it: any) => (
                          <div key={it.id} className="flex justify-between font-mono text-[11px]">
                            <span>{it.medicine_name} {it.strength}</span>
                            <span>
                              Ordered: {it.quantity_ordered ?? it.quantityOrdered} · Received:{' '}
                              {it.quantity_received ?? it.quantityReceived}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState
                    title="No purchase orders issued"
                    description="Issue a purchase order to replenish low-stock medicines."
                  />
                )}
              </div>
            </Surface>

            {/* Supplier Directory + Selected Supplier Details Card (mirrors Picture8) */}
            <div className="lg:col-span-5 space-y-5">
              <Surface className="p-5 space-y-3">
                <SectionHeader
                  tone="forest"
                  icon={Truck}
                  title="Supplier Details"
                  action={
                    <Button size="xs" variant="secondary" onClick={() => setShowSupplierModal(true)}>
                      <Plus className="h-3.5 w-3.5" />
                      Add Supplier
                    </Button>
                  }
                />
                {selectedSupplier ? (
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC]/80 dark:border-[#26463A]/80">
                      <div className="h-11 w-11 rounded-xl bg-[#123F30] text-white flex items-center justify-center shrink-0">
                        <Truck className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5] truncate">
                          {selectedSupplier.name}
                        </div>
                        <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                          {selectedSupplier.contactPerson || 'Procurement Desk'}
                        </div>
                      </div>
                    </div>
                    <DetailKeyValue
                      items={[
                        { label: 'Contact Person', value: selectedSupplier.contactPerson || 'Procurement Desk' },
                        { label: 'Phone', value: selectedSupplier.phone || 'Not recorded', mono: true },
                        { label: 'Email', value: selectedSupplier.email || 'Not recorded' },
                        {
                          label: 'PO Count',
                          value: purchaseOrders.filter((p: any) => p.supplier_name === selectedSupplier.name).length,
                          mono: true,
                        },
                      ]}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setPoSupplierId(String(selectedSupplier.id));
                          setShowPoModal(true);
                        }}
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        Issue PO
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setReceiveForm((prev) => ({ ...prev, supplierId: String(selectedSupplier.id) }));
                          setShowReceiveModal(true);
                        }}
                      >
                        <PackagePlus className="h-3.5 w-3.5" />
                        Receive Batch
                      </Button>
                    </div>
                    {onNavigate && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full"
                        onClick={() => onNavigate('partners_portal')}
                      >
                        <Handshake className="h-3.5 w-3.5" />
                        Open Partners &amp; Suppliers Portal
                      </Button>
                    )}
                  </div>
                ) : (
                  <EmptyState
                    title="No suppliers registered"
                    description="Add pharmaceutical suppliers to issue purchase orders."
                  />
                )}
              </Surface>

              <Surface className="p-5 space-y-3">
                <SectionHeader
                  tone="forest"
                  icon={Truck}
                  title="Approved Suppliers"
                  subtitle="Click any supplier to inspect & issue PO"
                />
                <div className="space-y-2">
                  {suppliersList.length > 0 ? (
                    suppliersList.map((s: any) => {
                      const active = selectedSupplier?.id === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSelectedSupplierId(s.id)}
                          className={`w-full text-left p-3 rounded-xl border text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#EEF5F0] dark:bg-[#0E2019] border-[#398653] dark:border-[#6EE7A8]'
                              : 'bg-[#F3F7F4]/55 dark:bg-[#0E1E18]/55 border-[#C7D0CC] dark:border-[#26463A] hover:bg-[#F3F7F4] dark:hover:bg-[#142B22]'
                          }`}
                        >
                          <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{s.name}</div>
                          <div className="text-[#55665E] dark:text-[#B4C8BE] mt-0.5">
                            {s.contactPerson || 'Procurement Desk'} · {s.phone || 'No phone'}
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <EmptyState title="No suppliers registered" description="Add pharmaceutical suppliers to issue purchase orders." />
                  )}
                </div>
              </Surface>
            </div>
          </div>
        </div>
      ) : (
        <Surface className="p-5 space-y-4">
          <SectionHeader
            tone="forest"
            icon={History}
            title="Pharmacy Stock Movement Ledger"
            subtitle="Traceable goods received, adjustments, and dispensing deductions"
          />
          {data.movements.length > 0 ? (
            <DataTableShell
              footer={
                <TablePagination
                  page={movementsPagination.page}
                  totalPages={movementsPagination.totalPages}
                  totalItems={movementsPagination.totalItems}
                  pageSize={movementsPagination.pageSize}
                  onPageChange={movementsPagination.setPage}
                />
              }
            >
              <table className="nva-table w-full text-left border-collapse text-xs">
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Batch</th>
                    <th>Type</th>
                    <th className="text-right">Qty Delta</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {movementsPagination.paginated.map((mv: any) => (
                    <tr key={mv.id}>
                      <td className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{mv.medicine_name}</td>
                      <td className="font-mono">{mv.batch_number}</td>
                      <td>
                        <StatusText status={mv.movement_type ?? mv.movementType} />
                      </td>
                      <td className="text-right font-mono tabular-nums font-semibold">
                        {mv.quantity_delta ?? mv.quantityDelta}
                      </td>
                      <td className="text-[#55665E] dark:text-[#B4C8BE]">{mv.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTableShell>
          ) : (
            <EmptyState
              title="No movements recorded yet"
              description="Goods received, adjustments, and dispensed prescriptions appear here."
            />
          )}
        </Surface>
      )}

      {/* Dispense Modal */}
      <Modal
        open={!!dispenseTarget}
        title={`Dispense · ${dispenseTarget?.medicine_name ?? ''}`}
        subtitle={`Patient: ${dispenseTarget?.patient_name ?? ''} (${dispenseTarget?.mrn ?? ''})`}
        onClose={() => setDispenseTarget(null)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={submitDispense} className="space-y-4">
          {dispenseTarget?.allergyConflict && (
            <Banner
              type="warning"
              message={`Pharmacist Safety Override Check — ${dispenseTarget.allergyConflict.reason} Confirm with prescribing clinician before dispensing.`}
            />
          )}
          {(dispenseTarget?.patientAllergies ?? []).length > 0 && !dispenseTarget?.allergyConflict && (
            <div className="p-2.5 rounded-lg bg-[#FEF3C7]/60 dark:bg-[#332206]/60 border border-[#D97706]/40 text-xs text-[#92400E] dark:text-[#FDE68A]">
              Documented Patient Allergies:{' '}
              {dispenseTarget.patientAllergies.map((a: any) => `${a.allergen} (${a.severity})`).join(', ')}
            </div>
          )}
          <div className="p-3 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A] text-xs flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 text-[#123F30] dark:text-[#ECFDF5] shrink-0 mt-0.5" />
            <span>
              Expired batches are listed for audit visibility and automatically blocked by both the UI and backend dispensing rules.
            </span>
          </div>
          <Field label="Select Medicine Batch" required>
            <select
              required
              className={inputClass}
              value={dispenseBatchId}
              onChange={(e) => setDispenseBatchId(e.target.value)}
            >
              <option value="">Choose batch...</option>
              {(selectedRxMed?.batches ?? []).map((b: any) => (
                <option key={b.id} value={b.id} disabled={b.isExpired || b.quantityOnHand <= 0}>
                  {b.batchNumber} · Exp {b.expiryDate} · Qty {b.quantityOnHand} {b.isExpired ? '(EXPIRED - BLOCKED)' : ''}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Quantity to Dispense" required>
            <input
              type="number"
              min={1}
              required
              className={inputClass}
              value={dispenseQty}
              onChange={(e) => setDispenseQty(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDispenseTarget(null)}>Cancel</Button>
            <Button type="submit">Confirm Dispense & Deduct Stock</Button>
          </div>
        </form>
      </Modal>

      {/* Goods Received Modal */}
      <Modal open={showReceiveModal} title="Receive Medicine Stock (GRN)" onClose={() => setShowReceiveModal(false)}>
        <form onSubmit={submitGoodsReceived} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Existing Medicine (or leave blank to register new)">
              <select
                className={inputClass}
                value={receiveForm.medicineId}
                onChange={(e) => setReceiveForm({ ...receiveForm, medicineId: e.target.value })}
              >
                <option value="">Register New Medicine Item...</option>
                {data.inventory.map((m: any) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.strength})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Supplier">
              <select
                className={inputClass}
                value={receiveForm.supplierId}
                onChange={(e) => setReceiveForm({ ...receiveForm, supplierId: e.target.value })}
              >
                <option value="">Select supplier (optional)...</option>
                {(data.suppliers ?? []).map((s: any) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </Field>
          </div>

          {!receiveForm.medicineId && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A]">
              <Field label="Medicine Name" required>
                <input required className={inputClass} value={receiveForm.newName} onChange={(e) => setReceiveForm({ ...receiveForm, newName: e.target.value })} />
              </Field>
              <Field label="Generic Name">
                <input className={inputClass} value={receiveForm.newGeneric} onChange={(e) => setReceiveForm({ ...receiveForm, newGeneric: e.target.value })} />
              </Field>
              <Field label="Category">
                <input className={inputClass} value={receiveForm.newCategory} onChange={(e) => setReceiveForm({ ...receiveForm, newCategory: e.target.value })} />
              </Field>
              <Field label="Strength / Form">
                <input className={inputClass} value={receiveForm.newStrength} onChange={(e) => setReceiveForm({ ...receiveForm, newStrength: e.target.value })} />
              </Field>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Batch Number" required>
              <input required className={inputClass} value={receiveForm.batchNumber} onChange={(e) => setReceiveForm({ ...receiveForm, batchNumber: e.target.value })} />
            </Field>
            <Field label="Expiry Date" required>
              <input type="date" required className={inputClass} value={receiveForm.expiryDate} onChange={(e) => setReceiveForm({ ...receiveForm, expiryDate: e.target.value })} />
            </Field>
            <Field label="Quantity Received" required>
              <input type="number" min={1} required className={inputClass} value={receiveForm.quantity} onChange={(e) => setReceiveForm({ ...receiveForm, quantity: e.target.value })} />
            </Field>
            <Field label={`Selling Price (${currency})`} required>
              <input type="number" min={0} required className={inputClass} value={receiveForm.sellingPriceUgx} onChange={(e) => setReceiveForm({ ...receiveForm, sellingPriceUgx: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowReceiveModal(false)}>Cancel</Button>
            <Button type="submit">Post Goods Received</Button>
          </div>
        </form>
      </Modal>

      {/* Stock Count / Write-off Adjustment Modal */}
      <Modal
        open={!!adjustBatch}
        title={`Adjust Batch · ${adjustBatch?.batchNumber ?? ''}`}
        subtitle={`Current Quantity on Hand: ${adjustBatch?.quantityOnHand ?? 0}`}
        onClose={() => setAdjustBatch(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={submitAdjustment} className="space-y-4">
          <Field label="Quantity Change (negative to deduct, positive to add)" required>
            <input type="number" required className={inputClass} value={adjustDelta} onChange={(e) => setAdjustDelta(e.target.value)} />
          </Field>
          <Field label="Audit Reason" required>
            <input required className={inputClass} value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAdjustBatch(null)}>Cancel</Button>
            <Button type="submit">Post Stock Adjustment</Button>
          </div>
        </form>
      </Modal>

      {/* Register Supplier Modal */}
      <Modal open={showSupplierModal} title="Add Pharmaceutical Supplier" onClose={() => setShowSupplierModal(false)} maxWidth="max-w-md">
        <form onSubmit={submitSupplier} className="space-y-4">
          <Field label="Supplier / Distributor Name" required>
            <input required className={inputClass} value={supplierForm.name} onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })} />
          </Field>
          <Field label="Contact Person">
            <input className={inputClass} value={supplierForm.contactPerson} onChange={(e) => setSupplierForm({ ...supplierForm, contactPerson: e.target.value })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Phone">
              <input className={inputClass} value={supplierForm.phone} onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })} />
            </Field>
            <Field label="Email">
              <input type="email" className={inputClass} value={supplierForm.email} onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowSupplierModal(false)}>Cancel</Button>
            <Button type="submit">Save Supplier</Button>
          </div>
        </form>
      </Modal>

      {/* Issue Multi-Item Purchase Order Modal */}
      <Modal
        open={showPoModal}
        title="Issue Supplier Purchase Order"
        subtitle="Combine multiple medicine lines into a single supplier procurement order"
        onClose={() => setShowPoModal(false)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={submitPo} className="space-y-4">
          <Field label="Supplier" required>
            <select required className={inputClass} value={poSupplierId} onChange={(e) => setPoSupplierId(e.target.value)}>
              <option value="">Select supplier...</option>
              {(data.suppliers ?? []).map((s: any) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </Field>

          <div className="space-y-2">
            {poItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                <div className="sm:col-span-6">
                  <Field label={idx === 0 ? 'Medicine Item' : ''} required>
                    <select
                      required
                      className={inputClass}
                      value={item.medicineId}
                      onChange={(e) => {
                        const val = e.target.value;
                        const med = data.inventory.find((m: any) => String(m.id) === val);
                        setPoItems((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, medicineId: val, unitCostUgx: med?.sellingPriceUgx ? String(Math.round(med.sellingPriceUgx * 0.7)) : row.unitCostUgx }
                              : row,
                          ),
                        );
                      }}
                    >
                      <option value="">Select medicine...</option>
                      {data.inventory.map((m: any) => (
                        <option key={m.id} value={m.id}>{m.name} ({m.strength})</option>
                      ))}
                    </select>
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label={idx === 0 ? 'Qty' : ''} required>
                    <input
                      type="number"
                      min={1}
                      required
                      className={inputClass}
                      value={item.quantityOrdered}
                      onChange={(e) =>
                        setPoItems((prev) => prev.map((row, i) => (i === idx ? { ...row, quantityOrdered: e.target.value } : row)))
                      }
                    />
                  </Field>
                </div>
                <div className="sm:col-span-3">
                  <Field label={idx === 0 ? `Unit Cost (${currency})` : ''} required>
                    <input
                      type="number"
                      min={0}
                      required
                      className={inputClass}
                      value={item.unitCostUgx}
                      onChange={(e) =>
                        setPoItems((prev) => prev.map((row, i) => (i === idx ? { ...row, unitCostUgx: e.target.value } : row)))
                      }
                    />
                  </Field>
                </div>
                <div className="sm:col-span-1 flex justify-end pb-1">
                  {poItems.length > 1 && (
                    <button
                      type="button"
                      aria-label="Remove medicine line"
                      onClick={() => setPoItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-2 text-[#DC2626] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] rounded cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#C7D0CC] dark:border-[#26463A]">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setPoItems((prev) => [...prev, { medicineId: '', quantityOrdered: '50', unitCostUgx: '10000' }])}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Medicine Line
            </Button>
            <div className="text-xs font-mono font-bold text-[#123F30] dark:text-[#ECFDF5] tabular-nums">
              PO Total:{' '}
              {formatUgx(
                poItems.reduce((sum, it) => sum + Number(it.quantityOrdered || 0) * Number(it.unitCostUgx || 0), 0),
                currency,
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowPoModal(false)}>Cancel</Button>
            <Button type="submit">Submit Purchase Order</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
