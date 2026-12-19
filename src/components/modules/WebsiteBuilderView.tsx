import React, { useEffect, useState } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  Globe,
  Layers,
  MessageSquare,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Users,
} from 'lucide-react';
import { apiRequest } from '../../lib/api.ts';
import {
  WEBSITE_THEMES,
  slugifyWebsiteSlug,
  type ClientWebsiteConfig,
  type PublicBookingItem,
  type ThemePresetKey,
} from '../../lib/clientWebsite.ts';
import {
  Banner,
  Button,
  DataTableShell,
  EmptyState,
  Field,
  MetricTile,
  Modal,
  PageHeader,
  QuickActionsPanel,
  SectionHeader,
  SegmentedTabs,
  StatusText,
  Surface,
  inputClass,
} from '../ui/Primitives.tsx';
import { ClientMicrositeView } from '../ClientMicrositeView.tsx';

type StudioTab = 'branding' | 'content' | 'inquiries' | 'preview';

export function WebsiteBuilderView({
  onOpenLiveMicrosite,
}: {
  onOpenLiveMicrosite: (slug: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<StudioTab>('branding');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [facility, setFacility] = useState<any>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [clinicians, setClinicians] = useState<any[]>([]);
  const [bookings, setBookings] = useState<PublicBookingItem[]>([]);
  const [form, setForm] = useState<ClientWebsiteConfig | null>(null);

  const [convertTarget, setConvertTarget] = useState<PublicBookingItem | null>(null);
  const [converting, setConverting] = useState(false);
  const [convertForm, setConvertForm] = useState({
    appointmentDate: new Date().toISOString().slice(0, 10),
    timeSlot: '09:30',
    departmentId: '',
    doctorUserId: '',
    gender: 'Female' as 'Female' | 'Male' | 'Other',
    dateOfBirth: '',
    notes: '',
  });

  const loadStudio = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest('/api/facility/website');
      setFacility(res.facility);
      setDepartments(res.departments ?? []);
      setClinicians(res.clinicians ?? []);
      setBookings(res.bookings ?? []);
      setForm(res.website);
    } catch (err: any) {
      setError(err.message || 'Unable to load facility website studio.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudio();
  }, []);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const cleanSlug = slugifyWebsiteSlug(form.slug, facility?.facilityCode || 'clinic');
      const res = await apiRequest('/api/facility/website', {
        method: 'PUT',
        body: { ...form, slug: cleanSlug },
      });
      setForm(res.website);
      setNotice(
        `Saved client website '${res.website.slug}' (${res.website.isPublished ? 'Published Live' : 'Saved as Draft'}).`,
      );
    } catch (err: any) {
      setError(err.message || 'Unable to save website configuration.');
    } finally {
      setSaving(false);
    }
  };

  const applyThemePreset = (presetKey: ThemePresetKey) => {
    if (!form) return;
    const theme = WEBSITE_THEMES[presetKey];
    setForm({
      ...form,
      themePreset: presetKey,
      primaryColor: theme.primaryColor,
      accentColor: theme.accentColor,
    });
  };

  const importFacilityDepartments = () => {
    if (!form || departments.length === 0) return;
    const existingTitles = new Set(form.services.map((s) => s.title.toLowerCase()));
    const additions = departments
      .filter((d) => !existingTitles.has(String(d.name).toLowerCase()))
      .map((d) => ({
        title: d.name,
        description: `Specialist clinical operations led by ${d.headName || 'department clinicians'} (${d.operatingHours || 'Standard hours'}).`,
        departmentCode: d.code || 'DEPT',
      }));
    if (additions.length === 0) {
      setNotice('All active facility departments are already listed on your website.');
      return;
    }
    setForm({
      ...form,
      services: [...form.services, ...additions].slice(0, 12),
    });
    setNotice(`Imported ${additions.length} department(s) into your website services grid.`);
  };

  const updateBookingStatus = async (bookingId: number, status: PublicBookingItem['status']) => {
    try {
      await apiRequest(`/api/facility/website/bookings/${bookingId}`, {
        method: 'PATCH',
        body: { status },
      });
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status } : b)));
      setNotice(`Updated booking inquiry #${bookingId} to ${status}.`);
    } catch (err: any) {
      setError(err.message || 'Unable to update booking inquiry status.');
    }
  };

  const openConvertModal = (b: PublicBookingItem) => {
    const matchedDept = departments.find(
      (d) => String(d.name).toLowerCase() === String(b.departmentName || '').toLowerCase(),
    );
    const preferredValid = /^\d{4}-\d{2}-\d{2}$/.test(String(b.preferredDate || ''));
    setConvertTarget(b);
    setConvertForm({
      appointmentDate: preferredValid ? b.preferredDate : new Date().toISOString().slice(0, 10),
      timeSlot: '09:30',
      departmentId: matchedDept ? String(matchedDept.id) : '',
      doctorUserId: clinicians[0]?.id ? String(clinicians[0].id) : '',
      gender: 'Female',
      dateOfBirth: '',
      notes: b.notes || '',
    });
  };

  const submitConvertBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertTarget) return;
    setConverting(true);
    setError(null);
    try {
      const res = await apiRequest(`/api/facility/website/bookings/${convertTarget.id}/convert`, {
        method: 'POST',
        body: {
          appointmentDate: convertForm.appointmentDate,
          timeSlot: convertForm.timeSlot,
          departmentId: convertForm.departmentId ? Number(convertForm.departmentId) : null,
          doctorUserId: convertForm.doctorUserId ? Number(convertForm.doctorUserId) : null,
          gender: convertForm.gender,
          dateOfBirth: convertForm.dateOfBirth,
          notes: convertForm.notes,
        },
      });
      setBookings((prev) =>
        prev.map((b) => (b.id === convertTarget.id ? { ...b, status: 'scheduled' } : b)),
      );
      const mrn = res.patient?.mrn || 'MRN assigned';
      setNotice(
        res.reusedExistingPatient
          ? `Matched existing patient ${res.patient?.fullName} (${mrn}) and scheduled HMS appointment on ${convertForm.appointmentDate} at ${convertForm.timeSlot}.`
          : `Registered new patient ${res.patient?.fullName} (${mrn}) and scheduled HMS appointment on ${convertForm.appointmentDate} at ${convertForm.timeSlot}.`,
      );
      setConvertTarget(null);
    } catch (err: any) {
      setError(err.message || 'Unable to convert website inquiry into an appointment.');
    } finally {
      setConverting(false);
    }
  };

  if (loading) {
    return <Surface className="p-8 text-sm text-[#55665E] dark:text-[#B4C8BE]">Loading Client Website Studio...</Surface>;
  }

  if (!form || !facility) {
    return (
      <Surface className="p-8 space-y-3">
        <Banner type="error" message={error || 'Website configuration unavailable for this facility.'} />
        <Button size="sm" onClick={loadStudio}>
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      </Surface>
    );
  }

  const pendingCount = bookings.filter((b) => b.status === 'pending').length;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Globe}
        title="Client Public Website Studio"
        subtitle={`Customize and publish the public-facing hospital microsite for ${facility.name} (${facility.facilityCode})`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenLiveMicrosite(form.slug)}
              disabled={!form.isPublished}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open Live Site
            </Button>
            <Button size="sm" onClick={() => handleSave()} disabled={saving}>
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Publishing...' : 'Save & Publish'}
            </Button>
          </div>
        }
      />

      {error && <Banner type="error" message={error} onDismiss={() => setError(null)} />}
      {notice && <Banner type="success" message={notice} onDismiss={() => setNotice(null)} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          icon={Globe}
          label="Microsite Status"
          value={form.isPublished ? 'Published Live' : 'Draft Mode'}
          meta={`?site=${form.slug}`}
          variant={form.isPublished ? 'forest' : 'surface'}
        />
        <MetricTile
          icon={Layers}
          label="Listed Services"
          value={form.services.length}
          meta={`${departments.length} facility department(s)`}
          variant="leaf"
        />
        <MetricTile
          icon={Users}
          label="Featured Clinicians"
          value={form.doctors.length}
          meta={`${(form.testimonials ?? []).length} patient testimonial(s)`}
          variant="sage"
        />
        <MetricTile
          icon={MessageSquare}
          label="Booking Inquiries"
          value={bookings.length}
          meta={`${pendingCount} pending follow-up`}
          variant={pendingCount > 0 ? 'warning' : 'surface'}
          onClick={() => setTab('inquiries')}
        />
      </div>

      {/* Status & URL Strip */}
      <Surface className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#F3F7F4] dark:bg-[#0B1511]">
        <div className="flex items-center gap-3">
          <Globe className="h-5 w-5 text-[#123F30] dark:text-[#ECFDF5] shrink-0" />
          <div>
            <div className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5]">
              Public Microsite URL: <span className="font-mono">?site={form.slug}</span>
            </div>
            <div className="text-xs text-[#55665E] dark:text-[#B4C8BE]">
              {form.isPublished
                ? 'Listed in the public NVA Client Directory and accepting patient inquiries.'
                : 'Currently in Draft mode (hidden from the public NVA Client Directory).'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <StatusText status={form.isPublished ? 'active' : 'draft'} />
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#24332C] dark:text-[#F2FBF6] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
              className="rounded border-[#C7D0CC] dark:border-[#26463A] text-[#398653] dark:text-[#6EE7A8]"
            />
            Publish Live
          </label>
        </div>
      </Surface>

      <SegmentedTabs
        value={tab}
        onChange={(v) => setTab(v as StudioTab)}
        options={[
          { value: 'branding', label: 'Theme & Hero Copy' },
          { value: 'content', label: 'Services, Team & Testimonials', count: form.services.length },
          { value: 'inquiries', label: 'Website Inquiries', count: pendingCount },
          { value: 'preview', label: 'Live Responsive Preview' },
        ]}
      />

      {/* Tab 1: Theme & Hero Copy */}
      {tab === 'branding' && (
        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <Surface className="p-5 space-y-4">
              <SectionHeader tone="forest" icon={Palette} title="Brand Palette & URL Slug" />

              <Field label="Public Site Slug (URL Identifier)" required>
                <input
                  required
                  className={inputClass}
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })}
                  placeholder="kampala-central"
                />
              </Field>

              <div className="space-y-2">
                <div className="text-xs font-medium text-[#24332C] dark:text-[#F2FBF6]">Curated Clinical Theme Presets</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(Object.keys(WEBSITE_THEMES) as ThemePresetKey[]).map((key) => {
                    const t = WEBSITE_THEMES[key];
                    const selected = form.themePreset === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => applyThemePreset(key)}
                        className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#123F30] bg-[#DCE9E1]/55 dark:bg-[#143326]/55'
                            : 'border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] hover:bg-[#F3F7F4] dark:hover:bg-[#142B22]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5]">{t.label}</span>
                          <span className="flex items-center gap-1">
                            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: t.primaryColor }} />
                            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: t.accentColor }} />
                          </span>
                        </div>
                        <p className="text-[11px] text-[#55665E] dark:text-[#B4C8BE] mt-1 leading-snug">{t.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Primary Brand Color">
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.primaryColor}
                      onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                      className="h-9 w-12 rounded border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] cursor-pointer"
                    />
                    <input
                      className={inputClass}
                      value={form.primaryColor}
                      onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                    />
                  </div>
                </Field>
                <Field label="Accent Highlight Color">
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form.accentColor}
                      onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                      className="h-9 w-12 rounded border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] cursor-pointer"
                    />
                    <input
                      className={inputClass}
                      value={form.accentColor}
                      onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                    />
                  </div>
                </Field>
              </div>

              <label className="flex items-center justify-between rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511] p-3 text-xs font-medium text-[#24332C] dark:text-[#F2FBF6] cursor-pointer">
                <span>Enable Public Online Appointment Request Form</span>
                <input
                  type="checkbox"
                  checked={form.showAppointmentForm}
                  onChange={(e) => setForm({ ...form, showAppointmentForm: e.target.checked })}
                  className="rounded border-[#C7D0CC] dark:border-[#26463A] text-[#398653] dark:text-[#6EE7A8]"
                />
              </label>
            </Surface>

            <Surface className="p-5 space-y-3">
              <SectionHeader tone="forest" icon={Globe} title="Contact & Hours" />
              <Field label="Operating Hours" required>
                <input
                  required
                  className={inputClass}
                  value={form.openingHours}
                  onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                />
              </Field>
              <Field label="Emergency / Appointment Phone" required>
                <input
                  required
                  className={inputClass}
                  value={form.emergencyPhone}
                  onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })}
                />
              </Field>
              <Field label="Public Desk Email" required>
                <input
                  type="email"
                  required
                  className={inputClass}
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                />
              </Field>
              <Field label="Physical Street Address" required>
                <input
                  required
                  className={inputClass}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </Field>
              <Field label="Arrival & Parking Directions Note">
                <textarea
                  rows={2}
                  className={inputClass}
                  value={form.directionsNote || ''}
                  onChange={(e) => setForm({ ...form, directionsNote: e.target.value })}
                  placeholder="e.g. Walk-in triage desk and patient drop-off bay located at the main reception entrance."
                />
              </Field>
            </Surface>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <Surface className="p-5 space-y-4">
              <SectionHeader tone="forest" icon={Layers} title="Hero Narrative & Announcements" />
              <Field label="Facility Tagline" required>
                <input
                  required
                  className={inputClass}
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                />
              </Field>
              <Field label="Top Announcement Banner (Optional)">
                <input
                  className={inputClass}
                  value={form.announcementText}
                  onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
                  placeholder="e.g. Same-day antenatal clinics & insurance desk open daily"
                />
              </Field>
              <Field label="Hero Main Headline" required>
                <input
                  required
                  className={inputClass}
                  value={form.heroTitle}
                  onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
                />
              </Field>
              <Field label="Hero Supporting Subtitle" required>
                <textarea
                  rows={3}
                  required
                  className={inputClass}
                  value={form.heroSubtitle}
                  onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
                />
              </Field>
              <Field label="About Section Heading" required>
                <input
                  required
                  className={inputClass}
                  value={form.aboutTitle}
                  onChange={(e) => setForm({ ...form, aboutTitle: e.target.value })}
                />
              </Field>
              <Field label="About Facility Story" required>
                <textarea
                  rows={4}
                  required
                  className={inputClass}
                  value={form.aboutText}
                  onChange={(e) => setForm({ ...form, aboutText: e.target.value })}
                />
              </Field>
              <Field label="Patient Care Mission Statement" required>
                <textarea
                  rows={2}
                  required
                  className={inputClass}
                  value={form.missionStatement || ''}
                  onChange={(e) => setForm({ ...form, missionStatement: e.target.value })}
                  placeholder="Deliver safe, attentive, and accountable healthcare to every family we serve."
                />
              </Field>
              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Branding & Copy'}
                </Button>
              </div>
            </Surface>
          </div>
        </form>
      )}

      {/* Tab 2: Services, Highlights & Care Team */}
      {tab === 'content' && (
        <div className="space-y-6">
          {/* Services Editor */}
          <Surface className="p-5 space-y-4">
            <SectionHeader
              tone="forest"
              icon={Layers}
              title="Clinical Services Showcase"
              subtitle="Displayed in the services grid and appointment request dropdown."
              action={
                <div className="flex items-center gap-2">
                  {departments.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="text-white/90 hover:text-white hover:bg-white/15"
                      onClick={importFacilityDepartments}
                    >
                      Import Departments ({departments.length})
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="xs"
                    variant="secondary"
                    onClick={() =>
                      setForm({
                        ...form,
                        services: [
                          ...form.services,
                          { title: 'New Clinical Service', description: 'Describe consultation or diagnostic scope.', departmentCode: 'OPD' },
                        ],
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Service
                  </Button>
                </div>
              }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {form.services.map((srv, idx) => (
                <div key={idx} className="rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5]">Service Card #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          services: form.services.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-xs text-[#DC2626] dark:text-[#FCA5A5] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="sm:col-span-2">
                      <Field label="Service Name">
                        <input
                          className={inputClass}
                          value={srv.title}
                          onChange={(e) => {
                            const next = [...form.services];
                            next[idx] = { ...srv, title: e.target.value };
                            setForm({ ...form, services: next });
                          }}
                        />
                      </Field>
                    </div>
                    <Field label="Code">
                      <input
                        className={inputClass}
                        value={srv.departmentCode}
                        onChange={(e) => {
                          const next = [...form.services];
                          next[idx] = { ...srv, departmentCode: e.target.value.toUpperCase() };
                          setForm({ ...form, services: next });
                        }}
                      />
                    </Field>
                  </div>
                  <Field label="Patient Description">
                    <textarea
                      rows={2}
                      className={inputClass}
                      value={srv.description}
                      onChange={(e) => {
                        const next = [...form.services];
                        next[idx] = { ...srv, description: e.target.value };
                        setForm({ ...form, services: next });
                      }}
                    />
                  </Field>
                </div>
              ))}
            </div>
          </Surface>

          {/* Doctors & Highlights Editors */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Surface className="p-5 space-y-4">
              <SectionHeader
                tone="forest"
                icon={Users}
                title="Care Team & Specialists"
                subtitle="Highlight clinicians and consultation schedules."
                action={
                  <Button
                    type="button"
                    size="xs"
                    variant="secondary"
                    onClick={() =>
                      setForm({
                        ...form,
                        doctors: [
                          ...form.doctors,
                          { name: 'Dr. New Specialist', specialty: 'General Medicine', schedule: 'Mon – Fri · 08:00 – 17:00' },
                        ],
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Clinician
                  </Button>
                }
              />
              <div className="space-y-3">
                {form.doctors.map((doc, idx) => (
                  <div key={idx} className="rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5]">Clinician #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({ ...form, doctors: form.doctors.filter((_, i) => i !== idx) })
                        }
                        className="text-xs text-[#DC2626] dark:text-[#FCA5A5] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <Field label="Full Name & Credentials">
                      <input
                        className={inputClass}
                        value={doc.name}
                        onChange={(e) => {
                          const next = [...form.doctors];
                          next[idx] = { ...doc, name: e.target.value };
                          setForm({ ...form, doctors: next });
                        }}
                      />
                    </Field>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Field label="Specialty">
                        <input
                          className={inputClass}
                          value={doc.specialty}
                          onChange={(e) => {
                            const next = [...form.doctors];
                            next[idx] = { ...doc, specialty: e.target.value };
                            setForm({ ...form, doctors: next });
                          }}
                        />
                      </Field>
                      <Field label="Clinic Hours">
                        <input
                          className={inputClass}
                          value={doc.schedule}
                          onChange={(e) => {
                            const next = [...form.doctors];
                            next[idx] = { ...doc, schedule: e.target.value };
                            setForm({ ...form, doctors: next });
                          }}
                        />
                      </Field>
                    </div>
                  </div>
                ))}
              </div>
            </Surface>

            <Surface className="p-5 space-y-4">
              <SectionHeader
                tone="forest"
                icon={CheckCircle2}
                title="Hero Key Highlights"
                subtitle="3 key facts shown beside your facility headline."
                action={
                  form.highlights.length < 6 ? (
                    <Button
                      type="button"
                      size="xs"
                      variant="secondary"
                      onClick={() =>
                        setForm({
                          ...form,
                          highlights: [...form.highlights, { label: 'Highlight', value: 'Active Daily' }],
                        })
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Metric
                    </Button>
                  ) : undefined
                }
              />
              <div className="space-y-3">
                {form.highlights.map((h, idx) => (
                  <div key={idx} className="rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511] p-3 grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-5">
                      <Field label="Label">
                        <input
                          className={inputClass}
                          value={h.label}
                          onChange={(e) => {
                            const next = [...form.highlights];
                            next[idx] = { ...h, label: e.target.value };
                            setForm({ ...form, highlights: next });
                          }}
                        />
                      </Field>
                    </div>
                    <div className="col-span-5">
                      <Field label="Value">
                        <input
                          className={inputClass}
                          value={h.value}
                          onChange={(e) => {
                            const next = [...form.highlights];
                            next[idx] = { ...h, value: e.target.value };
                            setForm({ ...form, highlights: next });
                          }}
                        />
                      </Field>
                    </div>
                    <div className="col-span-2 flex justify-end">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setForm({ ...form, highlights: form.highlights.filter((_, i) => i !== idx) })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[#DC2626] dark:text-[#FCA5A5]" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="pt-2 flex justify-end">
                <Button onClick={() => handleSave()} disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Content Changes'}
                </Button>
              </div>
            </Surface>
          </div>

          {/* Patient Testimonials Editor */}
          <Surface className="p-5 space-y-4">
            <SectionHeader
              tone="forest"
              icon={MessageSquare}
              title={`Patient Testimonials & Stories (${(form.testimonials ?? []).length})`}
              subtitle="Published on your facility's dedicated Testimonials page and overview highlights."
              action={
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    className="text-white/90 hover:text-white hover:bg-white/15"
                    onClick={() =>
                      setForm({
                        ...form,
                        testimonials: [
                          ...(form.testimonials ?? []),
                          {
                            patientName: 'Verified Patient',
                            serviceVisited: form.services[0]?.title || 'Outpatient Consultation',
                            quote: 'Prompt registration, caring clinicians, and clear follow-up instructions.',
                            rating: 5,
                          },
                        ],
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Testimonial
                  </Button>
                  <Button type="button" size="xs" variant="secondary" onClick={() => handleSave()} disabled={saving}>
                    <Save className="h-3.5 w-3.5" />
                    {saving ? 'Saving...' : 'Save Content'}
                  </Button>
                </div>
              }
            />

            {(form.testimonials ?? []).length === 0 ? (
              <EmptyState
                title="No patient testimonials configured"
                description="Add verified patient feedback to display on your public facility Testimonials page."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(form.testimonials ?? []).map((item, idx) => (
                  <div key={idx} className="rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5]">Testimonial #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            testimonials: (form.testimonials ?? []).filter((_, i) => i !== idx),
                          })
                        }
                        className="text-xs text-[#DC2626] dark:text-[#FCA5A5] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <div className="sm:col-span-5">
                        <Field label="Patient Name">
                          <input
                            className={inputClass}
                            value={item.patientName}
                            onChange={(e) => {
                              const next = [...(form.testimonials ?? [])];
                              next[idx] = { ...item, patientName: e.target.value };
                              setForm({ ...form, testimonials: next });
                            }}
                          />
                        </Field>
                      </div>
                      <div className="sm:col-span-5">
                        <Field label="Department / Service Visited">
                          <input
                            className={inputClass}
                            value={item.serviceVisited}
                            onChange={(e) => {
                              const next = [...(form.testimonials ?? [])];
                              next[idx] = { ...item, serviceVisited: e.target.value };
                              setForm({ ...form, testimonials: next });
                            }}
                          />
                        </Field>
                      </div>
                      <div className="sm:col-span-2">
                        <Field label="Rating">
                          <select
                            className={inputClass}
                            value={item.rating}
                            onChange={(e) => {
                              const next = [...(form.testimonials ?? [])];
                              next[idx] = { ...item, rating: Number(e.target.value) };
                              setForm({ ...form, testimonials: next });
                            }}
                          >
                            {[5, 4, 3, 2, 1].map((r) => (
                              <option key={r} value={r}>
                                {r} ★
                              </option>
                            ))}
                          </select>
                        </Field>
                      </div>
                    </div>
                    <Field label="Patient Quote">
                      <textarea
                        rows={2}
                        className={inputClass}
                        value={item.quote}
                        onChange={(e) => {
                          const next = [...(form.testimonials ?? [])];
                          next[idx] = { ...item, quote: e.target.value };
                          setForm({ ...form, testimonials: next });
                        }}
                      />
                    </Field>
                  </div>
                ))}
              </div>
            )}
          </Surface>
        </div>
      )}

      {/* Tab 3: Public Booking Inquiries */}
      {tab === 'inquiries' && (
        <div className="space-y-4">
          <Surface className="p-5 space-y-4">
            <SectionHeader
              tone="forest"
              icon={MessageSquare}
              title="Public Website Consultation Requests"
              subtitle={`Appointments requested by visitors on ?site=${form.slug}`}
              action={
                <Button
                  variant="ghost"
                  size="xs"
                  className="text-white/90 hover:text-white hover:bg-white/15"
                  onClick={loadStudio}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh
                </Button>
              }
            />

            <DataTableShell
              isEmpty={bookings.length === 0}
              empty={
                <EmptyState
                  icon={MessageSquare}
                  title="No public booking inquiries yet"
                  description="Once visitors submit an appointment request on your public website, it will appear here and trigger an operational alert."
                />
              }
            >
              <table className="nva-table w-full text-xs text-left border-collapse">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Contact</th>
                    <th>Department &amp; Date</th>
                    <th>Notes</th>
                    <th>Status</th>
                    <th className="text-right">Follow-up</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{b.fullName}</td>
                      <td>
                        <div className="font-mono">{b.phone}</div>
                        {b.email && <div className="text-[#55665E] dark:text-[#B4C8BE]">{b.email}</div>}
                      </td>
                      <td>
                        <div className="font-medium text-[#123F30] dark:text-[#ECFDF5]">{b.departmentName}</div>
                        <div className="font-mono text-[#55665E] dark:text-[#B4C8BE]">{b.preferredDate}</div>
                      </td>
                      <td className="max-w-xs text-[#55665E] dark:text-[#B4C8BE]">{b.notes || '—'}</td>
                      <td>
                        <StatusText status={b.status} />
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {b.status === 'pending' && (
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              onClick={() => updateBookingStatus(b.id, 'contacted')}
                            >
                              Mark Contacted
                            </Button>
                          )}
                          {b.status !== 'scheduled' && (
                            <Button
                              type="button"
                              size="xs"
                              onClick={() => openConvertModal(b)}
                            >
                              <CalendarPlus className="h-3.5 w-3.5" />
                              Convert to Appointment
                            </Button>
                          )}
                          {b.status === 'scheduled' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#398653] dark:text-[#6EE7A8]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              In HMS Queue
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTableShell>
          </Surface>

          <QuickActionsPanel
            layout="strip"
            actions={[
              { label: 'Save & Publish Site', icon: Save, tone: 'primary', onClick: () => handleSave() },
              { label: 'Refresh Inquiries', icon: RefreshCw, onClick: loadStudio },
              { label: 'Preview Live Microsite', icon: Globe, tone: 'leaf', onClick: () => setTab('preview') },
            ]}
          />
        </div>
      )}

      {/* Tab 4: Live Embedded Preview */}
      {tab === 'preview' && (
        <div className="space-y-3">
          <Banner
            type="info"
            message="Live interactive preview reflecting your current Studio edits. Click Save & Publish above to push changes to the public URL."
          />
          <div className="rounded-xl border-2 border-[#123F30] overflow-hidden shadow-sm">
            <ClientMicrositeView
              slug={form.slug}
              previewOverride={{
                facility: {
                  id: facility.id,
                  name: facility.name,
                  facilityCode: facility.facilityCode,
                  facilityType: facility.facilityType,
                  currency: facility.currency,
                },
                website: form,
                departments,
              }}
            />
          </div>
        </div>
      )}

      {/* Convert Website Inquiry -> Patient MRN + HMS Appointment Modal */}
      <Modal
        open={!!convertTarget}
        title={`Convert Website Inquiry · ${convertTarget?.fullName ?? ''}`}
        subtitle={
          convertTarget
            ? `${convertTarget.phone} · Requested ${convertTarget.departmentName} on ${convertTarget.preferredDate}`
            : undefined
        }
        onClose={() => setConvertTarget(null)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={submitConvertBooking} className="space-y-4">
          <Banner
            type="info"
            message="Matches an existing facility patient by phone number or registers a new NVA Medical Record Number (MRN), then schedules the visit directly in Appointments."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Appointment Date" required>
              <input
                type="date"
                required
                className={inputClass}
                value={convertForm.appointmentDate}
                onChange={(e) => setConvertForm({ ...convertForm, appointmentDate: e.target.value })}
              />
            </Field>
            <Field label="Time Slot" required>
              <input
                type="time"
                required
                className={inputClass}
                value={convertForm.timeSlot}
                onChange={(e) => setConvertForm({ ...convertForm, timeSlot: e.target.value })}
              />
            </Field>
            <Field label="Assigned Department">
              <select
                className={inputClass}
                value={convertForm.departmentId}
                onChange={(e) => setConvertForm({ ...convertForm, departmentId: e.target.value })}
              >
                <option value="">General Outpatient</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Assigned Clinician">
              <select
                className={inputClass}
                value={convertForm.doctorUserId}
                onChange={(e) => setConvertForm({ ...convertForm, doctorUserId: e.target.value })}
              >
                <option value="">Triage / Next Available</option>
                {clinicians.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Patient Gender (if new MRN)">
              <select
                className={inputClass}
                value={convertForm.gender}
                onChange={(e) =>
                  setConvertForm({ ...convertForm, gender: e.target.value as 'Female' | 'Male' | 'Other' })
                }
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </Field>
            <Field label="Date of Birth (Optional)">
              <input
                type="date"
                className={inputClass}
                value={convertForm.dateOfBirth}
                onChange={(e) => setConvertForm({ ...convertForm, dateOfBirth: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Clinical Triage / Visit Notes">
            <textarea
              rows={2}
              className={inputClass}
              value={convertForm.notes}
              onChange={(e) => setConvertForm({ ...convertForm, notes: e.target.value })}
              placeholder="Patient reason for visit or reception confirmation notes..."
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setConvertTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={converting}>
              <CalendarPlus className="h-4 w-4" />
              {converting ? 'Converting...' : 'Register & Schedule Visit'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
