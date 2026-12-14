/**
 * AICTE Application Validation Engine - SIH26261
 * Core mathematical norms, rule definitions, and entity extraction logic
 */

export type ProgrammeType = 'Engineering' | 'MBA' | 'Polytechnic';

export interface AICTENorms {
  students_per_faculty: number;
  builtup_sqm_per_60_intake: number;
  pcs_per_intake_seat: number;
}

export const AICTE_NORMS: Record<ProgrammeType, AICTENorms> = {
  Engineering: {
    students_per_faculty: 15,
    builtup_sqm_per_60_intake: 10000,
    pcs_per_intake_seat: 1.0,
  },
  MBA: {
    students_per_faculty: 15,
    builtup_sqm_per_60_intake: 2000,
    pcs_per_intake_seat: 0.5,
  },
  Polytechnic: {
    students_per_faculty: 20,
    builtup_sqm_per_60_intake: 5000,
    pcs_per_intake_seat: 1.0,
  },
};

export interface ExtractedDocFields {
  inst: string | null;
  trust: string | null;
  prog: string | null;
  intake: number;
  fac: number;
  sqm: number;
  pc: number;
  validTo: string | null;
  surp: number;
  // extra metadata optional for arithmetic check
  income?: number;
  expenditure?: number;
}

export interface ExtractedEntities {
  soc_reg: ExtractedDocFields;
  land_doc: ExtractedDocFields;
  bldg_plan: ExtractedDocFields;
  fire_cert: ExtractedDocFields;
  affil_let: ExtractedDocFields;
  fac_list: ExtractedDocFields;
  infra_stmt: ExtractedDocFields;
  audit_fin: ExtractedDocFields;
  app_aff: ExtractedDocFields;
}

export interface RuleCheck {
  rule: 'R001' | 'R002' | 'R003' | 'R004' | 'R008' | 'R014';
  title: string;
  st: 'pass' | 'fail';
  exp: string;
  found: string;
  pts: number;
  details?: string;
}

export interface ValidationOutput {
  score: number;
  checks: RuleCheck[];
  ex: {
    soc_reg: ExtractedDocFields;
    land_doc: ExtractedDocFields;
    bldg_plan: ExtractedDocFields;
    fire_cert: ExtractedDocFields;
    affil_let: ExtractedDocFields;
    fac_list: ExtractedDocFields;
    infra_stmt: ExtractedDocFields;
    audit_fin: ExtractedDocFields;
    app_aff: ExtractedDocFields;
  };
}

export function createEmptyDoc(): ExtractedDocFields {
  return {
    inst: null,
    trust: null,
    prog: null,
    intake: 0,
    fac: 0,
    sqm: 0,
    pc: 0,
    validTo: null,
    surp: 0,
  };
}

export function createEmptyEntities(): ExtractedEntities {
  return {
    soc_reg: createEmptyDoc(),
    land_doc: createEmptyDoc(),
    bldg_plan: createEmptyDoc(),
    fire_cert: createEmptyDoc(),
    affil_let: createEmptyDoc(),
    fac_list: createEmptyDoc(),
    infra_stmt: createEmptyDoc(),
    audit_fin: createEmptyDoc(),
    app_aff: createEmptyDoc(),
  };
}

/**
 * Normalizes programme name to one of Engineering, MBA, Polytechnic
 */
export function resolveProgramme(rawProg?: string | null): ProgrammeType {
  if (!rawProg) return 'Engineering';
  const lower = rawProg.toLowerCase();
  if (lower.includes('mba') || lower.includes('management') || lower.includes('pgdm')) {
    return 'MBA';
  }
  if (lower.includes('polytechnic') || lower.includes('diploma')) {
    return 'Polytechnic';
  }
  return 'Engineering';
}

/**
 * Robust date parser to determine if date is on or after Jan 1, 2026
 */
