import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FlaskConical,
  HeartPulse,
  Mail,
  MapPin,
  Megaphone,
  Menu,
  Moon,
  Navigation,
  Phone,
  Pill,
  Quote,
  ShieldCheck,
  Star,
  Stethoscope,
  Sun,
  UserRound,
  X,
} from 'lucide-react';
import {
  WEBSITE_THEMES,
  type ClientWebsiteConfig,
} from '../lib/clientWebsite.ts';
import { resolveApiUrl } from '../lib/api.ts';
import { useTheme } from '../lib/theme.ts';
import {
  Banner,
  Button,
  Field,
  NVA_LAB_URL,
  NVA_LOGO_URL,
  NVA_PHARMACY_URL,
  SearchFilterBar,
  Surface,
  inputClass,
} from './ui/Primitives.tsx';

export type ClientPageKey =
  | 'home'
  | 'services'
  | 'doctors'
  | 'guide'
  | 'about'
  | 'testimonials'
  | 'contact';

const VALID_CLIENT_PAGES: ClientPageKey[] = [
  'home',
  'services',
  'doctors',
  'guide',
  'about',
  'testimonials',
  'contact',
];

interface PublicFacilityInfo {
  id?: number;
  name: string;
  facilityCode?: string;
  facilityType: string;
  currency?: string;
}

interface DepartmentSummary {
  id: number;
  name: string;
  code: string;
  headName?: string | null;
  operatingHours?: string | null;
}

function getInitialClientPage(): ClientPageKey {
  try {
    const p = new URLSearchParams(window.location.search).get('cpage') as ClientPageKey | null;
    if (p && VALID_CLIENT_PAGES.includes(p)) {
      return p;
    }
  } catch {
    // ignore
  }
  return 'home';
}

