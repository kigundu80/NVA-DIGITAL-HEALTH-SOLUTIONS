import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Globe,
  Layers,
  MessageSquare,
  Plus,
  Quote,
  RefreshCw,
  RotateCcw,
  Save,
  Share2,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../../lib/api.ts';
import {
  DEFAULT_NVA_PUBLIC_WEBSITE,
  type CapabilityIconKey,
  type NvaPublicWebsiteConfig,
  type NvaSocialLinkItem,
  type NvaTestimonialCategory,
  type SocialPlatformKey,
  type SuiteIconKey,
} from '../../lib/nvaWebsite.ts';
import type { SceneFocusKey } from '../three/NvaHealthcareScene.tsx';
import {
  Banner,
  Button,
  DataTableShell,
  EmptyState,
  Field,
  MetricTile,
  PageHeader,
  QuickActionsPanel,
  SectionHeader,
  SegmentedTabs,
  StatusText,
  Surface,
  inputClass,
} from '../ui/Primitives.tsx';
import { AuthLanding } from '../AuthLanding.tsx';

type CmsTab =
  | 'home'
  | 'services'
  | 'about'
  | 'testimonials'
  | 'contact'
  | 'inquiries'
  | 'preview';

interface ContactInquiryItem {
  id: number;
  fullName: string;
  organisation: string | null;
  email: string;
  phone: string;
  topic: string;
  message: string;
  status: 'new' | 'contacted' | 'resolved';
  createdAt: string;
}

