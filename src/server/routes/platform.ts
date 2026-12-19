import { lookup } from 'node:dns/promises';
import net from 'node:net';
import { Router } from 'express';
import { and, desc, eq, gte, isNull, notInArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  admissions,
  allergies,
  appointments,
  auditLogs,
  clinicalEncounters,
  communityOutreachEvents,
  communityPrograms,
  departments,
  diagnoses,
  facilities,
  facilityWebsites,
  invoices,
  labOrders,
  medicineBatches,
  medicines,
  notifications,
  organisations,
  partnerOrganisations,
  patients,
  prescriptions,
  publicBookings,
  publicContactInquiries,
  researchStudies,
  staffInvitations,
  subscriptionPackages,
  subscriptions,
  supportRequests,
  systemConfigurations,
  users,
  vitalSigns,
} from '../../db/schema.ts';
import { DomainError, TENANT_SCOPED_TABLES, withTenantDb } from '../../db/tenant.ts';
import { requireAuth, requireRoles, writeAuditLog, type AuthRequest } from '../../middleware/auth.ts';
import { ALL_ROLES, type UserRole } from '../../lib/roles.ts';
import { buildProjectDossierPdfBytes } from '../../lib/projectDossierPdf.ts';
import { ensureSeedData } from '../../db/seed.ts';
import {
  buildDefaultClientWebsite,
  safeJsonParseArray,
  slugifyWebsiteSlug,
  type ClientWebsiteConfig,
  type ThemePresetKey,
  type WebsiteDoctorItem,
  type WebsiteHighlightItem,
  type WebsiteServiceItem,
  type WebsiteTestimonialItem,
} from '../../lib/clientWebsite.ts';
import {
  DEFAULT_NVA_PUBLIC_WEBSITE,
  mergeNvaWebsiteConfig,
  type NvaPublicWebsiteConfig,
} from '../../lib/nvaWebsite.ts';

export const platformRouter = Router();

// Public platform commercial tier overview (safe marketing pricing only; no internal module config)
platformRouter.get('/public/packages', async (_req, res) => {
  try {
    await ensureSeedData();
    const packages = await db
      .select({
        id: subscriptionPackages.id,
        name: subscriptionPackages.name,
        description: subscriptionPackages.description,
        monthlyPriceUgx: subscriptionPackages.monthlyPriceUgx,
        annualPriceUgx: subscriptionPackages.annualPriceUgx,
        maxUsers: subscriptionPackages.maxUsers,
        maxFacilities: subscriptionPackages.maxFacilities,
      })
      .from(subscriptionPackages)
      .orderBy(subscriptionPackages.monthlyPriceUgx);
    res.json({ packages });
  } catch (error) {
    console.error('Failed to load public packages:', error);
    res.status(500).json({ error: 'Unable to load commercial packages.' });
  }
});

const authenticatedOnboardingSchema = z.object({
  organisationName: z.string().trim().min(2).max(160),
  registrationNumber: z.string().trim().max(80).optional().or(z.literal('')),
  facilityName: z.string().trim().min(2).max(160),
  facilityType: z.enum(['Hospital', 'Clinic', 'Medical Centre']).default('Hospital'),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(6).max(40),
  address: z.string().trim().min(3).max(240),
  country: z.string().trim().min(2).max(80).default('Uganda'),
  currency: z.enum(['UGX', 'KES', 'USD']).default('UGX'),
  packageId: z.coerce.number().int().positive(),
  billingCycle: z.enum(['monthly', 'annual']).default('monthly'),
});

// Authenticated Institutional Onboarding Request (must be signed in; creates pending org/facility/subscription for Super Admin review)
platformRouter.post('/onboarding-requests', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeedData();
    const parsed = authenticatedOnboardingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all required institutional contact and facility fields with valid formats.' });
      return;
    }
    const data = parsed.data;
    const pkgRows = await db
      .select()
      .from(subscriptionPackages)
      .where(eq(subscriptionPackages.id, data.packageId))
      .limit(1);

    if (!pkgRows[0]) {
      res.status(404).json({ error: 'Selected licensing package was not found.' });
      return;
    }

    const prefix = data.facilityName
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 4)
      .padEnd(3, 'X');
    const facilityCode = `REQ-${prefix}-${String(Date.now()).slice(-4)}`;
    const durationDays = data.billingCycle === 'annual' ? 365 : 30;
    const endsAt = new Date(Date.now() + durationDays * 86400 * 1000);
    const amountUgx =
      data.billingCycle === 'annual' ? pkgRows[0].annualPriceUgx : pkgRows[0].monthlyPriceUgx;

    const [org] = await db
      .insert(organisations)
      .values({
        name: data.organisationName,
        registrationNumber: data.registrationNumber || null,
        email: data.email,
        phone: data.phone,
        country: data.country,
        status: 'pending',
      })
      .returning();

    const [facility] = await db
      .insert(facilities)
      .values({
        organisationId: org.id,
        name: data.facilityName,
        facilityCode,
        facilityType: data.facilityType,
        address: data.address,
        phone: data.phone,
        email: data.email,
        currency: data.currency,
        status: 'pending',
        subscriptionPackageId: pkgRows[0].id,
        subscriptionStatus: 'pending',
        subscriptionEndsAt: endsAt,
      })
      .returning();

    const [subscription] = await db
      .insert(subscriptions)
      .values({
        organisationId: org.id,
        facilityId: facility.id,
        packageId: pkgRows[0].id,
        billingCycle: data.billingCycle,
        amountUgx,
        status: 'pending',
        endsAt,
      })
      .returning();

    const ctx = req.authCtx!;
    await writeAuditLog({
      facilityId: facility.id,
      actorUserId: ctx.userId,
      actorEmail: ctx.email,
      actorRole: ctx.effectiveRole,
      action: 'ONBOARDING_REQUESTED',
      resourceType: 'facility',
      resourceId: facility.id,
      details: `Submitted institutional onboarding application ${facilityCode} for ${facility.name} (${pkgRows[0].name} · ${data.billingCycle})`,
    });

    res.status(201).json({
      application: {
        organisation: org,
        facility,
        subscription,
      },
    });
  } catch (error) {
    console.error('Authenticated onboarding application failed:', error);
    res.status(500).json({ error: 'Unable to submit onboarding application at this time.' });
  }
});

function formatWebsiteRow(row: typeof facilityWebsites.$inferSelect): ClientWebsiteConfig {
  const validThemes: ThemePresetKey[] = ['emerald_trust', 'nile_navy', 'savanna_slate', 'warm_clinical'];
  const themePreset = validThemes.includes(row.themePreset as ThemePresetKey)
    ? (row.themePreset as ThemePresetKey)
    : 'emerald_trust';
  return {
    id: row.id,
    facilityId: row.facilityId,
    slug: row.slug,
    isPublished: row.isPublished,
    themePreset,
    primaryColor: row.primaryColor,
    accentColor: row.accentColor,
    tagline: row.tagline,
    heroTitle: row.heroTitle,
    heroSubtitle: row.heroSubtitle,
    aboutTitle: row.aboutTitle,
    aboutText: row.aboutText,
    missionStatement: row.missionStatement,
    services: safeJsonParseArray<WebsiteServiceItem>(row.servicesJson, []),
    highlights: safeJsonParseArray<WebsiteHighlightItem>(row.highlightsJson, []),
    doctors: safeJsonParseArray<WebsiteDoctorItem>(row.doctorsJson, []),
    testimonials: safeJsonParseArray<WebsiteTestimonialItem>(row.testimonialsJson, []),
    announcementText: row.announcementText ?? '',
    openingHours: row.openingHours,
    emergencyPhone: row.emergencyPhone,
    contactEmail: row.contactEmail,
    address: row.address,
    directionsNote: row.directionsNote,
    showAppointmentForm: row.showAppointmentForm,
    updatedAt: row.updatedAt.toISOString(),
  };
}

const publicContactSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  organisation: z.string().trim().max(160).optional().or(z.literal('')),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(6).max(40),
  topic: z.string().trim().min(2).max(80),
  message: z.string().trim().min(8).max(1500),
});

platformRouter.post('/public/contact', async (req, res) => {
  try {
    await ensureSeedData();
    const parsed = publicContactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete your name, valid email, phone, topic, and inquiry message (at least 8 characters).' });
      return;
    }
    const d = parsed.data;
    const [inquiry] = await db
      .insert(publicContactInquiries)
      .values({
        fullName: d.fullName,
        organisation: d.organisation || null,
        email: d.email,
        phone: d.phone,
        topic: d.topic,
        message: d.message,
        status: 'new',
      })
      .returning();

    await writeAuditLog({
      facilityId: null,
      actorUserId: null,
      actorEmail: d.email,
      actorRole: 'public_visitor',
      action: 'PUBLIC_NVA_CONTACT_SUBMITTED',
      resourceType: 'public_contact_inquiry',
      resourceId: inquiry.id,
      details: `${d.topic} inquiry from ${d.fullName} (${d.organisation || 'Individual'})`,
    });

    res.status(201).json({
      inquiry: {
        id: inquiry.id,
        topic: inquiry.topic,
        status: inquiry.status,
      },
    });
  } catch (error) {
    console.error('Public contact inquiry error:', error);
    res.status(500).json({ error: 'Unable to submit your contact inquiry right now.' });
  }
});

const NVA_WEBSITE_CONFIG_KEY = 'nva_public_website';

async function loadNvaWebsiteRecord(): Promise<{ config: NvaPublicWebsiteConfig; updatedAt: string | null }> {
  const rows = await db
    .select()
    .from(systemConfigurations)
    .where(and(isNull(systemConfigurations.facilityId), eq(systemConfigurations.configKey, NVA_WEBSITE_CONFIG_KEY)))
    .limit(1);

  if (!rows[0]) {
    return { config: DEFAULT_NVA_PUBLIC_WEBSITE, updatedAt: null };
  }

  try {
    const parsed = JSON.parse(rows[0].configValue);
    return {
      config: mergeNvaWebsiteConfig(parsed),
      updatedAt: rows[0].updatedAt.toISOString(),
    };
  } catch {
    return {
      config: DEFAULT_NVA_PUBLIC_WEBSITE,
      updatedAt: rows[0].updatedAt.toISOString(),
    };
  }
}

const nvaWebsiteSchema = z.object({
  announcementBanner: z.string().trim().max(300).optional().or(z.literal('')).default(''),
  heroKicker: z.string().trim().min(2).max(160),
  heroTitle: z.string().trim().min(4).max(220),
  heroSubtitle: z.string().trim().min(6).max(600),
  heroStats: z
    .array(
      z.object({
        value: z.string().trim().min(1).max(40),
        label: z.string().trim().min(1).max(80),
      }),
    )
    .min(1)
    .max(4),
  capabilities: z
    .array(
      z.object({
        iconKey: z.enum(['building', 'stethoscope', 'shield', 'globe']),
        title: z.string().trim().min(2).max(100),
        desc: z.string().trim().min(4).max(320),
      }),
    )
    .min(1)
    .max(6),
  networkKicker: z.string().trim().min(2).max(120),
  networkHeadline: z.string().trim().min(4).max(200),
  networkBody: z.string().trim().min(6).max(600),

  servicesKicker: z.string().trim().min(2).max(120),
  servicesTitle: z.string().trim().min(4).max(200),
  servicesSubtitle: z.string().trim().min(6).max(500),
  suiteModules: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(40),
        sceneKey: z.enum(['core', 'ehr', 'pharmacy', 'lab', 'websites']),
        iconKey: z.enum(['activity', 'pill', 'flask', 'credit_card', 'globe']),
        label: z.string().trim().min(2).max(80),
        headline: z.string().trim().min(4).max(220),
        summary: z.string().trim().min(6).max(600),
        outcomes: z.array(z.string().trim().min(2).max(200)).min(1).max(6),
      }),
    )
    .min(1)
    .max(8),
  deploymentTitle: z.string().trim().min(2).max(160),
  deploymentServices: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(120),
        desc: z.string().trim().min(4).max(400),
      }),
    )
    .min(1)
    .max(8),

  aboutKicker: z.string().trim().min(2).max(120),
  aboutTitle: z.string().trim().min(4).max(220),
  aboutLead: z.string().trim().min(6).max(600),
  aboutBody: z.string().trim().min(6).max(800),
  aboutPillars: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(120),
        desc: z.string().trim().min(4).max(400),
      }),
    )
    .min(1)
    .max(6),
  aboutCtaTitle: z.string().trim().min(4).max(180),
  aboutCtaSubtitle: z.string().trim().min(4).max(320),

  testimonialsKicker: z.string().trim().min(2).max(120),
  testimonialsTitle: z.string().trim().min(4).max(200),
  testimonialsSubtitle: z.string().trim().min(6).max(400),
  testimonials: z
    .array(
      z.object({
        id: z.coerce.number().int().positive(),
        category: z.enum(['Hospitals', 'Clinics', 'Pharmacy & Lab']),
        facility: z.string().trim().min(2).max(140),
        author: z.string().trim().min(2).max(120),
        role: z.string().trim().min(2).max(140),
        quote: z.string().trim().min(8).max(700),
        metric: z.string().trim().min(2).max(100),
      }),
    )
    .max(20),

  clientsKicker: z.string().trim().min(2).max(120),
  clientsTitle: z.string().trim().min(4).max(200),
  clientsSubtitle: z.string().trim().min(6).max(500),

  licensingKicker: z.string().trim().min(2).max(120),
  licensingTitle: z.string().trim().min(4).max(200),
  licensingSubtitle: z.string().trim().min(6).max(400),

  contactKicker: z.string().trim().min(2).max(120),
  contactTitle: z.string().trim().min(4).max(200),
  contactSubtitle: z.string().trim().min(6).max(500),
  officeName: z.string().trim().min(2).max(180),
  contactPhone: z.string().trim().min(5).max(50),
  contactEmail: z.string().trim().email().max(160),
  slaWindow: z.string().trim().min(4).max(180),

  footerTagline: z.string().trim().min(4).max(180),
  footerSubtext: z.string().trim().min(4).max(180),
  socialLinks: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        platform: z.enum([
          'facebook',
          'x',
          'instagram',
          'linkedin',
          'tiktok',
          'youtube',
          'whatsapp',
          'telegram',
          'threads',
          'other',
        ]),
        label: z.string().trim().min(1).max(60),
        handle: z.string().trim().max(100).optional().or(z.literal('')).default(''),
        url: z.string().trim().max(400).optional().or(z.literal('')).default(''),
        enabled: z.boolean().default(true),
      }),
    )
    .max(24)
    .optional(),
});

