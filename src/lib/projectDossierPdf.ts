import { jsPDF } from 'jspdf';
import { ALL_ROLES, ROLE_DEFINITIONS } from './roles.ts';

export interface ProjectDossierOptions {
  facilityName?: string;
  facilityCode?: string;
  generatedBy?: string;
}

const COLORS = {
  forest: [18, 63, 48] as [number, number, number],
  emerald: [57, 134, 83] as [number, number, number],
  mintBg: [243, 247, 244] as [number, number, number],
  border: [199, 208, 204] as [number, number, number],
  body: [36, 51, 44] as [number, number, number],
  muted: [85, 102, 94] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
};

class DossierBuilder {
  public readonly doc: jsPDF;
  private y = 20;
  private readonly marginX = 16;
  private readonly pageWidth = 210;
  private readonly pageHeight = 297;
  private readonly contentWidth = 210 - 32;
  private readonly bottomLimit = 278;

  constructor() {
    this.doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  }

  public ensureSpace(requiredMm: number) {
    if (this.y + requiredMm > this.bottomLimit) {
      this.doc.addPage();
      this.y = 20;
    }
  }

  public addCover(options: ProjectDossierOptions) {
    // Top hero banner
    this.doc.setFillColor(...COLORS.forest);
    this.doc.rect(0, 0, this.pageWidth, 56, 'F');
    this.doc.setFillColor(...COLORS.emerald);
    this.doc.rect(0, 56, this.pageWidth, 2.5, 'F');

    this.doc.setTextColor(...COLORS.white);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(10);
    this.doc.text('NVA DIGITAL HEALTH SOLUTIONS', this.marginX, 18);

    this.doc.setFontSize(22);
    this.doc.text('Complete Project & System Dossier', this.marginX, 30);

    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(10.5);
    this.doc.text(
      'Multi-Tenant Hospital Management Information System (HMIS), EHR, Diagnostics, Billing & Client Web Platform',
      this.marginX,
      39,
      { maxWidth: this.contentWidth },
    );

    this.y = 68;

    // Metadata box
    const generatedAt = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
    const metaRows: Array<[string, string]> = [
      ['Platform Name', 'NVA Digital Health Solutions'],
      ['Document Scope', 'Architecture, Security, RBAC, 21 Modules, Database Schema, API & Operations'],
      ['Generated On', generatedAt],
      [
        'Active Workspace',
        options.facilityName
          ? `${options.facilityName}${options.facilityCode ? ` (${options.facilityCode})` : ''}`
          : 'Authenticated NVA Platform Workspace',
      ],
      ['Requested By', options.generatedBy || 'Authenticated Platform User'],
      ['Classification', 'Internal Authenticated Documentation (Zero Credentials Included)'],
    ];

    const boxHeight = metaRows.length * 7.5 + 8;
    this.doc.setFillColor(...COLORS.mintBg);
    this.doc.setDrawColor(...COLORS.border);
    this.doc.roundedRect(this.marginX, this.y, this.contentWidth, boxHeight, 2.5, 2.5, 'FD');

    let rowY = this.y + 7;
    for (const [k, v] of metaRows) {
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(9);
      this.doc.setTextColor(...COLORS.forest);
      this.doc.text(k, this.marginX + 5, rowY);

      this.doc.setFont('helvetica', 'normal');
      this.doc.setTextColor(...COLORS.body);
      const wrapped = this.doc.splitTextToSize(v, this.contentWidth - 52);
      this.doc.text(wrapped[0] || '', this.marginX + 46, rowY);
      rowY += 7.5;
    }

    this.y += boxHeight + 8;
  }

  public addSectionHeader(num: string, title: string) {
    this.ensureSpace(16);
    this.doc.setFillColor(...COLORS.mintBg);
    this.doc.setDrawColor(...COLORS.emerald);
    this.doc.rect(this.marginX, this.y, this.contentWidth, 8.5, 'F');
    this.doc.setFillColor(...COLORS.emerald);
    this.doc.rect(this.marginX, this.y, 2.5, 8.5, 'F');

    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(12);
    this.doc.setTextColor(...COLORS.forest);
    this.doc.text(`${num}. ${title}`, this.marginX + 5.5, this.y + 5.8);
    this.y += 12.5;
  }

  public addSubheading(title: string) {
    this.ensureSpace(10);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(10);
    this.doc.setTextColor(...COLORS.forest);
    this.doc.text(title, this.marginX, this.y);
    this.y += 5;
  }