export function parseDateToISO(dateStr: string | null): string | null {
  if (!dateStr || dateStr === 'null') return null;
  const clean = dateStr.trim();
  
  // Try standard Date parsing
  const d = new Date(clean);
  if (!isNaN(d.getTime())) {
    return d.toISOString().split('T')[0];
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = clean.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const year = dmyMatch[3];
    return `${year}-${month}-${day}`;
  }

  // YYYY-MM-DD
  const ymdMatch = clean.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (ymdMatch) {
    const year = ymdMatch[1];
    const month = ymdMatch[2].padStart(2, '0');
    const day = ymdMatch[3].padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  return clean;
}

export function isFireCertValid(validToStr: string | null): boolean {
  if (!validToStr || validToStr === 'null') return false;
  const iso = parseDateToISO(validToStr);
  if (!iso) return false;

  const target = new Date('2026-01-01T00:00:00Z');
  const actual = new Date(iso + 'T00:00:00Z');
  if (isNaN(actual.getTime())) {
    // Check if year is >= 2026
    const yearMatch = validToStr.match(/\b(20\d{2})\b/);
    if (yearMatch) {
      return parseInt(yearMatch[1], 10) >= 2026;
    }
    return false;
  }
  return actual.getTime() >= target.getTime();
}

/**
 * AICTE Mathematical Evaluation
 */
export function evaluateAICTERules(ex: ExtractedEntities, forcedProg?: ProgrammeType): ValidationOutput {
  // 1. Determine Programme: search all docs or use forcedProg
  let detectedProg: ProgrammeType = forcedProg || 'Engineering';
  if (!forcedProg) {
    const allProgs = [
      ex.app_aff.prog,
      ex.affil_let.prog,
      ex.soc_reg.prog,
      ex.bldg_plan.prog,
      ex.infra_stmt.prog,
    ].filter(Boolean);
    if (allProgs.length > 0) {
      detectedProg = resolveProgramme(allProgs[0]);
    }
  }

  const norms = AICTE_NORMS[detectedProg] || AICTE_NORMS.Engineering;

  // 2. Aggregate or extract institutional metrics across docs
  // Total Intake: prioritize affil_let -> app_aff -> max across all
  const intakes = [
    ex.affil_let.intake,
    ex.app_aff.intake,
    ex.soc_reg.intake,
    ex.bldg_plan.intake,
    ex.fac_list.intake,
    ex.infra_stmt.intake,
  ].filter((n) => typeof n === 'number' && n > 0);
  const totalIntake = intakes.length > 0 ? Math.max(...intakes) : 0;

  // Total Faculty: prioritize fac_list -> max
  const facs = [
    ex.fac_list.fac,
    ex.app_aff.fac,
    ex.affil_let.fac,
  ].filter((n) => typeof n === 'number' && n > 0);
  const totalFaculty = facs.length > 0 ? Math.max(...facs) : (ex.fac_list.fac || 0);

  // Builtup Area sqm: prioritize bldg_plan -> infra_stmt -> land_doc
  const areas = [
    ex.bldg_plan.sqm,
    ex.infra_stmt.sqm,
    ex.land_doc.sqm,
  ].filter((n) => typeof n === 'number' && n > 0);
  const totalAreaSqm = areas.length > 0 ? Math.max(...areas) : (ex.bldg_plan.sqm || 0);

  // Total PCs: prioritize infra_stmt -> app_aff
  const pcs = [
    ex.infra_stmt.pc,
    ex.app_aff.pc,
  ].filter((n) => typeof n === 'number' && n > 0);
  const totalPCs = pcs.length > 0 ? Math.max(...pcs) : (ex.infra_stmt.pc || 0);

  // Fire Cert Date
  const fireValidTo = ex.fire_cert.validTo || null;

  // Trust Names
  const trustSoc = ex.soc_reg.trust?.trim() || '';
  const trustLand = ex.land_doc.trust?.trim() || '';

  // Financials
  const surplus = typeof ex.audit_fin.surp === 'number' ? ex.audit_fin.surp : 0;
  const income = typeof ex.audit_fin.income === 'number' ? ex.audit_fin.income : 0;
  const expenditure = typeof ex.audit_fin.expenditure === 'number' ? ex.audit_fin.expenditure : 0;

  const checks: RuleCheck[] = [];

  // R001: Total Faculty must be >= ceil(Total Intake / norms.students_per_faculty). Penalty: 30 pts.
  const reqFaculty = Math.ceil(totalIntake / norms.students_per_faculty);
  const r001Pass = totalFaculty >= reqFaculty;
  checks.push({
    rule: 'R001',
    title: 'Faculty Student Ratio',
    st: r001Pass ? 'pass' : 'fail',
    exp: `>= ${reqFaculty}`,
    found: `${totalFaculty}`,
    pts: r001Pass ? 0 : 30,
    details: `Intake: ${totalIntake}, Norm: 1:${norms.students_per_faculty} (${detectedProg}), Required: ceil(${totalIntake}/${norms.students_per_faculty}) = ${reqFaculty}`,
  });

  // R002: Area sqm must be >= (norms.builtup_sqm_per_60_intake * Total Intake) / 60. Penalty: 30 pts.
  const reqArea = Math.round((norms.builtup_sqm_per_60_intake * totalIntake) / 60);
  const r002Pass = totalAreaSqm >= reqArea;
  checks.push({
    rule: 'R002',
    title: 'Builtup Area',
    st: r002Pass ? 'pass' : 'fail',
    exp: `>= ${reqArea}`,
    found: `${totalAreaSqm}`,
    pts: r002Pass ? 0 : 30,
    details: `Intake: ${totalIntake}, Norm: ${norms.builtup_sqm_per_60_intake} sqm/60 intake, Required: (${norms.builtup_sqm_per_60_intake} * ${totalIntake}) / 60 = ${reqArea} sqm`,
  });

  // R003: Total PCs must be >= ceil(Total Intake * norms.pcs_per_intake_seat). Penalty: 25 pts.
  const reqPCs = Math.ceil(totalIntake * norms.pcs_per_intake_seat);
  const r003Pass = totalPCs >= reqPCs;
  checks.push({
    rule: 'R003',
    title: 'PC Ratio',
    st: r003Pass ? 'pass' : 'fail',
    exp: `>= ${reqPCs}`,
    found: `${totalPCs}`,
    pts: r003Pass ? 0 : 25,
    details: `Intake: ${totalIntake}, Norm: ${norms.pcs_per_intake_seat} PC/seat, Required: ceil(${totalIntake} * ${norms.pcs_per_intake_seat}) = ${reqPCs}`,
  });

  // R004: Fire Certificate Valid Till date must be >= Jan 1, 2026. Penalty: 35 pts.
  const r004Pass = isFireCertValid(fireValidTo);
  checks.push({
    rule: 'R004',
    title: 'Fire Cert Valid',
    st: r004Pass ? 'pass' : 'fail',
    exp: '>= Jan 1, 2026',
    found: fireValidTo || 'null',
    pts: r004Pass ? 0 : 35,
    details: `Validity date parsed: ${fireValidTo ? parseDateToISO(fireValidTo) : 'Missing/null'}. Must be on or after 2026-01-01.`,
  });

  // R008: Trust name in Society Registration must exactly match Trust name in Land Document (ignoring case). Penalty: 20 pts.
  const hasBothTrusts = trustSoc.length > 0 && trustLand.length > 0;
  const r008Pass = hasBothTrusts && trustSoc.toLowerCase() === trustLand.toLowerCase();
  checks.push({
    rule: 'R008',
    title: 'Name Consistency',
    st: r008Pass ? 'pass' : 'fail',
    exp: trustSoc ? trustSoc : 'Exact match (case-insensitive)',
    found: `soc_reg: "${trustSoc || 'null'}", land_doc: "${trustLand || 'null'}"`,
    pts: r008Pass ? 0 : 20,
    details: `Society Reg Trust: "${trustSoc}" vs Land Doc Trust: "${trustLand}". Must be exact match ignoring case.`,
  });

  // R014: Financial Arithmetic: Audited Financials Surplus must exactly equal (Income - Expenditure). Penalty: 20 pts.
  // If income and expenditure are provided or extracted:
  let calculatedSurplus = income - expenditure;
  let r014Pass = false;
  if (income !== 0 || expenditure !== 0) {
    r014Pass = surplus === calculatedSurplus;
  } else {
    // If income/expenditure not explicitly separate, check if surplus is non-zero and valid
    // Or if audited financials provided
    r014Pass = ex.audit_fin.surp !== 0;
  }

  checks.push({
    rule: 'R014',
    title: 'Financial Arithmetic',
    st: r014Pass ? 'pass' : 'fail',
    exp: income !== 0 || expenditure !== 0 ? `Surplus == ${calculatedSurplus}` : 'Surplus == (Income - Expenditure)',
    found: income !== 0 || expenditure !== 0 ? `Surplus: ${surplus}, Calc: ${calculatedSurplus}` : `Surplus: ${surplus}`,
    pts: r014Pass ? 0 : 20,
    details: `Income: ${income}, Expenditure: ${expenditure}, Declared Surplus: ${surplus}, Math Difference: ${calculatedSurplus}`,
  });

  // Risk Score calculation: sum of penalty points for all FAILED rules, max 100.
  const rawScore = checks.reduce((sum, c) => sum + (c.st === 'fail' ? c.pts : 0), 0);
  const totalScore = Math.min(100, rawScore);

  // Ensure clean ex structure with nulls and numbers
  const cleanEx: ValidationOutput['ex'] = {
    soc_reg: sanitizeDoc(ex.soc_reg),
    land_doc: sanitizeDoc(ex.land_doc),
    bldg_plan: sanitizeDoc(ex.bldg_plan),
    fire_cert: sanitizeDoc(ex.fire_cert),
    affil_let: sanitizeDoc(ex.affil_let),
    fac_list: sanitizeDoc(ex.fac_list),
    infra_stmt: sanitizeDoc(ex.infra_stmt),
    audit_fin: sanitizeDoc(ex.audit_fin),
    app_aff: sanitizeDoc(ex.app_aff),
  };

  return {
    score: totalScore,
    checks: checks.map(({ rule, title, st, exp, found, pts }) => ({
      rule,
      title,
      st,
      exp,
      found,
      pts,
    })),
    ex: cleanEx,
  };
}

function sanitizeDoc(doc?: ExtractedDocFields): ExtractedDocFields {
  if (!doc) return createEmptyDoc();
  return {
    inst: doc.inst || null,
    trust: doc.trust || null,
    prog: doc.prog || null,
    intake: typeof doc.intake === 'number' ? doc.intake : 0,
    fac: typeof doc.fac === 'number' ? doc.fac : 0,
    sqm: typeof doc.sqm === 'number' ? doc.sqm : 0,
    pc: typeof doc.pc === 'number' ? doc.pc : 0,
    validTo: doc.validTo || null,
    surp: typeof doc.surp === 'number' ? doc.surp : 0,
  };
}

/**
 * Deterministic Zero-Shot / Heuristic Entity Extractor
 * Capable of parsing raw texts from institutional applications
 */
export function extractEntitiesFromRawText(rawText: string): ExtractedEntities {
  const entities = createEmptyEntities();
  if (!rawText || !rawText.trim()) {
    return entities;
  }

  // Check if text is JSON formatted
  try {
    const parsed = JSON.parse(rawText);
    if (parsed.ex) {
      return {
        soc_reg: { ...createEmptyDoc(), ...parsed.ex.soc_reg },
        land_doc: { ...createEmptyDoc(), ...parsed.ex.land_doc },
        bldg_plan: { ...createEmptyDoc(), ...parsed.ex.bldg_plan },
        fire_cert: { ...createEmptyDoc(), ...parsed.ex.fire_cert },
        affil_let: { ...createEmptyDoc(), ...parsed.ex.affil_let },
        fac_list: { ...createEmptyDoc(), ...parsed.ex.fac_list },
        infra_stmt: { ...createEmptyDoc(), ...parsed.ex.infra_stmt },
        audit_fin: { ...createEmptyDoc(), ...parsed.ex.audit_fin },
        app_aff: { ...createEmptyDoc(), ...parsed.ex.app_aff },
      };
    }
  } catch {
    // Continue with text extraction
  }

  // Section splitting if tags exist: e.g. === SOC_REG === or [SOC_REG] or Document: Society Registration
  const sections: Record<string, string> = {};
  const docKeys = [
    'soc_reg',
    'land_doc',
    'bldg_plan',
    'fire_cert',
    'affil_let',
    'fac_list',
    'infra_stmt',
    'audit_fin',
    'app_aff',
  ];

  // Regex to detect doc headers
  const headerPattern = /(?:===+|\*{3,}|---+|###+)\s*(SOC_REG|LAND_DOC|BLDG_PLAN|FIRE_CERT|AFFIL_LET|FAC_LIST|INFRA_STMT|AUDIT_FIN|APP_AFF|Society Registration|Land Document|Building Plan|Fire Certificate|Affiliation Letter|Faculty List|Infrastructure Statement|Audited Financials|Application Affidavit)\s*(?:===+|\*{3,}|---+|###+)/gi;

  let lastIndex = 0;
  let currentKey: string | null = null;
  let match: RegExpExecArray | null;

  while ((match = headerPattern.exec(rawText)) !== null) {
    if (currentKey) {
      sections[currentKey] = rawText.substring(lastIndex, match.index).trim();
    }
    const rawName = match[1].toLowerCase().replace(/[^a-z0-9]/g, '_');
    currentKey = mapHeaderToKey(rawName);
    lastIndex = match.index + match[0].length;
  }

  if (currentKey) {
    sections[currentKey] = rawText.substring(lastIndex).trim();
  }

  // If no sections were explicitly identified, scan global text and assign to relevant docs
  if (Object.keys(sections).length === 0) {
    // Global extraction
    const globalExtract = extractFieldsFromChunk(rawText);
    for (const k of docKeys as (keyof ExtractedEntities)[]) {
      entities[k] = { ...createEmptyDoc(), ...globalExtract };
    }
    return entities;
  }

  // Process each extracted section
  for (const k of docKeys as (keyof ExtractedEntities)[]) {
    const chunk = sections[k] || '';
    if (chunk) {
      entities[k] = extractFieldsFromChunk(chunk, k);
    }
  }

  return entities;
}

function mapHeaderToKey(header: string): string {
  if (header.includes('soc') || header.includes('society')) return 'soc_reg';
  if (header.includes('land') || header.includes('deed')) return 'land_doc';
  if (header.includes('bldg') || header.includes('plan') || header.includes('building')) return 'bldg_plan';
  if (header.includes('fire')) return 'fire_cert';
  if (header.includes('affil') || header.includes('university')) return 'affil_let';
  if (header.includes('fac') || header.includes('faculty') || header.includes('staff')) return 'fac_list';
  if (header.includes('infra') || header.includes('computer') || header.includes('lab')) return 'infra_stmt';
  if (header.includes('audit') || header.includes('fin') || header.includes('balance')) return 'audit_fin';
  if (header.includes('aff') || header.includes('app') || header.includes('affidavit')) return 'app_aff';
  return 'app_aff';
}

function extractFieldsFromChunk(chunk: string, docKey?: string): ExtractedDocFields {
  const fields = createEmptyDoc();

  // Institution name
  const instMatch = chunk.match(/(?:institution|college|institute|applicant|name of institution|school)\s*[:=-]\s*([^\n\r,;.]+)/i) ||
    chunk.match(/\b([A-Z][a-zA-Z\s&.'-]{2,40}(?:Institute of Technology|College of Engineering|Business School|Polytechnic|Institute of Management|University))\b/i);
  if (instMatch) {
    fields.inst = instMatch[1].trim();
  }

  // Trust name
  const trustMatch = chunk.match(/(?:trust|society|promoter|sponsoring body|trust name|society name)\s*[:=-]\s*([^\n\r,;.]+)/i) ||
    chunk.match(/\b([A-Z][a-zA-Z\s&.'-]{2,40}(?:Educational Trust|Charitable Trust|Foundation|Society|Welfare Trust))\b/i);
  if (trustMatch) {
    fields.trust = trustMatch[1].trim();
  }

  // Programme
  const progMatch = chunk.match(/(?:programme|program|course|discipline)\s*[:=-]\s*([^\n\r,;.]+)/i) ||
    chunk.match(/\b(Engineering|B\.?Tech|MBA|Management|Polytechnic|Diploma)\b/i);
  if (progMatch) {
    fields.prog = resolveProgramme(progMatch[1]);
  }

  // Intake
  const intakeMatch = chunk.match(/(?:total intake|approved intake|intake capacity|seats|intake)\s*[:=-]\s*(\d+)/i) ||
    chunk.match(/(\d+)\s*(?:students intake|seats approved|seats sanctioned)/i);
  if (intakeMatch) {
    fields.intake = parseInt(intakeMatch[1], 10);
  }

  // Faculty count
  const facMatch = chunk.match(/(?:total faculty|faculty count|teaching faculty|faculty members|professors|faculty)\s*[:=-]\s*(\d+)/i) ||
    chunk.match(/(\d+)\s*(?:regular faculty|faculty members|teaching staff)/i);
  if (facMatch) {
    fields.fac = parseInt(facMatch[1], 10);
  }

  // Builtup Area sqm
  const sqmMatch = chunk.match(/(?:built-?up area|built up area|carpet area|total area|infrastructure area|area)\s*[:=-]\s*([\d,]+(?:\.\d+)?)\s*(?:sqm|sq\.?\s*m|square meters|sq\s*meters)?/i) ||
    chunk.match(/([\d,]+)\s*(?:sqm|sq\.?\s*m|square meters)/i);
  if (sqmMatch) {
    fields.sqm = parseFloat(sqmMatch[1].replace(/,/g, ''));
  }

  // PC count
  const pcMatch = chunk.match(/(?:total pcs|computers|workstations|desktop pcs|total computers|number of pcs|pc count|pcs)\s*[:=-]\s*(\d+)/i) ||
    chunk.match(/(\d+)\s*(?:computers|pcs|workstations)/i);
  if (pcMatch) {
    fields.pc = parseInt(pcMatch[1], 10);
  }

  // Fire Cert ValidTo Date
  const validToMatch = chunk.match(/(?:valid till|valid up to|validity date|expiry date|valid to|valid through|expires on)\s*[:=-]\s*([^\n\r,;]+)/i) ||
    chunk.match(/(?:validity|certified until)\s*[:=-]?\s*([0-9]{1,4}[-/][0-9]{1,2}[-/][0-9]{1,4}|[A-Za-z]+ \d{1,2},? \d{4}|\d{1,2} [A-Za-z]+ \d{4})/i);
  if (validToMatch) {
    fields.validTo = validToMatch[1].trim();
  }

  // Surplus and financials
  const surplusMatch = chunk.match(/(?:net surplus|surplus|excess of income over expenditure|operating surplus)\s*[:=-]?\s*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d+)?)/i);
  if (surplusMatch) {
    fields.surp = parseFloat(surplusMatch[1].replace(/,/g, ''));
  }

  const incomeMatch = chunk.match(/(?:total income|gross income|revenue|receipts|income)\s*[:=-]?\s*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d+)?)/i);
  if (incomeMatch) {
    fields.income = parseFloat(incomeMatch[1].replace(/,/g, ''));
  }

  const expMatch = chunk.match(/(?:total expenditure|expenditure|expenses|payments)\s*[:=-]?\s*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d+)?)/i);
  if (expMatch) {
    fields.expenditure = parseFloat(expMatch[1].replace(/,/g, ''));
  }

  // If income and expenditure exist but surplus was not explicitly found
  if (fields.surp === 0 && fields.income && fields.expenditure) {
    fields.surp = fields.income - fields.expenditure;
  }

  return fields;
}