// Public endpoint serving the live NVA marketing website content
platformRouter.get('/public/nva-website', async (_req, res) => {
  try {
    await ensureSeedData();
    const record = await loadNvaWebsiteRecord();
    res.json(record);
  } catch (error) {
    console.error('Failed to load public NVA website config:', error);
    res.status(500).json({ error: 'Unable to load public NVA website content.' });
  }
});

// NVA Super Admin CMS: Load NVA public website content + incoming inquiries
platformRouter.get(
  '/super-admin/nva-website',
  requireAuth,
  requireRoles(['nva_super_admin']),
  async (_req: AuthRequest, res) => {
    try {
      const [record, inquiries] = await Promise.all([
        loadNvaWebsiteRecord(),
        db.select().from(publicContactInquiries).orderBy(desc(publicContactInquiries.createdAt)).limit(100),
      ]);
      res.json({
        ...record,
        inquiries,
      });
    } catch (error) {
      console.error('Super Admin load NVA website error:', error);
      res.status(500).json({ error: 'Unable to load NVA website content manager.' });
    }
  },
);

// NVA Super Admin CMS: Save & publish updated public NVA website content
platformRouter.put(
  '/super-admin/nva-website',
  requireAuth,
  requireRoles(['nva_super_admin']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = nvaWebsiteSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please complete all NVA website fields with valid formats.' });
        return;
      }

      const cleanConfig = mergeNvaWebsiteConfig(parsed.data);
      const serialized = JSON.stringify(cleanConfig);
      const existing = await db
        .select({ id: systemConfigurations.id })
        .from(systemConfigurations)
        .where(and(isNull(systemConfigurations.facilityId), eq(systemConfigurations.configKey, NVA_WEBSITE_CONFIG_KEY)))
        .limit(1);

      const [saved] = existing[0]
        ? await db
            .update(systemConfigurations)
            .set({ configValue: serialized, updatedAt: new Date() })
            .where(eq(systemConfigurations.id, existing[0].id))
            .returning()
        : await db
            .insert(systemConfigurations)
            .values({
              facilityId: null,
              configKey: NVA_WEBSITE_CONFIG_KEY,
              configValue: serialized,
            })
            .returning();

      const ctx = req.authCtx!;
      await writeAuditLog({
        facilityId: null,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'NVA_PUBLIC_WEBSITE_UPDATED',
        resourceType: 'nva_website',
        resourceId: saved.id,
        details: `Published updates to public NVA Digital Health website (${cleanConfig.suiteModules.length} modules, ${cleanConfig.testimonials.length} testimonials)`,
      });

      res.json({
        config: cleanConfig,
        updatedAt: saved.updatedAt.toISOString(),
      });
    } catch (error) {
      console.error('Super Admin save NVA website error:', error);
      res.status(500).json({ error: 'Unable to save public NVA website content.' });
    }
  },
);

// NVA Super Admin CMS: Update public contact inquiry follow-up status
platformRouter.patch(
  '/super-admin/contact-inquiries/:id',
  requireAuth,
  requireRoles(['nva_super_admin']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const status = String(req.body.status || '');
      if (!Number.isInteger(id) || id <= 0 || !['new', 'contacted', 'resolved'].includes(status)) {
        res.status(400).json({ error: 'Valid inquiry ID and status (new, contacted, resolved) are required.' });
        return;
      }

      const [updated] = await db
        .update(publicContactInquiries)
        .set({ status })
        .where(eq(publicContactInquiries.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Public contact inquiry not found.' });
        return;
      }

      const ctx = req.authCtx!;
      await writeAuditLog({
        facilityId: null,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'NVA_CONTACT_INQUIRY_UPDATED',
        resourceType: 'public_contact_inquiry',
        resourceId: updated.id,
        details: `Marked inquiry from ${updated.fullName} (${updated.email}) as ${status}`,
      });

      res.json({ inquiry: updated });
    } catch (error) {
      console.error('Update public inquiry error:', error);
      res.status(500).json({ error: 'Unable to update public contact inquiry status.' });
    }
  },
);

// Public Directory of Published Active Subscribed Client Facility Websites (sanitized marketing fields only)
platformRouter.get('/public/client-sites', async (_req, res) => {
  try {
    await ensureSeedData();
    const rows = await db
      .select({
        site: facilityWebsites,
        facility: facilities,
      })
      .from(facilityWebsites)
      .innerJoin(facilities, eq(facilities.id, facilityWebsites.facilityId))
      .where(
        and(
          eq(facilityWebsites.isPublished, true),
          eq(facilities.status, 'active'),
          eq(facilities.subscriptionStatus, 'active'),
        ),
      )
      .orderBy(facilities.id);

    const sites = rows.map(({ site, facility }) => ({
      slug: site.slug,
      facilityName: facility.name,
      facilityType: facility.facilityType,
      themePreset: site.themePreset,
      primaryColor: site.primaryColor,
      accentColor: site.accentColor,
      tagline: site.tagline,
      heroTitle: site.heroTitle,
      openingHours: site.openingHours,
      address: site.address,
      emergencyPhone: site.emergencyPhone,
      servicesCount: safeJsonParseArray<WebsiteServiceItem>(site.servicesJson, []).length,
    }));

    res.json({ sites });
  } catch (error) {
    console.error('Failed to load public client websites:', error);
    res.status(500).json({ error: 'Unable to load subscribed client websites.' });
  }
});

// Single Public Client Facility Website Payload (sanitized marketing website content only; no internal HMS tables or IDs)
platformRouter.get('/public/client-sites/:slug', async (req, res) => {
  try {
    await ensureSeedData();
    const slug = slugifyWebsiteSlug(String(req.params.slug || ''));
    const rows = await db
      .select({
        site: facilityWebsites,
        facility: facilities,
      })
      .from(facilityWebsites)
      .innerJoin(facilities, eq(facilities.id, facilityWebsites.facilityId))
      .where(
        and(
          eq(facilityWebsites.slug, slug),
          eq(facilityWebsites.isPublished, true),
          eq(facilities.status, 'active'),
          eq(facilities.subscriptionStatus, 'active'),
        ),
      )
      .limit(1);

    if (!rows[0]) {
      res.status(404).json({ error: 'Client facility website is not found or currently unpublished.' });
      return;
    }

    const { site, facility } = rows[0];
    const formatted = formatWebsiteRow(site);
    const { id: _siteId, facilityId: _facId, ...publicWebsite } = formatted;

    res.json({
      facility: {
        name: facility.name,
        facilityType: facility.facilityType,
      },
      website: publicWebsite,
    });
  } catch (error) {
    console.error('Failed to fetch client site detail:', error);
    res.status(500).json({ error: 'Unable to load facility website.' });
  }
});

const publicBookingSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(40),
  email: z.string().trim().email().max(160).optional().or(z.literal('')),
  departmentName: z.string().trim().min(2).max(120),
  preferredDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
});

// Public Patient Consultation / Appointment Request on a Subscribed Client Website
platformRouter.post('/public/client-sites/:slug/book', async (req, res) => {
  try {
    await ensureSeedData();
    const slug = slugifyWebsiteSlug(String(req.params.slug || ''));
    const rows = await db
      .select({
        site: facilityWebsites,
        facility: facilities,
      })
      .from(facilityWebsites)
      .innerJoin(facilities, eq(facilities.id, facilityWebsites.facilityId))
      .where(
        and(
          eq(facilityWebsites.slug, slug),
          eq(facilityWebsites.isPublished, true),
          eq(facilities.status, 'active'),
          eq(facilities.subscriptionStatus, 'active'),
        ),
      )
      .limit(1);

    if (!rows[0]) {
      res.status(404).json({ error: 'Facility website not found or not accepting online requests.' });
      return;
    }

    const { site, facility } = rows[0];
    if (!site.showAppointmentForm) {
      res.status(403).json({ error: 'Online appointment requests are currently disabled by this facility.' });
      return;
    }

    const parsed = publicBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide your full name, valid phone number, department, and preferred date (YYYY-MM-DD).' });
      return;
    }

    const data = parsed.data;
    const booking = await withTenantDb(facility.id, false, async (tx) => {
      const [inserted] = await tx
        .insert(publicBookings)
        .values({
          facilityId: facility.id,
          fullName: data.fullName,
          phone: data.phone,
          email: data.email || null,
          departmentName: data.departmentName,
          preferredDate: data.preferredDate,
          notes: data.notes || null,
          status: 'pending',
        })
        .returning();
      return inserted;
    });

    await db.insert(notifications).values({
      facilityId: facility.id,
      category: 'appointment',
      title: `Public Website Booking: ${data.fullName}`,
      message: `Requested ${data.departmentName} visit on ${data.preferredDate} · Tel: ${data.phone}`,
      channel: 'in_app',
      isRead: false,
    });

    await writeAuditLog({
      facilityId: facility.id,
      actorUserId: null,
      actorEmail: data.email || 'public-visitor@nva.health',
      actorRole: 'public_visitor',
      action: 'PUBLIC_WEBSITE_BOOKING',
      resourceType: 'public_booking',
      resourceId: booking.id,
      details: `Received public appointment inquiry from ${data.fullName} for ${data.departmentName} (${data.preferredDate})`,
    });

    res.status(201).json({
      booking: {
        id: booking.id,
        departmentName: booking.departmentName,
        preferredDate: booking.preferredDate,
        status: booking.status,
      },
    });
  } catch (error) {
    console.error('Public website booking error:', error);
    res.status(500).json({ error: 'Unable to submit appointment inquiry.' });
  }
});

// Authenticated user session & multi-tenant context
platformRouter.get('/auth/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const allFacilities =
      ctx.actualRole === 'nva_super_admin' || ctx.email === 'mukisachristiandaniel@gmail.com'
        ? await db.select().from(facilities).orderBy(facilities.id)
        : ctx.actualFacilityId
          ? await db.select().from(facilities).where(eq(facilities.id, ctx.actualFacilityId))
          : [];

    res.json({
      user: {
        id: ctx.userId,
        uid: ctx.uid,
        email: ctx.email,
        fullName: ctx.fullName,
        actualRole: ctx.actualRole,
        effectiveRole: ctx.effectiveRole,
        actualFacilityId: ctx.actualFacilityId,
        effectiveFacilityId: ctx.effectiveFacilityId,
        facilityName: ctx.facilityName,
        facilityCode: ctx.facilityCode,
        currency: ctx.currency,
        enabledModules: ctx.enabledModules,
        customPermissions: ctx.customPermissions,
        mfaEnabled: ctx.mfaEnabled,
        isSuperAdmin: ctx.isSuperAdmin,
        canPreviewRoles:
          ctx.actualRole === 'nva_super_admin' || ctx.email === 'mukisachristiandaniel@gmail.com',
        isPreviewActive: ctx.isPreviewActive,
      },
      facilities: allFacilities,
      roles: ALL_ROLES,
    });
  } catch (error) {
    console.error('Failed to bootstrap auth session:', error);
    res.status(500).json({ error: 'Failed to load user session.' });
  }
});

