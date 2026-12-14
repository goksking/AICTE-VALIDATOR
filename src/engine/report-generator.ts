import {
  AICTE_NORMS,
  ProgrammeType,
  ValidationOutput,
  ExtractedEntities,
  RuleCheck,
} from './aicte-validator';

export interface ReportContext {
  result: ValidationOutput;
  programme: ProgrammeType;
  generatedAt?: Date;
  referenceId?: string;
}

const DOC_LABELS: Record<keyof ExtractedEntities, string> = {
  soc_reg: 'Society / Trust Registration Certificate',
  land_doc: 'Land Ownership / Lease Conveyance Deed',
  bldg_plan: 'Municipal Approved Building Plan',
  fire_cert: 'Fire & Life Safety NOC Certificate',
  affil_let: 'University / Board Affiliation Order',
  fac_list: 'Faculty Cadre & Teaching Staff Roll',
  infra_stmt: 'Infrastructure & Computer Assets Statement',
  audit_fin: 'Audited Financial Statements (CA Certified)',
  app_aff: 'Institutional Application Affidavit',
};

const RULE_DESCRIPTIONS: Record<string, string> = {
  R001: 'Verifies that regular teaching faculty count satisfies the AICTE student-to-faculty ratio norm for the sanctioned intake.',
  R002: 'Verifies that sanctioned built-up instructional & administrative area (in sqm) meets the minimum area per 60 intake norm.',
  R003: 'Verifies that total functional desktop computers/workstations meet the required PC-to-seat ratio for student laboratories.',
  R004: 'Verifies statutory Fire & Life Safety NOC validity extends on or beyond January 1, 2026.',
  R008: 'Cross-verifies exact sponsoring Trust/Society legal entity name consistency between Society Registration and Land Title Deed.',
  R014: 'Verifies financial arithmetic integrity: Audited Net Surplus must equal Gross Income minus Total Expenditure.',
};