  public addParagraph(text: string) {
    this.doc.setFont('helvetica', 'normal');
    this.doc.setFontSize(9.2);
    this.doc.setTextColor(...COLORS.body);
    const lines = this.doc.splitTextToSize(text, this.contentWidth);
    for (const line of lines) {
      this.ensureSpace(5);
      this.doc.text(line, this.marginX, this.y);
      this.y += 4.5;
    }
    this.y += 2;
  }

  public addBullets(items: Array<{ label?: string; text: string }>) {
    this.doc.setFontSize(9);
    for (const item of items) {
      const prefix = item.label ? `${item.label}: ` : '';
      const fullText = `${prefix}${item.text}`;
      const lines = this.doc.splitTextToSize(fullText, this.contentWidth - 6);
      this.ensureSpace(lines.length * 4.5 + 1.5);

      this.doc.setFillColor(...COLORS.emerald);
      this.doc.circle(this.marginX + 2, this.y - 1.2, 0.8, 'F');

      lines.forEach((line: string, idx: number) => {
        if (idx === 0 && item.label && line.startsWith(prefix)) {
          this.doc.setFont('helvetica', 'bold');
          this.doc.setTextColor(...COLORS.forest);
          this.doc.text(prefix, this.marginX + 5, this.y);
          const prefixW = this.doc.getTextWidth(prefix);
          this.doc.setFont('helvetica', 'normal');
          this.doc.setTextColor(...COLORS.body);
          this.doc.text(line.slice(prefix.length), this.marginX + 5 + prefixW, this.y);
        } else {
          this.doc.setFont('helvetica', 'normal');
          this.doc.setTextColor(...COLORS.body);
          this.doc.text(line, this.marginX + 5, this.y);
        }
        this.y += 4.5;
      });
      this.y += 1;
    }
    this.y += 1.5;
  }

  public addTable(headers: string[], rows: string[][], colWidths: number[]) {
    const padX = 2.5;
    const lineH = 4.1;

    const drawHeader = () => {
      this.ensureSpace(12);
      this.doc.setFillColor(...COLORS.forest);
      this.doc.rect(this.marginX, this.y, this.contentWidth, 7, 'F');
      this.doc.setFont('helvetica', 'bold');
      this.doc.setFontSize(8.3);
      this.doc.setTextColor(...COLORS.white);
      let x = this.marginX;
      headers.forEach((h, i) => {
        this.doc.text(h, x + padX, this.y + 4.8);
        x += colWidths[i];
      });
      this.y += 7;
    };

    drawHeader();

    rows.forEach((row, rIdx) => {
      const wrappedCols = row.map((cell, cIdx) =>
        this.doc.splitTextToSize(cell, Math.max(12, colWidths[cIdx] - padX * 2)),
      );
      const maxLines = Math.max(1, ...wrappedCols.map((w) => w.length));
      const rowHeight = maxLines * lineH + 3;

      if (this.y + rowHeight > this.bottomLimit) {
        this.doc.addPage();
        this.y = 20;
        drawHeader();
      }

      if (rIdx % 2 === 1) {
        this.doc.setFillColor(...COLORS.mintBg);
        this.doc.rect(this.marginX, this.y, this.contentWidth, rowHeight, 'F');
      }
      this.doc.setDrawColor(...COLORS.border);
      this.doc.rect(this.marginX, this.y, this.contentWidth, rowHeight, 'S');

      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(8.2);
      this.doc.setTextColor(...COLORS.body);

      let x = this.marginX;
      wrappedCols.forEach((lines, cIdx) => {
        lines.forEach((line: string, lIdx: number) => {
          if (cIdx === 0 && lIdx === 0) {
            this.doc.setFont('helvetica', 'bold');
            this.doc.setTextColor(...COLORS.forest);
          } else {
            this.doc.setFont('helvetica', 'normal');
            this.doc.setTextColor(...COLORS.body);
          }
          this.doc.text(line, x + padX, this.y + 4.2 + lIdx * lineH);
        });
        x += colWidths[cIdx];
      });

      this.y += rowHeight;
    });

    this.y += 5;
  }