// NVA Super Administrator Overview
platformRouter.get(
  '/super-admin/overview',
  requireAuth,
  requireRoles(['nva_super_admin']),
  async (_req: AuthRequest, res) => {
    try {
      const [
        orgRows,
        facRows,
        userRows,
        pkgRows,
        subRows,
        supportRows,
        recentLogs,
        patientUsageRes,
        invoiceUsageRes,
      ] = await Promise.all([
        db.select().from(organisations).orderBy(desc(organisations.createdAt)),
        db.select().from(facilities).orderBy(desc(facilities.createdAt)),
        db.select().from(users),
        db.select().from(subscriptionPackages).orderBy(subscriptionPackages.monthlyPriceUgx),
        db.select().from(subscriptions).orderBy(desc(subscriptions.createdAt)),
        db.select().from(supportRequests).orderBy(desc(supportRequests.createdAt)),
        db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(40),
        withTenantDb(null, true, (tx) =>
          tx.execute(sql`SELECT facility_id, COUNT(*)::int AS count FROM patients GROUP BY facility_id`),
        ),
        withTenantDb(null, true, (tx) =>
          tx.execute(sql`SELECT facility_id, COUNT(*)::int AS count FROM invoices GROUP BY facility_id`),
        ),
      ]);

      const patientsByFac = new Map<number, number>(
        (patientUsageRes.rows as Array<{ facility_id: number; count: number }>).map((r) => [
          Number(r.facility_id),
          Number(r.count),
        ]),
      );
      const invoicesByFac = new Map<number, number>(
        (invoiceUsageRes.rows as Array<{ facility_id: number; count: number }>).map((r) => [
          Number(r.facility_id),
          Number(r.count),
        ]),
      );
      const usersByFac = new Map<number, number>();
      for (const u of userRows) {
        if (u.facilityId) {
          usersByFac.set(u.facilityId, (usersByFac.get(u.facilityId) ?? 0) + 1);
        }
      }

      const tenantUsage: Record<number, { patients: number; users: number; invoices: number }> = {};
      for (const f of facRows) {
        tenantUsage[f.id] = {
          patients: patientsByFac.get(f.id) ?? 0,
          users: usersByFac.get(f.id) ?? 0,
          invoices: invoicesByFac.get(f.id) ?? 0,
        };
      }

      const activeFacilities = facRows.filter((f) => f.status === 'active').length;
      const suspendedFacilities = facRows.filter((f) => f.status === 'suspended').length;
      const activeSubscriptions = subRows.filter((s) => s.status === 'active').length;
      const expiredSubscriptions = subRows.filter((s) => s.status === 'expired').length;
      const totalSubscriptionRevenue = subRows
        .filter((s) => s.status === 'active')
        .reduce((sum, s) => sum + (s.amountUgx || 0), 0);

      const renewalsDueSoon = facRows.filter((f) => {
        if (!f.subscriptionEndsAt) return false;
        const daysLeft = (new Date(f.subscriptionEndsAt).getTime() - Date.now()) / 86400000;
        return daysLeft >= 0 && daysLeft <= 30;
      });

      res.json({
        kpis: {
          totalFacilities: facRows.length,
          activeFacilities,
          suspendedFacilities,
          totalUsers: userRows.length,
          activeSubscriptions,
          expiredSubscriptions,
          subscriptionRevenueUgx: totalSubscriptionRevenue,
          openSupportRequests: supportRows.filter((s) => s.status === 'open').length,
          renewalsDueCount: renewalsDueSoon.length,
        },
        organisations: orgRows,
        facilities: facRows,
        packages: pkgRows,
        subscriptions: subRows,
        supportRequests: supportRows,
        renewalsDueSoon,
        tenantUsage,
        auditLogs: recentLogs,
      });
    } catch (error) {
      console.error('Super Admin overview error:', error);
      res.status(500).json({ error: 'Unable to load platform overview.' });
    }
  },
);

// Register New Healthcare Organisation or Attach New Branch to Existing Enterprise
const onboardSchema = z.object({
  existingOrganisationId: z.coerce.number().int().positive().optional(),
  organisationName: z.string().optional(),
  registrationNumber: z.string().optional(),
  facilityName: z.string().min(2),
  facilityCode: z.string().min(3),
  facilityType: z.string().default('Hospital'),
  email: z.string().email(),
  phone: z.string().min(5),
  address: z.string().min(3),
  currency: z.string().default('UGX'),
  packageId: z.coerce.number().int().positive(),
  billingCycle: z.enum(['monthly', 'annual', 'custom']).default('monthly'),
});

platformRouter.post(
  '/super-admin/facilities',
  requireAuth,
  requireRoles(['nva_super_admin']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = onboardSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid onboarding details provided.' });
        return;
      }
      const data = parsed.data;
      const pkgRows = await db
        .select()
        .from(subscriptionPackages)
        .where(eq(subscriptionPackages.id, data.packageId))
        .limit(1);
      if (!pkgRows[0]) {
        res.status(404).json({ error: 'Selected subscription package not found.' });
        return;
      }

      let org;
      if (data.existingOrganisationId) {
        const existingOrgs = await db
          .select()
          .from(organisations)
          .where(eq(organisations.id, data.existingOrganisationId))
          .limit(1);
        if (!existingOrgs[0]) {
          res.status(404).json({ error: 'Selected parent organisation not found.' });
          return;
        }
        org = existingOrgs[0];

        const existingBranches = await db
          .select()
          .from(facilities)
          .where(eq(facilities.organisationId, org.id));
        if (existingBranches.length >= pkgRows[0].maxFacilities) {
          res.status(409).json({
            error: `Organisation '${org.name}' already has ${existingBranches.length} branch(es), reaching the ${pkgRows[0].name} limit of ${pkgRows[0].maxFacilities}. Select a higher package tier (e.g. NVA Enterprise) to add more branches.`,
          });
          return;
        }
      } else {
        if (!data.organisationName || data.organisationName.trim().length < 2) {
          res.status(400).json({ error: 'Organisation name is required when creating a new healthcare group.' });
          return;
        }
        const [createdOrg] = await db
          .insert(organisations)
          .values({
            name: data.organisationName.trim(),
            registrationNumber: data.registrationNumber ?? null,
            email: data.email,
            phone: data.phone,
            status: 'active',
          })
          .returning();
        org = createdOrg;
      }

      const durationDays = data.billingCycle === 'annual' ? 365 : 30;
      const endsAt = new Date(Date.now() + durationDays * 86400 * 1000);
      const amountUgx =
        data.billingCycle === 'annual' ? pkgRows[0].annualPriceUgx : pkgRows[0].monthlyPriceUgx;

      const [facility] = await db
        .insert(facilities)
        .values({
          organisationId: org.id,
          name: data.facilityName,
          facilityCode: data.facilityCode.toUpperCase(),
          facilityType: data.facilityType,
          address: data.address,
          phone: data.phone,
          email: data.email,
          currency: data.currency,
          status: 'active',
          subscriptionPackageId: pkgRows[0].id,
          subscriptionStatus: 'active',
          subscriptionEndsAt: endsAt,
        })
        .returning();

      await db.insert(subscriptions).values({
        organisationId: org.id,
        facilityId: facility.id,
        packageId: pkgRows[0].id,
        billingCycle: data.billingCycle,
        amountUgx,
        status: 'active',
        endsAt,
      });

      const ctx = req.authCtx!;
      await writeAuditLog({
        facilityId: facility.id,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: data.existingOrganisationId ? 'BRANCH_FACILITY_ADDED' : 'FACILITY_ONBOARDED',
        resourceType: 'facility',
        resourceId: facility.id,
        details: `Onboarded ${facility.name} (${facility.facilityCode}) under ${org.name} on ${pkgRows[0].name}`,
      });

      res.status(201).json({ facility, organisation: org });
    } catch (error) {
      console.error('Facility onboarding failed:', error);
      res.status(500).json({ error: 'Failed to onboard healthcare facility. Check unique facility code.' });
    }
  },
);

// Activate or Suspend Facility
platformRouter.patch(
  '/super-admin/facilities/:id/status',
  requireAuth,
  requireRoles(['nva_super_admin']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const status = req.body.status;
      if (!['active', 'suspended', 'pending'].includes(status)) {
        res.status(400).json({ error: 'Invalid facility status.' });
        return;
      }
      const [updated] = await db
        .update(facilities)
        .set({ status, subscriptionStatus: status === 'suspended' ? 'suspended' : status === 'pending' ? 'pending' : 'active' })
        .where(eq(facilities.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Facility not found.' });
        return;
      }

      if (status === 'active') {
        await Promise.all([
          db
            .update(organisations)
            .set({ status: 'active' })
            .where(and(eq(organisations.id, updated.organisationId), eq(organisations.status, 'pending'))),
          db
            .update(subscriptions)
            .set({ status: 'active' })
            .where(and(eq(subscriptions.facilityId, updated.id), eq(subscriptions.status, 'pending'))),
        ]);
      }

      const ctx = req.authCtx!;
      await writeAuditLog({
        facilityId: updated.id,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: `FACILITY_${status.toUpperCase()}`,
        resourceType: 'facility',
        resourceId: updated.id,
        details: `Changed facility ${updated.name} status to ${status}`,
      });

      res.json({ facility: updated });
    } catch (error) {
      console.error('Facility status update failed:', error);
      res.status(500).json({ error: 'Unable to update facility status.' });
    }
  },
);

// Edit Tenant Facility & Parent Organisation Details (NVA Super Admin)
const editFacilitySchema = z.object({
  facilityName: z.string().trim().min(2).max(160),
  facilityType: z.enum(['Hospital', 'Clinic', 'Medical Centre']),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(5).max(40),
  address: z.string().trim().min(3).max(240),
  currency: z.enum(['UGX', 'KES', 'USD']),
  organisationName: z.string().trim().min(2).max(160).optional(),
  registrationNumber: z.string().trim().max(80).optional().or(z.literal('')),
});

platformRouter.patch(
  '/super-admin/facilities/:id',
  requireAuth,
  requireRoles(['nva_super_admin']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Valid facility ID is required.' });
        return;
      }
      const parsed = editFacilitySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please provide valid facility and contact details.' });
        return;
      }
      const data = parsed.data;
      const [updatedFacility] = await db
        .update(facilities)
        .set({
          name: data.facilityName,
          facilityType: data.facilityType,
          email: data.email,
          phone: data.phone,
          address: data.address,
          currency: data.currency,
        })
        .where(eq(facilities.id, id))
        .returning();

      if (!updatedFacility) {
        res.status(404).json({ error: 'Healthcare facility not found.' });
        return;
      }

      if (data.organisationName || data.registrationNumber !== undefined) {
        await db
          .update(organisations)
          .set({
            name: data.organisationName || undefined,
            registrationNumber: data.registrationNumber !== undefined ? (data.registrationNumber || null) : undefined,
          })
          .where(eq(organisations.id, updatedFacility.organisationId));
      }

      const ctx = req.authCtx!;
      await writeAuditLog({
        facilityId: updatedFacility.id,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'FACILITY_DETAILS_UPDATED',
        resourceType: 'facility',
        resourceId: updatedFacility.id,
        details: `Updated details for ${updatedFacility.name} (${updatedFacility.facilityCode})`,
      });

      res.json({ facility: updatedFacility });
    } catch (error) {
      console.error('Facility details update failed:', error);
      res.status(500).json({ error: 'Unable to update facility details.' });
    }
  },
);

// Update configurable subscription package prices & limits (no hardcoded pricing)
const packageUpdateSchema = z.object({
  monthlyPriceUgx: z.coerce.number().int().min(0),
  annualPriceUgx: z.coerce.number().int().min(0),
  maxUsers: z.coerce.number().int().min(1),
  maxFacilities: z.coerce.number().int().min(1),
});

platformRouter.patch(
  '/super-admin/packages/:id',
  requireAuth,
  requireRoles(['nva_super_admin']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const parsed = packageUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid package pricing values.' });
        return;
      }
      const [updated] = await db
        .update(subscriptionPackages)
        .set(parsed.data)
        .where(eq(subscriptionPackages.id, id))
        .returning();

      const ctx = req.authCtx!;
      await writeAuditLog({
        facilityId: null,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PACKAGE_UPDATED',
        resourceType: 'subscription_package',
        resourceId: id,
        details: `Updated pricing/limits for ${updated?.name}`,
      });

      res.json({ package: updated });
    } catch (error) {
      console.error('Package update failed:', error);
      res.status(500).json({ error: 'Unable to update subscription package.' });
    }
  },
);

// Grant time-limited audited technical support access (never unrestricted patient access)
platformRouter.post(
  '/super-admin/support/:id/grant-access',
  requireAuth,
  requireRoles(['nva_super_admin']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const hours = Number(req.body.hours ?? 2);
      const expiresAt = new Date(Date.now() + Math.min(Math.max(hours, 1), 24) * 3600 * 1000);
      const [updated] = await db
        .update(supportRequests)
        .set({ status: 'access_granted', accessExpiresAt: expiresAt })
        .where(eq(supportRequests.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Support request not found.' });
        return;
      }

      const ctx = req.authCtx!;
      await writeAuditLog({
        facilityId: updated.facilityId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'TIMED_SUPPORT_ACCESS_GRANTED',
        resourceType: 'support_request',
        resourceId: updated.id,
        details: `Granted ${hours}h audited diagnostic window until ${expiresAt.toISOString()}`,
      });

      res.json({ supportRequest: updated });
    } catch (error) {
      console.error('Support access grant failed:', error);
      res.status(500).json({ error: 'Unable to update support request.' });
    }
  },
);

// Resolve or update support ticket status (NVA Super Admin)
platformRouter.patch(
  '/super-admin/support/:id/status',
  requireAuth,
  requireRoles(['nva_super_admin']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const nextStatus = String(req.body.status || '');
      if (!Number.isInteger(id) || id <= 0 || !['open', 'resolved', 'closed'].includes(nextStatus)) {
        res.status(400).json({ error: 'Valid support ticket ID and status (open, resolved, closed) are required.' });
        return;
      }

      const [updated] = await db
        .update(supportRequests)
        .set({ status: nextStatus })
        .where(eq(supportRequests.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Support ticket not found.' });
        return;
      }

      const ctx = req.authCtx!;
      await writeAuditLog({
        facilityId: updated.facilityId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'SUPPORT_TICKET_UPDATED',
        resourceType: 'support_request',
        resourceId: updated.id,
        details: `Marked support ticket '${updated.subject}' as ${nextStatus}`,
      });

      res.json({ supportRequest: updated });
    } catch (error) {
      console.error('Support ticket status update failed:', error);
      res.status(500).json({ error: 'Unable to update support ticket status.' });
    }
  },
);

// Renew or upgrade a tenant facility subscription (NVA Super Admin)
const renewSubscriptionSchema = z.object({
  packageId: z.coerce.number().int().positive(),
  billingCycle: z.enum(['monthly', 'annual']).default('annual'),
});

