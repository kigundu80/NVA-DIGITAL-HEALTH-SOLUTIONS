export interface AllergyRecord {
  allergen?: string | null;
  severity?: string | null;
  reaction?: string | null;
}

export interface MedicineRef {
  name?: string | null;
  genericName?: string | null;
  generic_name?: string | null;
  category?: string | null;
}

export interface AllergyConflict {
  allergen: string;
  severity: string;
  reason: string;
}

const DRUG_CLASS_GROUPS: Array<{ label: string; keywords: string[] }> = [
  {
    label: 'Beta-lactam / Penicillin class',
    keywords: [
      'penicillin',
      'amoxicillin',
      'ampicillin',
      'amoxiclav',
      'augmentin',
      'cloxacillin',
      'flucloxacillin',
      'piperacillin',
      'benzylpenicillin',
      'benzathine',
    ],
  },
  {
    label: 'Cephalosporin class',
    keywords: ['cephalosporin', 'ceftriaxone', 'cefixime', 'cephalexin', 'cefuroxime', 'cefazolin', 'cefotaxime'],
  },
  {
    label: 'Sulfonamide (Sulfa) class',
    keywords: [
      'sulfa',
      'sulfonamide',
      'cotrimoxazole',
      'co-trimoxazole',
      'sulfamethoxazole',
      'trimethoprim',
      'septrin',
      'sulfadoxine',
      'fansidar',
    ],
  },
  {
    label: 'NSAID / Aspirin class',
    keywords: [
      'nsaid',
      'aspirin',
      'ibuprofen',
      'diclofenac',
      'naproxen',
      'indomethacin',
      'ketorolac',
      'piroxicam',
      'celecoxib',
      'meloxicam',
    ],
  },
  {
    label: 'Macrolide antibiotic class',
    keywords: ['macrolide', 'azithromycin', 'erythromycin', 'clarithromycin'],
  },
  {
    label: 'Fluoroquinolone class',
    keywords: ['quinolone', 'fluoroquinolone', 'ciprofloxacin', 'levofloxacin', 'ofloxacin', 'moxifloxacin'],
  },
  {
    label: 'Tetracycline class',
    keywords: ['tetracycline', 'doxycycline', 'minocycline'],
  },
  {
    label: 'Aminoglycoside class',
    keywords: ['aminoglycoside', 'gentamicin', 'amikacin', 'streptomycin'],
  },
];

function tokenizeMedicalText(val: string): string[] {
  return val
    .toLowerCase()
    .split(/[^a-z0-9-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 4);
}

export function checkMedicineAllergyConflict(
  medicine: MedicineRef | null | undefined,
  patientAllergies: AllergyRecord[] = [],
  medicalAlertsText?: string | null,
): AllergyConflict | null {
  if (!medicine) return null;
  const medText = [
    medicine.name ?? '',
    medicine.genericName ?? medicine.generic_name ?? '',
    medicine.category ?? '',
  ]
    .join(' ')
    .toLowerCase();

  if (!medText.trim()) return null;

  const candidates: Array<{ allergen: string; severity: string }> = [
    ...patientAllergies
      .filter((a) => a.allergen && String(a.allergen).trim().length > 0)
      .map((a) => ({
        allergen: String(a.allergen).trim(),
        severity: String(a.severity || 'Moderate'),
      })),
  ];

  if (medicalAlertsText && medicalAlertsText.trim().length > 0) {
    candidates.push({
      allergen: medicalAlertsText.trim(),
      severity: 'Alert',
    });
  }

  for (const cand of candidates) {
    const lowerAllergen = cand.allergen.toLowerCase();

    // 1. Direct token match against medicine name / generic name
    const tokens = tokenizeMedicalText(lowerAllergen);
    for (const tok of tokens) {
      if (medText.includes(tok)) {
        return {
          allergen: cand.allergen,
          severity: cand.severity,
          reason: `Matches documented patient allergen "${cand.allergen}" (${cand.severity}).`,
        };
      }
    }

    // 2. Cross-reactive therapeutic class check
    for (const group of DRUG_CLASS_GROUPS) {
      const allergenInGroup = group.keywords.some((kw) => lowerAllergen.includes(kw));
      const medInGroup = group.keywords.some((kw) => medText.includes(kw));
      if (allergenInGroup && medInGroup) {
        return {
          allergen: cand.allergen,
          severity: cand.severity,
          reason: `Cross-reactivity risk in ${group.label} with documented allergen "${cand.allergen}" (${cand.severity}).`,
        };
      }
    }
  }

  return null;
}

export interface VitalsFlag {
  label: string;
  tone: 'danger' | 'warning';
}

export function evaluateVitalsFlags(v: any): VitalsFlag[] {
  if (!v) return [];
  const flags: VitalsFlag[] = [];
  const temp = Number(v.temperatureC ?? v.temperature_c);
  const sys = Number(v.bpSystolic ?? v.bp_systolic);
  const dia = Number(v.bpDiastolic ?? v.bp_diastolic);
  const hr = Number(v.heartRateBpm ?? v.heart_rate_bpm);
  const spo2 = Number(v.spo2Percent ?? v.spo2_percent);

  if (spo2 > 0 && spo2 < 94) {
    flags.push({ label: `Low SpO2 (${spo2}%)`, tone: 'danger' });
  }
  if (temp >= 38.0) {
    flags.push({ label: `Febrile (${temp} °C)`, tone: temp >= 39.5 ? 'danger' : 'warning' });
  } else if (temp > 0 && temp < 35.5) {
    flags.push({ label: `Hypothermia (${temp} °C)`, tone: 'warning' });
  }
  if (sys >= 140 || dia >= 90) {
    flags.push({
      label: `Elevated BP (${sys || '?'}/${dia || '?'})`,
      tone: sys >= 160 || dia >= 100 ? 'danger' : 'warning',
    });
  } else if (sys > 0 && sys < 90) {
    flags.push({ label: `Hypotensive (${sys}/${dia || '?'})`, tone: 'danger' });
  }
  if (hr >= 110) {
    flags.push({ label: `Tachycardia (${hr} bpm)`, tone: 'warning' });
  } else if (hr > 0 && hr < 50) {
    flags.push({ label: `Bradycardia (${hr} bpm)`, tone: 'warning' });
  }

  return flags;
}