function escapeHtml(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return 'N/A';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInstitutionSummary(ex: ValidationOutput['ex']) {
  const docs = Object.values(ex);
  const inst = docs.find((d) => d.inst && d.inst !== 'null')?.inst || 'Not Specified';
  const trust = ex.soc_reg.trust || docs.find((d) => d.trust && d.trust !== 'null')?.trust || 'Not Specified';
  const intake = Math.max(0, ...docs.map((d) => d.intake || 0));
  const fac = Math.max(0, ex.fac_list.fac || 0, ...docs.map((d) => d.fac || 0));
  const sqm = Math.max(0, ex.bldg_plan.sqm || 0, ex.infra_stmt.sqm || 0, ex.land_doc.sqm || 0);
  const pc = Math.max(0, ex.infra_stmt.pc || 0, ex.app_aff.pc || 0);
  const validTo = ex.fire_cert.validTo || 'Not Provided';
  const surplus = ex.audit_fin.surp || 0;

  return { inst, trust, intake, fac, sqm, pc, validTo, surplus };
}

export function getRuleRemark(check: RuleCheck, programme: ProgrammeType, summary: ReturnType<typeof getInstitutionSummary>): string {
  const norms = AICTE_NORMS[programme];
  switch (check.rule) {
    case 'R001':
      return check.st === 'pass'
        ? `Compliant with ${programme} norm (1:${norms.students_per_faculty}). Available faculty (${check.found}) meets minimum threshold (${check.exp}).`
        : `Faculty deficit detected for intake ${summary.intake}. Required ${check.exp} faculty under 1:${norms.students_per_faculty} norm, but only ${check.found} reported.`;
    case 'R002':
      return check.st === 'pass'
        ? `Sanctioned built-up area (${summary.sqm.toLocaleString()} sqm) satisfies ${norms.builtup_sqm_per_60_intake.toLocaleString()} sqm per 60 intake norm.`
        : `Built-up area shortfall. Required ${check.exp} sqm for intake ${summary.intake}, found ${check.found} sqm.`;
    case 'R003':
      return check.st === 'pass'
        ? `Computing infrastructure (${check.found} PCs) satisfies ${norms.pcs_per_intake_seat} PC/seat requirement.`
        : `Computer laboratory deficit. Required ${check.exp} workstations, found ${check.found}.`;
    case 'R004':
      return check.st === 'pass'
        ? `Fire Safety NOC is valid through ${check.found} (meets >= Jan 1, 2026 threshold).`
        : `Fire Safety NOC invalid, expired, or missing (${check.found}). Valid clearance on or after Jan 1, 2026 is mandatory.`;
    case 'R008':
      return check.st === 'pass'
        ? `Sponsoring body/trust name matches across Society Registration and Land Conveyance Deed.`
        : `Entity title mismatch between Society Registration and Land Document (${check.found}). Legal clarification required.`;
    case 'R014':
      return check.st === 'pass'
        ? `Audited financial statements demonstrate accurate Income - Expenditure = Surplus reconciliation.`
        : `Arithmetic discrepancy or missing financial surplus reconciliation in CA-audited statements (${check.found}).`;
    default:
      return '';
  }
}

export function getRuleRecommendation(check: RuleCheck): string {
  switch (check.rule) {
    case 'R001':
      return 'Submit updated appointment letters, joining reports, and Form-16/salary bank statements for additional qualified regular faculty.';
    case 'R002':
      return 'Provide revised municipal-approved building sanction plan and completion certificate covering the required instructional built-up area.';
    case 'R003':
      return 'Procure additional licensed desktop workstations and upload GST tax invoices with updated asset register.';
    case 'R004':
      return 'Obtain renewed Fire & Life Safety NOC from the State Fire Directorate valid through the 2026-27 academic session.';
    case 'R008':
      return 'Furnish registered rectification deed / gazette notification / trustee resolution reconciling trust nomenclature across registration and land title.';
    case 'R014':
      return 'Submit revised Chartered Accountant certified Income & Expenditure statement and Balance Sheet with UDIN verification.';
    default:
      return 'Submit supporting statutory clarification.';
  }
}

export function getVerdictInfo(score: number) {
  if (score === 0) {
    return {
      status: 'APPROVED — FULL COMPLIANCE',
      shortStatus: 'APPROVED',
      color: '#047857',
      bgColor: '#ecfdf5',
      borderColor: '#10b981',
      summaryText:
        'All statutory parameters, infrastructure ratios, safety certifications, legal title consistency, and financial arithmetic checks passed without penalty.',
    };
  }
  if (score < 50) {
    return {
      status: 'ACTION REQUIRED — CONDITIONAL DEFICIENCY',
      shortStatus: 'ACTION REQUIRED',
      color: '#b45309',
      bgColor: '#fffbeb',
      borderColor: '#f59e0b',
      summaryText:
        'Minor or moderate compliance deficiencies identified. Institution must appear before the Standing Hearing Committee (SHC) with remedial documentation.',
    };
  }
  return {
    status: 'REJECTED — CRITICAL NON-COMPLIANCE',
    shortStatus: 'REJECTED',
    color: '#be123c',
    bgColor: '#fff1f2',
    borderColor: '#f43f5e',
    summaryText:
      'Severe statutory violations or multiple norm deficits detected. Application cannot be recommended for Extension of Approval / New Institute sanction.',
  };
}

export function generateReportReferenceId(instName: string): string {
  const prefix = instName
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 4)
    .toUpperCase() || 'INST';
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `AICTE-SCR-${datePart}-${prefix}`;
}

export function generateValidationReportFilename(result: ValidationOutput): string {
  const summary = getInstitutionSummary(result.ex);
  const slug = summary.inst
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'institution';
  const datePart = new Date().toISOString().slice(0, 10);
  return `AICTE_Scrutiny_Report_${slug}_${datePart}.html`;
}