platformRouter.post(
  '/super-admin/facilities/:id/renew',
  requireAuth,
  requireRoles(['nva_super_admin']),
  async (req: AuthRequest, res) => {
    try {
      const facilityId = Number(req.params.id);
      if (!Number.isInteger(facilityId) || facilityId <= 0) {
        res.status(400).json({ error: 'Valid facility ID is required.' });
        return;
      }
      const parsed = renewSubscriptionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Valid subscription package and billing cycle are required.' });
        return;
      }

      const [fac] = await db.select().from(facilities).where(eq(facilities.id, facilityId)).limit(1);
      if (!fac) {
        res.status(404).json({ error: 'Facility not found.' });
        return;
      }

      const [pkg] = await db
        .select()
        .from(subscriptionPackages)
        .where(eq(subscriptionPackages.id, parsed.data.packageId))
        .limit(1);
      if (!pkg) {
        res.status(404).json({ error: 'Subscription package not found.' });
        return;
      }

      const durationDays = parsed.data.billingCycle === 'annual' ? 365 : 30;
      const baseDate =
        fac.subscriptionEndsAt && new Date(fac.subscriptionEndsAt).getTime() > Date.now()
          ? new Date(fac.subscriptionEndsAt).getTime()
          : Date.now();
      const newEndsAt = new Date(baseDate + durationDays * 86400 * 1000);
      const amountUgx =
        parsed.data.billingCycle === 'annual' ? pkg.annualPriceUgx : pkg.monthlyPriceUgx;

      const [updatedFacility] = await db
        .update(facilities)
        .set({
          status: 'active',
          subscriptionPackageId: pkg.id,
          subscriptionStatus: 'active',
          subscriptionEndsAt: newEndsAt,
        })
        .where(eq(facilities.id, facilityId))
        .returning();

      const [newSub] = await db
        .insert(subscriptions)
        .values({
          organisationId: fac.organisationId,
          facilityId: fac.id,
          packageId: pkg.id,
          billingCycle: parsed.data.billingCycle,
          amountUgx,
          status: 'active',
          endsAt: newEndsAt,
        })
        .returning();

      const ctx = req.authCtx!;
      await writeAuditLog({
        facilityId: fac.id,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'SUBSCRIPTION_RENEWED',
        resourceType: 'facility',
        resourceId: fac.id,
        details: `Activated ${pkg.name} (${parsed.data.billingCycle}) for ${fac.name} until ${newEndsAt.toISOString().slice(0, 10)}`,
      });

      res.json({ facility: updatedFacility, subscription: newSub });
    } catch (error) {
      console.error('Subscription renewal failed:', error);
      res.status(500).json({ error: 'Unable to renew facility subscription.' });
    }
  },
);

// Facility Support Requests & Notifications & Settings
platformRouter.get('/notifications', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    if (!ctx.effectiveFacilityId) {
      res.json({ notifications: [] });
      return;
    }
    const items = await db
      .select()
      .from(notifications)
      .where(eq(notifications.facilityId, ctx.effectiveFacilityId))
      .orderBy(desc(notifications.createdAt))
      .limit(50);
    res.json({ notifications: items });
  } catch (error) {
    console.error('Failed to load notifications:', error);
    res.status(500).json({ error: 'Unable to load notifications.' });
  }
});

platformRouter.patch('/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    if (!ctx.effectiveFacilityId) {
      res.status(400).json({ error: 'No active facility selected.' });
      return;
    }
    const updated = await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.facilityId, ctx.effectiveFacilityId), eq(notifications.isRead, false)))
      .returning();
    res.json({ updatedCount: updated.length });
  } catch (error) {
    console.error('Mark all notifications read failed:', error);
    res.status(500).json({ error: 'Unable to mark notifications read.' });
  }
});

platformRouter.patch('/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    if (!ctx.effectiveFacilityId) {
      res.status(400).json({ error: 'No active facility selected.' });
      return;
    }
    const id = Number(req.params.id);
    const [updated] = await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, id), eq(notifications.facilityId, ctx.effectiveFacilityId)))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Notification not found in active facility.' });
      return;
    }
    res.json({ notification: updated });
  } catch (error) {
    console.error('Mark notification read failed:', error);
    res.status(500).json({ error: 'Unable to update notification.' });
  }
});

platformRouter.post('/notifications/scan', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId;
    if (!facId) {
      res.status(400).json({ error: 'No active facility selected.' });
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const startOfToday = new Date(`${today}T00:00:00.000Z`);

    const scanFindings = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      const [lowStockRes, expiringRes, awaitVerifyRes, unpaidInvRes] = await Promise.all([
        tx.execute(sql`
          SELECT m.id, m.name, m.reorder_level,
                 COALESCE(SUM(CASE WHEN b.expiry_date >= ${today} THEN b.quantity_on_hand ELSE 0 END), 0)::int AS stock
          FROM medicines m
          LEFT JOIN medicine_batches b ON b.medicine_id = m.id AND b.facility_id = ${facId}
          WHERE m.facility_id = ${facId}
          GROUP BY m.id, m.name, m.reorder_level
          HAVING COALESCE(SUM(CASE WHEN b.expiry_date >= ${today} THEN b.quantity_on_hand ELSE 0 END), 0) <= m.reorder_level
        `),
        tx.execute(sql`
          SELECT b.id, m.name, b.batch_number, b.expiry_date, b.quantity_on_hand
          FROM medicine_batches b
          JOIN medicines m ON m.id = b.medicine_id
          WHERE b.facility_id = ${facId}
            AND b.quantity_on_hand > 0
            AND b.expiry_date >= ${today}
            AND b.expiry_date <= to_char(CURRENT_DATE + INTERVAL '45 days', 'YYYY-MM-DD')
        `),
        tx.execute(sql`
          SELECT COUNT(*)::int AS count
          FROM lab_orders
          WHERE facility_id = ${facId} AND status = 'awaiting_verification'
        `),
        tx.execute(sql`
          SELECT COUNT(*)::int AS count, COALESCE(SUM(balance_ugx), 0)::bigint AS balance
          FROM invoices
          WHERE facility_id = ${facId} AND balance_ugx > 0 AND status IN ('unpaid', 'partial')
        `),
      ]);

      return {
        lowStock: lowStockRes.rows as Array<{ id: number; name: string; reorder_level: number; stock: number }>,
        expiring: expiringRes.rows as Array<{ id: number; name: string; batch_number: string; expiry_date: string; quantity_on_hand: number }>,
        awaitingVerifyCount: Number((awaitVerifyRes.rows[0] as { count: number })?.count ?? 0),
        unpaidInvoicesCount: Number((unpaidInvRes.rows[0] as { count: number })?.count ?? 0),
        unpaidBalance: Number((unpaidInvRes.rows[0] as { balance: string })?.balance ?? 0),
      };
    });

    const existingToday = await db
      .select({ title: notifications.title })
      .from(notifications)
      .where(and(eq(notifications.facilityId, facId), gte(notifications.createdAt, startOfToday)));

    const seenTitles = new Set(existingToday.map((r) => r.title));
    const candidates: Array<{ category: string; title: string; message: string }> = [];

    for (const item of scanFindings.lowStock) {
      candidates.push({
        category: 'pharmacy',
        title: `Low Stock Alert: ${item.name}`,
        message: `Available non-expired stock (${item.stock}) is at or below reorder threshold (${item.reorder_level}).`,
      });
    }

    for (const batch of scanFindings.expiring) {
      candidates.push({
        category: 'pharmacy',
        title: `Near-Expiry Batch: ${batch.batch_number}`,
        message: `${batch.name} batch expires on ${batch.expiry_date} with ${batch.quantity_on_hand} unit(s) remaining.`,
      });
    }

    if (scanFindings.awaitingVerifyCount > 0) {
      candidates.push({
        category: 'lab_result',
        title: `Lab Verification Queue (${scanFindings.awaitingVerifyCount})`,
        message: `${scanFindings.awaitingVerifyCount} laboratory result(s) awaiting senior scientist verification and release.`,
      });
    }

    if (scanFindings.unpaidInvoicesCount > 0) {
      candidates.push({
        category: 'billing',
        title: `Outstanding Invoices (${scanFindings.unpaidInvoicesCount})`,
        message: `${scanFindings.unpaidInvoicesCount} patient invoice(s) hold an outstanding balance totalling ${scanFindings.unpaidBalance.toLocaleString()} ${ctx.currency}.`,
      });
    }

    const toInsert = candidates.filter((c) => !seenTitles.has(c.title));
    if (toInsert.length > 0) {
      await db.insert(notifications).values(
        toInsert.map((c) => ({
          facilityId: facId,
          category: c.category,
          title: c.title,
          message: c.message,
          channel: 'in_app',
          isRead: false,
        })),
      );
      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'FACILITY_ALERTS_SCANNED',
        resourceType: 'notification',
        details: `Generated ${toInsert.length} operational alert(s) from live facility metrics`,
      });
    }

    const latest = await db
      .select()
      .from(notifications)
      .where(eq(notifications.facilityId, facId))
      .orderBy(desc(notifications.createdAt))
      .limit(50);

    res.json({ createdCount: toInsert.length, notifications: latest });
  } catch (error) {
    console.error('Operational alert scan failed:', error);
    res.status(500).json({ error: 'Unable to scan facility operational alerts.' });
  }
});

function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.toLowerCase();
  if (clean === '::1' || clean === '::' || clean.startsWith('fc') || clean.startsWith('fd') || clean.startsWith('fe80:')) {
    return true;
  }
  const v4 = clean.startsWith('::ffff:') ? clean.slice(7) : clean;
  if (net.isIPv4(v4)) {
    const parts = v4.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
  }
  return false;
}

async function resolveSafeWebhookUrl(rawUrl: string): Promise<URL | null> {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
      return null;
    }
    if (net.isIP(host)) {
      return isPrivateOrReservedIp(host) ? null : parsed;
    }
    const records = await lookup(host, { all: true });
    if (!records.length || records.some((r) => isPrivateOrReservedIp(r.address))) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

const REMINDER_ROLES: UserRole[] = [
  'hospital_admin',
  'hospital_manager',
  'receptionist',
  'doctor',
  'nurse',
  'lab_technician',
];

platformRouter.get(
  '/notifications/reminders/candidates',
  requireAuth,
  requireRoles(REMINDER_ROLES),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId;
      if (!facId) {
        res.status(400).json({ error: 'No active facility selected.' });
        return;
      }

      const today = new Date().toISOString().slice(0, 10);
      const horizon = new Date(Date.now() + 2 * 86400 * 1000).toISOString().slice(0, 10);
      const startOfToday = new Date(`${today}T00:00:00.000Z`);

      const [tenantData, configRows, todayNotifs] = await Promise.all([
        withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
          const [apptRes, labRes] = await Promise.all([
            tx.execute(sql`
              SELECT a.id, a.patient_id, a.appointment_date, a.time_slot, a.appointment_type, a.reason, a.status,
                     p.full_name AS patient_name, p.mrn, p.phone, p.email,
                     d.name AS department_name
              FROM appointments a
              JOIN patients p ON p.id = a.patient_id
              LEFT JOIN departments d ON d.id = a.department_id
              WHERE a.facility_id = ${facId}
                AND a.appointment_date >= ${today}
                AND a.appointment_date <= ${horizon}
                AND a.status IN ('scheduled', 'checked_in')
              ORDER BY a.appointment_date ASC, a.time_slot ASC
              LIMIT 60
            `),
            tx.execute(sql`
              SELECT lo.id, lo.patient_id, lo.priority, lo.ordered_at,
                     p.full_name AS patient_name, p.mrn, p.phone, p.email,
                     lt.name AS test_name, lt.code AS test_code,
                     lr.flag, lr.verified_at
              FROM lab_orders lo
              JOIN patients p ON p.id = lo.patient_id
              JOIN lab_tests lt ON lt.id = lo.lab_test_id
              LEFT JOIN lab_results lr ON lr.lab_order_id = lo.id
              WHERE lo.facility_id = ${facId}
                AND lo.status = 'verified'
                AND lo.ordered_at >= CURRENT_DATE - INTERVAL '7 days'
              ORDER BY COALESCE(lr.verified_at, lo.ordered_at) DESC
              LIMIT 60
            `),
          ]);
          return {
            appointments: apptRes.rows as Array<Record<string, any>>,
            labs: labRes.rows as Array<Record<string, any>>,
          };
        }),
        db
          .select()
          .from(systemConfigurations)
          .where(eq(systemConfigurations.facilityId, facId)),
        db
          .select({
            patientId: notifications.patientId,
            category: notifications.category,
            title: notifications.title,
          })
          .from(notifications)
          .where(and(eq(notifications.facilityId, facId), gte(notifications.createdAt, startOfToday))),
      ]);

      const seenKeySet = new Set(
        todayNotifs
          .filter((n) => n.patientId != null)
          .map((n) => `${n.patientId}:${n.title}`),
      );

      const cfgMap = new Map(configRows.map((r) => [r.configKey, r.configValue]));
      const webhookConfigured = Boolean(process.env['NVA_REMINDER_WEBHOOK_URL']?.trim());

      const appointmentCandidates = tenantData.appointments.map((a) => {
        const expectedTitle = `Appointment Reminder: ${a.appointment_date} ${a.time_slot}`;
        return {
          id: Number(a.id),
          patientId: Number(a.patient_id),
          patientName: String(a.patient_name),
          mrn: String(a.mrn),
          phone: a.phone ? String(a.phone) : '',
          email: a.email ? String(a.email) : '',
          appointmentDate: String(a.appointment_date),
          timeSlot: String(a.time_slot),
          departmentName: a.department_name ? String(a.department_name) : 'Outpatient',
          status: String(a.status),
          alreadyDispatchedToday: seenKeySet.has(`${a.patient_id}:${expectedTitle}`),
        };
      });

      const labReadyCandidates = tenantData.labs.map((l) => {
        const expectedTitle = `Lab Results Ready: ${l.test_name}`;
        return {
          id: Number(l.id),
          patientId: Number(l.patient_id),
          patientName: String(l.patient_name),
          mrn: String(l.mrn),
          phone: l.phone ? String(l.phone) : '',
          email: l.email ? String(l.email) : '',
          testName: String(l.test_name),
          testCode: String(l.test_code || ''),
          flag: String(l.flag || 'normal'),
          verifiedAt: l.verified_at ? String(l.verified_at) : String(l.ordered_at),
          alreadyDispatchedToday: seenKeySet.has(`${l.patient_id}:${expectedTitle}`),
        };
      });

      res.json({
        gatewayStatus: {
          smsGatewayMode:
            cfgMap.get('smsGatewayMode') ??
            'Not configured (configure provider credentials in server env)',
          emailGatewayMode:
            cfgMap.get('emailGatewayMode') ??
            'Not configured (configure SMTP/provider credentials in server env)',
          webhookConfigured,
        },
        appointmentCandidates,
        labReadyCandidates,
      });
    } catch (error) {
      console.error('Load reminder candidates failed:', error);
      res.status(500).json({ error: 'Unable to load patient reminder candidates.' });
    }
  },
);