  public finalizeFooters() {
    const totalPages = this.doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      this.doc.setPage(p);
      this.doc.setDrawColor(...COLORS.border);
      this.doc.line(this.marginX, 284, this.pageWidth - this.marginX, 284);

      this.doc.setFont('helvetica', 'normal');
      this.doc.setFontSize(8);
      this.doc.setTextColor(...COLORS.muted);
      this.doc.text(
        'NVA Digital Health Solutions · Authenticated Project Dossier',
        this.marginX,
        289,
      );
      this.doc.text(
        `Page ${p} of ${totalPages}`,
        this.pageWidth - this.marginX,
        289,
        { align: 'right' },
      );
    }
  }
}

export function buildProjectDossierPdfBytes(options: ProjectDossierOptions = {}): Uint8Array {
  const b = new DossierBuilder();
  b.addCover(options);

  // 1. Executive Summary
  b.addSectionHeader('1', 'Executive Summary & Product Vision');
  b.addParagraph(
    'NVA Digital Health Solutions is a multi-tenant, production-hardened healthcare software platform combining a Hospital Management Information System (HMIS), Electronic Health Records (EHR), Pharmacy & Supply Chain, Laboratory Information Management System (LIMS), Diagnostic Radiology (RIS), Billing & Insurance Claims, Telemedicine, Patient Self-Service Portal, and a Hospital Website Studio under one commercial umbrella.',
  );
  b.addBullets([
    {
      label: 'Commercial Multi-Tenancy',
      text: 'Healthcare organisations and multi-branch hospital groups subscribe on configurable tiers (NVA Basic, NVA Professional, NVA Enterprise) with enforced branch and active-user seat quotas.',
    },
    {
      label: 'Public vs. Authenticated Boundary',
      text: 'The public website (/ , /facilities/:code) strictly serves marketing pages, demo/registration requests, and public facility microsite appointment bookings. All internal system workflows, clinical records, APIs, and architecture documentation require authenticated sessions.',
    },
    {
      label: 'Dual Operating Resilience',
      text: 'Runs on Cloud SQL PostgreSQL + Firebase Authentication + Cloud Firestore in production, while offering an explicit in-browser local sandbox fallback for offline evaluation when cloud backend credentials are not attached.',
    },
  ]);

  // 2. Technology Stack & Architecture
  b.addSectionHeader('2', 'System Architecture & Technology Stack');
  b.addTable(
    ['Layer', 'Technology & Implementation'],
    [
      [
        'Frontend SPA',
        'React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Recharts analytics, Three.js 3D hero visuals, jsPDF document generation, and Progressive Web App (PWA) manifest + icons.',
      ],
      [
        'Backend Runtime',
        'Node.js + Express (`server.ts` via `tsx`), Zod schema validation, express-rate-limit (`apiGeneralLimiter`, `apiMutationLimiter`), security headers (HSTS, nosniff, Referrer-Policy, Permissions-Policy), and graceful pool shutdown.',
      ],
      [
        'Relational Database',
        'Google Cloud SQL (PostgreSQL) managed via Drizzle ORM (`src/db/schema.ts`, 48 tables total), with PostgreSQL Row-Level Security (`tenant_isolation_policy`) active across all 35 tenant-scoped tables.',
      ],
      [
        'Auth & Cloud Sync',
        'Firebase Authentication (Google Sign-In + server-side `firebase-admin` `verifyIdToken` verification) and Cloud Firestore (`users/{uid}/preferences/workspace`) for cross-device sidebar/filter workspace sync.',
      ],
      [
        'Interoperability',
        'HL7 FHIR R4 patient clinical bundle JSON export, facility JSON backup snapshot, CSV audit log export, PACS/DICOMweb URL routing, and SSRF-validated outbound reminder webhook integration.',
      ],
    ],
    [42, 136],
  );

  // 3. Security, Multi-Tenancy & Compliance Controls
  b.addSectionHeader('3', 'Security, Multi-Tenancy & Governance Controls');
  b.addBullets([
    {
      label: 'Row-Level Security (RLS)',
      text: 'Every tenant database transaction runs through `withTenantDb(facilityId, isSuperAdmin, fn)`, setting PostgreSQL session variables (`app.current_facility_id`, `app.is_super_admin`) enforced by `tenant_isolation_policy` across all 35 tenant tables.',
    },
    {
      label: 'Zero Public System Exposure',
      text: 'Internal system workflows, API diagnostics, and project documentation are strictly blocked for unauthenticated visitors and only accessible inside the authenticated workspace after Firebase verification.',
    },
    {
      label: 'Immutable Audit Trail',
      text: 'All sensitive actions (clinical note sign-offs & amendments, lab verification, prescription dispensing, refunds, EOD cashier closeouts, RBAC overrides, facility status changes, and timed support windows) write immutable entries to `audit_logs`.',
    },
    {
      label: 'Network & Request Hardening',
      text: 'Outbound reminder webhooks (`NVA_REMINDER_WEBHOOK_URL`) pass DNS + private IP SSRF checks (`resolveSafeWebhookUrl`) before dispatch. Malformed JSON payloads and unhandled exceptions are sanitized with zero stack-trace leakage in production.',
    },
    {
      label: 'Timed Diagnostic Access',
      text: 'Support tickets allow NVA Super Admins to grant time-limited (1–24 hour), audited support windows rather than unrestricted patient record browsing.',
    },
  ]);

  // 4. Role-Based Access Control (14 Roles)
  b.addSectionHeader('4', `Role-Based Access Control (${ALL_ROLES.length} Roles)`);
  b.addParagraph(
    'Access is governed by 14 defined roles plus per-user custom module overrides (`grantModules` / `revokeModules`) managed by Hospital Administrators. Super Admins also have a non-destructive role & facility switcher for platform QA.',
  );
  b.addTable(
    ['Role', 'Category', 'Assigned Modules'],
    ALL_ROLES.map((r) => [
      `${r.label}\n(${r.id})`,
      r.category,
      r.modules.join(', '),
    ]),
    [46, 32, 100],
  );

  // 5. Complete Module Inventory (21 Modules)
  b.addSectionHeader('5', 'Complete Platform Module Inventory (21 Modules)');
  b.addTable(
    ['Module Key', 'Workspace Area & Key Capabilities'],
    [
      [
        'super_admin',
        'NVA Commercial Platform Console: multi-org facility onboarding & branch attachment, package pricing/limits editor, renewals, status suspension, open support approvals, and live PostgreSQL RLS & tenant isolation diagnostics.',
      ],
      [
        'nva_website',
        'NVA Public Website CMS: live editor for NVA landing headlines, service pillars, pricing presentation, and incoming hospital demo/onboarding inquiries with one-click conversion into tenant facilities.',
      ],
      [
        'dashboard',
        'Executive Operational Dashboard: real-time KPIs for active patients, scheduled visits, occupied beds, pending labs, monthly collections, low-stock alerts, and Firestore-synced layout/filter state.',
      ],
      [
        'patients',
        'Patient Master Index & Registration: MRN auto-generation, duplicate screening (phone/name/DOB similarity), emergency contacts, demographics, and profile updates.',
      ],
      [
        'appointments',
        'Outpatient Scheduling & Queue: department/doctor conflict detection, check-in/triage/completion transitions, and automated appointment reminder preview & dispatch.',
      ],
      [
        'admissions',
        'Inpatient Wards, Bed Board & Shift Handover: ward/bed setup, admit/transfer/discharge lifecycle, and printable Shift Handover & Ward Bed Board Briefing aggregating LOS, abnormal vitals flags, and pending meds.',
      ],
      [
        'ehr',
        'Electronic Health Records: SOAP clinical encounters, doctor digital sign-off locking, post-sign signed clinical amendments, vitals charting, ICD-10/clinical diagnoses, allergies, and prescriptions.',
      ],
      [
        'pharmacy',
        'Pharmacy & Stock Control: medicine catalogue, batch lot/expiry tracking, quarantine of expired stock, supplier purchase orders & goods receiving, stock adjustments, and prescription dispensing.',
      ],
      [
        'laboratory',
        'Laboratory Information System (LIMS): lab test catalogue, order intake, specimen barcode accessioning, result entry with reference flags, two-step senior scientist verification, and QC logs.',
      ],
      [
        'radiology',
        'Diagnostic Imaging (RIS): X-Ray, Ultrasound, CT, and MRI worklists, PACS/DICOM study references, radiologist narrative reporting, and printable study reports.',
      ],
      [
        'billing',
        'Billing, Cashiering & EOD Closeout: service tariff catalogue, itemized invoices, split payments (Cash, Card, MTN MoMo, Airtel Money, Bank Transfer), receipts, refunds, and EOD Cashier & MoMo Reconciliation closeouts.',
      ],
      [
        'insurance',
        'Health Insurance & Claims: insurer registry, member policy eligibility tracking, itemized claim submission, and automated reimbursement settlement workflows.',
      ],
      [
        'telemedicine',
        'Virtual Consultations: scheduled video session management, provider status tracking, and persistent session chat messaging between clinician and patient.',
      ],
      [
        'reports',
        'Financial & Clinical Analytics: revenue trends, aged A/R buckets, EOD reconciliation history, department performance charts, and printable/CSV exports.',
      ],
      [
        'notifications',
        'Alerts & Patient Reminders: automated facility metric scans (low stock, near-expiry batches, unverified labs, overdue invoices) plus SMS/Email appointment & lab-ready reminder dispatch with same-day deduplication.',
      ],
      [
        'patient_portal',
        'Patient Self-Service Portal: authenticated personal view of upcoming appointments, released verified lab results, active prescriptions, and itemized invoices.',
      ],
      [
        'staff',
        'Staff Directory & Custom RBAC: invite staff by email, assign/update roles, configure per-user module grants/revocations, and enforce package user seat limits.',
      ],
      [
        'website',
        'Hospital Microsite Studio: per-facility public microsite builder (/facilities/:code) with hero copy, services, gallery, inquiry inbox, and one-click conversion of public bookings into HMS patients & appointments.',
      ],
      [
        'settings',
        'Facility Settings & Interoperability: facility profile, currency (UGX/KES/USD), SMS/MoMo/PACS/telemedicine non-secret routing config, HL7 FHIR R4 bundle export, and facility JSON backup.',
      ],
      [
        'subscription',
        'Commercial Plan & Quota Monitor: live view of active package tier, renewal expiry countdown, branch usage, and active staff seat utilization.',
      ],
      [
        'support',
        'Support & Audit Compliance: submit NVA technical support requests, track timed diagnostic access windows, search immutable facility audit trails, and export CSV logs.',
      ],
    ],
    [36, 142],
  );

  // 6. Database Schema (PostgreSQL + Firestore)
  b.addSectionHeader('6', 'Database Schema Summary (PostgreSQL + Firestore)');
  b.addParagraph(
    'Cloud SQL PostgreSQL stores 48 normalized tables defined in Drizzle ORM, organized across 8 functional domains. Thirty-five tenant-owned tables carry a mandatory `facility_id` foreign key and PostgreSQL Row-Level Security enforcement.',
  );
  b.addTable(
    ['Domain', 'Tables Included'],
    [
      [
        'Platform & Tenancy',
        'subscription_packages, organisations, facilities, subscriptions, departments, users, staff_invitations, support_requests, audit_logs, system_configurations',
      ],
      [
        'Patients & HMS',
        'patients, appointments, wards, beds, admissions',
      ],
      [
        'Electronic Health Record',
        'clinical_encounters, clinical_amendments, vital_signs, diagnoses, allergies',
      ],
      [
        'Pharmacy & Procurement',
        'suppliers, medicines, medicine_batches, stock_movements, prescriptions, purchase_orders, purchase_order_items',
      ],
      [
        'Laboratory (LIMS)',
        'lab_tests, lab_orders, specimens, lab_results, lab_qc_records',
      ],
      [
        'Billing, EOD & Insurance',
        'service_catalogue, invoices, invoice_items, payments, refunds, cashier_reconciliations, insurance_providers, insurance_policies, insurance_claims',
      ],
      [
        'Imaging, Telemed & Alerts',
        'imaging_requests, telemedicine_sessions, telemedicine_messages, notifications',
      ],
      [
        'Public Web & Lead Capture',
        'facility_websites, public_bookings, public_contact_inquiries',
      ],
      [
        'Cloud Firestore (Sync)',
        'users/{uid}/preferences/workspace (cross-device UI state), test/connection (health check)',
      ],
    ],
    [46, 132],
  );

  // 7. API Surface & Route Architecture
  b.addSectionHeader('7', 'API Surface & Route Architecture');
  b.addParagraph(
    'All `/api/*` endpoints pass through rate limiting (`apiGeneralLimiter` and stricter `apiMutationLimiter`) and enforce Bearer Firebase JWT verification (`requireAuth`) plus role gating (`requireRoles`), except explicit health and public marketing endpoints.',
  );
  b.addTable(
    ['Route Group', 'Key Endpoints & Responsibilities'],
    [
      [
        'Public & Health',
        'GET /api/health (DB probe), GET /api/public/nva-site, POST /api/public/nva-inquiries, GET /api/public/facility-site/:code, POST /api/public/facility-site/:code/bookings',
      ],
      [
        'Auth & Workspace',
        'GET /api/auth/me, GET /api/project-dossier.pdf, GET /api/dashboard/summary, GET/PUT /api/facility/settings, GET/PUT /api/facility/integrations, GET /api/fhir/Patient/:id, GET /api/facility/export',
      ],
      [
        'Super Admin & CMS',
        'GET /api/super-admin/overview, POST/PATCH /api/super-admin/facilities, POST /api/super-admin/facilities/:id/renew, PATCH /api/super-admin/packages/:id, POST /api/super-admin/support/:id/grant-access, POST /api/super-admin/diagnostics/verify, PUT /api/super-admin/nva-site',
      ],
      [
        'HMS & Ward Operations',
        'GET/POST/PATCH /api/patients, GET/POST /api/departments, GET/POST/PATCH/DELETE /api/staff, GET/POST/PATCH /api/appointments, GET/POST /api/admissions (admit, transfer, discharge, ward/bed creation), GET /api/admissions/shift-briefing',
      ],
      [
        'EHR & LIMS',
        'GET /api/ehr/patient/:id, POST /api/ehr/encounters, PATCH /api/ehr/encounters/:id/sign, POST /api/ehr/encounters/:id/amendments, POST /api/ehr/vitals|diagnoses|allergies|prescriptions, GET /api/lab/overview, POST /api/lab/orders|specimens|results|verify, GET/POST /api/lab/qc',
      ],
      [
        'Pharmacy & Procurement',
        'GET /api/pharmacy/overview, POST /api/pharmacy/medicines|batches|dispense|adjust, PATCH /api/pharmacy/batches/:id/quarantine, GET/POST /api/pharmacy/purchase-orders, POST /api/pharmacy/purchase-orders/:id/receive',
      ],
      [
        'Billing, MoMo & EOD',
        'GET /api/billing/overview, POST /api/billing/catalogue|invoices|invoices/:id/payments|invoices/:id/refunds, GET /api/billing/reconciliation, POST /api/billing/reconciliation/close',
      ],
      [
        'RIS, Insurance, Telemed & Reminders',
        'GET/POST /api/radiology/requests|report, GET/POST /api/insurance/overview|providers|policies|claims, GET/POST /api/telemedicine/sessions|messages, POST /api/notifications/scan, GET /api/notifications/reminders/candidates, POST /api/notifications/reminders/dispatch',
      ],
    ],
    [44, 134],
  );

  // 8. Deployment & Production Operations
  b.addSectionHeader('8', 'Deployment, Environment & Operational Runbook');
  b.addBullets([
    {
      label: 'Runtime Configuration',
      text: 'Server binds port 3000 (`0.0.0.0:3000`) with `NODE_ENV=production`, serving built Vite assets from `dist/` with immutable hashed asset caching and `no-store` SPA fallback.',
    },
    {
      label: 'Environment Variables (No Secrets in Client)',
      text: 'Server-only variables: `SQL_HOST`, `SQL_PORT`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `DB_SSL`, `DB_POOL_MAX`, `FIREBASE_PROJECT_ID`, `NVA_REMINDER_WEBHOOK_URL`. Public client config lives in `firebase-applet-config.json` / `VITE_FIREBASE_*`.',
    },
    {
      label: 'RLS Post-Migration Rule',
      text: 'Whenever schema migrations (`drizzle-kit push`) run against Cloud SQL, verify all 35 tenant tables retain `ROW LEVEL SECURITY` and `tenant_isolation_policy` via the Super Admin diagnostics check (`POST /api/super-admin/diagnostics/verify`).',
    },
    {
      label: 'Role Definitions Snapshot',
      text: `Platform RBAC ships with ${Object.keys(ROLE_DEFINITIONS).length} preconfigured healthcare, finance, diagnostic, administrative, and patient portal roles.`,
    },
  ]);

  b.finalizeFooters();
  const arrayBuffer = b.doc.output('arraybuffer');
  return new Uint8Array(arrayBuffer);
}

export function triggerBrowserPdfDownload(bytes: Uint8Array, filename = 'NVA-Digital-Health-Solutions-Project-Details.pdf') {
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
