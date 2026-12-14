import { ExtractedEntities, ProgrammeType } from './aicte-validator';

export interface BenchmarkCase {
  id: string;
  name: string;
  programme: ProgrammeType;
  description: string;
  expectedScore: number;
  expectedOutcome: 'Approved (Compliant)' | 'Severe Deficiencies (Rejected)' | 'Action Required (Audit Deficit)';
  rawText: string;
  entities: ExtractedEntities;
}

export const BENCHMARK_CASES: BenchmarkCase[] = [
  {
    id: 'compliant-engineering',
    name: 'Apex Institute of Technology (Fully Compliant)',
    programme: 'Engineering',
    description: 'All 6 AICTE norms satisfied: faculty ratio 1:13.6, adequate 52,000 sqm area, 320 PCs, fire cert valid until 2027, matching trust titles, and balanced audited books.',
    expectedScore: 0,
    expectedOutcome: 'Approved (Compliant)',
    rawText: `=== SOC_REG ===
GOVERNMENT OF MAHARASHTRA
REGISTRATION OF SOCIETIES ACT, XXI OF 1860
Certificate of Registration No: MAH/7821/2012
Name of Sponsoring Trust: Apex Educational Foundation
Registered Office: 42 Knowledge City, Sector 5, Pune
Aim & Objectives: Establishment and administration of technical higher education institutes.
Promoter: Apex Educational Foundation

=== LAND_DOC ===
SUB-REGISTRAR OFFICE PUNE
TITLE DEED & CONVEYANCE REGISTRATION
Owner / Sponsoring Body: Apex Educational Foundation
Property Schedule: Survey No. 112/A, Knowledge Park, Pune
Total Campus Land Area: 10.5 Acres
Built-up Infrastructure Area: 52000 sqm
Unencumbered Title: Cleared for Higher Educational Use.

=== BLDG_PLAN ===
MUNICIPAL CORPORATION TOWN PLANNING APPROVAL
Project: Apex Institute of Technology
Total Sanctioned Built-up Area: 52000 sqm
Approval Reference: MCP/TP/2021/8842
Programme: Engineering and Technology
Intake Approved Capacity: 300 students

=== FIRE_CERT ===
DIRECTORATE OF FIRE & EMERGENCY SERVICES
FIRE SAFETY COMPLIANCE NO-OBJECTION CERTIFICATE
Institution Name: Apex Institute of Technology
Building Survey No: 112/A Knowledge Park, Pune
Compliance Standard: National Building Code Part IV
Valid Till: 2027-06-30
Remarks: Comprehensive firefighting system and hydrants inspected and certified operational.

=== AFFIL_LET ===
STATE TECHNICAL UNIVERSITY
ANNUAL AFFILIATION EXTENSION NOTIFICATION
To The Principal, Apex Institute of Technology
Discipline: Engineering and Technology (B.Tech - CSE, AI&DS, ECE, Mech)
Sanctioned Total Intake: 300 seats
Academic Session: 2026-2027

=== FAC_LIST ===
APEX INSTITUTE OF TECHNOLOGY - ACADEMIC CADRE ROLL
Programme: Engineering
Total Approved Intake: 300
Total Regular Faculty Members: 22
Cadre Breakdown: 3 Professors, 7 Associate Professors, 12 Assistant Professors
All faculty meet AICTE 6th/7th Pay Scale qualifications.

=== INFRA_STMT ===
CENTRAL INFRASTRUCTURE & IT ASSETS STATEMENT
Apex Institute of Technology
Programme: Engineering
Total Student Intake: 300
Total Built-up Area: 52000 sqm
Total Desktop PCs in Computer Centers: 320
High-Speed Campus LAN: 1 Gbps Leased Line
Language Lab & CAD/CAM Design Studio configured.

=== AUDIT_FIN ===
KAPOOR & SHARMA CHARTERED ACCOUNTANTS
INDEPENDENT AUDITOR'S REPORT - BALANCE SHEET & INCOME EXPENDITURE
Institution: Apex Institute of Technology
Financial Year: 2025-2026
Gross Total Income: INR 45000000
Total Institutional Expenditure: INR 38000000
Operating Net Surplus: INR 7000000
Audit Note: Books of accounts reflect genuine arithmetic reconciliation.

=== APP_AFF ===
AFFIDAVIT BEFORE FIRST CLASS JUDICIAL MAGISTRATE
I, Dr. R. K. Deshmukh, Chairman of Apex Educational Foundation, solemnly affirm:
Institution: Apex Institute of Technology
Programme: Engineering
Approved Intake: 300
Faculty Count: 22
Total Built-up Area: 52000 sqm
Total Computers: 320
Fire Safety Valid Till: 2027-06-30`,
    entities: {
      soc_reg: {
        inst: 'Apex Institute of Technology',
        trust: 'Apex Educational Foundation',
        prog: 'Engineering',
        intake: 300,
        fac: 22,
        sqm: 52000,
        pc: 320,
        validTo: '2027-06-30',
        surp: 7000000,
      },
      land_doc: {
        inst: 'Apex Institute of Technology',
        trust: 'Apex Educational Foundation',
        prog: 'Engineering',
        intake: 300,
        fac: 22,
        sqm: 52000,
        pc: 320,
        validTo: '2027-06-30',
        surp: 7000000,
      },
      bldg_plan: {
        inst: 'Apex Institute of Technology',
        trust: 'Apex Educational Foundation',
        prog: 'Engineering',
        intake: 300,
        fac: 22,
        sqm: 52000,
        pc: 320,
        validTo: '2027-06-30',
        surp: 7000000,
      },
      fire_cert: {
        inst: 'Apex Institute of Technology',
        trust: 'Apex Educational Foundation',
        prog: 'Engineering',
        intake: 300,
        fac: 22,
        sqm: 52000,
        pc: 320,
        validTo: '2027-06-30',
        surp: 7000000,
      },
      affil_let: {
        inst: 'Apex Institute of Technology',
        trust: 'Apex Educational Foundation',
        prog: 'Engineering',
        intake: 300,
        fac: 22,
        sqm: 52000,
        pc: 320,
        validTo: '2027-06-30',
        surp: 7000000,
      },
      fac_list: {
        inst: 'Apex Institute of Technology',
        trust: 'Apex Educational Foundation',
        prog: 'Engineering',
        intake: 300,
        fac: 22,
        sqm: 52000,
        pc: 320,
        validTo: '2027-06-30',
        surp: 7000000,
      },
      infra_stmt: {
        inst: 'Apex Institute of Technology',
        trust: 'Apex Educational Foundation',
        prog: 'Engineering',
        intake: 300,
        fac: 22,
        sqm: 52000,
        pc: 320,
        validTo: '2027-06-30',
        surp: 7000000,
      },
      audit_fin: {
        inst: 'Apex Institute of Technology',
        trust: 'Apex Educational Foundation',
        prog: 'Engineering',
        intake: 300,
        fac: 22,
        sqm: 52000,
        pc: 320,
        validTo: '2027-06-30',
        surp: 7000000,
        income: 45000000,
        expenditure: 38000000,
      },
      app_aff: {
        inst: 'Apex Institute of Technology',
        trust: 'Apex Educational Foundation',
        prog: 'Engineering',
        intake: 300,
        fac: 22,
        sqm: 52000,
        pc: 320,
        validTo: '2027-06-30',
        surp: 7000000,
      },
    },
  },
  {
    id: 'high-risk-mba',
    name: 'Vidya Mandir Institute of Management (High Risk Mismatch & Deficits)',
    programme: 'MBA',
    description: 'Fails R001 (10 faculty < required 12), Fails R003 (80 PCs < required 90), Fails R004 (Fire cert expired Aug 2025), and Fails R008 (Trust name mismatch: Vidya Mandir Charitable Trust vs Shri Vidya Mandir Samiti).',
    expectedScore: 100, // 30 + 25 + 35 + 20 = 110, capped at 100
    expectedOutcome: 'Severe Deficiencies (Rejected)',
    rawText: `=== SOC_REG ===
SOCIETY REGISTRATION CERTIFICATE
Name of Registered Sponsoring Society: Vidya Mandir Charitable Trust
Registration Number: F-19044/DELHI
Date of Incorporation: 14-08-2008

=== LAND_DOC ===
DELHI DEVELOPMENT AUTHORITY LEASE CONVEYANCE
Grantee / Entity Name: Shri Vidya Mandir Samiti
Property Plot: Institutional Area, Okhla Phase II
Total Land Area: 1.5 Acres
Built-up Infrastructure Area: 6500 sqm

=== BLDG_PLAN ===
MUNICIPAL CORPORATION BUILDING SANCTION
Institute: Vidya Mandir Institute of Management
Approved Builtup Area: 6500 sqm
Programme: MBA
Intake Sanctioned: 180 seats

=== FIRE_CERT ===
DELHI FIRE SERVICE NOC
Institution: Vidya Mandir Institute of Management
Valid Till: 2025-08-15
Warning: Renewal due prior to academic session 2026.

=== AFFIL_LET ===
GGS INDRAPRASTHA UNIVERSITY
AFFILIATION EXTENSION
Programme: Master of Business Administration (MBA)
Approved Intake: 180 seats

=== FAC_LIST ===
VIDYA MANDIR FACULTY DIRECTORY
Programme: MBA
Total Intake: 180
Total Regular Faculty: 10
(Deficiency: Required at 1:15 ratio is 12 faculty members).

=== INFRA_STMT ===
IT INFRASTRUCTURE DECLARATION
Vidya Mandir Institute of Management
Programme: MBA
Intake: 180
Total Computers / PCs: 80
(Deficiency: Norm 0.5 PC/seat requires 90 PCs).

=== AUDIT_FIN ===
AUDITED ACCOUNTS FY 2025-26
Institution: Vidya Mandir Institute of Management
Gross Income: INR 12000000
Total Expenditure: INR 9500000
Net Surplus: INR 2500000

=== APP_AFF ===
APPLICANT AFFIDAVIT
Institution: Vidya Mandir Institute of Management
Programme: MBA
Intake: 180`,
    entities: {
      soc_reg: {
        inst: 'Vidya Mandir Institute of Management',
        trust: 'Vidya Mandir Charitable Trust',
        prog: 'MBA',
        intake: 180,
        fac: 10,
        sqm: 6500,
        pc: 80,
        validTo: '2025-08-15',
        surp: 2500000,
      },
      land_doc: {
        inst: 'Vidya Mandir Institute of Management',
        trust: 'Shri Vidya Mandir Samiti',
        prog: 'MBA',
        intake: 180,
        fac: 10,
        sqm: 6500,
        pc: 80,
        validTo: '2025-08-15',
        surp: 2500000,
      },
      bldg_plan: {
        inst: 'Vidya Mandir Institute of Management',
        trust: 'Vidya Mandir Charitable Trust',
        prog: 'MBA',
        intake: 180,
        fac: 10,
        sqm: 6500,
        pc: 80,
        validTo: '2025-08-15',
        surp: 2500000,
      },
      fire_cert: {
        inst: 'Vidya Mandir Institute of Management',
        trust: 'Vidya Mandir Charitable Trust',
        prog: 'MBA',
        intake: 180,
        fac: 10,
        sqm: 6500,
        pc: 80,
        validTo: '2025-08-15',
        surp: 2500000,
      },
      affil_let: {
        inst: 'Vidya Mandir Institute of Management',
        trust: 'Vidya Mandir Charitable Trust',
        prog: 'MBA',
        intake: 180,
        fac: 10,
        sqm: 6500,
        pc: 80,
        validTo: '2025-08-15',
        surp: 2500000,
      },
      fac_list: {
        inst: 'Vidya Mandir Institute of Management',
        trust: 'Vidya Mandir Charitable Trust',
        prog: 'MBA',
        intake: 180,
        fac: 10,
        sqm: 6500,
        pc: 80,
        validTo: '2025-08-15',
        surp: 2500000,
      },
      infra_stmt: {
        inst: 'Vidya Mandir Institute of Management',
        trust: 'Vidya Mandir Charitable Trust',
        prog: 'MBA',
        intake: 180,
        fac: 10,
        sqm: 6500,
        pc: 80,
        validTo: '2025-08-15',
        surp: 2500000,
      },
      audit_fin: {
        inst: 'Vidya Mandir Institute of Management',
        trust: 'Vidya Mandir Charitable Trust',
        prog: 'MBA',
        intake: 180,
        fac: 10,
        sqm: 6500,
        pc: 80,
        validTo: '2025-08-15',
        surp: 2500000,
        income: 12000000,
        expenditure: 9500000,
      },
      app_aff: {
        inst: 'Vidya Mandir Institute of Management',
        trust: 'Vidya Mandir Charitable Trust',
        prog: 'MBA',
        intake: 180,
        fac: 10,
        sqm: 6500,
        pc: 80,
        validTo: '2025-08-15',
        surp: 2500000,
      },
    },
  },
  {
    id: 'deficit-polytechnic',
    name: 'Sunrise Polytechnic Institute (Area Deficit & Financial Discrepancy)',
    programme: 'Polytechnic',
    description: 'Fails R002 (8,000 sqm < required 10,000 sqm for 120 intake at 5000 sqm/60) and Fails R014 (Declared surplus INR 28,00,000 does not equal Income 80,00,000 - Expenditure 60,00,000 = 20,00,000).',
    expectedScore: 50, // 30 + 20
    expectedOutcome: 'Action Required (Audit Deficit)',
    rawText: `=== SOC_REG ===
SOCIETY REGISTRATION CERTIFICATE
Name of Trust: Sunrise Welfare Society
Registration: REG-UP-449102

=== LAND_DOC ===
LAND REVENUE RECORD
Grantee / Sponsoring Trust: Sunrise Welfare Society
Total Area: 3.2 Acres
Built-up Area: 8000 sqm

=== BLDG_PLAN ===
APPROVED BUILDING PLAN
Institute: Sunrise Polytechnic Institute
Programme: Polytechnic
Intake: 120
Built-up Area: 8000 sqm

=== FIRE_CERT ===
FIRE DEPARTMENT VALIDITY CERTIFICATE
Sunrise Polytechnic Institute
Valid Till: 2026-11-30

=== AFFIL_LET ===
BOARD OF TECHNICAL EDUCATION
Programme: Polytechnic Diploma
Intake: 120 seats

=== FAC_LIST ===
FACULTY ROLL
Programme: Polytechnic
Intake: 120
Total Faculty: 7
(Norm 1:20 requires 6 faculty -> 7 satisfies requirement).

=== INFRA_STMT ===
IT INFRASTRUCTURE
Sunrise Polytechnic Institute
Programme: Polytechnic
Total PCs: 130
(Norm 1.0 PC/seat requires 120 PCs).

=== AUDIT_FIN ===
AUDITED BALANCE SHEET
Sunrise Polytechnic Institute
Gross Income: INR 8000000
Total Expenditure: INR 6000000
Net Surplus: INR 2800000
(Note: 80,00,000 - 60,00,000 = 20,00,000, but declared surplus is 28,00,000).

=== APP_AFF ===
AFFIDAVIT BY TRUSTEE
Institution: Sunrise Polytechnic Institute
Programme: Polytechnic
Intake: 120`,
    entities: {
      soc_reg: {
        inst: 'Sunrise Polytechnic Institute',
        trust: 'Sunrise Welfare Society',
        prog: 'Polytechnic',
        intake: 120,
        fac: 7,
        sqm: 8000,
        pc: 130,
        validTo: '2026-11-30',
        surp: 2800000,
      },
      land_doc: {
        inst: 'Sunrise Polytechnic Institute',
        trust: 'Sunrise Welfare Society',
        prog: 'Polytechnic',
        intake: 120,
        fac: 7,
        sqm: 8000,
        pc: 130,
        validTo: '2026-11-30',
        surp: 2800000,
      },
      bldg_plan: {
        inst: 'Sunrise Polytechnic Institute',
        trust: 'Sunrise Welfare Society',
        prog: 'Polytechnic',
        intake: 120,
        fac: 7,
        sqm: 8000,
        pc: 130,
        validTo: '2026-11-30',
        surp: 2800000,
      },
      fire_cert: {
        inst: 'Sunrise Polytechnic Institute',
        trust: 'Sunrise Welfare Society',
        prog: 'Polytechnic',
        intake: 120,
        fac: 7,
        sqm: 8000,
        pc: 130,
        validTo: '2026-11-30',
        surp: 2800000,
      },
      affil_let: {
        inst: 'Sunrise Polytechnic Institute',
        trust: 'Sunrise Welfare Society',
        prog: 'Polytechnic',
        intake: 120,
        fac: 7,
        sqm: 8000,
        pc: 130,
        validTo: '2026-11-30',
        surp: 2800000,
      },
      fac_list: {
        inst: 'Sunrise Polytechnic Institute',
        trust: 'Sunrise Welfare Society',
        prog: 'Polytechnic',
        intake: 120,
        fac: 7,
        sqm: 8000,
        pc: 130,
        validTo: '2026-11-30',
        surp: 2800000,
      },
      infra_stmt: {
        inst: 'Sunrise Polytechnic Institute',
        trust: 'Sunrise Welfare Society',
        prog: 'Polytechnic',
        intake: 120,
        fac: 7,
        sqm: 8000,
        pc: 130,
        validTo: '2026-11-30',
        surp: 2800000,
      },
      audit_fin: {
        inst: 'Sunrise Polytechnic Institute',
        trust: 'Sunrise Welfare Society',
        prog: 'Polytechnic',
        intake: 120,
        fac: 7,
        sqm: 8000,
        pc: 130,
        validTo: '2026-11-30',
        surp: 2800000,
        income: 8000000,
        expenditure: 6000000,
      },
      app_aff: {
        inst: 'Sunrise Polytechnic Institute',
        trust: 'Sunrise Welfare Society',
        prog: 'Polytechnic',
        intake: 120,
        fac: 7,
        sqm: 8000,
        pc: 130,
        validTo: '2026-11-30',
        surp: 2800000,
      },
    },
  },
];