export function generateValidationReportHTML({
  result,
  programme,
  generatedAt = new Date(),
  referenceId,
}: ReportContext): string {
  const summary = getInstitutionSummary(result.ex);
  const verdict = getVerdictInfo(result.score);
  const refId = referenceId || generateReportReferenceId(summary.inst);
  const formattedDate = generatedAt.toLocaleString('en-IN', {
    dateStyle: 'long',
    timeStyle: 'short',
  });
  const passedCount = result.checks.filter((c) => c.st === 'pass').length;
  const failedChecks = result.checks.filter((c) => c.st === 'fail');
  const rawPenaltySum = result.checks.reduce((sum, c) => sum + (c.st === 'fail' ? c.pts : 0), 0);
  const norms = AICTE_NORMS[programme];

  const ruleRowsHtml = result.checks
    .map((check) => {
      const isPass = check.st === 'pass';
      const remark = getRuleRemark(check, programme, summary);
      return `
        <tr>
          <td style="font-family: monospace; font-weight: 700; color: #1e293b;">${escapeHtml(check.rule)}</td>
          <td>
            <div style="font-weight: 700; color: #0f172a;">${escapeHtml(check.title)}</div>
            <div style="font-size: 11px; color: #64748b; margin-top: 2px;">${escapeHtml(RULE_DESCRIPTIONS[check.rule] || '')}</div>
          </td>
          <td style="font-family: monospace; font-size: 12px; color: #334155;">${escapeHtml(check.exp)}</td>
          <td style="font-family: monospace; font-size: 12px; font-weight: 600; color: ${isPass ? '#047857' : '#be123c'};">${escapeHtml(check.found)}</td>
          <td style="text-align: center;">
            <span style="display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.04em; background: ${isPass ? '#dcfce7' : '#ffe4e6'}; color: ${isPass ? '#166534' : '#9f1239'}; border: 1px solid ${isPass ? '#86efac' : '#fda4af'};">
              ${isPass ? 'PASS' : 'FAIL'}
            </span>
          </td>
          <td style="text-align: right; font-family: monospace; font-weight: 700; color: ${check.pts > 0 ? '#be123c' : '#047857'};">
            ${check.pts > 0 ? `+${check.pts} pts` : '0 pts'}
          </td>
          <td style="font-size: 12px; color: #334155;">${escapeHtml(remark)}</td>
        </tr>
      `;
    })
    .join('');

  const docRowsHtml = (Object.keys(result.ex) as (keyof ExtractedEntities)[])
    .map((key) => {
      const doc = result.ex[key];
      return `
        <tr>
          <td style="font-family: monospace; font-weight: 700; color: #c2410c;">${escapeHtml(key)}</td>
          <td style="font-weight: 600; color: #0f172a;">${escapeHtml(DOC_LABELS[key])}</td>
          <td>${doc.inst ? escapeHtml(doc.inst) : '<span style="color:#94a3b8;font-style:italic;">—</span>'}</td>
          <td>${doc.trust ? escapeHtml(doc.trust) : '<span style="color:#94a3b8;font-style:italic;">—</span>'}</td>
          <td style="text-align: right; font-family: monospace;">${doc.intake || 0}</td>
          <td style="text-align: right; font-family: monospace;">${doc.fac || 0}</td>
          <td style="text-align: right; font-family: monospace;">${(doc.sqm || 0).toLocaleString('en-IN')}</td>
          <td style="text-align: right; font-family: monospace;">${doc.pc || 0}</td>
          <td style="font-family: monospace; font-size: 11px;">${doc.validTo ? escapeHtml(doc.validTo) : '<span style="color:#94a3b8;">—</span>'}</td>
          <td style="text-align: right; font-family: monospace;">₹${(doc.surp || 0).toLocaleString('en-IN')}</td>
        </tr>
      `;
    })
    .join('');

  const deficiencySectionHtml =
    failedChecks.length === 0
      ? `
        <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-left: 4px solid #059669; border-radius: 6px; padding: 14px 16px; color: #065f46; font-size: 13px;">
          <strong>No Statutory Deficiencies Found:</strong> The institutional dossier fulfills all evaluated AICTE Approval Process Handbook (2026–27) compliance requirements. No remedial filings are required.
        </div>
      `
      : `
        <div style="background: #fff1f2; border: 1px solid #fecdd3; border-left: 4px solid #e11d48; border-radius: 6px; padding: 14px 16px;">
          <div style="font-weight: 700; color: #9f1239; font-size: 13px; margin-bottom: 8px;">
            Required Corrective Actions (${failedChecks.length} Deficienc${failedChecks.length === 1 ? 'y' : 'ies'} Identified)
          </div>
          <ol style="margin: 0; padding-left: 20px; color: #334155; font-size: 12.5px; line-height: 1.6;">
            ${failedChecks
              .map(
                (fc) => `
              <li style="margin-bottom: 6px;">
                <strong>[${escapeHtml(fc.rule)}] ${escapeHtml(fc.title)} (+${fc.pts} Penalty Pts):</strong>
                ${escapeHtml(getRuleRecommendation(fc))}
              </li>
            `
              )
              .join('')}
          </ol>
        </div>
      `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AICTE Scrutiny &amp; Validation Report - ${escapeHtml(summary.inst)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: #e2e8f0;
      color: #0f172a;
      font-family: 'Segoe UI', system-ui, -apple-system, Roboto, sans-serif;
      line-height: 1.5;
    }
    .toolbar {
      max-width: 1020px;
      margin: 0 auto 16px auto;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .btn {
      background: #ea580c;
      color: #ffffff;
      border: none;
      padding: 9px 16px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn:hover { background: #c2410c; }
    .page {
      max-width: 1020px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);
    }
    .tricolor {
      height: 6px;
      background: linear-gradient(to right, #ff9933 0%, #ff9933 33.33%, #ffffff 33.33%, #ffffff 66.66%, #138808 66.66%, #138808 100%);
      border-bottom: 1px solid #e2e8f0;
    }
    .header {
      background: #0f172a;
      color: #ffffff;
      padding: 22px 28px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .seal {
      width: 54px;
      height: 54px;
      border-radius: 8px;
      background: #ea580c;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      border: 1px solid rgba(255,255,255,0.25);
    }
    .content { padding: 26px 28px; }
    .section-title {
      font-size: 14px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #1e293b;
      border-bottom: 2px solid #ea580c;
      padding-bottom: 5px;
      margin: 24px 0 12px 0;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 20px;
    }
    .meta-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 10px 12px;
    }
    .meta-label {
      font-size: 10px;
      text-transform: uppercase;
      font-weight: 700;
      color: #64748b;
      letter-spacing: 0.04em;
    }
    .meta-val {
      font-size: 13px;
      font-weight: 700;
      color: #0f172a;
      margin-top: 2px;
      word-break: break-word;
    }
    .verdict-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
      padding: 18px 20px;
      border-radius: 8px;
      border: 2px solid ${verdict.borderColor};
      background: ${verdict.bgColor};
      margin-bottom: 20px;
    }
    .score-pill {
      min-width: 110px;
      text-align: center;
      padding: 12px 14px;
      background: #ffffff;
      border: 2px solid ${verdict.borderColor};
      border-radius: 8px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    th {
      background: #f1f5f9;
      color: #334155;
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 9px 10px;
      text-align: left;
      border-bottom: 2px solid #cbd5e1;
    }
    td {
      padding: 9px 10px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
    }
    .footer {
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      padding: 16px 28px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-size: 11px;
      color: #475569;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .toolbar { display: none !important; }
      .page { box-shadow: none; border: none; max-width: 100%; }
      tr { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn" onclick="window.print()">Print / Save as PDF</button>
  </div>

  <div class="page">
    <div class="tricolor"></div>
    <div class="header">
      <div class="brand">
        <div class="seal">
          <span style="font-size: 12px; line-height: 1.1;">अभातशि</span>
          <span style="font-size: 10px; letter-spacing: 0.08em;">AICTE</span>
        </div>
        <div>
          <div style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: #fb923c; font-weight: 700;">
            Government of India • Ministry of Education
          </div>
          <div style="font-size: 18px; font-weight: 800; letter-spacing: -0.01em;">
            All India Council for Technical Education
          </div>
          <div style="font-size: 12px; color: #cbd5e1;">
            Automated Application Scrutiny &amp; Compliance Verification Report (APH 2026–27)
          </div>
        </div>
      </div>
      <div style="text-align: right; font-size: 11px; color: #cbd5e1;">
        <div><strong>Report ID:</strong> <span style="font-family: monospace; color: #ffffff;">${escapeHtml(refId)}</span></div>
        <div><strong>Generated:</strong> ${escapeHtml(formattedDate)}</div>
        <div><strong>Engine:</strong> SIH26261 Validator</div>
      </div>
    </div>

    <div class="content">
      <div class="verdict-box">
        <div>
          <div style="display: inline-block; background: ${verdict.color}; color: #ffffff; padding: 3px 10px; border-radius: 4px; font-size: 11px; font-weight: 800; letter-spacing: 0.05em;">
            ${escapeHtml(verdict.status)}
          </div>
          <h2 style="margin: 8px 0 4px 0; font-size: 17px; color: #0f172a;">
            ${escapeHtml(summary.inst)}
          </h2>
          <div style="font-size: 12.5px; color: #334155;">
            ${escapeHtml(verdict.summaryText)}
          </div>
        </div>
        <div class="score-pill">
          <div style="font-size: 30px; font-weight: 900; line-height: 1; color: ${verdict.color};">${result.score}</div>
          <div style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-top: 4px;">Risk Score / 100</div>
          <div style="font-size: 10px; color: #475569; margin-top: 2px;">${passedCount} / ${result.checks.length} Passed</div>
        </div>
      </div>

      <div class="section-title" style="margin-top: 8px;">1. Institutional &amp; Application Profile</div>
      <div class="meta-grid">
        <div class="meta-card">
          <div class="meta-label">Applicant Institution</div>
          <div class="meta-val">${escapeHtml(summary.inst)}</div>
        </div>
        <div class="meta-card">
          <div class="meta-label">Sponsoring Trust / Society</div>
          <div class="meta-val">${escapeHtml(summary.trust)}</div>
        </div>
        <div class="meta-card">
          <div class="meta-label">Applied Programme &amp; Norms</div>
          <div class="meta-val">${escapeHtml(programme)} (1:${norms.students_per_faculty} Fac | ${norms.builtup_sqm_per_60_intake.toLocaleString()} sqm/60)</div>
        </div>
        <div class="meta-card">
          <div class="meta-label">Sanctioned Intake Evaluated</div>
          <div class="meta-val">${summary.intake} Seats</div>
        </div>
        <div class="meta-card">
          <div class="meta-label">Regular Teaching Faculty</div>
          <div class="meta-val">${summary.fac} Members</div>
        </div>
        <div class="meta-card">
          <div class="meta-label">Sanctioned Built-Up Area</div>
          <div class="meta-val">${summary.sqm.toLocaleString('en-IN')} sqm</div>
        </div>
        <div class="meta-card">
          <div class="meta-label">Desktop Workstations (PCs)</div>
          <div class="meta-val">${summary.pc} Units</div>
        </div>
        <div class="meta-card">
          <div class="meta-label">Fire Safety NOC Validity</div>
          <div class="meta-val">${escapeHtml(summary.validTo)}</div>
        </div>
      </div>

      <div class="section-title">2. Statutory Rule &amp; Mathematical Norms Audit</div>
      <table>
        <thead>
          <tr>
            <th style="width: 64px;">Rule ID</th>
            <th style="width: 22%;">Compliance Parameter</th>
            <th style="width: 13%;">Expected Norm</th>
            <th style="width: 14%;">Extracted Value</th>
            <th style="width: 78px; text-align: center;">Verdict</th>
            <th style="width: 76px; text-align: right;">Penalty</th>
            <th>Scrutiny Observation</th>
          </tr>
        </thead>
        <tbody>
          ${ruleRowsHtml}
        </tbody>
        <tfoot>
          <tr style="background: #f8fafc; font-weight: 700;">
            <td colspan="5" style="text-align: right; color: #334155;">Total Penalty Accumulation (Capped at 100 pts):</td>
            <td style="text-align: right; font-family: monospace; color: ${verdict.color};">${result.score} pts${rawPenaltySum > 100 ? ` (raw ${rawPenaltySum})` : ''}</td>
            <td style="font-size: 11px; color: #64748b;">Final Recommendation: ${escapeHtml(verdict.shortStatus)}</td>
          </tr>
        </tfoot>
      </table>

      <div class="section-title">3. Deficiency Summary &amp; Remedial Recommendations</div>
      ${deficiencySectionHtml}

      <div class="section-title">4. Cross-Document Entity Verification Matrix (9 Mandatory Dossiers)</div>
      <table>
        <thead>
          <tr>
            <th>Code</th>
            <th>Document Title</th>
            <th>Institution</th>
            <th>Trust / Society</th>
            <th style="text-align: right;">Intake</th>
            <th style="text-align: right;">Faculty</th>
            <th style="text-align: right;">Area (sqm)</th>
            <th style="text-align: right;">PCs</th>
            <th>Valid Till</th>
            <th style="text-align: right;">Surplus</th>
          </tr>
        </thead>
        <tbody>
          ${docRowsHtml}
        </tbody>
      </table>
    </div>

    <div class="footer">
      <div>
        <div><strong>All India Council for Technical Education (AICTE)</strong></div>
        <div>Nelson Mandela Marg, Vasant Kunj, New Delhi - 110070</div>
        <div style="color: #64748b; margin-top: 2px;">This is a system-generated scrutiny evaluation report produced under Prototype SIH26261.</div>
      </div>
      <div style="text-align: right;">
        <div style="border-top: 1px solid #94a3b8; padding-top: 4px; min-width: 210px; font-weight: 700; color: #0f172a;">
          Automated Scrutiny Engine Sign-Off
        </div>
        <div style="color: #64748b;">Ref: ${escapeHtml(refId)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}
