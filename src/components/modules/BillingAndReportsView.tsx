import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Calculator,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  Pencil,
  PieChart as PieChartIcon,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Tag,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { apiRequest } from '../../lib/api.ts';
import { formatUgx } from '../../lib/roles.ts';
import { downloadCsv } from '../../lib/utils.ts';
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

const BILLING_CHART_COLORS = ['#123F30', '#398653', '#0F766E', '#D97706', '#2D6A4F', '#6B8E78'];

export function BillingAndReportsView({
  mode,
  currency,
  facilityName,
}: {
  mode: 'billing' | 'reports';
  currency: string;
  facilityName: string;
}) {
  const [data, setData] = useState<any>({
    serviceCatalogue: [],
    invoices: [],
    invoiceItems: [],
    payments: [],
    refunds: [],
    reconciliation: { dailyCollectedUgx: 0, weeklyCollectedUgx: 0, monthlyCollectedUgx: 0, approvedRefundsUgx: 0 },
  });
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [invStatusFilter, setInvStatusFilter] = useState<string>('all');
  const [invSearch, setInvSearch] = useState('');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<number | null>(null);

  const [showInvModal, setShowInvModal] = useState(false);
  const [invPatientId, setInvPatientId] = useState('');
  const [invLineMode, setInvLineMode] = useState<'catalogue' | 'custom'>('catalogue');
  const [invServiceId, setInvServiceId] = useState('');
  const [invCustomDesc, setInvCustomDesc] = useState('');
  const [invCustomCat, setInvCustomCat] = useState('Procedure');
  const [invCustomPrice, setInvCustomPrice] = useState('');
  const [invQty, setInvQty] = useState('1');
  const [draftLines, setDraftLines] = useState<Array<{ description: string; category: string; quantity: number; unitPriceUgx: number }>>([]);

  const [statementTarget, setStatementTarget] = useState<any>(null);
  const [addChargeMode, setAddChargeMode] = useState<'catalogue' | 'custom'>('catalogue');
  const [addChargeServiceId, setAddChargeServiceId] = useState('');
  const [addChargeCustomDesc, setAddChargeCustomDesc] = useState('');
  const [addChargeCustomCat, setAddChargeCustomCat] = useState('Procedure');
  const [addChargeCustomPrice, setAddChargeCustomPrice] = useState('');
  const [addChargeQty, setAddChargeQty] = useState('1');

  const [payTarget, setPayTarget] = useState<any>(null);
  const [payForm, setPayForm] = useState({
    amountUgx: '',
    paymentMethod: 'Cash',
    transactionRef: '',
  });
  const [receiptTarget, setReceiptTarget] = useState<any>(null);

  const [refundTarget, setRefundTarget] = useState<any>(null);
  const [refundForm, setRefundForm] = useState({ amountUgx: '', reason: '' });

  const [showCatModal, setShowCatModal] = useState(false);
  const [catForm, setCatForm] = useState({ code: '', name: '', category: 'Consultation', priceUgx: '' });

  const [editCatTarget, setEditCatTarget] = useState<any>(null);
  const [editCatForm, setEditCatForm] = useState({ name: '', category: 'Consultation', priceUgx: '', isActive: true });

  const [eodOpen, setEodOpen] = useState(false);
  const [eodLoading, setEodLoading] = useState(false);
  const [eodSubmitting, setEodSubmitting] = useState(false);
  const [eodDate, setEodDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [eodData, setEodData] = useState<any>(null);
  const [eodForm, setEodForm] = useState({
    countedCashUgx: '0',
    settledMtnMomoUgx: '0',
    settledAirtelMoneyUgx: '0',
    notes: '',
  });
  const [verifiedMomoIds, setVerifiedMomoIds] = useState<number[]>([]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [billRes, ptRes] = await Promise.all([
        apiRequest('/api/billing/overview'),
        apiRequest('/api/patients'),
      ]);
      setData(billRes);
      setPatients(ptRes.patients ?? []);
    } catch (err: any) {
      setError(err.message || 'Unable to load billing records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [mode]);

  const addDraftLine = () => {
    if (invLineMode === 'custom') {
      if (!invCustomDesc.trim() || invCustomPrice === '') return;
      setDraftLines((prev) => [
        ...prev,
        {
          description: invCustomDesc.trim(),
          category: invCustomCat,
          quantity: Math.max(1, Number(invQty || 1)),
          unitPriceUgx: Math.max(0, Number(invCustomPrice || 0)),
        },
      ]);
      setInvCustomDesc('');
      setInvCustomPrice('');
      setInvQty('1');
      return;
    }
    const svc = data.serviceCatalogue.find((s: any) => String(s.id) === String(invServiceId));
    if (!svc) return;
    setDraftLines((prev) => [
      ...prev,
      {
        description: svc.name,
        category: svc.category,
        quantity: Math.max(1, Number(invQty || 1)),
        unitPriceUgx: Number(svc.priceUgx ?? svc.price_ugx ?? 0),
      },
    ]);
    setInvServiceId('');
    setInvQty('1');
  };

  const submitInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invPatientId) return;
    const svc = data.serviceCatalogue.find((s: any) => String(s.id) === String(invServiceId));
    const fallbackCustom =
      invLineMode === 'custom' && invCustomDesc.trim() && invCustomPrice !== ''
        ? [
            {
              description: invCustomDesc.trim(),
              category: invCustomCat,
              quantity: Math.max(1, Number(invQty || 1)),
              unitPriceUgx: Math.max(0, Number(invCustomPrice || 0)),
            },
          ]
        : [];
    const finalItems =
      draftLines.length > 0
        ? draftLines
        : invLineMode === 'custom'
          ? fallbackCustom
          : svc
            ? [{ description: svc.name, category: svc.category, quantity: Math.max(1, Number(invQty || 1)), unitPriceUgx: Number(svc.priceUgx ?? svc.price_ugx ?? 0) }]
            : [];
    if (finalItems.length === 0) {
      setError('Select or add at least one service line item.');
      return;
    }
    setError(null);
    try {
      await apiRequest('/api/billing/invoices', {
        method: 'POST',
        body: { patientId: Number(invPatientId), items: finalItems },
      });
      setNotice(`Generated itemized invoice with ${finalItems.length} line item(s).`);
      setShowInvModal(false);
      setInvPatientId('');
      setInvServiceId('');
      setInvCustomDesc('');
      setInvCustomPrice('');
      setInvQty('1');
      setDraftLines([]);
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to create invoice.');
    }
  };

  const appendChargeToInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statementTarget) return;
    let payload: { description: string; category: string; quantity: number; unitPriceUgx: number } | null = null;
    if (addChargeMode === 'custom') {
      if (!addChargeCustomDesc.trim() || addChargeCustomPrice === '') return;
      payload = {
        description: addChargeCustomDesc.trim(),
        category: addChargeCustomCat,
        quantity: Math.max(1, Number(addChargeQty || 1)),
        unitPriceUgx: Math.max(0, Number(addChargeCustomPrice || 0)),
      };
    } else {
      const svc = data.serviceCatalogue.find((s: any) => String(s.id) === String(addChargeServiceId));
      if (!svc) return;
      payload = {
        description: svc.name,
        category: svc.category,
        quantity: Math.max(1, Number(addChargeQty || 1)),
        unitPriceUgx: Number(svc.priceUgx ?? svc.price_ugx ?? 0),
      };
    }
    setError(null);
    try {
      const res = await apiRequest(`/api/billing/invoices/${statementTarget.id}/items`, {
        method: 'POST',
        body: payload,
      });
      setNotice(`Added ${payload.description} to ${statementTarget.invoice_number ?? statementTarget.invoiceNumber}.`);
      setAddChargeServiceId('');
      setAddChargeCustomDesc('');
      setAddChargeCustomPrice('');
      setAddChargeQty('1');
      setStatementTarget((prev: any) =>
        prev
          ? {
              ...prev,
              total_amount_ugx: res.invoice.totalAmountUgx,
              totalAmountUgx: res.invoice.totalAmountUgx,
              balance_ugx: res.invoice.balanceUgx,
              balanceUgx: res.invoice.balanceUgx,
              status: res.invoice.status,
            }
          : prev,
      );
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to add charge item.');
    }
  };

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    setError(null);
    try {
      const res = await apiRequest(`/api/billing/invoices/${payTarget.id}/pay`, {
        method: 'POST',
        body: payForm,
      });
      setNotice(`Payment recorded · Receipt ${res.payment.receiptNumber}`);
      setPayTarget(null);
      setReceiptTarget({ ...res.payment, invoice_number: payTarget.invoice_number, patient_name: payTarget.patient_name });
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to post payment.');
    }
  };

  const submitRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    setError(null);
    try {
      await apiRequest('/api/billing/refunds', {
        method: 'POST',
        body: {
          invoiceId: refundTarget.id,
          amountUgx: Number(refundForm.amountUgx),
          reason: refundForm.reason,
        },
      });
      setNotice('Refund request submitted for accounting approval.');
      setRefundTarget(null);
      setRefundForm({ amountUgx: '', reason: '' });
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to submit refund.');
    }
  };

  const decideRefund = async (refundId: number, decision: 'approved' | 'rejected') => {
    setError(null);
    try {
      await apiRequest(`/api/billing/refunds/${refundId}/approve`, {
        method: 'POST',
        body: { decision },
      });
      setNotice(`Refund #${refundId} marked ${decision}.`);
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to process refund decision.');
    }
  };

  const submitCatalogueItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/billing/catalogue', {
        method: 'POST',
        body: { ...catForm, priceUgx: Number(catForm.priceUgx) },
      });
      setNotice(`Added service item ${catForm.name} (${catForm.code}) to pricing catalogue.`);
      setShowCatModal(false);
      setCatForm({ code: '', name: '', category: 'Consultation', priceUgx: '' });
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to add service item.');
    }
  };

  const submitEditCatalogueItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCatTarget) return;
    setError(null);
    try {
      await apiRequest(`/api/billing/catalogue/${editCatTarget.id}`, {
        method: 'PATCH',
        body: {
          name: editCatForm.name,
          category: editCatForm.category,
          priceUgx: Number(editCatForm.priceUgx),
          isActive: editCatForm.isActive,
        },
      });
      setNotice(`Updated tariff for ${editCatForm.name} (${editCatTarget.code}).`);
      setEditCatTarget(null);
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to update service tariff.');
    }
  };

  const loadEodReconciliation = async (targetDate = eodDate, openModal = true) => {
    if (openModal) setEodOpen(true);
    setEodLoading(true);
    setError(null);
    try {
      const res = await apiRequest(`/api/billing/reconciliation?date=${encodeURIComponent(targetDate)}`);
      setEodData(res);
      const s = res.summary ?? {};
      setEodForm({
        countedCashUgx: String(Math.max(0, Number(s.netCashExpectedUgx ?? 0))),
        settledMtnMomoUgx: String(Number(s.mtnMomoUgx ?? 0)),
        settledAirtelMoneyUgx: String(Number(s.airtelMoneyUgx ?? 0)),
        notes: res.existingCloseout?.notes ?? '',
      });
      setVerifiedMomoIds((res.momoTransactions ?? []).filter((m: any) => Boolean(m.transactionRef)).map((m: any) => m.id));
    } catch (err: any) {
      setError(err.message || 'Unable to load cashier EOD reconciliation.');
    } finally {
      setEodLoading(false);
    }
  };

  const submitEodCloseout = async (e: React.FormEvent) => {
    e.preventDefault();
    setEodSubmitting(true);
    setError(null);
    try {
      const res = await apiRequest('/api/billing/reconciliation/close', {
        method: 'POST',
        body: {
          shiftDate: eodDate,
          countedCashUgx: Number(eodForm.countedCashUgx || 0),
          settledMtnMomoUgx: Number(eodForm.settledMtnMomoUgx || 0),
          settledAirtelMoneyUgx: Number(eodForm.settledAirtelMoneyUgx || 0),
          verifiedMomoPaymentIds: verifiedMomoIds,
          notes: eodForm.notes,
        },
      });
      const rec = res.reconciliation;
      setNotice(
        `Saved EOD closeout for ${eodDate}. Cash variance: ${formatUgx(rec.cashVarianceUgx ?? rec.cash_variance_ugx ?? 0, currency)}.`,
      );
      await loadEodReconciliation(eodDate, false);
    } catch (err: any) {
      setError(err.message || 'Unable to close cashier shift.');
    } finally {
      setEodSubmitting(false);
    }
  };

  const totalBilled = (data.invoices ?? []).reduce((s: number, i: any) => s + Number(i.total_amount_ugx ?? i.totalAmountUgx ?? 0), 0);
  const totalCollected = (data.invoices ?? []).reduce((s: number, i: any) => s + Number(i.paid_amount_ugx ?? i.paidAmountUgx ?? 0), 0);
  const totalOutstanding = (data.invoices ?? []).reduce((s: number, i: any) => s + Number(i.balance_ugx ?? i.balanceUgx ?? 0), 0);
  const collectionRatePct = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 100;

  const unpaidInvoices = (data.invoices ?? [])
    .filter((inv: any) => Number(inv.balance_ugx ?? inv.balanceUgx ?? 0) > 0 && inv.status !== 'refunded')
    .map((inv: any) => {
      const createdRaw = inv.created_at ?? inv.createdAt;
      const ageDays = createdRaw ? Math.max(0, Math.floor((Date.now() - new Date(createdRaw).getTime()) / 86400000)) : 0;
      const bucket = ageDays <= 7 ? '0-7 Days' : ageDays <= 30 ? '8-30 Days' : '31+ Days';
      return {
        ...inv,
        balance: Number(inv.balance_ugx ?? inv.balanceUgx ?? 0),
        ageDays,
        bucket,
      };
    })
    .sort((a: any, b: any) => b.ageDays - a.ageDays || b.balance - a.balance);

  const agingBuckets = [
    {
      label: 'Current (0–7 Days)',
      key: '0-7 Days',
      count: unpaidInvoices.filter((i: any) => i.bucket === '0-7 Days').length,
      amount: unpaidInvoices.filter((i: any) => i.bucket === '0-7 Days').reduce((s: number, i: any) => s + i.balance, 0),
    },
    {
      label: 'Past Due (8–30 Days)',
      key: '8-30 Days',
      count: unpaidInvoices.filter((i: any) => i.bucket === '8-30 Days').length,
      amount: unpaidInvoices.filter((i: any) => i.bucket === '8-30 Days').reduce((s: number, i: any) => s + i.balance, 0),
    },
    {
      label: 'Overdue (31+ Days)',
      key: '31+ Days',
      count: unpaidInvoices.filter((i: any) => i.bucket === '31+ Days').length,
      amount: unpaidInvoices.filter((i: any) => i.bucket === '31+ Days').reduce((s: number, i: any) => s + i.balance, 0),
    },
  ];

  const recon = data.reconciliation ?? {
    dailyCollectedUgx: 0,
    weeklyCollectedUgx: 0,
    monthlyCollectedUgx: 0,
    approvedRefundsUgx: 0,
  };

  const revenueByMethodMap: Record<string, number> = {};
  (data.payments ?? []).forEach((p: any) => {
    const m = p.payment_method ?? p.paymentMethod ?? 'Cash';
    revenueByMethodMap[m] = (revenueByMethodMap[m] || 0) + Number(p.amount_ugx ?? p.amountUgx ?? 0);
  });
  const revenueByMethod = Object.entries(revenueByMethodMap).map(([method, amount]) => ({ method, amount }));

  const categoryRevenueMap: Record<string, { category: string; items: number; totalUgx: number }> = {};
  (data.invoiceItems ?? []).forEach((it: any) => {
    const cat = it.category || 'General';
    if (!categoryRevenueMap[cat]) categoryRevenueMap[cat] = { category: cat, items: 0, totalUgx: 0 };
    categoryRevenueMap[cat].items += Number(it.quantity || 1);
    categoryRevenueMap[cat].totalUgx += Number(it.lineTotalUgx ?? it.line_total_ugx ?? 0);
  });
  const categoryBreakdown = Object.values(categoryRevenueMap).sort((a, b) => b.totalUgx - a.totalUgx);

  const filteredInvoices = (data.invoices ?? []).filter((inv: any) => {
    const matchesStatus = invStatusFilter === 'all' || inv.status === invStatusFilter;
    const q = invSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      String(inv.invoice_number ?? inv.invoiceNumber ?? '').toLowerCase().includes(q) ||
      String(inv.patient_name || '').toLowerCase().includes(q) ||
      String(inv.mrn || '').toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const exportInvoicesCsv = () => {
    downloadCsv(
      `nva-invoices-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Invoice Number', 'Patient', 'MRN', 'Total', 'Paid', 'Balance', 'Status'],
      (data.invoices ?? []).map((inv: any) => [
        inv.invoice_number ?? inv.invoiceNumber,
        inv.patient_name,
        inv.mrn,
        inv.total_amount_ugx ?? inv.totalAmountUgx,
        inv.paid_amount_ugx ?? inv.paidAmountUgx,
        inv.balance_ugx ?? inv.balanceUgx,
        inv.status,
      ]),
    );
  };

  const exportArAgingCsv = () => {
    downloadCsv(
      `nva-ar-aging-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Invoice Number', 'Patient', 'MRN', 'Age Days', 'Aging Bucket', 'Balance Due', 'Status'],
      unpaidInvoices.map((inv: any) => [
        inv.invoice_number ?? inv.invoiceNumber,
        inv.patient_name,
        inv.mrn,
        inv.ageDays,
        inv.bucket,
        inv.balance,
        inv.status,
      ]),
    );
  };

  const exportPaymentsCsv = () => {
    downloadCsv(
      `nva-payments-ledger-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Receipt Number', 'Invoice Number', 'Patient', 'Method', 'Transaction Ref', 'Amount', 'Paid At'],
      (data.payments ?? []).map((p: any) => [
        p.receipt_number ?? p.receiptNumber,
        p.invoice_number ?? '',
        p.patient_name ?? '',
        p.payment_method ?? p.paymentMethod,
        p.transaction_ref ?? p.transactionRef ?? '',
        p.amount_ugx ?? p.amountUgx,
        p.paid_at ?? p.paidAt ?? '',
      ]),
    );
  };

  const invoicesPager = usePagination(filteredInvoices, 10);
  const paymentsPager = usePagination(data.payments ?? [], 8);
  const arPager = usePagination(unpaidInvoices, 10);

  const selectedInvoice =
    filteredInvoices.find((i: any) => i.id === selectedInvoiceId) ??
    invoicesPager.pagedItems[0] ??
    null;

  const invoiceTabCounts = {
    all: (data.invoices ?? []).length,
    unpaid: (data.invoices ?? []).filter((i: any) => i.status === 'unpaid').length,
    partial: (data.invoices ?? []).filter((i: any) => i.status === 'partial').length,
    paid: (data.invoices ?? []).filter((i: any) => i.status === 'paid').length,
    refunded: (data.invoices ?? []).filter((i: any) => i.status === 'refunded').length,
  };

  return (
    <div className="space-y-6">
      {notice && <Banner type="success" message={notice} onDismiss={() => setNotice(null)} />}
      {error && <Banner type="error" message={error} onDismiss={() => setError(null)} />}

      <PageHeader
        icon={mode === 'billing' ? Wallet : BarChart3}
        title={mode === 'billing' ? 'Accounts, Billing & Finance' : 'Financial & Operational Reports'}
        subtitle={
          mode === 'billing'
            ? `Manage itemized patient invoices, cash/MoMo receipts, refunds, and service tariffs for ${facilityName}`
            : `Real-time revenue analytics, A/R aging, and exportable financial statements for ${facilityName}`
        }
        actions={
          mode === 'billing' ? (
            <div className="flex flex-wrap items-center gap-2 no-print">
              <Button size="sm" variant="outline" onClick={() => loadEodReconciliation(eodDate, true)}>
                <Calculator className="h-3.5 w-3.5" />
                EOD Cashier & MoMo Closeout
              </Button>
              <Button size="sm" onClick={() => setShowInvModal(true)}>
                <Plus className="h-3.5 w-3.5" />
                Create Invoice
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 no-print">
              <Button variant="outline" size="sm" onClick={() => loadEodReconciliation(eodDate, true)}>
                <Calculator className="h-3.5 w-3.5" />
                EOD Closeout
              </Button>
              <Button variant="outline" size="sm" onClick={exportInvoicesCsv}>
                <Download className="h-3.5 w-3.5" />
                Invoices CSV
              </Button>
              <Button variant="outline" size="sm" onClick={exportPaymentsCsv}>
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Payments CSV
              </Button>
              <Button size="sm" onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </Button>
            </div>
          )
        }
      />

      {mode === 'billing' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricTile
              icon={FileText}
              label="Total Invoiced"
              value={formatUgx(totalBilled, currency)}
              meta={`${(data.invoices ?? []).length} patient invoices`}
              variant="forest"
            />
            <MetricTile
              icon={CheckCircle2}
              label="Total Collected"
              value={formatUgx(totalCollected, currency)}
              meta={`${collectionRatePct}% collection efficiency`}
              variant="leaf"
            />
            <MetricTile
              icon={Clock}
              label="Outstanding Receivables"
              value={formatUgx(totalOutstanding, currency)}
              meta={`${unpaidInvoices.length} open balance(s)`}
              variant={totalOutstanding > 0 ? 'warning' : 'surface'}
            />
            <MetricTile
              icon={CreditCard}
              label="Today's Collections"
              value={formatUgx(recon.dailyCollectedUgx, currency)}
              meta={`${(data.payments ?? []).length} verified receipts`}
              variant="sage"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <Surface className="p-5 space-y-4 xl:col-span-8">
              <SectionHeader
                tone="forest"
                icon={Receipt}
                title="Patient Invoices & Payment Collection"
                subtitle="Supports partial payments, itemized receipts, refund requests, and verified cash/bank/mobile money references"
                action={
                  <Button
                    size="xs"
                    variant="ghost"
                    className="text-white/90 hover:text-white hover:bg-white/15"
                    onClick={exportInvoicesCsv}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export CSV
                  </Button>
                }
              />

              <SegmentedTabs
                value={invStatusFilter}
                onChange={setInvStatusFilter}
                options={[
                  { value: 'all', label: 'All Invoices', count: invoiceTabCounts.all },
                  { value: 'unpaid', label: 'Unpaid', count: invoiceTabCounts.unpaid },
                  { value: 'partial', label: 'Partial', count: invoiceTabCounts.partial },
                  { value: 'paid', label: 'Paid', count: invoiceTabCounts.paid },
                  { value: 'refunded', label: 'Refunded', count: invoiceTabCounts.refunded },
                ]}
              />

              <SearchFilterBar
                search={invSearch}
                onSearchChange={setInvSearch}
                placeholder="Search invoice #, patient name, or MRN..."
                onReset={invSearch || invStatusFilter !== 'all' ? () => { setInvSearch(''); setInvStatusFilter('all'); } : undefined}
              />

              <DataTableShell
                loading={loading}
                isEmpty={filteredInvoices.length === 0}
                empty={
                  <EmptyState
                    icon={Receipt}
                    title="No matching invoices"
                    description="Create a new invoice or adjust your status/search filter."
                    action={
                      <Button size="sm" onClick={() => setShowInvModal(true)}>
                        <Plus className="h-3.5 w-3.5" />
                        Create Invoice
                      </Button>
                    }
                  />
                }
              >
                <table className="nva-table w-full text-left border-collapse text-xs">
                  <thead>
                    <tr>
                      <th>Invoice #</th>
                      <th>Patient</th>
                      <th className="text-right">Total</th>
                      <th className="text-right">Paid</th>
                      <th className="text-right">Balance</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoicesPager.pagedItems.map((inv: any) => {
                      const bal = Number(inv.balance_ugx ?? inv.balanceUgx ?? 0);
                      const paid = Number(inv.paid_amount_ugx ?? inv.paidAmountUgx ?? 0);
                      const itemCount = (data.invoiceItems ?? []).filter((it: any) => Number(it.invoiceId ?? it.invoice_id) === Number(inv.id)).length;
                      const isSelected = selectedInvoice?.id === inv.id;
                      return (
                        <tr
                          key={inv.id}
                          onClick={() => setSelectedInvoiceId(inv.id)}
                          className={`cursor-pointer ${isSelected ? 'bg-[#EEF5F0] dark:bg-[#0E2019]' : ''}`}
                        >
                          <td>
                            <div className="font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5]">{inv.invoice_number ?? inv.invoiceNumber}</div>
                            <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{itemCount} item(s)</div>
                          </td>
                          <td>
                            <div className="font-medium text-[#24332C] dark:text-[#F2FBF6]">{inv.patient_name}</div>
                            <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{inv.mrn}</div>
                          </td>
                          <td className="text-right font-mono tabular-nums">
                            {formatUgx(inv.total_amount_ugx ?? inv.totalAmountUgx, currency)}
                          </td>
                          <td className="text-right font-mono tabular-nums text-[#398653] dark:text-[#6EE7A8] font-semibold">
                            {formatUgx(paid, currency)}
                          </td>
                          <td className="text-right font-mono tabular-nums font-bold text-[#24332C] dark:text-[#F2FBF6]">
                            {formatUgx(bal, currency)}
                          </td>
                          <td>
                            <StatusText status={inv.status} />
                          </td>
                          <td
                            className="text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <Button size="xs" variant="outline" onClick={() => setStatementTarget(inv)}>
                                Statement
                              </Button>
                              {bal > 0 && (
                                <Button
                                  size="xs"
                                  variant="secondary"
                                  onClick={() => {
                                    setPayTarget(inv);
                                    setPayForm({ amountUgx: String(bal), paymentMethod: 'Cash', transactionRef: '' });
                                  }}
                                >
                                  Pay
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
                page={invoicesPager.page}
                totalPages={invoicesPager.totalPages}
                totalItems={invoicesPager.totalItems}
                startIndex={invoicesPager.startIndex}
                endIndex={invoicesPager.endIndex}
                onPageChange={invoicesPager.setPage}
              />
            </Surface>

            {/* Right-Side Selected Invoice Details Inspection Card */}
            <Surface className="p-5 space-y-4 xl:col-span-4 xl:sticky xl:top-20">
              <SectionHeader tone="forest" icon={Receipt} title="Invoice Details" />
              {selectedInvoice ? (() => {
                const bal = Number(selectedInvoice.balance_ugx ?? selectedInvoice.balanceUgx ?? 0);
                const paid = Number(selectedInvoice.paid_amount_ugx ?? selectedInvoice.paidAmountUgx ?? 0);
                const total = Number(selectedInvoice.total_amount_ugx ?? selectedInvoice.totalAmountUgx ?? 0);
                const lines = (data.invoiceItems ?? []).filter(
                  (it: any) => Number(it.invoiceId ?? it.invoice_id) === Number(selectedInvoice.id),
                );
                return (
                  <div className="space-y-4 text-xs">
                    <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC]/80 dark:border-[#26463A]/80">
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5] truncate">
                          {selectedInvoice.patient_name}
                        </div>
                        <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                          {selectedInvoice.invoice_number ?? selectedInvoice.invoiceNumber} · {selectedInvoice.mrn}
                        </div>
                      </div>
                      <StatusText status={selectedInvoice.status} />
                    </div>

                    <DetailKeyValue
                      items={[
                        { label: 'Billed Total', value: formatUgx(total, currency), mono: true },
                        { label: 'Paid to Date', value: formatUgx(paid, currency), mono: true },
                        { label: 'Outstanding Balance', value: formatUgx(bal, currency), mono: true },
                        { label: 'Itemized Lines', value: lines.length, mono: true },
                      ]}
                    />

                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button size="sm" variant="outline" onClick={() => setStatementTarget(selectedInvoice)}>
                        <FileText className="h-3.5 w-3.5" />
                        Statement
                      </Button>
                      {bal > 0 && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setPayTarget(selectedInvoice);
                            setPayForm({ amountUgx: String(bal), paymentMethod: 'Cash', transactionRef: '' });
                          }}
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Record Payment
                        </Button>
                      )}
                      {paid > 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setRefundTarget(selectedInvoice);
                            setRefundForm({ amountUgx: String(paid), reason: '' });
                          }}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Refund
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })() : (
                <EmptyState
                  title="Select an invoice"
                  description="Click any invoice row to inspect line-item totals and record a payment."
                />
              )}
            </Surface>
          </div>

          <QuickActionsPanel
            layout="strip"
            actions={[
              {
                label: 'Create Invoice',
                icon: Plus,
                tone: 'forest',
                onClick: () => setShowInvModal(true),
              },
              {
                label: 'EOD Cashier Closeout',
                icon: Calculator,
                tone: 'leaf',
                onClick: () => loadEodReconciliation(eodDate, true),
              },
              {
                label: 'Add Service Tariff',
                icon: Tag,
                tone: 'sage',
                onClick: () => setShowCatModal(true),
              },
              {
                label: 'Export Invoices CSV',
                icon: Download,
                tone: 'surface',
                onClick: exportInvoicesCsv,
              },
            ]}
          />

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2">
              <Surface className="p-5 space-y-4">
                <SectionHeader
                  tone="forest"
                  icon={CreditCard}
                  title="Payment Receipts Ledger"
                  subtitle="Verified cash, bank, and mobile money payment entries"
                  action={
                    <Button
                      size="xs"
                      variant="ghost"
                      className="text-white/90 hover:text-white hover:bg-white/15"
                      onClick={exportPaymentsCsv}
                    >
                      <Download className="h-3.5 w-3.5" />
                      CSV
                    </Button>
                  }
                />
                <DataTableShell
                  isEmpty={(data.payments ?? []).length === 0}
                  empty={
                    <EmptyState
                      icon={Receipt}
                      title="No payments posted yet"
                      description="Posted invoice payments generate official NVA receipts here."
                    />
                  }
                >
                  <table className="nva-table w-full text-left border-collapse text-xs">
                    <thead>
                      <tr>
                        <th>Receipt #</th>
                        <th>Patient</th>
                        <th>Method</th>
                        <th className="text-right">Amount</th>
                        <th className="text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paymentsPager.pagedItems.map((p: any) => (
                        <tr key={p.id}>
                          <td className="font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5]">{p.receipt_number ?? p.receiptNumber}</td>
                          <td className="font-medium text-[#24332C] dark:text-[#F2FBF6]">{p.patient_name}</td>
                          <td className="text-[#55665E] dark:text-[#B4C8BE]">
                            {p.payment_method ?? p.paymentMethod} {p.transaction_ref ? `· ${p.transaction_ref}` : ''}
                          </td>
                          <td className="text-right font-mono tabular-nums font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                            {formatUgx(p.amount_ugx ?? p.amountUgx, currency)}
                          </td>
                          <td className="text-right">
                            <Button size="xs" variant="outline" onClick={() => setReceiptTarget(p)}>
                              <Receipt className="h-3.5 w-3.5" />
                              View
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </DataTableShell>
                <TablePagination
                  page={paymentsPager.page}
                  totalPages={paymentsPager.totalPages}
                  totalItems={paymentsPager.totalItems}
                  startIndex={paymentsPager.startIndex}
                  endIndex={paymentsPager.endIndex}
                  onPageChange={paymentsPager.setPage}
                />
              </Surface>
            </div>

            <div className="space-y-6">
              <QuickActionsPanel
                title="Finance Quick Actions"
                subtitle="Cashier and billing desk shortcuts"
                headerTone="leaf"
                actions={[
                  { label: 'Create Invoice', description: 'Bill patient services', icon: Plus, tone: 'forest', onClick: () => setShowInvModal(true) },
                  { label: 'EOD Closeout', description: 'Cash & MoMo shift', icon: Calculator, tone: 'sage', onClick: () => loadEodReconciliation(eodDate, true) },
                  { label: 'Add Tariff Item', description: 'Service pricing', icon: Tag, onClick: () => setShowCatModal(true) },
                  { label: 'Export Ledger', description: 'Download CSV report', icon: Download, onClick: exportPaymentsCsv },
                ]}
              />

              <Surface className="p-5">
                <SectionHeader
                  tone="forest"
                  icon={RotateCcw}
                  title="Refunds & Adjustments"
                  subtitle="Dual-control accounting approval"
                />
                <div className="space-y-2.5">
                  {(data.refunds ?? []).length > 0 ? (
                    data.refunds.map((rf: any) => (
                      <div key={rf.id} className="p-3 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5] truncate">
                            {rf.invoice_number} · {rf.patient_name}
                          </div>
                          <div className="text-[#55665E] dark:text-[#B4C8BE] mt-0.5 truncate">
                            <span className="font-mono font-semibold text-[#24332C] dark:text-[#F2FBF6]">
                              {formatUgx(rf.amount_ugx ?? rf.amountUgx, currency)}
                            </span>{' '}
                            · {rf.reason}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <StatusText status={rf.status} />
                          {rf.status === 'pending' && (
                            <>
                              <Button size="sm" variant="secondary" onClick={() => decideRefund(rf.id, 'approved')}>
                                Approve
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => decideRefund(rf.id, 'rejected')}>
                                Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <EmptyState
                      icon={RotateCcw}
                      title="No refund requests"
                      description="Refund requests initiated against paid invoices appear here for approval."
                    />
                  )}
                </div>
              </Surface>
            </div>
          </div>

          <Surface className="p-5">
            <SectionHeader
              tone="forest"
              icon={Tag}
              title="Service Pricing Catalogue"
              subtitle="Configurable facility consultation, diagnostic, procedure, and ward billing tariffs"
              action={
                <Button size="xs" variant="secondary" onClick={() => setShowCatModal(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Service Item
                </Button>
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(data.serviceCatalogue ?? []).map((svc: any) => {
                const isActive = svc.isActive !== false && svc.is_active !== false;
                const price = svc.priceUgx ?? svc.price_ugx ?? 0;
                return (
                  <div
                    key={svc.id}
                    className={`p-3.5 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] text-xs flex items-center justify-between gap-2 transition-colors hover:border-[#398653] dark:hover:border-[#6EE7A8] ${
                      isActive ? 'bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60' : 'bg-[#F3F7F4]/20 dark:bg-[#0E1E18]/20 opacity-65'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5] truncate">{svc.name}</div>
                      <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE] mt-0.5 flex items-center gap-2">
                        <span>{svc.code} · {svc.category}</span>
                        {!isActive && <StatusText status="inactive" />}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="font-mono tabular-nums font-bold text-[#123F30] dark:text-[#ECFDF5] whitespace-nowrap">
                        {formatUgx(price, currency)}
                      </div>
                      <button
                        type="button"
                        title="Edit tariff"
                        onClick={() => {
                          setEditCatTarget(svc);
                          setEditCatForm({
                            name: svc.name,
                            category: svc.category,
                            priceUgx: String(price),
                            isActive,
                          });
                        }}
                        className="p-1.5 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-white text-[#123F30] dark:text-[#ECFDF5] hover:bg-[#DCE9E1] dark:hover:bg-[#1B4232] cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Surface>
        </>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricTile
              icon={Wallet}
              label="Today's Collections"
              value={formatUgx(recon.dailyCollectedUgx, currency)}
              meta="Posted today"
              variant="forest"
            />
            <MetricTile
              icon={TrendingUp}
              label="7-Day Collections"
              value={formatUgx(recon.weeklyCollectedUgx, currency)}
              meta="Rolling 7 days"
              variant="leaf"
            />
            <MetricTile
              icon={BarChart3}
              label="30-Day Collections"
              value={formatUgx(recon.monthlyCollectedUgx, currency)}
              meta={`${collectionRatePct}% invoice collection rate`}
              variant="sage"
            />
            <MetricTile
              icon={RotateCcw}
              label="Approved Refunds"
              value={formatUgx(recon.approvedRefundsUgx, currency)}
              meta={`${totalOutstanding > 0 ? `${unpaidInvoices.length} A/R open` : 'All settled'}`}
              variant={recon.approvedRefundsUgx > 0 ? 'warning' : 'surface'}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Surface className="p-5 lg:col-span-7">
              <SectionHeader
                tone="forest"
                icon={BarChart3}
                title="Collections by Payment Method"
                subtitle="Verified revenue breakdown across Cash, MTN MoMo, Airtel Money, Card & Bank"
              />
              <div className="h-64">
                {revenueByMethod.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueByMethod}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--nva-silver)" />
                      <XAxis dataKey="method" tick={{ fontSize: 11, fill: 'var(--nva-muted)' }} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--nva-muted)' }} />
                      <Tooltip contentStyle={{ backgroundColor: 'var(--nva-surface)', borderColor: 'var(--nva-silver)', color: 'var(--nva-charcoal)', borderRadius: '10px', fontSize: '12px' }} formatter={(val: any) => formatUgx(Number(val), currency)} />
                      <Bar dataKey="amount" fill="var(--nva-chart-primary)" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState title="No payment analytics yet" description="Post payments against invoices to view payment method breakdowns." />
                )}
              </div>
            </Surface>

            <Surface className="p-5 lg:col-span-5">
              <SectionHeader
                tone="forest"
                icon={PieChartIcon}
                title="Revenue by Department"
                subtitle="Gross billed share per service unit"
              />
              <div>
                {categoryBreakdown.length > 0 ? (
                  <CenterDonutChart
                    data={categoryBreakdown.slice(0, 5).map((r) => ({ name: r.category, value: r.totalUgx }))}
                    centerValue={formatUgx(totalBilled, currency)}
                    centerLabel="Total Billed"
                    colors={BILLING_CHART_COLORS}
                    valueFormatter={(val) => formatUgx(val, currency)}
                  />
                ) : (
                  <EmptyState title="No department data" description="Generated invoices populate service department breakdowns." />
                )}
              </div>
            </Surface>
          </div>

          <Surface className="p-5 space-y-4">
            <SectionHeader
              tone="forest"
              icon={FileText}
              title="Billed Revenue by Service Department"
              subtitle="Itemized breakdown across Consultation, Laboratory, Pharmacy, Radiology, and Procedures"
            />
            <DataTableShell
              isEmpty={categoryBreakdown.length === 0}
              empty={
                <EmptyState
                  title="No billed service items yet"
                  description="Generated invoices populate service department breakdowns here."
                />
              }
            >
              <table className="nva-table w-full text-left border-collapse text-xs">
                <thead>
                  <tr>
                    <th>Service Category</th>
                    <th className="text-right">Billed Units</th>
                    <th className="text-right">Gross Billed Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryBreakdown.map((row) => (
                    <tr key={row.category}>
                      <td className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{row.category}</td>
                      <td className="text-right font-mono tabular-nums">{row.items}</td>
                      <td className="text-right font-mono tabular-nums font-semibold text-[#24332C] dark:text-[#F2FBF6]">
                        {formatUgx(row.totalUgx, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTableShell>
          </Surface>

          <Surface className="p-5 space-y-5">
            <SectionHeader
              tone="forest"
              icon={Clock}
              title="Aged Accounts Receivable (A/R) & Collection Performance"
              subtitle={`${formatUgx(totalCollected, currency)} collected of ${formatUgx(totalBilled, currency)} total billed`}
              action={
                unpaidInvoices.length > 0 ? (
                  <Button
                    variant="ghost"
                    size="xs"
                    className="text-white/90 hover:text-white hover:bg-white/15 no-print"
                    onClick={exportArAgingCsv}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export A/R CSV
                  </Button>
                ) : undefined
              }
            />

            <ProgressBar
              label="Overall Invoice Collection Rate"
              value={collectionRatePct}
              max={100}
              tone={collectionRatePct >= 80 ? 'emerald' : 'warning'}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricTile
                icon={CheckCircle2}
                label="Collection Rate"
                value={`${collectionRatePct}%`}
                variant={collectionRatePct >= 80 ? 'leaf' : 'warning'}
              />
              {agingBuckets.map((b) => (
                <MetricTile
                  key={b.key}
                  icon={Clock}
                  label={b.label}
                  value={formatUgx(b.amount, currency)}
                  meta={`${b.count} open invoice(s)`}
                  variant={b.key === '31+ Days' && b.amount > 0 ? 'danger' : 'surface'}
                />
              ))}
            </div>

            <DataTableShell
              isEmpty={unpaidInvoices.length === 0}
              empty={
                <EmptyState
                  icon={CheckCircle2}
                  title="Zero overdue receivables"
                  description="All generated patient invoices are settled in full."
                />
              }
            >
              <table className="nva-table w-full text-left border-collapse text-xs">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Patient</th>
                    <th>Aging Bucket</th>
                    <th className="text-right">Balance Due</th>
                    <th className="text-right no-print">Follow-Up</th>
                  </tr>
                </thead>
                <tbody>
                  {arPager.pagedItems.map((inv: any) => (
                    <tr key={inv.id}>
                      <td className="font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                        {inv.invoice_number ?? inv.invoiceNumber}
                      </td>
                      <td>
                        <div className="font-medium text-[#24332C] dark:text-[#F2FBF6]">{inv.patient_name}</div>
                        <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{inv.mrn}</div>
                      </td>
                      <td className="font-mono tabular-nums">
                        <span className={inv.bucket === '31+ Days' ? 'text-[#DC2626] dark:text-[#FCA5A5] font-semibold' : 'text-[#55665E] dark:text-[#B4C8BE]'}>
                          {inv.bucket} ({inv.ageDays}d)
                        </span>
                      </td>
                      <td className="text-right font-mono tabular-nums font-semibold text-[#D97706] dark:text-[#FCD34D]">
                        {formatUgx(inv.balance, currency)}
                      </td>
                      <td className="text-right whitespace-nowrap no-print">
                        <div className="inline-flex items-center gap-1.5">
                          <Button size="xs" variant="outline" onClick={() => setStatementTarget(inv)}>
                            Statement
                          </Button>
                          <Button
                            size="xs"
                            onClick={() => {
                              setPayTarget(inv);
                              setPayForm({ amountUgx: String(inv.balance), paymentMethod: 'Cash', transactionRef: '' });
                            }}
                          >
                            Collect
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTableShell>
            <TablePagination
              page={arPager.page}
              totalPages={arPager.totalPages}
              totalItems={arPager.totalItems}
              startIndex={arPager.startIndex}
              endIndex={arPager.endIndex}
              onPageChange={arPager.setPage}
            />
          </Surface>
        </div>
      )}

      {/* Create Multi-Item Invoice Modal */}
      <Modal
        open={showInvModal}
        title="Create Itemized Invoice"
        subtitle="Combine consultation, diagnostic, or procedure charges into a single patient bill"
        onClose={() => setShowInvModal(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={submitInvoice} className="space-y-4">
          <Field label="Patient" required>
            <select required className={inputClass} value={invPatientId} onChange={(e) => setInvPatientId(e.target.value)}>
              <option value="">Select patient...</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.fullName} ({p.mrn})</option>
              ))}
            </select>
          </Field>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5]">Line Item Source</span>
            <div className="inline-flex items-center gap-1 p-0.5 bg-[#DCE9E1] dark:bg-[#143326] rounded-md border border-[#C7D0CC] dark:border-[#26463A]">
              {([
                { k: 'catalogue', l: 'Service Catalogue' },
                { k: 'custom', l: 'Custom Charge' },
              ] as const).map((m) => (
                <button
                  key={m.k}
                  type="button"
                  onClick={() => setInvLineMode(m.k)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded whitespace-nowrap shrink-0 cursor-pointer ${
                    invLineMode === m.k ? 'bg-white dark:bg-[#0C1713] text-[#123F30] dark:text-[#ECFDF5] shadow-xs' : 'text-[#24332C] dark:text-[#F2FBF6]'
                  }`}
                >
                  {m.l}
                </button>
              ))}
            </div>
          </div>

          {invLineMode === 'catalogue' ? (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
              <div className="sm:col-span-2">
                <Field label="Service Catalogue Item">
                  <select className={inputClass} value={invServiceId} onChange={(e) => setInvServiceId(e.target.value)}>
                    <option value="">Select service...</option>
                    {data.serviceCatalogue
                      .filter((s: any) => s.isActive !== false && s.is_active !== false)
                      .map((s: any) => (
                        <option key={s.id} value={s.id}>
                          {s.name} — {formatUgx(s.priceUgx ?? s.price_ugx, currency)}
                        </option>
                      ))}
                  </select>
                </Field>
              </div>
              <Field label="Qty">
                <input type="number" min={1} className={inputClass} value={invQty} onChange={(e) => setInvQty(e.target.value)} />
              </Field>
              <Button type="button" variant="secondary" onClick={addDraftLine} disabled={!invServiceId}>
                <Plus className="h-3.5 w-3.5" />
                Add Line
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end p-3 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A]">
              <div className="sm:col-span-5">
                <Field label="Custom Description">
                  <input
                    className={inputClass}
                    value={invCustomDesc}
                    onChange={(e) => setInvCustomDesc(e.target.value)}
                    placeholder="e.g. Surgical Dressing Pack"
                  />
                </Field>
              </div>
              <div className="sm:col-span-3">
                <Field label="Category">
                  <select className={inputClass} value={invCustomCat} onChange={(e) => setInvCustomCat(e.target.value)}>
                    <option value="Procedure">Procedure</option>
                    <option value="Consultation">Consultation</option>
                    <option value="Laboratory">Laboratory</option>
                    <option value="Radiology">Radiology</option>
                    <option value="Pharmacy">Pharmacy</option>
                    <option value="Inpatient Ward">Inpatient Ward</option>
                  </select>
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label={`Price (${currency})`}>
                  <input
                    type="number"
                    min={0}
                    className={inputClass}
                    value={invCustomPrice}
                    onChange={(e) => setInvCustomPrice(e.target.value)}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Qty">
                  <input type="number" min={1} className={inputClass} value={invQty} onChange={(e) => setInvQty(e.target.value)} />
                </Field>
              </div>
              <div className="sm:col-span-12 flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={addDraftLine}
                  disabled={!invCustomDesc.trim() || invCustomPrice === ''}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Custom Line
                </Button>
              </div>
            </div>
          )}

          {draftLines.length > 0 && (
            <div className="p-3 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A] space-y-2 text-xs">
              <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Invoice Line Items ({draftLines.length})</div>
              {draftLines.map((line, idx) => (
                <div key={`${line.description}-${idx}`} className="flex items-center justify-between gap-2 bg-white dark:bg-[#0C1713] px-2.5 py-1.5 rounded border border-[#C7D0CC] dark:border-[#26463A]">
                  <div>
                    <div className="font-medium text-[#24332C] dark:text-[#F2FBF6]">{line.description}</div>
                    <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE] font-mono">
                      {line.category} · {line.quantity} × {formatUgx(line.unitPriceUgx, currency)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold tabular-nums">
                      {formatUgx(line.quantity * line.unitPriceUgx, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDraftLines((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[#DC2626] dark:text-[#FCA5A5] hover:opacity-80 cursor-pointer"
                      aria-label="Remove line item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              <div className="flex justify-between pt-2 border-t border-[#C7D0CC] dark:border-[#26463A] font-mono font-bold text-[#123F30] dark:text-[#ECFDF5]">
                <span>Invoice Total</span>
                <span>
                  {formatUgx(draftLines.reduce((sum, it) => sum + it.quantity * it.unitPriceUgx, 0), currency)}
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowInvModal(false)}>Cancel</Button>
            <Button type="submit">Generate Invoice</Button>
          </div>
        </form>
      </Modal>

      {/* Itemized Invoice Statement & Add Charge Modal */}
      <Modal
        open={!!statementTarget}
        title={`Itemized Statement · ${statementTarget?.invoice_number ?? statementTarget?.invoiceNumber ?? ''}`}
        subtitle={statementTarget ? `${statementTarget.patient_name} (${statementTarget.mrn})` : undefined}
        onClose={() => setStatementTarget(null)}
        maxWidth="max-w-lg"
      >
        {statementTarget && (() => {
          const items = (data.invoiceItems ?? []).filter(
            (it: any) => Number(it.invoiceId ?? it.invoice_id) === Number(statementTarget.id),
          );
          const total = Number(statementTarget.total_amount_ugx ?? statementTarget.totalAmountUgx ?? 0);
          const paid = Number(statementTarget.paid_amount_ugx ?? statementTarget.paidAmountUgx ?? 0);
          const bal = Number(statementTarget.balance_ugx ?? statementTarget.balanceUgx ?? 0);
          return (
            <div className="space-y-4 text-xs">
              <div className="flex items-center gap-3 pb-3 border-b border-[#C7D0CC] dark:border-[#26463A]">
                <img src={NVA_LOGO_URL} alt="NVA Digital Health Solutions" className="h-12 w-auto object-contain rounded bg-white" />
                <div>
                  <div className="font-display font-bold text-sm text-[#123F30] dark:text-[#ECFDF5]">{facilityName}</div>
                  <div className="text-[#55665E] dark:text-[#B4C8BE]">Itemized Patient Bill · Better Care. Healthier Tomorrow.</div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#C7D0CC] dark:border-[#26463A] text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                      <th className="py-1.5 pr-2">Description</th>
                      <th className="py-1.5 pr-2 text-right">Qty</th>
                      <th className="py-1.5 pr-2 text-right">Unit</th>
                      <th className="py-1.5 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C7D0CC]/50 dark:divide-[#26463A]/50">
                    {items.length > 0 ? (
                      items.map((it: any) => (
                        <tr key={it.id}>
                          <td className="py-2 pr-2">
                            <div className="font-medium text-[#24332C] dark:text-[#F2FBF6]">{it.description}</div>
                            <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{it.category}</div>
                          </td>
                          <td className="py-2 pr-2 text-right font-mono tabular-nums">{it.quantity}</td>
                          <td className="py-2 pr-2 text-right font-mono tabular-nums">
                            {formatUgx(it.unitPriceUgx ?? it.unit_price_ugx, currency)}
                          </td>
                          <td className="py-2 text-right font-mono tabular-nums font-semibold">
                            {formatUgx(it.lineTotalUgx ?? it.line_total_ugx, currency)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="py-3 text-center text-[#55665E] dark:text-[#B4C8BE]">
                          No itemized lines recorded on this invoice.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="p-3 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] border border-[#C7D0CC] dark:border-[#26463A] space-y-1 font-mono tabular-nums">
                <div className="flex justify-between"><span>Total Billed:</span><span>{formatUgx(total, currency)}</span></div>
                <div className="flex justify-between text-[#398653] dark:text-[#6EE7A8]"><span>Amount Paid:</span><span>{formatUgx(paid, currency)}</span></div>
                <div className="flex justify-between pt-1.5 border-t border-[#C7D0CC] dark:border-[#26463A] text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">
                  <span>Balance Due:</span>
                  <span>{formatUgx(bal, currency)}</span>
                </div>
              </div>

              {statementTarget.status !== 'refunded' && (
                <form onSubmit={appendChargeToInvoice} className="p-3 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] space-y-2.5 no-print">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Append Additional Charge</div>
                    <div className="inline-flex items-center gap-1 p-0.5 bg-[#DCE9E1] dark:bg-[#143326] rounded-md border border-[#C7D0CC] dark:border-[#26463A]">
                      {([
                        { k: 'catalogue', l: 'Catalogue' },
                        { k: 'custom', l: 'Custom' },
                      ] as const).map((m) => (
                        <button
                          key={m.k}
                          type="button"
                          onClick={() => setAddChargeMode(m.k)}
                          className={`px-2 py-0.5 text-[11px] font-medium rounded whitespace-nowrap shrink-0 cursor-pointer ${
                            addChargeMode === m.k ? 'bg-white dark:bg-[#0C1713] text-[#123F30] dark:text-[#ECFDF5] shadow-xs' : 'text-[#24332C] dark:text-[#F2FBF6]'
                          }`}
                        >
                          {m.l}
                        </button>
                      ))}
                    </div>
                  </div>
                  {addChargeMode === 'catalogue' ? (
                    <div className="flex flex-wrap gap-2">
                      <select
                        required
                        className={`${inputClass} flex-1 min-w-[180px]`}
                        value={addChargeServiceId}
                        onChange={(e) => setAddChargeServiceId(e.target.value)}
                      >
                        <option value="">Select service from catalogue...</option>
                        {data.serviceCatalogue
                          .filter((s: any) => s.isActive !== false && s.is_active !== false)
                          .map((s: any) => (
                            <option key={s.id} value={s.id}>{s.name} — {formatUgx(s.priceUgx ?? s.price_ugx, currency)}</option>
                          ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        className={`${inputClass} w-20`}
                        value={addChargeQty}
                        onChange={(e) => setAddChargeQty(e.target.value)}
                      />
                      <Button type="submit" size="sm">Add Charge</Button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        required
                        className={`${inputClass} sm:col-span-5`}
                        value={addChargeCustomDesc}
                        onChange={(e) => setAddChargeCustomDesc(e.target.value)}
                        placeholder="Charge description"
                      />
                      <select
                        className={`${inputClass} sm:col-span-3`}
                        value={addChargeCustomCat}
                        onChange={(e) => setAddChargeCustomCat(e.target.value)}
                      >
                        <option value="Procedure">Procedure</option>
                        <option value="Consultation">Consultation</option>
                        <option value="Laboratory">Laboratory</option>
                        <option value="Radiology">Radiology</option>
                        <option value="Pharmacy">Pharmacy</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        required
                        className={`${inputClass} sm:col-span-2`}
                        value={addChargeCustomPrice}
                        onChange={(e) => setAddChargeCustomPrice(e.target.value)}
                        placeholder="Price"
                      />
                      <input
                        type="number"
                        min={1}
                        required
                        className={`${inputClass} sm:col-span-2`}
                        value={addChargeQty}
                        onChange={(e) => setAddChargeQty(e.target.value)}
                        placeholder="Qty"
                      />
                      <div className="sm:col-span-12 flex justify-end">
                        <Button type="submit" size="sm">Add Custom Charge</Button>
                      </div>
                    </div>
                  )}
                </form>
              )}

              <div className="flex justify-end gap-2 no-print">
                <Button variant="outline" onClick={() => window.print()}>
                  <Printer className="h-3.5 w-3.5" />
                  Print Statement
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Post Payment Modal */}
      <Modal
        open={!!payTarget}
        title={`Record Payment · ${payTarget?.invoice_number ?? ''}`}
        subtitle={`Outstanding Balance: ${formatUgx(payTarget?.balance_ugx ?? payTarget?.balanceUgx ?? 0, currency)}`}
        onClose={() => setPayTarget(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={submitPayment} className="space-y-4">
          <Field label={`Amount (${currency})`} required>
            <input type="number" min={1} required className={inputClass} value={payForm.amountUgx} onChange={(e) => setPayForm({ ...payForm, amountUgx: e.target.value })} />
          </Field>
          <Field label="Payment Method" required>
            <select className={inputClass} value={payForm.paymentMethod} onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="MTN MoMo (Verified Ref)">MTN MoMo (Verified Ref)</option>
              <option value="Airtel Money (Verified Ref)">Airtel Money (Verified Ref)</option>
              <option value="Insurance">Insurance Settlement</option>
            </select>
          </Field>
          <Field label="Transaction / Receipt Reference">
            <input className={inputClass} value={payForm.transactionRef} onChange={(e) => setPayForm({ ...payForm, transactionRef: e.target.value })} placeholder="Bank slip or MoMo Tx ID" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setPayTarget(null)}>Cancel</Button>
            <Button type="submit">Post Payment</Button>
          </div>
        </form>
      </Modal>

      {/* Request Refund Modal */}
      <Modal
        open={!!refundTarget}
        title={`Request Refund · ${refundTarget?.invoice_number ?? ''}`}
        subtitle={`Paid to Date: ${formatUgx(refundTarget?.paid_amount_ugx ?? refundTarget?.paidAmountUgx ?? 0, currency)}`}
        onClose={() => setRefundTarget(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={submitRefund} className="space-y-4">
          <Field label={`Refund Amount (${currency})`} required>
            <input
              type="number"
              min={1}
              required
              className={inputClass}
              value={refundForm.amountUgx}
              onChange={(e) => setRefundForm({ ...refundForm, amountUgx: e.target.value })}
            />
          </Field>
          <Field label="Justification / Reason" required>
            <textarea
              required
              rows={2}
              className={inputClass}
              value={refundForm.reason}
              onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
              placeholder="e.g. Overpayment or cancelled diagnostic test"
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRefundTarget(null)}>Cancel</Button>
            <Button type="submit">Submit Refund Request</Button>
          </div>
        </form>
      </Modal>

      {/* Branded Printable Receipt Modal */}
      <Modal open={!!receiptTarget} title="Official NVA Payment Receipt" onClose={() => setReceiptTarget(null)} maxWidth="max-w-md">
        {receiptTarget && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3 pb-3 border-b border-[#C7D0CC] dark:border-[#26463A]">
              <img src={NVA_LOGO_URL} alt="NVA Digital Health Solutions" className="h-12 w-auto object-contain rounded bg-white" />
              <div>
                <div className="font-display font-bold text-sm text-[#123F30] dark:text-[#ECFDF5]">{facilityName}</div>
                <div className="text-[#55665E] dark:text-[#B4C8BE]">Powered by NVA Digital Health Solutions · Better Care. Healthier Tomorrow.</div>
              </div>
            </div>
            <div className="space-y-1.5 font-mono">
              <div className="flex justify-between"><span>Receipt No:</span><strong>{receiptTarget.receipt_number ?? receiptTarget.receiptNumber}</strong></div>
              <div className="flex justify-between"><span>Invoice No:</span><span>{receiptTarget.invoice_number}</span></div>
              <div className="flex justify-between"><span>Patient:</span><span>{receiptTarget.patient_name}</span></div>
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

      {/* Add Service Catalogue Item Modal */}
      <Modal open={showCatModal} title="Add Billable Service Item" onClose={() => setShowCatModal(false)} maxWidth="max-w-md">
        <form onSubmit={submitCatalogueItem} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Service Code" required>
              <input required className={inputClass} value={catForm.code} onChange={(e) => setCatForm({ ...catForm, code: e.target.value.toUpperCase() })} placeholder="e.g. CONS-SPEC" />
            </Field>
            <Field label="Category" required>
              <select className={inputClass} value={catForm.category} onChange={(e) => setCatForm({ ...catForm, category: e.target.value })}>
                <option value="Consultation">Consultation</option>
                <option value="Procedure">Procedure</option>
                <option value="Laboratory">Laboratory</option>
                <option value="Radiology">Radiology</option>
                <option value="Inpatient Ward">Inpatient Ward</option>
                <option value="Maternity">Maternity</option>
              </select>
            </Field>
          </div>
          <Field label="Service Description" required>
            <input required className={inputClass} value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} placeholder="e.g. Specialist Physician Consultation" />
          </Field>
          <Field label={`Standard Tariff (${currency})`} required>
            <input type="number" min={0} required className={inputClass} value={catForm.priceUgx} onChange={(e) => setCatForm({ ...catForm, priceUgx: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShowCatModal(false)}>Cancel</Button>
            <Button type="submit">Add to Catalogue</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Service Catalogue Tariff Modal */}
      <Modal
        open={!!editCatTarget}
        title={`Edit Service Tariff · ${editCatTarget?.code ?? ''}`}
        onClose={() => setEditCatTarget(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={submitEditCatalogueItem} className="space-y-4">
          <Field label="Service Description" required>
            <input
              required
              className={inputClass}
              value={editCatForm.name}
              onChange={(e) => setEditCatForm({ ...editCatForm, name: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Category" required>
              <select
                className={inputClass}
                value={editCatForm.category}
                onChange={(e) => setEditCatForm({ ...editCatForm, category: e.target.value })}
              >
                <option value="Consultation">Consultation</option>
                <option value="Procedure">Procedure</option>
                <option value="Laboratory">Laboratory</option>
                <option value="Radiology">Radiology</option>
                <option value="Inpatient Ward">Inpatient Ward</option>
                <option value="Maternity">Maternity</option>
              </select>
            </Field>
            <Field label={`Tariff (${currency})`} required>
              <input
                type="number"
                min={0}
                required
                className={inputClass}
                value={editCatForm.priceUgx}
                onChange={(e) => setEditCatForm({ ...editCatForm, priceUgx: e.target.value })}
              />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-[#24332C] dark:text-[#F2FBF6] cursor-pointer">
            <input
              type="checkbox"
              checked={editCatForm.isActive}
              onChange={(e) => setEditCatForm({ ...editCatForm, isActive: e.target.checked })}
              className="rounded border-[#C7D0CC] dark:border-[#26463A]"
            />
            Active in billing invoice dropdowns
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditCatTarget(null)}>Cancel</Button>
            <Button type="submit">Save Tariff</Button>
          </div>
        </form>
      </Modal>

      {/* EOD Cashier Reconciliation & Mobile Money Settlement Tracking Modal */}
      <Modal
        open={eodOpen}
        title="End-of-Day Cashier & Mobile Money Closeout"
        subtitle="Reconcile physical cash drawer counts, verify MTN MoMo & Airtel Money transaction references, and record shift closeouts"
        onClose={() => setEodOpen(false)}
        maxWidth="max-w-4xl"
      >
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#C7D0CC] dark:border-[#26463A]">
            <div className="flex items-center gap-3">
              <img
                src={NVA_LOGO_URL}
                alt="NVA Digital Health Solutions"
                className="h-10 w-auto object-contain rounded border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] px-1.5 py-0.5"
              />
              <div>
                <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">{facilityName} · EOD Cashier Sheet</div>
                <div className="text-[11px] font-mono text-[#55665E] dark:text-[#B4C8BE]">Shift Date: {eodDate}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 no-print">
              <input
                type="date"
                className={`${inputClass} py-1.5 text-xs`}
                value={eodDate}
                onChange={(e) => {
                  const next = e.target.value;
                  setEodDate(next);
                  loadEodReconciliation(next, false);
                }}
              />
              <Button size="sm" variant="outline" onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" />
                Print Closeout
              </Button>
            </div>
          </div>

          {eodLoading || !eodData ? (
            <div className="h-44 rounded-lg bg-[#F3F7F4] dark:bg-[#0B1511] animate-pulse" />
          ) : (() => {
            const s = eodData.summary ?? {};
            const cashVar = Number(eodForm.countedCashUgx || 0) - Number(s.netCashExpectedUgx ?? 0);
            const mtnVar = Number(eodForm.settledMtnMomoUgx || 0) - Number(s.mtnMomoUgx ?? 0);
            const airtelVar = Number(eodForm.settledAirtelMoneyUgx || 0) - Number(s.airtelMoneyUgx ?? 0);

            return (
              <>
                {eodData.existingCloseout && (
                  <Banner
                    type="info"
                    message={`Shift ${eodDate} already closed by ${eodData.existingCloseout.cashierName ?? eodData.existingCloseout.cashier_name} (Cash variance: ${formatUgx(eodData.existingCloseout.cashVarianceUgx ?? eodData.existingCloseout.cash_variance_ugx ?? 0, currency)}). Submitting again logs an updated closeout record.`}
                  />
                )}

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="p-3 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511]">
                    <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Net Cash Expected</div>
                    <div className="font-mono font-bold text-[#123F30] dark:text-[#ECFDF5] tabular-nums mt-0.5">
                      {formatUgx(s.netCashExpectedUgx ?? 0, currency)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511]">
                    <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">MTN MoMo Ledger</div>
                    <div className="font-mono font-bold text-[#123F30] dark:text-[#ECFDF5] tabular-nums mt-0.5">
                      {formatUgx(s.mtnMomoUgx ?? 0, currency)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511]">
                    <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Airtel Money Ledger</div>
                    <div className="font-mono font-bold text-[#123F30] dark:text-[#ECFDF5] tabular-nums mt-0.5">
                      {formatUgx(s.airtelMoneyUgx ?? 0, currency)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511]">
                    <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Bank & Insurance</div>
                    <div className="font-mono font-bold text-[#123F30] dark:text-[#ECFDF5] tabular-nums mt-0.5">
                      {formatUgx(Number(s.bankTransferUgx ?? 0) + Number(s.insuranceUgx ?? 0), currency)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511]">
                    <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">Approved Refunds</div>
                    <div className="font-mono font-bold text-[#9F1239] dark:text-[#FDA4AF] tabular-nums mt-0.5">
                      {formatUgx(s.approvedRefundsUgx ?? 0, currency)}
                    </div>
                  </div>
                </div>

                {/* Mobile Money Transaction Verification Table */}
                <div className="border border-[#C7D0CC] dark:border-[#26463A] rounded-lg overflow-hidden">
                  <div className="px-3 py-2 bg-[#DCE9E1]/60 dark:bg-[#143326]/60 border-b border-[#C7D0CC] dark:border-[#26463A] font-semibold text-[#123F30] dark:text-[#ECFDF5] flex items-center justify-between">
                    <span>Mobile Money References for {eodDate} ({(eodData.momoTransactions ?? []).length})</span>
                    <span className="font-mono text-[11px]">{verifiedMomoIds.length} verified</span>
                  </div>
                  {(eodData.momoTransactions ?? []).length > 0 ? (
                    <div className="max-h-44 overflow-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#C7D0CC] dark:border-[#26463A] text-[11px] text-[#55665E] dark:text-[#B4C8BE] bg-[#F3F7F4]/70 dark:bg-[#0E1E18]/70">
                            <th className="py-1.5 px-3">Verified</th>
                            <th className="py-1.5 pr-3">Receipt · Invoice</th>
                            <th className="py-1.5 pr-3">Patient</th>
                            <th className="py-1.5 pr-3">Provider & Ref</th>
                            <th className="py-1.5 px-3 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#C7D0CC]/50 dark:divide-[#26463A]/50">
                          {eodData.momoTransactions.map((tx: any) => (
                            <tr key={tx.id}>
                              <td className="py-1.5 px-3">
                                <input
                                  type="checkbox"
                                  checked={verifiedMomoIds.includes(tx.id)}
                                  onChange={(e) =>
                                    setVerifiedMomoIds((prev) =>
                                      e.target.checked ? [...prev, tx.id] : prev.filter((id) => id !== tx.id),
                                    )
                                  }
                                />
                              </td>
                              <td className="py-1.5 pr-3 font-mono text-[#123F30] dark:text-[#ECFDF5]">
                                {tx.receiptNumber} · {tx.invoiceNumber}
                              </td>
                              <td className="py-1.5 pr-3">{tx.patientName}</td>
                              <td className="py-1.5 pr-3 font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                                {tx.paymentMethod} · {tx.transactionRef || 'No Ref'}
                              </td>
                              <td className="py-1.5 px-3 text-right font-mono tabular-nums font-semibold">
                                {formatUgx(tx.amountUgx, currency)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-3 text-[#55665E] dark:text-[#B4C8BE]">No MTN MoMo or Airtel Money receipts posted for {eodDate}.</div>
                  )}
                </div>

                {/* Cashier Count & Settlement Form */}
                <form onSubmit={submitEodCloseout} className="space-y-3 p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/50 dark:bg-[#0E1E18]/50">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Field label={`Physical Cash Drawer Count (${currency})`} required>
                      <input
                        type="number"
                        min={0}
                        required
                        className={inputClass}
                        value={eodForm.countedCashUgx}
                        onChange={(e) => setEodForm({ ...eodForm, countedCashUgx: e.target.value })}
                      />
                      <div className={`text-[11px] font-mono mt-1 ${cashVar === 0 ? 'text-[#398653] dark:text-[#6EE7A8]' : 'text-[#D97706] dark:text-[#FCD34D]'}`}>
                        Variance: {cashVar >= 0 ? '+' : ''}
                        {formatUgx(cashVar, currency)}
                      </div>
                    </Field>
                    <Field label={`Settled MTN MoMo (${currency})`} required>
                      <input
                        type="number"
                        min={0}
                        required
                        className={inputClass}
                        value={eodForm.settledMtnMomoUgx}
                        onChange={(e) => setEodForm({ ...eodForm, settledMtnMomoUgx: e.target.value })}
                      />
                      <div className={`text-[11px] font-mono mt-1 ${mtnVar === 0 ? 'text-[#398653] dark:text-[#6EE7A8]' : 'text-[#D97706] dark:text-[#FCD34D]'}`}>
                        Variance: {mtnVar >= 0 ? '+' : ''}
                        {formatUgx(mtnVar, currency)}
                      </div>
                    </Field>
                    <Field label={`Settled Airtel Money (${currency})`} required>
                      <input
                        type="number"
                        min={0}
                        required
                        className={inputClass}
                        value={eodForm.settledAirtelMoneyUgx}
                        onChange={(e) => setEodForm({ ...eodForm, settledAirtelMoneyUgx: e.target.value })}
                      />
                      <div className={`text-[11px] font-mono mt-1 ${airtelVar === 0 ? 'text-[#398653] dark:text-[#6EE7A8]' : 'text-[#D97706] dark:text-[#FCD34D]'}`}>
                        Variance: {airtelVar >= 0 ? '+' : ''}
                        {formatUgx(airtelVar, currency)}
                      </div>
                    </Field>
                  </div>
                  <Field label="Cashier Handover & Variance Remarks">
                    <textarea
                      rows={2}
                      className={inputClass}
                      value={eodForm.notes}
                      onChange={(e) => setEodForm({ ...eodForm, notes: e.target.value })}
                      placeholder="Explain any cash drawer variance or pending MoMo settlement confirmation..."
                    />
                  </Field>
                  <div className="flex justify-end gap-2 no-print">
                    <Button type="button" variant="outline" onClick={() => setEodOpen(false)}>
                      Close
                    </Button>
                    <Button type="submit" disabled={eodSubmitting}>
                      {eodSubmitting ? 'Closing Shift...' : 'Record EOD Shift Closeout'}
                    </Button>
                  </div>
                </form>

                {/* Shift Closeout History */}
                {(eodData.history ?? []).length > 0 && (
                  <div className="border border-[#C7D0CC] dark:border-[#26463A] rounded-lg overflow-hidden">
                    <div className="px-3 py-2 bg-[#F3F7F4] dark:bg-[#0B1511] border-b border-[#C7D0CC] dark:border-[#26463A] font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                      Recent Shift Closeouts
                    </div>
                    <div className="overflow-x-auto max-h-40">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#C7D0CC] dark:border-[#26463A] text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                            <th className="py-1.5 px-3">Shift Date</th>
                            <th className="py-1.5 pr-3">Closed By</th>
                            <th className="py-1.5 pr-3 text-right">Counted Cash</th>
                            <th className="py-1.5 pr-3 text-right">Cash Variance</th>
                            <th className="py-1.5 px-3 text-right">MoMo Settled</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#C7D0CC]/50 dark:divide-[#26463A]/50">
                          {eodData.history.map((h: any) => {
                            const hVar = Number(h.cashVarianceUgx ?? h.cash_variance_ugx ?? 0);
                            const momoTotal =
                              Number(h.settledMtnMomoUgx ?? h.settled_mtn_momo_ugx ?? 0) +
                              Number(h.settledAirtelMoneyUgx ?? h.settled_airtel_money_ugx ?? 0);
                            return (
                              <tr key={h.id}>
                                <td className="py-1.5 px-3 font-mono font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                                  {h.shiftDate ?? h.shift_date}
                                </td>
                                <td className="py-1.5 pr-3">{h.cashierName ?? h.cashier_name}</td>
                                <td className="py-1.5 pr-3 text-right font-mono tabular-nums">
                                  {formatUgx(h.countedCashUgx ?? h.counted_cash_ugx ?? 0, currency)}
                                </td>
                                <td
                                  className={`py-1.5 pr-3 text-right font-mono tabular-nums font-semibold ${
                                    hVar === 0 ? 'text-[#398653] dark:text-[#6EE7A8]' : 'text-[#D97706] dark:text-[#FCD34D]'
                                  }`}
                                >
                                  {hVar >= 0 ? '+' : ''}
                                  {formatUgx(hVar, currency)}
                                </td>
                                <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                                  {formatUgx(momoTotal, currency)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      </Modal>
    </div>
  );
}