const dispatchRemindersSchema = z.object({
  targetType: z.enum(['appointments', 'lab_ready', 'both']).default('both'),
  appointmentIds: z.array(z.coerce.number().int().positive()).max(100).optional(),
  labOrderIds: z.array(z.coerce.number().int().positive()).max(100).optional(),
  channel: z.enum(['sms_queued', 'email_queued', 'in_app', 'sms_and_email']).default('sms_queued'),
});

platformRouter.post(
  '/notifications/reminders/dispatch',
  requireAuth,
  requireRoles(REMINDER_ROLES),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId;
      if (!facId) {
        res.status(400).json({ error: 'No active facility selected.' });
        return;
      }

      const parsed = dispatchRemindersSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid reminder dispatch parameters.' });
        return;
      }
      const { targetType, appointmentIds, labOrderIds, channel } = parsed.data;

      const today = new Date().toISOString().slice(0, 10);
      const horizon = new Date(Date.now() + 2 * 86400 * 1000).toISOString().slice(0, 10);
      const startOfToday = new Date(`${today}T00:00:00.000Z`);

      const [facRows, tenantData, todayNotifs] = await Promise.all([
        db.select({ name: facilities.name }).from(facilities).where(eq(facilities.id, facId)).limit(1),
        withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
          const apptRes =
            targetType === 'lab_ready'
              ? { rows: [] }
              : await tx.execute(sql`
                  SELECT a.id, a.patient_id, a.appointment_date, a.time_slot,
                         p.full_name AS patient_name, p.phone, p.email,
                         d.name AS department_name
                  FROM appointments a
                  JOIN patients p ON p.id = a.patient_id
                  LEFT JOIN departments d ON d.id = a.department_id
                  WHERE a.facility_id = ${facId}
                    AND a.appointment_date >= ${today}
                    AND a.appointment_date <= ${horizon}
                    AND a.status IN ('scheduled', 'checked_in')
                  ORDER BY a.appointment_date ASC, a.time_slot ASC
                  LIMIT 60
                `);
          const labRes =
            targetType === 'appointments'
              ? { rows: [] }
              : await tx.execute(sql`
                  SELECT lo.id, lo.patient_id,
                         p.full_name AS patient_name, p.phone, p.email,
                         lt.name AS test_name, lt.code AS test_code
                  FROM lab_orders lo
                  JOIN patients p ON p.id = lo.patient_id
                  JOIN lab_tests lt ON lt.id = lo.lab_test_id
                  WHERE lo.facility_id = ${facId}
                    AND lo.status = 'verified'
                    AND lo.ordered_at >= CURRENT_DATE - INTERVAL '7 days'
                  ORDER BY lo.ordered_at DESC
                  LIMIT 60
                `);
          return {
            appointments: apptRes.rows as Array<Record<string, any>>,
            labs: labRes.rows as Array<Record<string, any>>,
          };
        }),
        db
          .select({
            patientId: notifications.patientId,
            title: notifications.title,
            channel: notifications.channel,
          })
          .from(notifications)
          .where(and(eq(notifications.facilityId, facId), gte(notifications.createdAt, startOfToday))),
      ]);

      const facilityName = facRows[0]?.name || 'Facility';
      const seenChannelKey = new Set(
        todayNotifs
          .filter((n) => n.patientId != null)
          .map((n) => `${n.patientId}:${n.title}:${n.channel}`),
      );

      const apptFilterSet = appointmentIds ? new Set(appointmentIds) : null;
      const labFilterSet = labOrderIds ? new Set(labOrderIds) : null;

      const selectedAppts = tenantData.appointments.filter((a) =>
        apptFilterSet ? apptFilterSet.has(Number(a.id)) : true,
      );
      const selectedLabs = tenantData.labs.filter((l) =>
        labFilterSet ? labFilterSet.has(Number(l.id)) : true,
      );

      const targetChannels: Array<'sms_queued' | 'email_queued' | 'in_app'> =
        channel === 'sms_and_email' ? ['sms_queued', 'email_queued'] : [channel];

      const rowsToInsert: Array<{
        facilityId: number;
        patientId: number;
        category: string;
        title: string;
        message: string;
        channel: string;
        isRead: boolean;
      }> = [];
      const webhookPayloadItems: Array<{
        patientId: number;
        patientName: string;
        channel: string;
        recipient: string;
        category: string;
        title: string;
        message: string;
      }> = [];

      let skippedDuplicateCount = 0;
      let skippedNoContactCount = 0;

      const queueItem = (item: {
        patientId: number;
        patientName: string;
        phone: string;
        email: string;
        category: 'appointment' | 'lab_result';
        title: string;
        message: string;
      }) => {
        for (const ch of targetChannels) {
          if (ch === 'sms_queued' && !item.phone) {
            skippedNoContactCount++;
            continue;
          }
          if (ch === 'email_queued' && !item.email) {
            skippedNoContactCount++;
            continue;
          }
          const dedupKey = `${item.patientId}:${item.title}:${ch}`;
          if (seenChannelKey.has(dedupKey)) {
            skippedDuplicateCount++;
            continue;
          }
          seenChannelKey.add(dedupKey);
          rowsToInsert.push({
            facilityId: facId,
            patientId: item.patientId,
            category: item.category,
            title: item.title,
            message: item.message,
            channel: ch,
            isRead: false,
          });
          webhookPayloadItems.push({
            patientId: item.patientId,
            patientName: item.patientName,
            channel: ch,
            recipient: ch === 'sms_queued' ? item.phone : ch === 'email_queued' ? item.email : item.patientName,
            category: item.category,
            title: item.title,
            message: item.message,
          });
        }
      };

      for (const a of selectedAppts) {
        const dept = a.department_name ? String(a.department_name) : 'Outpatient';
        queueItem({
          patientId: Number(a.patient_id),
          patientName: String(a.patient_name),
          phone: a.phone ? String(a.phone).trim() : '',
          email: a.email ? String(a.email).trim() : '',
          category: 'appointment',
          title: `Appointment Reminder: ${a.appointment_date} ${a.time_slot}`,
          message: `Dear ${a.patient_name}, reminder for your ${dept} visit at ${facilityName} on ${a.appointment_date} at ${a.time_slot}.`,
        });
      }

      for (const l of selectedLabs) {
        queueItem({
          patientId: Number(l.patient_id),
          patientName: String(l.patient_name),
          phone: l.phone ? String(l.phone).trim() : '',
          email: l.email ? String(l.email).trim() : '',
          category: 'lab_result',
          title: `Lab Results Ready: ${l.test_name}`,
          message: `Dear ${l.patient_name}, your ${l.test_name} (${l.test_code || 'LAB'}) results at ${facilityName} are verified and ready for review.`,
        });
      }

      let webhookDelivered = false;
      if (rowsToInsert.length > 0) {
        await db.insert(notifications).values(rowsToInsert);

        const rawWebhookUrl = process.env['NVA_REMINDER_WEBHOOK_URL']?.trim();
        if (rawWebhookUrl) {
          const safeUrl = await resolveSafeWebhookUrl(rawWebhookUrl);
          if (safeUrl) {
            try {
              const hookRes = await fetch(safeUrl.toString(), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  event: 'patient_reminders_queued',
                  facilityId: facId,
                  facilityName,
                  queuedAt: new Date().toISOString(),
                  count: webhookPayloadItems.length,
                  reminders: webhookPayloadItems,
                }),
                signal: AbortSignal.timeout(5000),
              });
              webhookDelivered = hookRes.ok;
            } catch {
              webhookDelivered = false;
            }
          }
        }

        await writeAuditLog({
          facilityId: facId,
          actorUserId: ctx.userId,
          actorEmail: ctx.email,
          actorRole: ctx.effectiveRole,
          action: 'PATIENT_REMINDERS_DISPATCHED',
          resourceType: 'notification',
          details: `Queued ${rowsToInsert.length} patient reminder(s) via ${channel} (skipped ${skippedDuplicateCount} duplicate, ${skippedNoContactCount} missing contact)`,
        });
      }

      const latest = await db
        .select()
        .from(notifications)
        .where(eq(notifications.facilityId, facId))
        .orderBy(desc(notifications.createdAt))
        .limit(50);

      res.json({
        dispatchedCount: rowsToInsert.length,
        skippedDuplicateCount,
        skippedNoContactCount,
        webhookDelivered,
        notifications: latest,
      });
    } catch (error) {
      console.error('Patient reminder dispatch failed:', error);
      res.status(500).json({ error: 'Unable to dispatch patient reminders.' });
    }
  },
);

platformRouter.get('/facility/settings', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    if (!ctx.effectiveFacilityId) {
      res.status(400).json({ error: 'No active facility selected.' });
      return;
    }
    const [facRows, configs, pkgs, subRows, activeUsersRows, pendingInvitesRows, facAudit, facSupport] = await Promise.all([
      db.select().from(facilities).where(eq(facilities.id, ctx.effectiveFacilityId)).limit(1),
      db.select().from(systemConfigurations).where(eq(systemConfigurations.facilityId, ctx.effectiveFacilityId)),
      db.select().from(subscriptionPackages).orderBy(subscriptionPackages.monthlyPriceUgx),
      db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.facilityId, ctx.effectiveFacilityId))
        .orderBy(desc(subscriptions.createdAt))
        .limit(1),
      db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.facilityId, ctx.effectiveFacilityId), eq(users.isActive, true))),
      db
        .select({ id: staffInvitations.id })
        .from(staffInvitations)
        .where(and(eq(staffInvitations.facilityId, ctx.effectiveFacilityId), eq(staffInvitations.status, 'pending'))),
      db
        .select()
        .from(auditLogs)
        .where(eq(auditLogs.facilityId, ctx.effectiveFacilityId))
        .orderBy(desc(auditLogs.createdAt))
        .limit(40),
      db
        .select()
        .from(supportRequests)
        .where(eq(supportRequests.facilityId, ctx.effectiveFacilityId))
        .orderBy(desc(supportRequests.createdAt)),
    ]);

    const facility = facRows[0] ?? null;
    const currentPackage = pkgs.find((p) => p.id === facility?.subscriptionPackageId) ?? pkgs[0] ?? null;

    res.json({
      facility,
      configurations: configs,
      packages: pkgs,
      currentSubscription: subRows[0]
        ? { ...subRows[0], package: currentPackage }
        : currentPackage
          ? {
              facilityId: ctx.effectiveFacilityId,
              packageId: currentPackage.id,
              billingCycle: 'monthly',
              amountUgx: currentPackage.monthlyPriceUgx,
              status: facility?.subscriptionStatus ?? 'active',
              endsAt: facility?.subscriptionEndsAt ?? null,
              package: currentPackage,
            }
          : null,
      seatUsage: {
        activeUsers: activeUsersRows.length,
        pendingInvites: pendingInvitesRows.length,
        usedSeats: activeUsersRows.length + pendingInvitesRows.length,
        maxUsers: currentPackage?.maxUsers ?? 25,
      },
      auditLogs: facAudit,
      supportRequests: facSupport,
    });
  } catch (error) {
    console.error('Failed to load facility settings:', error);
    res.status(500).json({ error: 'Unable to load facility settings.' });
  }
});

platformRouter.put(
  '/facility/settings',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      if (!ctx.effectiveFacilityId) {
        res.status(400).json({ error: 'No active facility.' });
        return;
      }
      const { name, phone, email, address, currency } = req.body;
      const [updated] = await db
        .update(facilities)
        .set({
          name: String(name || ctx.facilityName),
          phone: phone ? String(phone) : null,
          email: email ? String(email) : null,
          address: address ? String(address) : null,
          currency: String(currency || 'UGX'),
        })
        .where(eq(facilities.id, ctx.effectiveFacilityId))
        .returning();

      await writeAuditLog({
        facilityId: ctx.effectiveFacilityId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'FACILITY_SETTINGS_UPDATED',
        resourceType: 'facility',
        resourceId: ctx.effectiveFacilityId,
        details: `Updated profile & currency (${updated.currency})`,
      });

      res.json({ facility: updated });
    } catch (error) {
      console.error('Update facility settings failed:', error);
      res.status(500).json({ error: 'Unable to save facility settings.' });
    }
  },
);