export function ClientMicrositeView({
  slug,
  onBackToPlatform,
  previewOverride,
}: {
  slug: string;
  onBackToPlatform?: () => void;
  onStaffSignIn?: () => void;
  previewOverride?: {
    facility: PublicFacilityInfo;
    website: ClientWebsiteConfig;
    departments?: DepartmentSummary[];
  };
}) {
  const [page, setPage] = useState<ClientPageKey>(() =>
    previewOverride ? 'home' : getInitialClientPage(),
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();

  const [loading, setLoading] = useState(!previewOverride);
  const [error, setError] = useState<string | null>(null);
  const [facility, setFacility] = useState<PublicFacilityInfo | null>(previewOverride?.facility ?? null);
  const [website, setWebsite] = useState<ClientWebsiteConfig | null>(previewOverride?.website ?? null);

  const [serviceSearch, setServiceSearch] = useState('');
  const [doctorSearch, setDoctorSearch] = useState('');

  const [bookingForm, setBookingForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    departmentName: '',
    preferredDate: new Date(Date.now() + 86400 * 1000).toISOString().slice(0, 10),
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const navigateClientPage = (nextPage: ClientPageKey, preselectDepartment?: string) => {
    if (preselectDepartment) {
      setBookingForm((prev) => ({ ...prev, departmentName: preselectDepartment }));
    }
    setPage(nextPage);
    setMobileMenuOpen(false);
    if (!previewOverride) {
      try {
        const url = new URL(window.location.href);
        if (nextPage === 'home') url.searchParams.delete('cpage');
        else url.searchParams.set('cpage', nextPage);
        window.history.replaceState({}, '', url.toString());
      } catch {
        // ignore
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (previewOverride) {
      setFacility(previewOverride.facility);
      setWebsite(previewOverride.website);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    const loadSite = async () => {
      try {
        const data = await fetch(resolveApiUrl(`/api/public/client-sites/${encodeURIComponent(slug)}`)).then(async (r) => {
          const payload = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(payload.error || 'Facility website not found.');
          return payload;
        });

        if (!active) return;
        setFacility(data.facility);
        setWebsite(data.website);
        const firstService = data.website?.services?.[0]?.title || 'General Outpatient Consultation';
        setBookingForm((prev) => ({
          ...prev,
          departmentName: prev.departmentName || firstService,
        }));
      } catch (err: any) {
        if (!active) return;
        setError(err.message || 'This facility website is unavailable or currently unpublished.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadSite();
    return () => {
      active = false;
    };
  }, [slug, previewOverride]);

  const handleBookVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewOverride) {
      setBookingSuccess('Preview confirmation: patient booking submissions are active on your published facility website.');
      return;
    }
    setSubmitting(true);
    setBookingError(null);
    setBookingSuccess(null);
    try {
      const payloadData = {
        ...bookingForm,
        departmentName:
          bookingForm.departmentName ||
          website?.services?.[0]?.title ||
          'Outpatient Consultation',
      };
      const res = await fetch(resolveApiUrl(`/api/public/client-sites/${encodeURIComponent(slug)}/book`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadData),
      }).then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || 'Unable to submit appointment request.');
        return j;
      });

      setBookingSuccess(
        `Appointment inquiry #${res.booking?.id ?? 'CONFIRMED'} received for ${bookingForm.fullName} on ${bookingForm.preferredDate}. Our reception desk will call ${bookingForm.phone} to confirm your time slot.`,
      );
      setBookingForm((prev) => ({
        ...prev,
        fullName: '',
        phone: '',
        email: '',
        notes: '',
      }));
    } catch (err: any) {
      setBookingError(err.message || 'Unable to submit appointment request.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredServices = useMemo(() => {
    const list = website?.services ?? [];
    const q = serviceSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        (s.departmentCode || '').toLowerCase().includes(q),
    );
  }, [website?.services, serviceSearch]);

  const filteredDoctors = useMemo(() => {
    const list = website?.doctors ?? [];
    const q = doctorSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.specialty.toLowerCase().includes(q) ||
        d.schedule.toLowerCase().includes(q),
    );
  }, [website?.doctors, doctorSearch]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F3F7F4] dark:bg-[#060D0A] flex items-center justify-center text-sm text-[#123F30] dark:text-[#ECFDF5] font-medium">
        Loading Healthcare Facility Website...
      </div>
    );
  }

  if (error || !website || !facility) {
    return (
      <div className="min-h-screen bg-[#F3F7F4] dark:bg-[#060D0A] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl p-6 space-y-4">
          <h1 className="font-display text-lg font-bold text-[#123F30] dark:text-[#ECFDF5]">Facility Website Unavailable</h1>
          <p className="text-sm text-[#55665E] dark:text-[#B4C8BE]">
            {error || 'This healthcare facility website is currently offline or unpublished.'}
          </p>
          {onBackToPlatform && (
            <Button onClick={onBackToPlatform}>
              <ArrowLeft className="h-4 w-4" />
              Back to Directory
            </Button>
          )}
        </div>
      </div>
    );
  }

  const theme = WEBSITE_THEMES[website.themePreset] ?? WEBSITE_THEMES.emerald_trust;
  const primary = website.primaryColor || theme.primaryColor;
  const accent = website.accentColor || theme.accentColor;
  const softBg = theme.softBg;

  const departmentOptions = Array.from(
    new Set(website.services.map((s) => s.title)),
  ).filter(Boolean);

  const initials = facility.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  // Strict 3-Zone Header: 5 single-line nav links + 1 primary patient CTA
  const topNavLinks: Array<{ key: ClientPageKey; label: string }> = [
    { key: 'services', label: 'Services' },
    { key: 'doctors', label: 'Doctors' },
    { key: 'guide', label: 'Patient Guide' },
    { key: 'about', label: 'About Us' },
    { key: 'testimonials', label: 'Testimonials' },
  ];

  const allPages: Array<{ key: ClientPageKey; label: string }> = [
    { key: 'home', label: 'Home' },
    { key: 'services', label: 'Services' },
    { key: 'doctors', label: 'Doctors' },
    { key: 'guide', label: 'Patient Guide' },
    { key: 'about', label: 'About Us' },
    { key: 'testimonials', label: 'Testimonials' },
    { key: 'contact', label: 'Contact & Book' },
  ];

  const testimonials = website.testimonials ?? [];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen overflow-x-hidden bg-[#F3F7F4] dark:bg-[#060D0A] text-[#24332C] dark:text-[#F2FBF6] flex flex-col">
        {/* Patient Announcement Strip */}
        {website.announcementText && (
          <div
            className="text-white text-xs py-2 px-4 text-center font-medium"
            style={{ backgroundColor: accent }}
          >
            <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
              <Megaphone className="h-3.5 w-3.5 shrink-0" />
              <span>{website.announcementText}</span>
            </div>
          </div>
        )}

        {/* Strict 3-Zone Patient-Facing Header (zero admin or staff controls) */}
        <header className="bg-white dark:bg-[#0C1713] border-b border-[#C7D0CC] dark:border-[#26463A] sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 sm:gap-6">
            <button
              type="button"
              onClick={() => navigateClientPage('home')}
              className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
            >
              <div
                className="h-10 w-10 rounded-lg text-white font-display font-bold text-sm flex items-center justify-center shrink-0"
                style={{ backgroundColor: primary }}
              >
                {initials || 'HC'}
              </div>
              <span className="font-display text-sm sm:text-base font-bold text-[#123F30] dark:text-[#ECFDF5] truncate whitespace-nowrap">
                {facility.name}
              </span>
            </button>

            <nav className="hidden lg:flex items-center gap-6 text-xs sm:text-sm font-medium text-[#55665E] dark:text-[#B4C8BE]" aria-label="Facility website navigation">
              {topNavLinks.map((item) => {
                const active = page === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigateClientPage(item.key)}
                    className="whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors"
                    style={
                      active
                        ? { color: primary, fontWeight: 600, borderBottom: `2px solid ${accent}` }
                        : undefined
                    }
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-pressed={isDark}
                aria-label={isDark ? 'Switch to Day Shift light theme' : 'Switch to Night Shift dark theme'}
                title={isDark ? 'Day Shift Light Mode' : 'Night Shift Dark Mode'}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#101F1A] text-[#123F30] dark:text-[#F2FBF6] hover:bg-[#DCE9E1] dark:hover:bg-[#163B2D] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                {isDark ? (
                  <Sun className="h-3.5 w-3.5 text-[#FBBF24] shrink-0" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-[#123F30] dark:text-[#ECFDF5] shrink-0" />
                )}
                <span className="hidden sm:inline">{isDark ? 'Day' : 'Night'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="lg:hidden p-2 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] text-[#24332C] dark:text-[#F2FBF6] cursor-pointer"
                aria-label="Toggle facility navigation"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
              <Button
                size="sm"
                onClick={() => navigateClientPage('contact')}
                style={{ backgroundColor: primary, borderColor: primary }}
              >
                Book Appointment
              </Button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] px-6 py-3 flex flex-wrap gap-2">
              {allPages.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigateClientPage(item.key)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                  style={
                    page === item.key
                      ? { backgroundColor: primary, color: '#ffffff' }
                      : { backgroundColor: '#F3F7F4', color: '#24332C' }
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </header>

        {/* Sub-page breadcrumb & directory back link */}
        {(page !== 'home' || onBackToPlatform) && (
          <div className="bg-white/90 dark:bg-[#0C1713]/90 border-b border-[#C7D0CC] dark:border-[#26463A]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-4 overflow-x-auto text-xs">
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                {allPages.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigateClientPage(item.key)}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                      page === item.key
                        ? 'text-white'
                        : 'text-[#55665E] dark:text-[#B4C8BE] hover:text-[#123F30] dark:hover:text-[#6EE7A8] hover:bg-[#F3F7F4] dark:hover:bg-[#142B22]'
                    }`}
                    style={page === item.key ? { backgroundColor: primary } : undefined}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {onBackToPlatform && (
                <button
                  type="button"
                  onClick={onBackToPlatform}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#55665E] dark:text-[#B4C8BE] hover:text-[#123F30] dark:hover:text-[#6EE7A8] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  All Care Centres
                </button>
              )}
            </div>
          </div>
        )}

        <main className="flex-1">
          <AnimatePresence mode="wait">
            {/* ─── CLIENT HOME PAGE ─────────────────────────────────────────── */}
            {page === 'home' && (
              <motion.div
                key="client-home"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                {/* Branded Client Hero */}
                <section
                  className="text-white border-b border-black/10"
                  style={{
                    background: `linear-gradient(135deg, ${primary} 0%, ${accent} 145%)`,
                  }}
                >
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-7 space-y-5">
                      <div className="text-xs font-medium text-white/85">
                        {facility.facilityType} · {website.tagline}
                      </div>
                      <h1
                        className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-white"
                        style={{ textWrap: 'balance' }}
                      >
                        {website.heroTitle}
                      </h1>
                      <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-2xl">
                        {website.heroSubtitle}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => navigateClientPage('contact')}
                          className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold transition-transform hover:-translate-y-0.5 cursor-pointer"
                          style={{ color: primary }}
                        >
                          <CalendarCheck2 className="h-4 w-4" />
                          Book an Appointment
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateClientPage('services')}
                          className="inline-flex items-center gap-2 rounded-lg border border-white/35 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20 transition-colors cursor-pointer"
                        >
                          Explore Services
                        </button>
                        <a
                          href={`tel:${website.emergencyPhone.replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-3.5 py-2.5 text-xs font-medium text-white/95 hover:bg-white/15 transition-colors"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {website.emergencyPhone}
                        </a>
                      </div>
                    </div>

                    <div className="lg:col-span-5 grid grid-cols-1 gap-3">
                      <div className="rounded-xl bg-white/12 border border-white/20 p-5 space-y-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-white">
                          <HeartPulse className="h-4 w-4" />
                          Facility Snapshot & Patient Access
                        </div>
                        <div className="grid grid-cols-1 gap-2.5">
                          {website.highlights.map((h, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg bg-black/20 border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2"
                            >
                              <span className="text-xs text-white/80">{h.label}</span>
                              <span className="text-xs font-semibold text-white">{h.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Home Services Highlights */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-bold" style={{ color: primary }}>
                        Featured Clinical Services
                      </h2>
                      <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1">
                        Core care pathways available today at {facility.name}.
                      </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => navigateClientPage('services')}>
                      View All Services
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
                    {website.services.slice(0, 4).map((srv, idx) => (
                      <div
                        key={`${srv.title}-${idx}`}
                        className="rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] p-5 flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <Stethoscope className="h-4 w-4" style={{ color: accent }} />
                            <span className="font-mono text-[11px] font-semibold" style={{ color: primary }}>
                              {srv.departmentCode || 'CLINIC'}
                            </span>
                          </div>
                          <h3 className="font-display text-sm font-bold text-[#24332C] dark:text-[#F2FBF6] mt-3">{srv.title}</h3>
                          <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-1.5 leading-relaxed">{srv.description}</p>
                        </div>
                        {website.showAppointmentForm && (
                          <button
                            type="button"
                            onClick={() => navigateClientPage('contact', srv.title)}
                            className="inline-flex items-center gap-1 text-xs font-semibold hover:underline self-start cursor-pointer"
                            style={{ color: primary }}
                          >
                            Book Visit <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </section>

                {/* Home Doctors & Patient Guide Quick Access */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Surface className="p-6 flex flex-col justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold" style={{ color: accent }}>
                        Specialists & Clinic Hours
                      </div>
                      <h2 className="font-display text-xl font-bold mt-1" style={{ color: primary }}>
                        Meet Our Clinical Care Team
                      </h2>
                      <p className="text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1.5 leading-relaxed">
                        Browse consulting physicians, specialty schedules, and daily clinic coverage at {facility.name}.
                      </p>
                    </div>
                    <Button variant="outline" size="sm" className="self-start" onClick={() => navigateClientPage('doctors')}>
                      View Doctors & Schedules
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Surface>

                  <Surface className="p-6 flex flex-col justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold" style={{ color: accent }}>
                        Preparing for Your Visit
                      </div>
                      <h2 className="font-display text-xl font-bold mt-1" style={{ color: primary }}>
                        Patient Arrival, Lab & Pharmacy Guide
                      </h2>
                      <p className="text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1.5 leading-relaxed">
                        Helpful preparation tips for consultations, blood test fasting windows, prescription refills, and insurance visits.
                      </p>
                    </div>
                    <Button variant="outline" size="sm" className="self-start" onClick={() => navigateClientPage('guide')}>
                      Read Patient Guide
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Surface>
                </section>

                {/* Home Testimonial & About Preview Strip */}
                <section className="bg-white dark:bg-[#0C1713] border-y border-[#C7D0CC] dark:border-[#26463A] py-12">
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                    <div
                      className="lg:col-span-6 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] p-6 sm:p-8 flex flex-col justify-between"
                      style={{ backgroundColor: softBg }}
                    >
                      <div>
                        <div className="text-xs font-semibold" style={{ color: accent }}>
                          About Our Facility
                        </div>
                        <h2 className="font-display text-xl font-bold mt-1" style={{ color: primary }}>
                          {website.aboutTitle}
                        </h2>
                        <p className="text-sm text-[#24332C] dark:text-[#F2FBF6] mt-3 leading-relaxed">
                          {website.missionStatement}
                        </p>
                      </div>
                      <div className="mt-5">
                        <Button variant="outline" size="sm" onClick={() => navigateClientPage('about')}>
                          Read About {facility.name}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="lg:col-span-6 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#0B1511] p-6 sm:p-8 flex flex-col justify-between">
                      {testimonials[0] ? (
                        <>
                          <div>
                            <div className="flex items-center justify-between">
                              <Quote className="h-5 w-5" style={{ color: accent }} />
                              <div className="flex items-center gap-0.5 text-[#D97706] dark:text-[#FCD34D]">
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <Star key={n} className="h-3.5 w-3.5 fill-current" />
                                ))}
                              </div>
                            </div>
                            <p className="text-sm text-[#24332C] dark:text-[#F2FBF6] mt-3 leading-relaxed">
                              “{testimonials[0].quote}”
                            </p>
                          </div>
                          <div className="mt-5 flex items-center justify-between gap-3 pt-4 border-t border-[#C7D0CC] dark:border-[#26463A]">
                            <div className="text-xs">
                              <span className="font-semibold" style={{ color: primary }}>
                                {testimonials[0].patientName}
                              </span>{' '}
                              · <span className="text-[#55665E] dark:text-[#B4C8BE]">{testimonials[0].serviceVisited}</span>
                            </div>
                            <Button variant="outline" size="sm" onClick={() => navigateClientPage('testimonials')}>
                              All Patient Stories
                            </Button>
                          </div>
                        </>
                      ) : (
                        <div className="text-xs text-[#55665E] dark:text-[#B4C8BE]">
                          Visit our Contact page to book an outpatient or laboratory appointment with our team.
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              </motion.div>
            )}

            {/* ─── CLIENT SERVICES PAGE ─────────────────────────────────────── */}
            {page === 'services' && (
              <motion.div
                key="client-services"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                    <div className="max-w-2xl">
                      <p className="text-xs font-semibold" style={{ color: accent }}>
                        Services & Medical Departments
                      </p>
                      <h1 className="font-display text-3xl font-bold mt-1" style={{ color: primary }}>
                        Clinical Care & Diagnostic Services at {facility.name}
                      </h1>
                      <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1.5">
                        Every consultation, laboratory investigation, and prescription is coordinated seamlessly on one patient care pathway.
                      </p>
                    </div>
                    {website.showAppointmentForm && (
                      <Button
                        size="sm"
                        onClick={() => navigateClientPage('contact')}
                        style={{ backgroundColor: primary, borderColor: primary }}
                      >
                        Request Appointment
                      </Button>
                    )}
                  </div>

                  <SearchFilterBar
                    search={serviceSearch}
                    onSearchChange={setServiceSearch}
                    placeholder="Filter clinical services or department codes (e.g. OPD, LAB, PHM)..."
                    onReset={serviceSearch ? () => setServiceSearch('') : undefined}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredServices.map((srv, idx) => (
                      <div
                        key={`${srv.title}-${idx}`}
                        className="rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] p-6 flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <Stethoscope className="h-5 w-5" style={{ color: accent }} />
                            <span className="font-mono text-xs font-semibold" style={{ color: primary }}>
                              {srv.departmentCode || 'CLINIC'}
                            </span>
                          </div>
                          <h2 className="font-display text-base font-bold text-[#24332C] dark:text-[#F2FBF6] mt-3">{srv.title}</h2>
                          <p className="text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE] mt-2 leading-relaxed">{srv.description}</p>
                        </div>
                        {website.showAppointmentForm && (
                          <button
                            type="button"
                            onClick={() => navigateClientPage('contact', srv.title)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer hover:underline self-start"
                            style={{ color: primary }}
                          >
                            Book Visit for {srv.title}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </motion.div>
            )}

            {/* ─── CLIENT DOCTORS & SCHEDULES PAGE (NEW PATIENT PAGE) ───────── */}
            {page === 'doctors' && (
              <motion.div
                key="client-doctors"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                    <div className="max-w-2xl">
                      <p className="text-xs font-semibold" style={{ color: accent }}>
                        Care Team & Consultation Hours
                      </p>
                      <h1 className="font-display text-3xl font-bold mt-1" style={{ color: primary }}>
                        Doctors & Clinical Specialists
                      </h1>
                      <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1.5">
                        View consultation days and clinical specialties available at {facility.name}.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => navigateClientPage('contact')}
                      style={{ backgroundColor: primary, borderColor: primary }}
                    >
                      Book Consultation
                    </Button>
                  </div>

                  <SearchFilterBar
                    search={doctorSearch}
                    onSearchChange={setDoctorSearch}
                    placeholder="Search clinician name, specialty, or clinic day..."
                    onReset={doctorSearch ? () => setDoctorSearch('') : undefined}
                  />

                  {filteredDoctors.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {filteredDoctors.map((doc, idx) => (
                        <div
                          key={`${doc.name}-${idx}`}
                          className="bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl p-6 flex flex-col justify-between gap-4"
                        >
                          <div className="flex items-start gap-3.5">
                            <div
                              className="h-11 w-11 rounded-lg flex items-center justify-center shrink-0 text-white"
                              style={{ backgroundColor: accent }}
                            >
                              <UserRound className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <h2 className="font-display text-base font-bold text-[#24332C] dark:text-[#F2FBF6]">{doc.name}</h2>
                              <div className="text-xs font-semibold mt-0.5" style={{ color: primary }}>
                                {doc.specialty}
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-[#55665E] dark:text-[#B4C8BE] mt-2">
                                <Clock className="h-3.5 w-3.5 shrink-0" />
                                <span>{doc.schedule}</span>
                              </div>
                            </div>
                          </div>
                          {website.showAppointmentForm && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => navigateClientPage('contact')}
                              className="w-full"
                            >
                              Request Appointment
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Surface className="p-6 text-xs text-[#55665E] dark:text-[#B4C8BE]">
                      No clinicians match your filter. Clear search or call our reception desk on {website.emergencyPhone}.
                    </Surface>
                  )}
                </section>
              </motion.div>
            )}

            {/* ─── CLIENT PATIENT GUIDE PAGE (NEW PATIENT PAGE) ─────────────── */}
            {page === 'guide' && (
              <motion.div
                key="client-guide"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                    <div className="max-w-2xl">
                      <p className="text-xs font-semibold" style={{ color: accent }}>
                        Patient Preparation & Care Guide
                      </p>
                      <h1 className="font-display text-3xl font-bold mt-1" style={{ color: primary }}>
                        What to Expect During Your Visit to {facility.name}
                      </h1>
                      <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1.5">
                        Clear instructions for outpatient check-in, laboratory testing, safe prescription collection, and payment options.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => navigateClientPage('contact')}
                      style={{ backgroundColor: primary, borderColor: primary }}
                    >
                      Schedule Your Visit
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Surface className="overflow-hidden">
                      <img
                        src={NVA_LAB_URL}
                        alt="Laboratory specialist verifying blood samples"
                        referrerPolicy="no-referrer"
                        className="w-full h-52 object-cover border-b border-[#C7D0CC] dark:border-[#26463A]"
                      />
                      <div className="p-6 space-y-3">
                        <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: accent }}>
                          <FlaskConical className="h-4 w-4" />
                          <span>Laboratory & Diagnostic Preparation</span>
                        </div>
                        <h2 className="font-display text-lg font-bold" style={{ color: primary }}>
                          Preparing for Blood Tests & Panels
                        </h2>
                        <ul className="space-y-2 text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE]">
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" style={{ color: accent }} />
                            <span>For fasting blood sugar or lipid profiles, avoid food for 8–10 hours before morning collection (plain water is permitted).</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" style={{ color: accent }} />
                            <span>Every sample tube receives a unique barcode linked to your name so results return accurately to your clinician.</span>
                          </li>
                        </ul>
                      </div>
                    </Surface>

                    <Surface className="overflow-hidden">
                      <img
                        src={NVA_PHARMACY_URL}
                        alt="Pharmacist counseling a patient across the counter"
                        referrerPolicy="no-referrer"
                        className="w-full h-52 object-cover border-b border-[#C7D0CC] dark:border-[#26463A]"
                      />
                      <div className="p-6 space-y-3">
                        <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: accent }}>
                          <Pill className="h-4 w-4" />
                          <span>Pharmacy & Prescription Safety</span>
                        </div>
                        <h2 className="font-display text-lg font-bold" style={{ color: primary }}>
                          Safe Dispensing & Medication Counseling
                        </h2>
                        <ul className="space-y-2 text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE]">
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" style={{ color: accent }} />
                            <span>Inform our triage nurse or pharmacist of any medication allergies or current chronic prescriptions upon arrival.</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" style={{ color: accent }} />
                            <span>All prescriptions are dispensed with clear dosage instructions and verified batch validity before leaving the counter.</span>
                          </li>
                        </ul>
                      </div>
                    </Surface>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {[
                      {
                        icon: Clock,
                        title: '1. Arrival & Registration',
                        text: 'Bring a national ID or patient card if returning. Walk-in triage runs continuously during facility operating hours.',
                      },
                      {
                        icon: BookOpen,
                        title: '2. Insurance & Billing Clarity',
                        text: 'We provide itemized UGX care summaries supporting cash, Mobile Money, card settlement, and partner medical insurers.',
                      },
                      {
                        icon: Phone,
                        title: '3. Urgent Care Line',
                        text: `Need immediate triage advice before travelling? Call ${website.emergencyPhone} to speak with our duty desk.`,
                      },
                    ].map((card) => {
                      const Icon = card.icon;
                      return (
                        <Surface key={card.title} className="p-5 space-y-2">
                          <Icon className="h-4 w-4" style={{ color: accent }} />
                          <h3 className="font-display text-sm font-bold" style={{ color: primary }}>
                            {card.title}
                          </h3>
                          <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">{card.text}</p>
                        </Surface>
                      );
                    })}
                  </div>
                </section>
              </motion.div>
            )}

            {/* ─── CLIENT ABOUT US PAGE ─────────────────────────────────────── */}
            {page === 'about' && (
              <motion.div
                key="client-about"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                    <div className="lg:col-span-7 bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl p-6 sm:p-8 space-y-4">
                      <p className="text-xs font-semibold" style={{ color: accent }}>
                        About {facility.name}
                      </p>
                      <h1 className="font-display text-3xl font-bold" style={{ color: primary }}>
                        {website.aboutTitle}
                      </h1>
                      <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] leading-relaxed whitespace-pre-line">
                        {website.aboutText}
                      </p>
                      <div className="pt-4 border-t border-[#C7D0CC] dark:border-[#26463A] flex items-center gap-2.5 text-xs text-[#55665E] dark:text-[#B4C8BE]">
                        <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: accent }} />
                        <span>Coordinated outpatient care, diagnostic testing, and pharmacy safety built around every patient.</span>
                      </div>
                    </div>

                    <div
                      className="lg:col-span-5 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] p-6 sm:p-8 flex flex-col justify-between space-y-5"
                      style={{ backgroundColor: softBg }}
                    >
                      <div>
                        <h2 className="font-display text-base font-bold" style={{ color: primary }}>
                          Our Patient Care Mission
                        </h2>
                        <p className="text-sm text-[#24332C] dark:text-[#F2FBF6] mt-2 leading-relaxed">
                          {website.missionStatement}
                        </p>
                      </div>

                      <div className="space-y-2.5 pt-4 border-t border-black/10">
                        {website.highlights.map((h, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs">
                            <span className="text-[#55665E] dark:text-[#B4C8BE]">{h.label}</span>
                            <span className="font-semibold" style={{ color: primary }}>{h.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              </motion.div>
            )}

            {/* ─── CLIENT TESTIMONIALS PAGE ─────────────────────────────────── */}
            {page === 'testimonials' && (
              <motion.div
                key="client-testimonials"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                    <div className="max-w-2xl">
                      <p className="text-xs font-semibold" style={{ color: accent }}>
                        Verified Patient Feedback
                      </p>
                      <h1 className="font-display text-3xl font-bold mt-1" style={{ color: primary }}>
                        Patient Stories & Care Experiences
                      </h1>
                      <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1.5">
                        Hear directly from patients and families treated at {facility.name}.
                      </p>
                    </div>
                    {website.showAppointmentForm && (
                      <Button
                        size="sm"
                        onClick={() => navigateClientPage('contact')}
                        style={{ backgroundColor: primary, borderColor: primary }}
                      >
                        Book Your Visit
                      </Button>
                    )}
                  </div>

                  {testimonials.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {testimonials.map((t, idx) => (
                        <div
                          key={`${t.patientName}-${idx}`}
                          className="bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl p-6 flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <Quote className="h-5 w-5" style={{ color: accent }} />
                              <div className="flex items-center gap-0.5 text-[#D97706] dark:text-[#FCD34D]">
                                {Array.from({ length: Math.min(Math.max(t.rating || 5, 1), 5) }).map((_, i) => (
                                  <Star key={i} className="h-3.5 w-3.5 fill-current" />
                                ))}
                              </div>
                            </div>
                            <p className="text-sm text-[#24332C] dark:text-[#F2FBF6] mt-4 leading-relaxed">“{t.quote}”</p>
                          </div>
                          <div className="mt-5 pt-4 border-t border-[#C7D0CC] dark:border-[#26463A]">
                            <div className="font-display text-sm font-bold" style={{ color: primary }}>
                              {t.patientName}
                            </div>
                            <div className="text-xs text-[#55665E] dark:text-[#B4C8BE]">{t.serviceVisited}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl p-8 text-sm text-[#55665E] dark:text-[#B4C8BE]">
                      Patient feedback and testimonials for {facility.name} will be shared here soon.
                    </div>
                  )}
                </section>
              </motion.div>
            )}

            {/* ─── CLIENT CONTACT & APPOINTMENT PAGE ────────────────────────── */}
            {page === 'contact' && (
              <motion.div
                key="client-contact"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    <div className="lg:col-span-5 space-y-5">
                      <div>
                        <p className="text-xs font-semibold" style={{ color: accent }}>
                          Visit & Direct Desk
                        </p>
                        <h1 className="font-display text-3xl font-bold mt-1" style={{ color: primary }}>
                          Contact {facility.name}
                        </h1>
                        <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1.5">
                          Reach our care reception desk, check clinic hours, or submit an online appointment request.
                        </p>
                      </div>

                      <div
                        className="rounded-xl border border-[#C7D0CC] dark:border-[#26463A] p-6 space-y-4"
                        style={{ backgroundColor: softBg }}
                      >
                        <div className="flex items-start gap-2.5 text-xs sm:text-sm">
                          <Clock className="h-4 w-4 mt-0.5 shrink-0" style={{ color: accent }} />
                          <div>
                            <div className="font-semibold" style={{ color: primary }}>Operating Hours</div>
                            <div className="text-[#24332C] dark:text-[#F2FBF6]">{website.openingHours}</div>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5 text-xs sm:text-sm">
                          <Phone className="h-4 w-4 mt-0.5 shrink-0" style={{ color: accent }} />
                          <div>
                            <div className="font-semibold" style={{ color: primary }}>Care & Emergency Line</div>
                            <div className="font-mono text-[#24332C] dark:text-[#F2FBF6]">{website.emergencyPhone}</div>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5 text-xs sm:text-sm">
                          <Mail className="h-4 w-4 mt-0.5 shrink-0" style={{ color: accent }} />
                          <div>
                            <div className="font-semibold" style={{ color: primary }}>Appointments Email</div>
                            <div className="text-[#24332C] dark:text-[#F2FBF6]">{website.contactEmail}</div>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5 text-xs sm:text-sm">
                          <MapPin className="h-4 w-4 mt-0.5 shrink-0" style={{ color: accent }} />
                          <div>
                            <div className="font-semibold" style={{ color: primary }}>Physical Address</div>
                            <div className="text-[#24332C] dark:text-[#F2FBF6]">{website.address}</div>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5 text-xs sm:text-sm pt-3 border-t border-black/10">
                          <Navigation className="h-4 w-4 mt-0.5 shrink-0" style={{ color: accent }} />
                          <div>
                            <div className="font-semibold" style={{ color: primary }}>Directions & Arrival</div>
                            <div className="text-[#24332C] dark:text-[#F2FBF6] leading-relaxed">{website.directionsNote}</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-7">
                      {website.showAppointmentForm ? (
                        <div className="rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] p-6 sm:p-8">
                          <h2 className="font-display text-2xl font-bold" style={{ color: primary }}>
                            Request an Appointment or Consultation
                          </h2>
                          <p className="text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1">
                            Submit your visit request directly to the {facility.name} reception desk.
                          </p>

                          {bookingSuccess && (
                            <div className="mt-4">
                              <Banner type="success" message={bookingSuccess} onDismiss={() => setBookingSuccess(null)} />
                            </div>
                          )}
                          {bookingError && (
                            <div className="mt-4">
                              <Banner type="error" message={bookingError} onDismiss={() => setBookingError(null)} />
                            </div>
                          )}

                          <form onSubmit={handleBookVisit} className="mt-5 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <Field label="Patient Full Name" required>
                                <input
                                  required
                                  className={inputClass}
                                  value={bookingForm.fullName}
                                  onChange={(e) => setBookingForm({ ...bookingForm, fullName: e.target.value })}
                                  placeholder="e.g. Sarah Namazzi"
                                />
                              </Field>
                              <Field label="Phone Number" required>
                                <input
                                  required
                                  className={inputClass}
                                  value={bookingForm.phone}
                                  onChange={(e) => setBookingForm({ ...bookingForm, phone: e.target.value })}
                                  placeholder="+256 7..."
                                />
                              </Field>
                              <Field label="Department / Service" required>
                                <select
                                  required
                                  className={inputClass}
                                  value={bookingForm.departmentName}
                                  onChange={(e) => setBookingForm({ ...bookingForm, departmentName: e.target.value })}
                                >
                                  {departmentOptions.map((dept) => (
                                    <option key={dept} value={dept}>
                                      {dept}
                                    </option>
                                  ))}
                                </select>
                              </Field>
                              <Field label="Preferred Visit Date" required>
                                <input
                                  type="date"
                                  required
                                  className={inputClass}
                                  value={bookingForm.preferredDate}
                                  onChange={(e) => setBookingForm({ ...bookingForm, preferredDate: e.target.value })}
                                />
                              </Field>
                            </div>
                            <Field label="Email Address (Optional)">
                              <input
                                type="email"
                                className={inputClass}
                                value={bookingForm.email}
                                onChange={(e) => setBookingForm({ ...bookingForm, email: e.target.value })}
                                placeholder="patient@example.ug"
                              />
                            </Field>
                            <Field label="Symptoms / Reason for Visit (Optional)">
                              <textarea
                                rows={3}
                                className={inputClass}
                                value={bookingForm.notes}
                                onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                                placeholder="Share brief notes for our triage team..."
                              />
                            </Field>
                            <div className="flex justify-end">
                              <Button
                                type="submit"
                                disabled={submitting}
                                style={{ backgroundColor: primary, borderColor: primary }}
                              >
                                {submitting ? 'Submitting Request...' : 'Submit Appointment Request'}
                              </Button>
                            </div>
                          </form>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] p-8 space-y-3">
                          <h2 className="font-display text-lg font-bold" style={{ color: primary }}>
                            Direct Telephone & Walk-In Triage
                          </h2>
                          <p className="text-sm text-[#55665E] dark:text-[#B4C8BE]">
                            To schedule an appointment at {facility.name}, please call our reception desk on{' '}
                            <span className="font-mono font-semibold text-[#24332C] dark:text-[#F2FBF6]">{website.emergencyPhone}</span> or visit us during operating hours.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="bg-white dark:bg-[#0C1713] border-t border-[#C7D0CC] dark:border-[#26463A] py-7">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-[#55665E] dark:text-[#B4C8BE]">
            <div>
              <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{facility.name}</div>
              <div>{website.address} · {website.openingHours}</div>
            </div>
            <div className="flex flex-wrap items-center gap-4 font-medium text-[#24332C] dark:text-[#F2FBF6]">
              {allPages.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigateClientPage(item.key)}
                  className="hover:underline cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <img src={NVA_LOGO_URL} alt="NVA Digital Health Solutions" className="h-4 w-auto object-contain" />
              <span>Powered by NVA Digital Health Solutions</span>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