export function NvaWebsiteManagerView({
  onOpenClientSite,
}: {
  onOpenClientSite: (slug: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<CmsTab>('home');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const [form, setForm] = useState<NvaPublicWebsiteConfig>(DEFAULT_NVA_PUBLIC_WEBSITE);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [inquiries, setInquiries] = useState<ContactInquiryItem[]>([]);
  const [inquiryFilter, setInquiryFilter] = useState<'all' | 'new' | 'contacted' | 'resolved'>('all');

  const loadCms = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest('/api/super-admin/nva-website');
      if (res.config) setForm(res.config);
      setUpdatedAt(res.updatedAt ?? null);
      setInquiries(Array.isArray(res.inquiries) ? res.inquiries : []);
    } catch (err: any) {
      setError(err.message || 'Unable to load NVA Public Website Manager.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCms();
  }, []);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest('/api/super-admin/nva-website', {
        method: 'PUT',
        body: form,
      });
      if (res.config) setForm(res.config);
      setUpdatedAt(res.updatedAt ?? new Date().toISOString());
      setNotice('Published updated NVA Digital Health website content live.');
    } catch (err: any) {
      setError(err.message || 'Unable to publish NVA website changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setForm(DEFAULT_NVA_PUBLIC_WEBSITE);
    setConfirmReset(false);
    setNotice('Loaded default NVA website copy into the editor. Click "Save & Publish" to apply it live.');
  };

  const updateInquiryStatus = async (id: number, status: 'new' | 'contacted' | 'resolved') => {
    setError(null);
    try {
      await apiRequest(`/api/super-admin/contact-inquiries/${id}`, {
        method: 'PATCH',
        body: { status },
      });
      setInquiries((prev) => prev.map((q) => (q.id === id ? { ...q, status } : q)));
      setNotice(`Updated public contact inquiry #${id} to ${status}.`);
    } catch (err: any) {
      setError(err.message || 'Unable to update contact inquiry status.');
    }
  };

  if (loading) {
    return (
      <Surface className="p-8 text-sm text-[#55665E] dark:text-[#B4C8BE]">
        Loading NVA Digital Health Public Website Manager...
      </Surface>
    );
  }

  const newInquiryCount = inquiries.filter((i) => i.status === 'new').length;
  const filteredInquiries =
    inquiryFilter === 'all' ? inquiries : inquiries.filter((i) => i.status === inquiryFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Globe}
        title="NVA Public Website Manager"
        subtitle="Edit every page of the public NVA Digital Health marketing website and manage incoming contact inquiries"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {!confirmReset ? (
              <Button variant="outline" size="sm" onClick={() => setConfirmReset(true)}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Defaults
              </Button>
            ) : (
              <div className="inline-flex items-center gap-1.5">
                <Button variant="danger" size="sm" onClick={handleResetDefaults}>
                  Confirm Reset
                </Button>
                <Button variant="outline" size="sm" onClick={() => setConfirmReset(false)}>
                  Cancel
                </Button>
              </div>
            )}
            <Button variant="outline" size="sm" onClick={() => setTab('preview')}>
              <Eye className="h-3.5 w-3.5" />
              Live Preview
            </Button>
            <Button size="sm" onClick={() => handleSave()} disabled={saving}>
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Publishing...' : 'Save & Publish Live'}
            </Button>
          </div>
        }
      />

      {error && <Banner type="error" message={error} onDismiss={() => setError(null)} />}
      {notice && <Banner type="success" message={notice} onDismiss={() => setNotice(null)} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          icon={Globe}
          label="Public Pages Active"
          value="7 Pages"
          meta={updatedAt ? `Published ${new Date(updatedAt).toLocaleDateString()}` : 'Baseline active'}
          variant="forest"
        />
        <MetricTile
          icon={Layers}
          label="Clinical Suite Modules"
          value={form.suiteModules.length}
          meta={`${form.capabilities.length} capability cards`}
          variant="leaf"
          onClick={() => setTab('services')}
        />
        <MetricTile
          icon={Quote}
          label="Client Testimonials"
          value={form.testimonials.length}
          meta={`${form.aboutPillars.length} core architecture pillars`}
          variant="sage"
          onClick={() => setTab('testimonials')}
        />
        <MetricTile
          icon={MessageSquare}
          label="Contact Inquiries"
          value={inquiries.length}
          meta={`${newInquiryCount} new inquiry(s)`}
          variant={newInquiryCount > 0 ? 'warning' : 'surface'}
          onClick={() => setTab('inquiries')}
        />
      </div>

      <SegmentedTabs
        value={tab}
        onChange={(v) => setTab(v as CmsTab)}
        options={[
          { value: 'home', label: 'Home & Hero' },
          { value: 'services', label: 'Services & Suite', count: form.suiteModules.length },
          { value: 'about', label: 'About Us & Pillars' },
          { value: 'testimonials', label: 'Testimonials', count: form.testimonials.length },
          { value: 'contact', label: 'Contact, Socials & Footer', count: form.socialLinks.length },
          { value: 'inquiries', label: 'Public Inquiries', count: newInquiryCount },
          { value: 'preview', label: 'Live Site Preview' },
        ]}
      />

      {/* TAB 1: HOME & HERO */}
      {tab === 'home' && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <Surface className="p-5 space-y-4">
                <SectionHeader tone="forest" icon={Globe} title="Hero Headline & Announcement" />
                <Field label="Top Site-Wide Announcement Banner (Optional)">
                  <input
                    className={inputClass}
                    value={form.announcementBanner}
                    onChange={(e) => setForm({ ...form, announcementBanner: e.target.value })}
                    placeholder="Leave empty to hide, e.g. Q1 onboarding slots open for Ugandan clinics & hospitals."
                  />
                </Field>
                <Field label="Hero Kicker Line" required>
                  <input
                    required
                    className={inputClass}
                    value={form.heroKicker}
                    onChange={(e) => setForm({ ...form, heroKicker: e.target.value })}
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
              </Surface>

              <Surface className="p-5 space-y-4">
                <SectionHeader tone="forest" icon={Layers} title="Connected Network Feature Band" />
                <Field label="Network Section Kicker" required>
                  <input
                    required
                    className={inputClass}
                    value={form.networkKicker}
                    onChange={(e) => setForm({ ...form, networkKicker: e.target.value })}
                  />
                </Field>
                <Field label="Network Section Headline" required>
                  <input
                    required
                    className={inputClass}
                    value={form.networkHeadline}
                    onChange={(e) => setForm({ ...form, networkHeadline: e.target.value })}
                  />
                </Field>
                <Field label="Network Narrative" required>
                  <textarea
                    rows={3}
                    required
                    className={inputClass}
                    value={form.networkBody}
                    onChange={(e) => setForm({ ...form, networkBody: e.target.value })}
                  />
                </Field>
              </Surface>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <Surface className="p-5 space-y-3">
                <SectionHeader
                  tone="forest"
                  icon={CheckCircle2}
                  title="Hero Key Metrics"
                  action={
                    form.heroStats.length < 4 ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="secondary"
                        onClick={() =>
                          setForm({
                            ...form,
                            heroStats: [...form.heroStats, { value: '24/7', label: 'Cloud Reliability' }],
                          })
                        }
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Stat
                      </Button>
                    ) : undefined
                  }
                />
                {form.heroStats.map((stat, idx) => (
                  <div key={idx} className="p-3 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511] grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-5">
                      <Field label="Value">
                        <input
                          required
                          className={inputClass}
                          value={stat.value}
                          onChange={(e) => {
                            const next = [...form.heroStats];
                            next[idx] = { ...stat, value: e.target.value };
                            setForm({ ...form, heroStats: next });
                          }}
                        />
                      </Field>
                    </div>
                    <div className="col-span-5">
                      <Field label="Label">
                        <input
                          required
                          className={inputClass}
                          value={stat.label}
                          onChange={(e) => {
                            const next = [...form.heroStats];
                            next[idx] = { ...stat, label: e.target.value };
                            setForm({ ...form, heroStats: next });
                          }}
                        />
                      </Field>
                    </div>
                    <div className="col-span-2 flex justify-end">
                      {form.heroStats.length > 1 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setForm({
                              ...form,
                              heroStats: form.heroStats.filter((_, i) => i !== idx),
                            })
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#DC2626] dark:text-[#FCA5A5]" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </Surface>

              <Surface className="p-5 space-y-3">
                <SectionHeader
                  tone="forest"
                  icon={Layers}
                  title="4-Column Capability Cards"
                  action={
                    form.capabilities.length < 6 ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="secondary"
                        onClick={() =>
                          setForm({
                            ...form,
                            capabilities: [
                              ...form.capabilities,
                              { iconKey: 'shield', title: 'New Platform Capability', desc: 'Describe institutional capability.' },
                            ],
                          })
                        }
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Card
                      </Button>
                    ) : undefined
                  }
                />
                <div className="space-y-3">
                  {form.capabilities.map((cap, idx) => (
                    <div key={idx} className="p-3.5 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5]">Card #{idx + 1}</span>
                        {form.capabilities.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm({
                                ...form,
                                capabilities: form.capabilities.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-xs text-[#DC2626] dark:text-[#FCA5A5] hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="sm:col-span-2">
                          <Field label="Title">
                            <input
                              required
                              className={inputClass}
                              value={cap.title}
                              onChange={(e) => {
                                const next = [...form.capabilities];
                                next[idx] = { ...cap, title: e.target.value };
                                setForm({ ...form, capabilities: next });
                              }}
                            />
                          </Field>
                        </div>
                        <Field label="Icon">
                          <select
                            className={inputClass}
                            value={cap.iconKey}
                            onChange={(e) => {
                              const next = [...form.capabilities];
                              next[idx] = { ...cap, iconKey: e.target.value as CapabilityIconKey };
                              setForm({ ...form, capabilities: next });
                            }}
                          >
                            <option value="building">Facility</option>
                            <option value="stethoscope">Clinical</option>
                            <option value="shield">Safety</option>
                            <option value="globe">Web</option>
                          </select>
                        </Field>
                      </div>
                      <Field label="Description">
                        <textarea
                          rows={2}
                          required
                          className={inputClass}
                          value={cap.desc}
                          onChange={(e) => {
                            const next = [...form.capabilities];
                            next[idx] = { ...cap, desc: e.target.value };
                            setForm({ ...form, capabilities: next });
                          }}
                        />
                      </Field>
                    </div>
                  ))}
                </div>
              </Surface>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Publishing...' : 'Save & Publish Home Page'}
            </Button>
          </div>
        </form>
      )}

      {/* TAB 2: SERVICES & CLINICAL SUITE */}
      {tab === 'services' && (
        <form onSubmit={handleSave} className="space-y-6">
          <Surface className="p-5 space-y-4">
            <SectionHeader tone="forest" icon={Layers} title="Services Page Header" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Page Kicker" required>
                <input
                  required
                  className={inputClass}
                  value={form.servicesKicker}
                  onChange={(e) => setForm({ ...form, servicesKicker: e.target.value })}
                />
              </Field>
              <Field label="Services Page Headline" required>
                <input
                  required
                  className={inputClass}
                  value={form.servicesTitle}
                  onChange={(e) => setForm({ ...form, servicesTitle: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Services Page Subtitle" required>
              <textarea
                rows={2}
                required
                className={inputClass}
                value={form.servicesSubtitle}
                onChange={(e) => setForm({ ...form, servicesSubtitle: e.target.value })}
              />
            </Field>
          </Surface>

          <Surface className="p-5 space-y-4">
            <SectionHeader
              tone="forest"
              icon={Layers}
              title={`Interactive Clinical Suite Tabs (${form.suiteModules.length})`}
              subtitle="Paired directly with the interactive 3D clinical campus model on the Services page."
              action={
                form.suiteModules.length < 8 ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="secondary"
                    onClick={() =>
                      setForm({
                        ...form,
                        suiteModules: [
                          ...form.suiteModules,
                          {
                            key: `mod-${Date.now()}`,
                            sceneKey: 'core',
                            iconKey: 'activity',
                            label: 'New Clinical Module',
                            headline: 'Headline describing operational outcome.',
                            summary: 'Detailed explanation of how this module supports clinicians and administrators.',
                            outcomes: ['Real-time audit logging', 'Tenant-isolated PostgreSQL records'],
                          },
                        ],
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Suite Module
                  </Button>
                ) : undefined
              }
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {form.suiteModules.map((mod, idx) => (
                <div key={mod.key} className="rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5]">Module Tab #{idx + 1}</span>
                    {form.suiteModules.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            suiteModules: form.suiteModules.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-xs text-[#DC2626] dark:text-[#FCA5A5] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <Field label="Tab Label" required>
                      <input
                        required
                        className={inputClass}
                        value={mod.label}
                        onChange={(e) => {
                          const next = [...form.suiteModules];
                          next[idx] = { ...mod, label: e.target.value };
                          setForm({ ...form, suiteModules: next });
                        }}
                      />
                    </Field>
                    <Field label="Icon">
                      <select
                        className={inputClass}
                        value={mod.iconKey}
                        onChange={(e) => {
                          const next = [...form.suiteModules];
                          next[idx] = { ...mod, iconKey: e.target.value as SuiteIconKey };
                          setForm({ ...form, suiteModules: next });
                        }}
                      >
                        <option value="activity">EHR Activity</option>
                        <option value="pill">Pharmacy Pill</option>
                        <option value="flask">Laboratory</option>
                        <option value="credit_card">Billing</option>
                        <option value="globe">Client Web</option>
                      </select>
                    </Field>
                    <Field label="3D Scene Focus">
                      <select
                        className={inputClass}
                        value={mod.sceneKey}
                        onChange={(e) => {
                          const next = [...form.suiteModules];
                          next[idx] = { ...mod, sceneKey: e.target.value as SceneFocusKey };
                          setForm({ ...form, suiteModules: next });
                        }}
                      >
                        <option value="core">Campus Core</option>
                        <option value="ehr">EHR Wing</option>
                        <option value="pharmacy">Pharmacy</option>
                        <option value="lab">Diagnostics Lab</option>
                        <option value="websites">Websites Hub</option>
                      </select>
                    </Field>
                  </div>
                  <Field label="Module Headline" required>
                    <input
                      required
                      className={inputClass}
                      value={mod.headline}
                      onChange={(e) => {
                        const next = [...form.suiteModules];
                        next[idx] = { ...mod, headline: e.target.value };
                        setForm({ ...form, suiteModules: next });
                      }}
                    />
                  </Field>
                  <Field label="Summary Description" required>
                    <textarea
                      rows={2}
                      required
                      className={inputClass}
                      value={mod.summary}
                      onChange={(e) => {
                        const next = [...form.suiteModules];
                        next[idx] = { ...mod, summary: e.target.value };
                        setForm({ ...form, suiteModules: next });
                      }}
                    />
                  </Field>
                  <Field label="Key Outcomes (One per line)" required>
                    <textarea
                      rows={3}
                      required
                      className={inputClass}
                      value={mod.outcomes.join('\n')}
                      onChange={(e) => {
                        const lines = e.target.value.split('\n');
                        const next = [...form.suiteModules];
                        next[idx] = { ...mod, outcomes: lines.length > 0 ? lines : [''] };
                        setForm({ ...form, suiteModules: next });
                      }}
                    />
                  </Field>
                </div>
              ))}
            </div>
          </Surface>

          <Surface className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex-1 w-full sm:w-auto min-w-0 sm:min-w-[240px]">
                <Field label="Deployment Services Section Title" required>
                  <input
                    required
                    className={inputClass}
                    value={form.deploymentTitle}
                    onChange={(e) => setForm({ ...form, deploymentTitle: e.target.value })}
                  />
                </Field>
              </div>
              {form.deploymentServices.length < 8 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setForm({
                      ...form,
                      deploymentServices: [
                        ...form.deploymentServices,
                        { title: 'New Implementation Service', desc: 'Describe rollout or training service.' },
                      ],
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Service Card
                </Button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {form.deploymentServices.map((srv, idx) => (
                <div key={idx} className="p-3.5 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5]">Service #{idx + 1}</span>
                    {form.deploymentServices.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            deploymentServices: form.deploymentServices.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-xs text-[#DC2626] dark:text-[#FCA5A5] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <Field label="Service Title" required>
                    <input
                      required
                      className={inputClass}
                      value={srv.title}
                      onChange={(e) => {
                        const next = [...form.deploymentServices];
                        next[idx] = { ...srv, title: e.target.value };
                        setForm({ ...form, deploymentServices: next });
                      }}
                    />
                  </Field>
                  <Field label="Description" required>
                    <textarea
                      rows={3}
                      required
                      className={inputClass}
                      value={srv.desc}
                      onChange={(e) => {
                        const next = [...form.deploymentServices];
                        next[idx] = { ...srv, desc: e.target.value };
                        setForm({ ...form, deploymentServices: next });
                      }}
                    />
                  </Field>
                </div>
              ))}
            </div>
          </Surface>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Publishing...' : 'Save & Publish Services Page'}
            </Button>
          </div>
        </form>
      )}

      {/* TAB 3: ABOUT US & PILLARS */}
      {tab === 'about' && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <Surface className="p-5 space-y-4">
                <SectionHeader tone="forest" icon={Globe} title="About Us Story" />
                <Field label="Page Kicker" required>
                  <input
                    required
                    className={inputClass}
                    value={form.aboutKicker}
                    onChange={(e) => setForm({ ...form, aboutKicker: e.target.value })}
                  />
                </Field>
                <Field label="About Main Headline" required>
                  <input
                    required
                    className={inputClass}
                    value={form.aboutTitle}
                    onChange={(e) => setForm({ ...form, aboutTitle: e.target.value })}
                  />
                </Field>
                <Field label="Lead Paragraph" required>
                  <textarea
                    rows={3}
                    required
                    className={inputClass}
                    value={form.aboutLead}
                    onChange={(e) => setForm({ ...form, aboutLead: e.target.value })}
                  />
                </Field>
                <Field label="Supporting Story Paragraph" required>
                  <textarea
                    rows={4}
                    required
                    className={inputClass}
                    value={form.aboutBody}
                    onChange={(e) => setForm({ ...form, aboutBody: e.target.value })}
                  />
                </Field>
              </Surface>

              <Surface className="p-5 space-y-3">
                <SectionHeader tone="forest" icon={CheckCircle2} title="Bottom Call-To-Action Strip" />
                <Field label="CTA Headline" required>
                  <input
                    required
                    className={inputClass}
                    value={form.aboutCtaTitle}
                    onChange={(e) => setForm({ ...form, aboutCtaTitle: e.target.value })}
                  />
                </Field>
                <Field label="CTA Subtext" required>
                  <input
                    required
                    className={inputClass}
                    value={form.aboutCtaSubtitle}
                    onChange={(e) => setForm({ ...form, aboutCtaSubtitle: e.target.value })}
                  />
                </Field>
              </Surface>
            </div>

            <div className="lg:col-span-6">
              <Surface className="p-5 space-y-4">
                <SectionHeader
                  tone="forest"
                  icon={Layers}
                  title={`Core Architecture & Clinical Pillars (${form.aboutPillars.length})`}
                  action={
                    form.aboutPillars.length < 6 ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="secondary"
                        onClick={() =>
                          setForm({
                            ...form,
                            aboutPillars: [
                              ...form.aboutPillars,
                              { title: 'New Institutional Pillar', desc: 'Describe NVA quality commitment.' },
                            ],
                          })
                        }
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Pillar
                      </Button>
                    ) : undefined
                  }
                />
                <div className="space-y-3">
                  {form.aboutPillars.map((pillar, idx) => (
                    <div key={idx} className="p-4 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5]">Pillar #{idx + 1}</span>
                        {form.aboutPillars.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm({
                                ...form,
                                aboutPillars: form.aboutPillars.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-xs text-[#DC2626] dark:text-[#FCA5A5] hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <Field label="Pillar Heading" required>
                        <input
                          required
                          className={inputClass}
                          value={pillar.title}
                          onChange={(e) => {
                            const next = [...form.aboutPillars];
                            next[idx] = { ...pillar, title: e.target.value };
                            setForm({ ...form, aboutPillars: next });
                          }}
                        />
                      </Field>
                      <Field label="Description" required>
                        <textarea
                          rows={2}
                          required
                          className={inputClass}
                          value={pillar.desc}
                          onChange={(e) => {
                            const next = [...form.aboutPillars];
                            next[idx] = { ...pillar, desc: e.target.value };
                            setForm({ ...form, aboutPillars: next });
                          }}
                        />
                      </Field>
                    </div>
                  ))}
                </div>
              </Surface>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Publishing...' : 'Save & Publish About Us'}
            </Button>
          </div>
        </form>
      )}

      {/* TAB 4: TESTIMONIALS */}
      {tab === 'testimonials' && (
        <form onSubmit={handleSave} className="space-y-6">
          <Surface className="p-5 space-y-4">
            <SectionHeader tone="forest" icon={Quote} title="Testimonials Page Header" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Page Kicker" required>
                <input
                  required
                  className={inputClass}
                  value={form.testimonialsKicker}
                  onChange={(e) => setForm({ ...form, testimonialsKicker: e.target.value })}
                />
              </Field>
              <Field label="Page Headline" required>
                <input
                  required
                  className={inputClass}
                  value={form.testimonialsTitle}
                  onChange={(e) => setForm({ ...form, testimonialsTitle: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Supporting Subtitle" required>
              <input
                required
                className={inputClass}
                value={form.testimonialsSubtitle}
                onChange={(e) => setForm({ ...form, testimonialsSubtitle: e.target.value })}
              />
            </Field>
          </Surface>

          <Surface className="p-5 space-y-4">
            <SectionHeader
              tone="forest"
              icon={Quote}
              title={`Client Healthcare Leader Testimonials (${form.testimonials.length})`}
              subtitle="Displayed and filterable by category on the public NVA Testimonials page."
              action={
                form.testimonials.length < 20 ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="secondary"
                    onClick={() =>
                      setForm({
                        ...form,
                        testimonials: [
                          ...form.testimonials,
                          {
                            id: Date.now(),
                            category: 'Hospitals',
                            facility: 'Partner Medical Centre',
                            author: 'Dr. New Clinical Lead',
                            role: 'Medical Director · Kampala',
                            quote: 'NVA connected our outpatient triage, laboratory verification, and itemized billing cleanly.',
                            metric: '35% Faster Intake',
                          },
                        ],
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Testimonial
                  </Button>
                ) : undefined
              }
            />

            {form.testimonials.length === 0 ? (
              <EmptyState
                title="No NVA testimonials configured"
                description="Add customer stories from partner hospitals, clinics, or labs."
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {form.testimonials.map((t, idx) => (
                  <div key={t.id} className="rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5]">Story #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            testimonials: form.testimonials.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-xs text-[#DC2626] dark:text-[#FCA5A5] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <Field label="Author Name & Title" required>
                        <input
                          required
                          className={inputClass}
                          value={t.author}
                          onChange={(e) => {
                            const next = [...form.testimonials];
                            next[idx] = { ...t, author: e.target.value };
                            setForm({ ...form, testimonials: next });
                          }}
                        />
                      </Field>
                      <Field label="Role & City" required>
                        <input
                          required
                          className={inputClass}
                          value={t.role}
                          onChange={(e) => {
                            const next = [...form.testimonials];
                            next[idx] = { ...t, role: e.target.value };
                            setForm({ ...form, testimonials: next });
                          }}
                        />
                      </Field>
                      <Field label="Healthcare Facility" required>
                        <input
                          required
                          className={inputClass}
                          value={t.facility}
                          onChange={(e) => {
                            const next = [...form.testimonials];
                            next[idx] = { ...t, facility: e.target.value };
                            setForm({ ...form, testimonials: next });
                          }}
                        />
                      </Field>
                      <Field label="Category" required>
                        <select
                          className={inputClass}
                          value={t.category}
                          onChange={(e) => {
                            const next = [...form.testimonials];
                            next[idx] = { ...t, category: e.target.value as NvaTestimonialCategory };
                            setForm({ ...form, testimonials: next });
                          }}
                        >
                          <option value="Hospitals">Hospitals</option>
                          <option value="Clinics">Clinics</option>
                          <option value="Pharmacy & Lab">Pharmacy & Lab</option>
                        </select>
                      </Field>
                    </div>
                    <Field label="Measured Outcome Headline" required>
                      <input
                        required
                        className={inputClass}
                        value={t.metric}
                        onChange={(e) => {
                          const next = [...form.testimonials];
                          next[idx] = { ...t, metric: e.target.value };
                          setForm({ ...form, testimonials: next });
                        }}
                      />
                    </Field>
                    <Field label="Customer Quote" required>
                      <textarea
                        rows={3}
                        required
                        className={inputClass}
                        value={t.quote}
                        onChange={(e) => {
                          const next = [...form.testimonials];
                          next[idx] = { ...t, quote: e.target.value };
                          setForm({ ...form, testimonials: next });
                        }}
                      />
                    </Field>
                  </div>
                ))}
              </div>
            )}
          </Surface>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Publishing...' : 'Save & Publish Testimonials'}
            </Button>
          </div>
        </form>
      )}

      {/* TAB 5: CONTACT, FOOTER & DIRECTORY INTRO COPY */}
      {tab === 'contact' && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <Surface className="p-5 space-y-4">
                <SectionHeader tone="forest" icon={Globe} title="Contact Page & Office Details" />
                <Field label="Contact Page Kicker" required>
                  <input
                    required
                    className={inputClass}
                    value={form.contactKicker}
                    onChange={(e) => setForm({ ...form, contactKicker: e.target.value })}
                  />
                </Field>
                <Field label="Contact Page Headline" required>
                  <input
                    required
                    className={inputClass}
                    value={form.contactTitle}
                    onChange={(e) => setForm({ ...form, contactTitle: e.target.value })}
                  />
                </Field>
                <Field label="Contact Intro Text" required>
                  <textarea
                    rows={2}
                    required
                    className={inputClass}
                    value={form.contactSubtitle}
                    onChange={(e) => setForm({ ...form, contactSubtitle: e.target.value })}
                  />
                </Field>
                <Field label="Head Office Location" required>
                  <input
                    required
                    className={inputClass}
                    value={form.officeName}
                    onChange={(e) => setForm({ ...form, officeName: e.target.value })}
                  />
                </Field>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field label="Support & Sales Phone" required>
                    <input
                      required
                      className={inputClass}
                      value={form.contactPhone}
                      onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    />
                  </Field>
                  <Field label="Inquiries Email" required>
                    <input
                      type="email"
                      required
                      className={inputClass}
                      value={form.contactEmail}
                      onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                    />
                  </Field>
                </div>
                <Field label="SLA Response Hours" required>
                  <input
                    required
                    className={inputClass}
                    value={form.slaWindow}
                    onChange={(e) => setForm({ ...form, slaWindow: e.target.value })}
                  />
                </Field>
              </Surface>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <Surface className="p-5 space-y-4">
                <SectionHeader tone="forest" icon={Layers} title="Client Directory & Licensing Headers" />
                <Field label="Client Sites Kicker" required>
                  <input
                    required
                    className={inputClass}
                    value={form.clientsKicker}
                    onChange={(e) => setForm({ ...form, clientsKicker: e.target.value })}
                  />
                </Field>
                <Field label="Client Sites Headline" required>
                  <input
                    required
                    className={inputClass}
                    value={form.clientsTitle}
                    onChange={(e) => setForm({ ...form, clientsTitle: e.target.value })}
                  />
                </Field>
                <Field label="Client Sites Intro" required>
                  <textarea
                    rows={2}
                    required
                    className={inputClass}
                    value={form.clientsSubtitle}
                    onChange={(e) => setForm({ ...form, clientsSubtitle: e.target.value })}
                  />
                </Field>
                <div className="pt-2 border-t border-[#C7D0CC]/80 dark:border-[#26463A]/80 space-y-3">
                  <Field label="Licensing Page Headline" required>
                    <input
                      required
                      className={inputClass}
                      value={form.licensingTitle}
                      onChange={(e) => setForm({ ...form, licensingTitle: e.target.value })}
                    />
                  </Field>
                  <Field label="Licensing Page Subtitle" required>
                    <input
                      required
                      className={inputClass}
                      value={form.licensingSubtitle}
                      onChange={(e) => setForm({ ...form, licensingSubtitle: e.target.value })}
                    />
                  </Field>
                </div>
              </Surface>

              <Surface className="p-5 space-y-3">
                <SectionHeader tone="forest" icon={Globe} title="Global Website Footer" />
                <Field label="Footer Brand Tagline" required>
                  <input
                    required
                    className={inputClass}
                    value={form.footerTagline}
                    onChange={(e) => setForm({ ...form, footerTagline: e.target.value })}
                  />
                </Field>
                <Field label="Footer Subtext" required>
                  <input
                    required
                    className={inputClass}
                    value={form.footerSubtext}
                    onChange={(e) => setForm({ ...form, footerSubtext: e.target.value })}
                  />
                </Field>
              </Surface>
            </div>
          </div>

          <Surface className="p-5 space-y-4">
            <SectionHeader
              tone="forest"
              icon={Share2}
              title={`Social Media Accounts (${form.socialLinks.length})`}
              subtitle="Configure official social media links displayed as interactive pills in the public website footer. Leave a URL empty until ready to share."
              action={
                <Button
                  type="button"
                  size="xs"
                  variant="secondary"
                  onClick={() => {
                    const nextItem: NvaSocialLinkItem = {
                      id: `social-${Date.now()}`,
                      platform: 'other',
                      label: 'New Channel',
                      handle: '@nvadigitalhealth',
                      url: '',
                      enabled: true,
                    };
                    setForm({ ...form, socialLinks: [...form.socialLinks, nextItem] });
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Social Account
                </Button>
              }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {form.socialLinks.map((social, idx) => (
                <div
                  key={social.id}
                  className="rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5] truncate">
                      {social.label || `Channel ${idx + 1}`}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#24332C] dark:text-[#F2FBF6] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={social.enabled}
                          onChange={(e) => {
                            const updated = form.socialLinks.map((s, i) =>
                              i === idx ? { ...s, enabled: e.target.checked } : s,
                            );
                            setForm({ ...form, socialLinks: updated });
                          }}
                          className="rounded border-[#C7D0CC] text-[#123F30] focus:ring-[#398653]"
                        />
                        Show
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = form.socialLinks.filter((_, i) => i !== idx);
                          setForm({ ...form, socialLinks: updated });
                        }}
                        className="p-1 rounded-md text-[#DC2626] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#381012] cursor-pointer"
                        aria-label={`Remove ${social.label}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <Field label="Platform">
                      <select
                        className={inputClass}
                        value={social.platform}
                        onChange={(e) => {
                          const platform = e.target.value as SocialPlatformKey;
                          const updated = form.socialLinks.map((s, i) =>
                            i === idx ? { ...s, platform } : s,
                          );
                          setForm({ ...form, socialLinks: updated });
                        }}
                      >
                        <option value="facebook">Facebook</option>
                        <option value="x">X / Twitter</option>
                        <option value="instagram">Instagram</option>
                        <option value="linkedin">LinkedIn</option>
                        <option value="tiktok">TikTok</option>
                        <option value="youtube">YouTube</option>
                        <option value="whatsapp">WhatsApp</option>
                        <option value="telegram">Telegram</option>
                        <option value="threads">Threads</option>
                        <option value="other">Other</option>
                      </select>
                    </Field>
                    <Field label="Button Label" required>
                      <input
                        required
                        className={inputClass}
                        value={social.label}
                        onChange={(e) => {
                          const updated = form.socialLinks.map((s, i) =>
                            i === idx ? { ...s, label: e.target.value } : s,
                          );
                          setForm({ ...form, socialLinks: updated });
                        }}
                        placeholder="e.g. TikTok"
                      />
                    </Field>
                  </div>

                  <Field label="Account Handle / Display Tag">
                    <input
                      className={inputClass}
                      value={social.handle}
                      onChange={(e) => {
                        const updated = form.socialLinks.map((s, i) =>
                          i === idx ? { ...s, handle: e.target.value } : s,
                        );
                        setForm({ ...form, socialLinks: updated });
                      }}
                      placeholder="@nvadigitalhealth"
                    />
                  </Field>

                  <Field label="Profile URL (add when ready)">
                    <input
                      type="url"
                      className={inputClass}
                      value={social.url}
                      onChange={(e) => {
                        const updated = form.socialLinks.map((s, i) =>
                          i === idx ? { ...s, url: e.target.value } : s,
                        );
                        setForm({ ...form, socialLinks: updated });
                      }}
                      placeholder="https://..."
                    />
                  </Field>
                </div>
              ))}
            </div>
          </Surface>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Publishing...' : 'Save & Publish Contact, Socials & Footer'}
            </Button>
          </div>
        </form>
      )}

      {/* TAB 6: PUBLIC CONTACT INQUIRIES INBOX */}
      {tab === 'inquiries' && (
        <div className="space-y-4">
          <Surface className="p-5 space-y-4">
            <SectionHeader
              tone="forest"
              icon={MessageSquare}
              title={`Public NVA Website Contact Inquiries (${inquiries.length})`}
              subtitle="Demo requests and institutional inquiries submitted on the public Contact page."
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 p-0.5 bg-white/10 rounded-lg border border-white/20">
                    {(['all', 'new', 'contacted', 'resolved'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setInquiryFilter(st)}
                        className={`px-2 py-1 text-[11px] font-medium rounded-md capitalize cursor-pointer ${
                          inquiryFilter === st ? 'bg-white dark:bg-[#0C1713] text-[#123F30] dark:text-[#ECFDF5] shadow-xs' : 'text-white/90 hover:bg-white/15'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <Button
                    variant="ghost"
                    size="xs"
                    className="text-white/90 hover:text-white hover:bg-white/15"
                    onClick={loadCms}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh
                  </Button>
                </div>
              }
            />

            <DataTableShell
              isEmpty={filteredInquiries.length === 0}
              empty={
                <EmptyState
                  icon={MessageSquare}
                  title="No matching public contact inquiries"
                  description="Inquiries submitted via the NVA public website Contact Us form appear here for follow-up."
                />
              }
            >
              <table className="nva-table w-full text-xs text-left border-collapse">
                <thead>
                  <tr>
                    <th>Sender &amp; Organisation</th>
                    <th>Contact</th>
                    <th>Topic &amp; Message</th>
                    <th>Received</th>
                    <th>Status</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInquiries.map((q) => (
                    <tr key={q.id}>
                      <td>
                        <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{q.fullName}</div>
                        <div className="text-[#55665E] dark:text-[#B4C8BE]">{q.organisation || 'Individual'}</div>
                      </td>
                      <td>
                        <div className="font-mono tabular-nums text-[#24332C] dark:text-[#F2FBF6]">{q.phone}</div>
                        <div className="text-[#55665E] dark:text-[#B4C8BE]">{q.email}</div>
                      </td>
                      <td className="max-w-md">
                        <div className="font-medium text-[#123F30] dark:text-[#ECFDF5]">{q.topic}</div>
                        <div className="text-[#55665E] dark:text-[#B4C8BE] mt-0.5">{q.message}</div>
                      </td>
                      <td className="font-mono tabular-nums text-[11px] text-[#55665E] dark:text-[#B4C8BE] whitespace-nowrap">
                        {new Date(q.createdAt).toLocaleDateString()}
                      </td>
                      <td>
                        <StatusText status={q.status} />
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          {q.status === 'new' && (
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => updateInquiryStatus(q.id, 'contacted')}
                            >
                              Mark Contacted
                            </Button>
                          )}
                          {q.status !== 'resolved' && (
                            <Button
                              size="xs"
                              onClick={() => updateInquiryStatus(q.id, 'resolved')}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Resolve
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

          <QuickActionsPanel
            layout="strip"
            actions={[
              { label: 'Save & Publish Website', icon: Save, tone: 'primary', onClick: () => handleSave() },
              { label: 'Refresh Inquiries', icon: RefreshCw, onClick: loadCms },
              { label: 'Preview 7-Page Site', icon: Eye, tone: 'leaf', onClick: () => setTab('preview') },
            ]}
          />
        </div>
      )}

      {/* TAB 7: LIVE SITE PREVIEW */}
      {tab === 'preview' && (
        <div className="space-y-3">
          <Banner
            type="info"
            message="Live interactive preview across all 7 NVA website pages reflecting your current editor draft. Click Save & Publish Live above to push updates to public visitors."
          />
          <div className="rounded-xl border-2 border-[#123F30] overflow-hidden shadow-sm">
            <AuthLanding
              previewOverride={form}
              onGoogleSignIn={() => {}}
              onOpenClientSite={onOpenClientSite}
              authLoading={false}
              authError={null}
            />
          </div>
        </div>
      )}
    </div>
  );
}