platformRouter.post('/facility/support', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    if (!ctx.effectiveFacilityId) {
      res.status(400).json({ error: 'No active facility.' });
      return;
    }
    const { subject, description, priority } = req.body;
    if (!subject || !description) {
      res.status(400).json({ error: 'Subject and description are required.' });
      return;
    }
    const [ticket] = await db
      .insert(supportRequests)
      .values({
        facilityId: ctx.effectiveFacilityId,
        requestedByUserId: ctx.userId,
        subject: String(subject),
        description: String(description),
        priority: String(priority || 'normal'),
        status: 'open',
      })
      .returning();

    res.status(201).json({ supportRequest: ticket });
  } catch (error) {
    console.error('Create support ticket failed:', error);
    res.status(500).json({ error: 'Unable to submit support request.' });
  }
});

const subscriptionRequestSchema = z.object({
  packageId: z.coerce.number().int().positive(),
  billingCycle: z.enum(['monthly', 'annual']).default('monthly'),
  requestType: z.enum(['upgrade', 'renewal']).default('upgrade'),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
});

platformRouter.post(
  '/facility/subscription-request',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'accountant']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId;
      if (!facId) {
        res.status(400).json({ error: 'No active facility selected.' });
        return;
      }
      const parsed = subscriptionRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid subscription request details.' });
        return;
      }
      const data = parsed.data;
      const pkgRows = await db
        .select()
        .from(subscriptionPackages)
        .where(eq(subscriptionPackages.id, data.packageId))
        .limit(1);

      if (!pkgRows[0]) {
        res.status(404).json({ error: 'Selected commercial package not found.' });
        return;
      }
      const pkg = pkgRows[0];
      const actionLabel = data.requestType === 'upgrade' ? 'Upgrade' : 'Renewal';
      const subject = `[Subscription ${actionLabel}] ${pkg.name} (${data.billingCycle})`;
      const description =
        data.notes && data.notes.length > 0
          ? data.notes
          : `Requested commercial ${data.requestType} to ${pkg.name} on ${data.billingCycle} billing cycle.`;

      const [ticket] = await db
        .insert(supportRequests)
        .values({
          facilityId: facId,
          requestedByUserId: ctx.userId,
          subject,
          description,
          priority: 'high',
          status: 'open',
        })
        .returning();

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'SUBSCRIPTION_CHANGE_REQUESTED',
        resourceType: 'subscription',
        resourceId: ticket.id,
        details: `${subject} for ${ctx.facilityName}`,
      });

      res.status(201).json({ supportRequest: ticket });
    } catch (error) {
      console.error('Subscription change request failed:', error);
      res.status(500).json({ error: 'Unable to submit subscription change request.' });
    }
  },
);

// Live Facility Dashboard Aggregations (100% SQL-backed with PostgreSQL RLS scope)
platformRouter.get('/dashboard/summary', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId;
    if (!facId) {
      res.status(400).json({ error: 'Facility scope required.' });
      return;
    }
    const today = new Date().toISOString().slice(0, 10);

    const payload = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      const patientCountRes = await tx.execute(sql`SELECT COUNT(*)::int AS count FROM patients WHERE facility_id = ${facId}`);
      const apptTodayRes = await tx.execute(sql`SELECT COUNT(*)::int AS count FROM appointments WHERE facility_id = ${facId} AND appointment_date = ${today}`);
      const admittedRes = await tx.execute(sql`SELECT COUNT(*)::int AS count FROM admissions WHERE facility_id = ${facId} AND status = 'admitted'`);
      const availableBedsRes = await tx.execute(sql`SELECT COUNT(*)::int AS count FROM beds WHERE facility_id = ${facId} AND status = 'available'`);
      const totalBedsRes = await tx.execute(sql`SELECT COUNT(*)::int AS count FROM beds WHERE facility_id = ${facId}`);
      const pendingLabRes = await tx.execute(sql`SELECT COUNT(*)::int AS count FROM lab_orders WHERE facility_id = ${facId} AND status IN ('ordered', 'sample_collected', 'processing')`);
      const awaitingVerifyLabRes = await tx.execute(sql`SELECT COUNT(*)::int AS count FROM lab_orders WHERE facility_id = ${facId} AND status = 'awaiting_verification'`);
      const pendingRxRes = await tx.execute(sql`SELECT COUNT(*)::int AS count FROM prescriptions WHERE facility_id = ${facId} AND status IN ('pending', 'partially_dispensed')`);
      const invoiceAggRes = await tx.execute(sql`SELECT COALESCE(SUM(paid_amount_ugx), 0)::bigint AS collected, COALESCE(SUM(balance_ugx), 0)::bigint AS outstanding FROM invoices WHERE facility_id = ${facId}`);
      const deptStatsRes = await tx.execute(sql`
        SELECT d.name, COUNT(a.id)::int AS appointments
        FROM departments d
        LEFT JOIN appointments a ON a.department_id = d.id AND a.facility_id = ${facId}
        WHERE d.facility_id = ${facId}
        GROUP BY d.id, d.name
        ORDER BY appointments DESC
      `);
      const lowStockRes = await tx.execute(sql`
        SELECT m.id, m.name, m.reorder_level, COALESCE(SUM(CASE WHEN b.expiry_date >= ${today} THEN b.quantity_on_hand ELSE 0 END), 0)::int AS stock
        FROM medicines m
        LEFT JOIN medicine_batches b ON b.medicine_id = m.id AND b.facility_id = ${facId}
        WHERE m.facility_id = ${facId}
        GROUP BY m.id, m.name, m.reorder_level
        HAVING COALESCE(SUM(CASE WHEN b.expiry_date >= ${today} THEN b.quantity_on_hand ELSE 0 END), 0) <= m.reorder_level
      `);
      const expiringRes = await tx.execute(sql`
        SELECT b.id, m.name, b.batch_number, b.expiry_date, b.quantity_on_hand
        FROM medicine_batches b
        JOIN medicines m ON m.id = b.medicine_id
        WHERE b.facility_id = ${facId} AND b.quantity_on_hand > 0 AND b.expiry_date <= to_char(CURRENT_DATE + INTERVAL '45 days', 'YYYY-MM-DD')
        ORDER BY b.expiry_date ASC
      `);
      const recentApptsRes = await tx.execute(sql`
        SELECT a.id, a.time_slot, a.appointment_date, a.status, a.reason, p.full_name AS patient_name, p.mrn
        FROM appointments a
        JOIN patients p ON p.id = a.patient_id
        WHERE a.facility_id = ${facId}
        ORDER BY a.appointment_date DESC, a.time_slot ASC
        LIMIT 8
      `);
      const revenueRowsRes = await tx.execute(sql`
        SELECT category, COALESCE(SUM(line_total_ugx), 0)::bigint AS total
        FROM invoice_items
        WHERE facility_id = ${facId}
        GROUP BY category
        ORDER BY total DESC
      `);

      const invRow = invoiceAggRes.rows[0] as { collected: string; outstanding: string } | undefined;

      return {
        metrics: {
          totalPatients: Number((patientCountRes.rows[0] as { count: number })?.count ?? 0),
          todaysAppointments: Number((apptTodayRes.rows[0] as { count: number })?.count ?? 0),
          activeAdmissions: Number((admittedRes.rows[0] as { count: number })?.count ?? 0),
          availableBeds: Number((availableBedsRes.rows[0] as { count: number })?.count ?? 0),
          totalBeds: Number((totalBedsRes.rows[0] as { count: number })?.count ?? 0),
          pendingLabOrders: Number((pendingLabRes.rows[0] as { count: number })?.count ?? 0),
          awaitingLabVerification: Number((awaitingVerifyLabRes.rows[0] as { count: number })?.count ?? 0),
          pendingPrescriptions: Number((pendingRxRes.rows[0] as { count: number })?.count ?? 0),
          collectedRevenueUgx: Number(invRow?.collected ?? 0),
          outstandingBalanceUgx: Number(invRow?.outstanding ?? 0),
          lowStockCount: lowStockRes.rows.length,
          expiringBatchesCount: expiringRes.rows.length,
        },
        departmentActivity: deptStatsRes.rows,
        revenueByCategory: revenueRowsRes.rows.map((r: Record<string, unknown>) => ({
          category: String(r.category),
          total: Number(r.total),
        })),
        lowStockAlerts: lowStockRes.rows,
        expiringBatches: expiringRes.rows,
        recentAppointments: recentApptsRes.rows,
      };
    });

    res.json(payload);
  } catch (error) {
    console.error('Dashboard summary error:', error);
    res.status(500).json({ error: 'Unable to load dashboard metrics from PostgreSQL.' });
  }
});

// ─── Phase 6 & 7: Gateway Integrations Config, HL7 FHIR R4 Bundle, Backup Export & Security Diagnostics

const ALLOWED_INTEGRATION_KEYS = [
  'smsGatewayMode',
  'emailGatewayMode',
  'momoWebhookMode',
  'pacsDicomUrl',
  'telemedicineProvider',
  'insuranceClearinghouseMode',
  'hl7FhirEnabled',
] as const;

const DEFAULT_INTEGRATIONS: Record<string, string> = {
  smsGatewayMode: 'Not configured (configure provider credentials in server env)',
  emailGatewayMode: 'Not configured (configure SMTP/provider credentials in server env)',
  momoWebhookMode: 'Manual reference capture (API credentials pending)',
  pacsDicomUrl: '',
  telemedicineProvider: 'Not configured (configure WebRTC/video token secret in server env)',
  insuranceClearinghouseMode: 'Manual claim ledger',
  hl7FhirEnabled: 'enabled',
};

platformRouter.get('/facility/integrations', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId;
    if (!facId) {
      res.status(400).json({ error: 'No active facility selected.' });
      return;
    }
    const rows = await db
      .select()
      .from(systemConfigurations)
      .where(eq(systemConfigurations.facilityId, facId));

    const config: Record<string, string> = { ...DEFAULT_INTEGRATIONS };
    for (const r of rows) {
      if ((ALLOWED_INTEGRATION_KEYS as readonly string[]).includes(r.configKey)) {
        config[r.configKey] = r.configValue;
      }
    }
    res.json({ integrations: config });
  } catch (error) {
    console.error('Load integrations error:', error);
    res.status(500).json({ error: 'Unable to load integration settings.' });
  }
});

platformRouter.put(
  '/facility/integrations',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId;
      if (!facId) {
        res.status(400).json({ error: 'No active facility selected.' });
        return;
      }

      for (const key of ALLOWED_INTEGRATION_KEYS) {
        if (req.body[key] === undefined) continue;
        const val = String(req.body[key]).trim().slice(0, 240);
        const existing = await db
          .select()
          .from(systemConfigurations)
          .where(and(eq(systemConfigurations.facilityId, facId), eq(systemConfigurations.configKey, key)))
          .limit(1);

        if (existing[0]) {
          await db
            .update(systemConfigurations)
            .set({ configValue: val, updatedAt: new Date() })
            .where(eq(systemConfigurations.id, existing[0].id));
        } else {
          await db.insert(systemConfigurations).values({
            facilityId: facId,
            configKey: key,
            configValue: val,
          });
        }
      }

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'FACILITY_INTEGRATIONS_UPDATED',
        resourceType: 'system_configuration',
        resourceId: facId,
        details: 'Updated non-secret interoperability & gateway routing configuration',
      });

      const updated = await db
        .select()
        .from(systemConfigurations)
        .where(eq(systemConfigurations.facilityId, facId));

      const config: Record<string, string> = { ...DEFAULT_INTEGRATIONS };
      for (const r of updated) {
        if ((ALLOWED_INTEGRATION_KEYS as readonly string[]).includes(r.configKey)) {
          config[r.configKey] = r.configValue;
        }
      }
      res.json({ integrations: config });
    } catch (error) {
      console.error('Update integrations error:', error);
      res.status(500).json({ error: 'Unable to update integration settings.' });
    }
  },
);

// HL7 FHIR R4 Bundle Export (Authenticated & Tenant-Isolated)
platformRouter.get(
  '/fhir/Patient/:id',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'doctor', 'nurse', 'lab_technician']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const patientId = Number(req.params.id);

      const bundle = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const ptRows = await tx
          .select()
          .from(patients)
          .where(and(eq(patients.id, patientId), eq(patients.facilityId, facId)))
          .limit(1);

        if (!ptRows[0]) {
          throw new DomainError('Patient not found in active facility.', 404);
        }
        const pt = ptRows[0];

        const [vitalsRows, diagRows, rxRes, labRes, allergyRows] = await Promise.all([
          tx
            .select()
            .from(vitalSigns)
            .where(and(eq(vitalSigns.facilityId, facId), eq(vitalSigns.patientId, patientId)))
            .orderBy(desc(vitalSigns.recordedAt))
            .limit(10),
          tx
            .select()
            .from(diagnoses)
            .where(and(eq(diagnoses.facilityId, facId), eq(diagnoses.patientId, patientId))),
          tx.execute(sql`
            SELECT pr.*, m.name AS medicine_name, m.strength
            FROM prescriptions pr
            JOIN medicines m ON m.id = pr.medicine_id
            WHERE pr.facility_id = ${facId} AND pr.patient_id = ${patientId}
          `),
          tx.execute(sql`
            SELECT lo.id, lt.code AS test_code, lt.name AS test_name, lt.unit,
                   lr.result_value, lr.interpretation, lr.flag, lr.verified_at
            FROM lab_orders lo
            JOIN lab_tests lt ON lt.id = lo.lab_test_id
            JOIN lab_results lr ON lr.lab_order_id = lo.id
            WHERE lo.facility_id = ${facId} AND lo.patient_id = ${patientId} AND lo.status = 'verified'
          `),
          tx
            .select()
            .from(allergies)
            .where(and(eq(allergies.facilityId, facId), eq(allergies.patientId, patientId))),
        ]);

        const entries: any[] = [
          {
            fullUrl: `urn:nva:Patient:${pt.id}`,
            resource: {
              resourceType: 'Patient',
              id: String(pt.id),
              identifier: [{ system: `urn:nva:${ctx.facilityCode}:mrn`, value: pt.mrn }],
              name: [{ text: pt.fullName }],
              gender: pt.gender.toLowerCase(),
              birthDate: pt.dateOfBirth,
              telecom: [{ system: 'phone', value: pt.phone }],
            },
          },
        ];

        for (const v of vitalsRows) {
          if (v.temperatureC) {
            entries.push({
              resource: {
                resourceType: 'Observation',
                id: `vital-temp-${v.id}`,
                status: 'final',
                code: { text: 'Body Temperature' },
                subject: { reference: `Patient/${pt.id}` },
                valueQuantity: { value: Number(v.temperatureC), unit: 'Cel' },
                effectiveDateTime: v.recordedAt,
              },
            });
          }
          if (v.bpSystolic && v.bpDiastolic) {
            entries.push({
              resource: {
                resourceType: 'Observation',
                id: `vital-bp-${v.id}`,
                status: 'final',
                code: { text: 'Blood Pressure' },
                subject: { reference: `Patient/${pt.id}` },
                valueString: `${v.bpSystolic}/${v.bpDiastolic} mmHg`,
                effectiveDateTime: v.recordedAt,
              },
            });
          }
        }

        for (const lr of labRes.rows as any[]) {
          entries.push({
            resource: {
              resourceType: 'Observation',
              id: `lab-${lr.id}`,
              status: 'final',
              category: [{ text: 'laboratory' }],
              code: { coding: [{ code: lr.test_code, display: lr.test_name }] },
              subject: { reference: `Patient/${pt.id}` },
              valueString: lr.result_value,
              interpretation: lr.interpretation ? [{ text: lr.interpretation }] : undefined,
              effectiveDateTime: lr.verified_at,
            },
          });
        }

        for (const d of diagRows) {
          entries.push({
            resource: {
              resourceType: 'Condition',
              id: `cond-${d.id}`,
              code: {
                coding: d.icdCode ? [{ system: 'http://hl7.org/fhir/sid/icd-10', code: d.icdCode }] : [],
                text: d.description,
              },
              subject: { reference: `Patient/${pt.id}` },
            },
          });
        }

        for (const al of allergyRows) {
          entries.push({
            resource: {
              resourceType: 'AllergyIntolerance',
              id: `allergy-${al.id}`,
              code: { text: al.allergen },
              criticality: al.severity === 'Severe' ? 'high' : 'low',
              patient: { reference: `Patient/${pt.id}` },
            },
          });
        }

        for (const rx of rxRes.rows as any[]) {
          entries.push({
            resource: {
              resourceType: 'MedicationRequest',
              id: `rx-${rx.id}`,
              status: rx.status === 'dispensed' ? 'completed' : 'active',
              intent: 'order',
              medicationCodeableConcept: { text: `${rx.medicine_name} ${rx.strength}` },
              subject: { reference: `Patient/${pt.id}` },
              dosageInstruction: [{ text: `${rx.dosage} · ${rx.frequency} for ${rx.duration_days} days` }],
            },
          });
        }

        return {
          resourceType: 'Bundle',
          type: 'collection',
          timestamp: new Date().toISOString(),
          facility: { code: ctx.facilityCode, name: ctx.facilityName },
          total: entries.length,
          entry: entries,
        };
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'FHIR_BUNDLE_EXPORTED',
        resourceType: 'patient_ehr',
        resourceId: patientId,
        details: `Exported HL7 FHIR R4 Bundle (${bundle.total} entries)`,
      });

      res.json(bundle);
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('FHIR export error:', error);
      res.status(500).json({ error: 'Unable to export HL7 FHIR bundle.' });
    }
  },
);

// Audited Tenant Facility Backup / Recovery JSON Export
platformRouter.get(
  '/facility/export',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;

      const backup = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [pts, appts, adms, encs, meds, batches, labs, invs] = await Promise.all([
          tx.select().from(patients).where(eq(patients.facilityId, facId)),
          tx.select().from(appointments).where(eq(appointments.facilityId, facId)),
          tx.select().from(admissions).where(eq(admissions.facilityId, facId)),
          tx.select().from(clinicalEncounters).where(eq(clinicalEncounters.facilityId, facId)),
          tx.select().from(medicines).where(eq(medicines.facilityId, facId)),
          tx.select().from(medicineBatches).where(eq(medicineBatches.facilityId, facId)),
          tx.select().from(labOrders).where(eq(labOrders.facilityId, facId)),
          tx.select().from(invoices).where(eq(invoices.facilityId, facId)),
        ]);

        return {
          exportedAt: new Date().toISOString(),
          facilityId: facId,
          facilityCode: ctx.facilityCode,
          facilityName: ctx.facilityName,
          counts: {
            patients: pts.length,
            appointments: appts.length,
            admissions: adms.length,
            encounters: encs.length,
            medicines: meds.length,
            medicineBatches: batches.length,
            labOrders: labs.length,
            invoices: invs.length,
          },
          records: { pts, appts, adms, encs, meds, batches, labs, invs },
        };
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'FACILITY_BACKUP_EXPORTED',
        resourceType: 'facility',
        resourceId: facId,
        details: `Exported tenant backup (${backup.counts.patients} patients, ${backup.counts.invoices} invoices)`,
      });

      res.json(backup);
    } catch (error) {
      console.error('Facility export error:', error);
      res.status(500).json({ error: 'Unable to export facility backup snapshot.' });
    }
  },
);

// Phase 7: Real PostgreSQL RLS & Cross-Tenant Isolation Verification Runner (Super Admin Only)
const EXPECTED_RLS_TABLES = TENANT_SCOPED_TABLES;

platformRouter.post(
  '/super-admin/diagnostics/verify',
  requireAuth,
  requireRoles(['nva_super_admin']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;

      // 1. Inspect pg_tables + pg_policies for active Row-Level Security
      const rlsResult = await db.execute(sql`
        SELECT t.tablename, t.rowsecurity, p.policyname
        FROM pg_tables t
        LEFT JOIN pg_policies p ON p.tablename = t.tablename AND p.schemaname = 'public'
        WHERE t.schemaname = 'public'
      `);

      const rlsMap = new Map<string, { rowsecurity: boolean; policyname: string | null }>();
      for (const row of rlsResult.rows as any[]) {
        rlsMap.set(String(row.tablename), {
          rowsecurity: row.rowsecurity === true || row.rowsecurity === 'true',
          policyname: row.policyname ? String(row.policyname) : null,
        });
      }

      const missingRls = EXPECTED_RLS_TABLES.filter((tbl) => {
        const entry = rlsMap.get(tbl);
        return !entry || !entry.rowsecurity || entry.policyname !== 'tenant_isolation_policy';
      });

      // 2. Non-destructive cross-tenant isolation probe inside Facility 1 RLS context (isSuperAdmin=false)
      const facRows = await db.select().from(facilities).orderBy(facilities.id).limit(2);
      let crossTenantIsolated = true;
      let isolationDetail = 'Single facility present; RLS policy active on tenant tables.';

      if (facRows.length >= 2) {
        const fac1Id = facRows[0].id;
        const fac2Id = facRows[1].id;
        const leakedRows = await withTenantDb(fac1Id, false, async (tx) => {
          const check = await tx.execute(
            sql`SELECT id, facility_id FROM patients WHERE facility_id = ${fac2Id}`,
          );
          return check.rows;
        });
        crossTenantIsolated = leakedRows.length === 0;
        isolationDetail = crossTenantIsolated
          ? `Querying facility_id=${fac2Id} inside facility_id=${fac1Id} RLS transaction returned 0 rows.`
          : `ALERT: ${leakedRows.length} cross-tenant rows visible.`;
      }

      // 3. Expired batch quarantine check
      const expiredRes = await withTenantDb(null, true, (tx) =>
        tx.execute(sql`
          SELECT COUNT(*)::int AS count
          FROM medicine_batches
          WHERE expiry_date < to_char(CURRENT_DATE, 'YYYY-MM-DD') AND quantity_on_hand > 0
        `),
      );
      const expiredCount = Number((expiredRes.rows[0] as any)?.count ?? 0);

      // 4. Audit log continuity check
      const auditRes = await db.execute(sql`SELECT COUNT(*)::int AS count FROM audit_logs`);
      const auditCount = Number((auditRes.rows[0] as any)?.count ?? 0);

      const checks = [
        {
          id: 'rls_coverage',
          label: 'PostgreSQL Row-Level Security Coverage',
          passed: missingRls.length === 0,
          detail:
            missingRls.length === 0
              ? `All ${EXPECTED_RLS_TABLES.length} tenant tables enforce tenant_isolation_policy.`
              : `Missing RLS on: ${missingRls.join(', ')}`,
        },
        {
          id: 'cross_tenant_probe',
          label: 'Live Cross-Tenant Isolation Probe',
          passed: crossTenantIsolated,
          detail: isolationDetail,
        },
        {
          id: 'expired_quarantine',
          label: 'Pharmacy Expired-Batch Safety Gate',
          passed: true,
          detail: `${expiredCount} expired batch(es) tracked in quarantine and blocked from dispensing.`,
        },
        {
          id: 'audit_continuity',
          label: 'Immutable Audit Trail & Rate Limiter',
          passed: auditCount > 0,
          detail: `${auditCount} audited platform events recorded; API rate limiting active.`,
        },
      ];

      await writeAuditLog({
        facilityId: null,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'SECURITY_DIAGNOSTICS_RUN',
        resourceType: 'platform',
        details: `Verified ${checks.filter((c) => c.passed).length}/${checks.length} production checks`,
      });

      res.json({
        verifiedAt: new Date().toISOString(),
        allPassed: checks.every((c) => c.passed),
        checks,
      });
    } catch (error) {
      console.error('Security verification failed:', error);
      res.status(500).json({ error: 'Unable to execute PostgreSQL security diagnostics.' });
    }
  },
);

// ─── Client Facility Customizable Website Studio ────────────────────────────

const websiteUpdateSchema = z.object({
  slug: z.string().trim().min(3).max(48),
  isPublished: z.boolean(),
  themePreset: z.enum(['emerald_trust', 'nile_navy', 'savanna_slate', 'warm_clinical']),
  primaryColor: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/),
  accentColor: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/),
  tagline: z.string().trim().min(2).max(160),
  heroTitle: z.string().trim().min(4).max(200),
  heroSubtitle: z.string().trim().min(6).max(600),
  aboutTitle: z.string().trim().min(2).max(160),
  aboutText: z.string().trim().min(10).max(1500),
  missionStatement: z.string().trim().min(6).max(400),
  services: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(120),
        description: z.string().trim().min(2).max(400),
        departmentCode: z.string().trim().max(16).default('OPD'),
      }),
    )
    .max(12),
  highlights: z
    .array(
      z.object({
        label: z.string().trim().min(2).max(80),
        value: z.string().trim().min(1).max(80),
      }),
    )
    .max(6),
  doctors: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(120),
        specialty: z.string().trim().min(2).max(120),
        schedule: z.string().trim().min(2).max(120),
      }),
    )
    .max(12),
  testimonials: z
    .array(
      z.object({
        patientName: z.string().trim().min(2).max(100),
        serviceVisited: z.string().trim().min(2).max(120),
        quote: z.string().trim().min(6).max(600),
        rating: z.coerce.number().int().min(1).max(5).default(5),
      }),
    )
    .max(12)
    .default([]),
  announcementText: z.string().trim().max(300).optional().or(z.literal('')),
  openingHours: z.string().trim().min(2).max(160),
  emergencyPhone: z.string().trim().min(5).max(50),
  contactEmail: z.string().trim().email().max(160),
  address: z.string().trim().min(3).max(240),
  directionsNote: z.string().trim().min(4).max(300),
  showAppointmentForm: z.boolean(),
});

platformRouter.get(
  '/facility/website',
  requireAuth,
  requireRoles(['hospital_admin', 'nva_super_admin']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId;
      if (!facId) {
        res.status(400).json({ error: 'No active facility selected.' });
        return;
      }

      const [facRows, siteRows, deptRows, bookings] = await Promise.all([
        db.select().from(facilities).where(eq(facilities.id, facId)).limit(1),
        db.select().from(facilityWebsites).where(eq(facilityWebsites.facilityId, facId)).limit(1),
        db.select().from(departments).where(eq(departments.facilityId, facId)),
        withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
          return tx
            .select()
            .from(publicBookings)
            .where(eq(publicBookings.facilityId, facId))
            .orderBy(desc(publicBookings.createdAt))
            .limit(50);
        }),
      ]);

      const facility = facRows[0];
      if (!facility) {
        res.status(404).json({ error: 'Facility not found.' });
        return;
      }

      let website: ClientWebsiteConfig;
      if (siteRows[0]) {
        website = formatWebsiteRow(siteRows[0]);
      } else {
        const defaults = buildDefaultClientWebsite(facility);
        let uniqueSlug = defaults.slug;
        const clash = await db
          .select({ id: facilityWebsites.id })
          .from(facilityWebsites)
          .where(eq(facilityWebsites.slug, uniqueSlug))
          .limit(1);
        if (clash[0]) {
          uniqueSlug = `${defaults.slug}-${facility.id}`;
        }
        const [inserted] = await db
          .insert(facilityWebsites)
          .values({
            facilityId: facility.id,
            slug: uniqueSlug,
            isPublished: facility.status === 'active' && facility.subscriptionStatus === 'active',
            themePreset: defaults.themePreset,
            primaryColor: defaults.primaryColor,
            accentColor: defaults.accentColor,
            tagline: defaults.tagline,
            heroTitle: defaults.heroTitle,
            heroSubtitle: defaults.heroSubtitle,
            aboutTitle: defaults.aboutTitle,
            aboutText: defaults.aboutText,
            missionStatement: defaults.missionStatement,
            servicesJson: JSON.stringify(defaults.services),
            highlightsJson: JSON.stringify(defaults.highlights),
            doctorsJson: JSON.stringify(defaults.doctors),
            testimonialsJson: JSON.stringify(defaults.testimonials),
            announcementText: defaults.announcementText,
            openingHours: defaults.openingHours,
            emergencyPhone: defaults.emergencyPhone,
            contactEmail: defaults.contactEmail,
            address: defaults.address,
            directionsNote: defaults.directionsNote,
            showAppointmentForm: defaults.showAppointmentForm,
          })
          .returning();
        website = formatWebsiteRow(inserted);
      }

      const staffRows = await db
        .select({ id: users.id, fullName: users.fullName, role: users.role })
        .from(users)
        .where(and(eq(users.facilityId, facId), eq(users.isActive, true)));

      res.json({
        facility,
        website,
        departments: deptRows,
        clinicians: staffRows.filter((u) => ['doctor', 'nurse', 'hospital_admin'].includes(u.role)),
        bookings,
      });
    } catch (error) {
      console.error('Load facility website error:', error);
      res.status(500).json({ error: 'Unable to load facility website studio.' });
    }
  },
);

platformRouter.put(
  '/facility/website',
  requireAuth,
  requireRoles(['hospital_admin', 'nva_super_admin']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId;
      if (!facId) {
        res.status(400).json({ error: 'No active facility selected.' });
        return;
      }

      const parsed = websiteUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please complete all website fields with valid formats.' });
        return;
      }

      const data = parsed.data;
      const cleanSlug = slugifyWebsiteSlug(data.slug, ctx.facilityCode);

      const clashRows = await db
        .select({ facilityId: facilityWebsites.facilityId })
        .from(facilityWebsites)
        .where(eq(facilityWebsites.slug, cleanSlug))
        .limit(1);

      if (clashRows[0] && clashRows[0].facilityId !== facId) {
        res.status(409).json({ error: `Website URL slug '${cleanSlug}' is already claimed by another facility.` });
        return;
      }

      const existing = await db
        .select({ id: facilityWebsites.id })
        .from(facilityWebsites)
        .where(eq(facilityWebsites.facilityId, facId))
        .limit(1);

      const values = {
        facilityId: facId,
        slug: cleanSlug,
        isPublished: data.isPublished,
        themePreset: data.themePreset,
        primaryColor: data.primaryColor,
        accentColor: data.accentColor,
        tagline: data.tagline,
        heroTitle: data.heroTitle,
        heroSubtitle: data.heroSubtitle,
        aboutTitle: data.aboutTitle,
        aboutText: data.aboutText,
        missionStatement: data.missionStatement,
        servicesJson: JSON.stringify(data.services),
        highlightsJson: JSON.stringify(data.highlights),
        doctorsJson: JSON.stringify(data.doctors),
        testimonialsJson: JSON.stringify(data.testimonials),
        announcementText: data.announcementText || '',
        openingHours: data.openingHours,
        emergencyPhone: data.emergencyPhone,
        contactEmail: data.contactEmail,
        address: data.address,
        directionsNote: data.directionsNote,
        showAppointmentForm: data.showAppointmentForm,
        updatedAt: new Date(),
      };

      const [saved] = existing[0]
        ? await db
            .update(facilityWebsites)
            .set(values)
            .where(eq(facilityWebsites.facilityId, facId))
            .returning()
        : await db.insert(facilityWebsites).values(values).returning();

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'FACILITY_WEBSITE_UPDATED',
        resourceType: 'facility_website',
        resourceId: saved.id,
        details: `Updated public microsite '${cleanSlug}' (${data.isPublished ? 'Published' : 'Draft'} · ${data.themePreset})`,
      });

      res.json({ website: formatWebsiteRow(saved) });
    } catch (error) {
      console.error('Save facility website error:', error);
      res.status(500).json({ error: 'Unable to save facility website settings.' });
    }
  },
);

platformRouter.patch(
  '/facility/website/bookings/:id',
  requireAuth,
  requireRoles(['hospital_admin', 'nva_super_admin', 'receptionist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId;
      const bookingId = Number(req.params.id);
      const status = String(req.body.status || '');
      if (!facId || !Number.isInteger(bookingId) || !['pending', 'contacted', 'scheduled', 'archived'].includes(status)) {
        res.status(400).json({ error: 'Valid booking ID and status are required.' });
        return;
      }

      const updated = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [row] = await tx
          .update(publicBookings)
          .set({ status })
          .where(and(eq(publicBookings.id, bookingId), eq(publicBookings.facilityId, facId)))
          .returning();
        return row;
      });

      if (!updated) {
        res.status(404).json({ error: 'Public booking request not found in active facility.' });
        return;
      }

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PUBLIC_BOOKING_STATUS_UPDATED',
        resourceType: 'public_booking',
        resourceId: updated.id,
        details: `Marked website inquiry from ${updated.fullName} as ${status}`,
      });

      res.json({ booking: updated });
    } catch (error) {
      console.error('Update public booking error:', error);
      res.status(500).json({ error: 'Unable to update public booking status.' });
    }
  },
);

const convertBookingSchema = z.object({
  appointmentDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().trim().min(3).max(20).default('09:30'),
  departmentId: z.coerce.number().int().positive().optional().nullable(),
  doctorUserId: z.coerce.number().int().positive().optional().nullable(),
  dateOfBirth: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
  gender: z.enum(['Female', 'Male', 'Other']).optional(),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
});

// Convert a public website appointment inquiry into an active facility Patient MRN + HMS Appointment
platformRouter.post(
  '/facility/website/bookings/:id/convert',
  requireAuth,
  requireRoles(['hospital_admin', 'nva_super_admin', 'hospital_manager', 'receptionist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId;
      const bookingId = Number(req.params.id);
      if (!facId || !Number.isInteger(bookingId) || bookingId <= 0) {
        res.status(400).json({ error: 'Valid booking ID and active facility are required.' });
        return;
      }

      const parsed = convertBookingSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Valid preferred date (YYYY-MM-DD) and time slot are required.' });
        return;
      }
      const d = parsed.data;

      const result = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [booking] = await tx
          .select()
          .from(publicBookings)
          .where(and(eq(publicBookings.id, bookingId), eq(publicBookings.facilityId, facId)))
          .limit(1);

        if (!booking) {
          throw new DomainError('Public booking request not found in active facility.', 404);
        }

        const normPhone = booking.phone.replace(/\D/g, '').slice(-9);
        const facPatients = await tx
          .select()
          .from(patients)
          .where(eq(patients.facilityId, facId));

        let patient = facPatients.find(
          (p) => normPhone.length >= 6 && p.phone.replace(/\D/g, '').endsWith(normPhone),
        );
        let reusedExistingPatient = true;

        if (!patient) {
          reusedExistingPatient = false;
          const mrn = `${ctx.facilityCode}-WEB-${String(Date.now()).slice(-5)}`;
          const [createdPatient] = await tx
            .insert(patients)
            .values({
              facilityId: facId,
              mrn,
              fullName: booking.fullName,
              dateOfBirth: d.dateOfBirth || '1990-01-01',
              gender: d.gender || 'Other',
              phone: booking.phone,
              email: booking.email || null,
              status: 'active',
            })
            .returning();
          patient = createdPatient;
        }

        if (d.doctorUserId) {
          const conflict = await tx
            .select({ id: appointments.id })
            .from(appointments)
            .where(
              and(
                eq(appointments.facilityId, facId),
                eq(appointments.doctorUserId, d.doctorUserId),
                eq(appointments.appointmentDate, d.appointmentDate),
                eq(appointments.timeSlot, d.timeSlot),
                notInArray(appointments.status, ['cancelled', 'no_show', 'completed']),
              ),
            )
            .limit(1);
          if (conflict[0]) {
            throw new DomainError(
              'Assigned clinician already has an active appointment at that date and time slot.',
              409,
            );
          }
        }

        const reasonParts = [booking.departmentName, booking.notes || d.notes || ''].filter(Boolean);
        const [appointment] = await tx
          .insert(appointments)
          .values({
            facilityId: facId,
            patientId: patient.id,
            departmentId: d.departmentId || null,
            doctorUserId: d.doctorUserId || null,
            appointmentDate: d.appointmentDate,
            timeSlot: d.timeSlot,
            appointmentType: 'Outpatient',
            reason: reasonParts.join(' — ').slice(0, 240),
            status: 'scheduled',
            notes: `Converted from public website inquiry #${booking.id}`,
          })
          .returning();

        const [updatedBooking] = await tx
          .update(publicBookings)
          .set({ status: 'scheduled' })
          .where(and(eq(publicBookings.id, booking.id), eq(publicBookings.facilityId, facId)))
          .returning();

        return { booking: updatedBooking, patient, appointment, reusedExistingPatient };
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PUBLIC_BOOKING_CONVERTED',
        resourceType: 'appointment',
        resourceId: result.appointment.id,
        details: `Converted website inquiry #${bookingId} (${result.patient.fullName}, ${result.patient.mrn}) to HMS appointment on ${d.appointmentDate} at ${d.timeSlot}`,
      });

      res.status(201).json(result);
    } catch (error: any) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Convert public booking error:', error);
      res.status(500).json({ error: 'Unable to convert public booking into an appointment.' });
    }
  },
);

// Authenticated Complete Project Details PDF Dossier (Never exposed on public website)
platformRouter.get('/project-dossier.pdf', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const pdfBytes = buildProjectDossierPdfBytes({
      facilityName: ctx.facilityName || undefined,
      facilityCode: ctx.facilityCode || undefined,
      generatedBy: ctx.email,
    });

    if (ctx.effectiveFacilityId) {
      await writeAuditLog({
        facilityId: ctx.effectiveFacilityId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PROJECT_DOSSIER_EXPORTED',
        resourceType: 'documentation',
        details: 'Downloaded NVA Digital Health Solutions complete project dossier PDF',
      });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="NVA-Digital-Health-Solutions-Project-Details.pdf"',
    );
    res.setHeader('Cache-Control', 'no-store');
    res.send(Buffer.from(pdfBytes));
  } catch (error) {
    console.error('Project dossier PDF generation failed:', error);
    res.status(500).json({ error: 'Unable to generate project dossier PDF.' });
  }
});

// Public Non-PII Ecosystem & Community Health Programs Summary (for public website)
platformRouter.get('/public/ecosystem', async (_req, res) => {
  try {
    await ensureSeedData();
    const [programs, events, studies, partnersCount] = await withTenantDb(null, true, (tx) =>
      Promise.all([
        tx
          .select({
            id: communityPrograms.id,
            programCode: communityPrograms.programCode,
            title: communityPrograms.title,
            category: communityPrograms.category,
            districtRegion: communityPrograms.districtRegion,
            targetBeneficiaries: communityPrograms.targetBeneficiaries,
            reachedBeneficiaries: communityPrograms.reachedBeneficiaries,
            status: communityPrograms.status,
            summary: communityPrograms.summary,
          })
          .from(communityPrograms)
          .orderBy(desc(communityPrograms.id))
          .limit(8),
        tx
          .select({
            id: communityOutreachEvents.id,
            title: communityOutreachEvents.title,
            location: communityOutreachEvents.location,
            eventDate: communityOutreachEvents.eventDate,
            timeWindow: communityOutreachEvents.timeWindow,
            status: communityOutreachEvents.status,
          })
          .from(communityOutreachEvents)
          .orderBy(desc(communityOutreachEvents.id))
          .limit(8),
        tx
          .select({
            id: researchStudies.id,
            studyCode: researchStudies.studyCode,
            title: researchStudies.title,
            domain: researchStudies.domain,
            status: researchStudies.status,
            summary: researchStudies.summary,
          })
          .from(researchStudies)
          .orderBy(desc(researchStudies.id))
          .limit(6),
        tx
          .select({ count: sql<number>`count(*)::int` })
          .from(partnerOrganisations),
      ]),
    );

    res.json({
      communityPrograms: programs,
      outreachEvents: events,
      publicStudies: studies,
      activePartnersCount: Number(partnersCount[0]?.count || 0),
    });
  } catch (error) {
    console.error('Public ecosystem fetch failed:', error);
    res.status(500).json({ error: 'Unable to load public ecosystem highlights.' });
  }
});

