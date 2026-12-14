import React, { useState, useRef } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  FileText,
  Building2,
  Users,
  Cpu,
  Flame,
  Scale,
  Calculator,
  Copy,
  Check,
  Download,
  RotateCcw,
  Sparkles,
  Upload,
  BookOpen,
  Printer,
  FileCode,
  Layout,
  ChevronRight,
  RefreshCw,
  Eye,
  ClipboardCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  AICTE_NORMS,
  ProgrammeType,
  ValidationOutput,
  ExtractedEntities,
  evaluateAICTERules,
  extractEntitiesFromRawText,
  createEmptyEntities,
} from './engine/aicte-validator';
import { BENCHMARK_CASES, BenchmarkCase } from './engine/benchmark-data';
import {
  generateValidationReportHTML,
  generateValidationReportFilename,
  getRuleRecommendation,
} from './engine/report-generator';
import { ReportPreviewModal } from './components/ReportPreviewModal';

export default function App() {
  const [selectedBenchmark, setSelectedBenchmark] = useState<string>(BENCHMARK_CASES[0].id);
  const [programme, setProgramme] = useState<ProgrammeType>('Engineering');
  const [rawText, setRawText] = useState<string>(BENCHMARK_CASES[0].rawText);
  const [inputMode, setInputMode] = useState<'text' | 'tabs' | 'prototype_preview'>('text');
  const [useLLM, setUseLLM] = useState<boolean>(false);
  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [showRawSchema, setShowRawSchema] = useState<boolean>(false);
  const [activeDocTab, setActiveDocTab] = useState<keyof ExtractedEntities>('soc_reg');

  // Uploaded prototype HTML file handling
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedHtmlContent, setUploadedHtmlContent] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Extracted entities state
  const [entities, setEntities] = useState<ExtractedEntities>(BENCHMARK_CASES[0].entities);

  // Validation output state
  const [result, setResult] = useState<ValidationOutput>(() =>
    evaluateAICTERules(BENCHMARK_CASES[0].entities, 'Engineering')
  );

  // Load benchmark case
  const handleLoadBenchmark = (b: BenchmarkCase) => {
    setSelectedBenchmark(b.id);
    setProgramme(b.programme);
    setRawText(b.rawText);
    setEntities(b.entities);
    const evaluated = evaluateAICTERules(b.entities, b.programme);
    setResult(evaluated);
  };

  // Run validation
  const runValidation = async (customEntities?: ExtractedEntities) => {
    setIsValidating(true);
    try {
      if (inputMode === 'text' || inputMode === 'prototype_preview') {
        const res = await fetch('/api/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rawText,
            prog: programme,
            useLLM,
          }),
        });

        if (res.ok) {
          const data: ValidationOutput = await res.json();
          setResult(data);
          setEntities(data.ex as ExtractedEntities);
          setIsValidating(false);
          return;
        }
      }

      const baseEntities = customEntities || (inputMode === 'text' ? extractEntitiesFromRawText(rawText) : entities);
      setEntities(baseEntities);
      const computed = evaluateAICTERules(baseEntities, programme);
      setResult(computed);
    } catch (err) {
      console.warn('Fallback validation run:', err);
      const baseEntities = customEntities || entities;
      const computed = evaluateAICTERules(baseEntities, programme);
      setResult(computed);
    } finally {
      setIsValidating(false);
    }
  };

  // Handle uploaded prototype file (such as aicte_validator_prototype.html)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFileName(file.name);
    const reader = new FileReader();

    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) return;

      if (file.name.endsWith('.html') || file.name.endsWith('.htm')) {
        setUploadedHtmlContent(content);
        // Extract text inside HTML tags for OCR stream
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = content;
        const textOnly = tempDiv.innerText || tempDiv.textContent || '';
        
        if (textOnly.trim().length > 20) {
          setRawText(textOnly);
          const parsed = extractEntitiesFromRawText(textOnly);
          setEntities(parsed);
          setResult(evaluateAICTERules(parsed, programme));
        }
        setInputMode('prototype_preview');
      } else if (file.name.endsWith('.json')) {
        try {
          const json = JSON.parse(content);
          if (json.ex) {
            setEntities(json.ex);
            setResult(evaluateAICTERules(json.ex, programme));
          } else {
            setRawText(content);
            const parsed = extractEntitiesFromRawText(content);
            setEntities(parsed);
            setResult(evaluateAICTERules(parsed, programme));
          }
        } catch {
          setRawText(content);
        }
      } else {
        // Plain text
        setRawText(content);
        const parsed = extractEntitiesFromRawText(content);
        setEntities(parsed);
        setResult(evaluateAICTERules(parsed, programme));
      }
    };

    reader.readAsText(file);
  };

  const handleEntityFieldChange = (
    docKey: keyof ExtractedEntities,
    field: string,
    value: any
  ) => {
    setEntities((prev) => {
      const updated = {
        ...prev,
        [docKey]: {
          ...prev[docKey],
          [field]: value,
        },
      };
      const res = evaluateAICTERules(updated, programme);
      setResult(res);
      return updated;
    });
  };

  const copyJsonOutput = () => {
    const jsonStr = JSON.stringify(result, null, 2);
    navigator.clipboard.writeText(jsonStr);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const reportHtml = generateValidationReportHTML({ result, programme });
  const reportFilename = generateValidationReportFilename(result);

  const downloadReport = () => {
    const blob = new Blob([reportHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', url);
    downloadAnchor.setAttribute('download', reportFilename);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    URL.revokeObjectURL(url);
  };

  const resetToBlank = () => {
    setSelectedBenchmark('blank');
    const empty = createEmptyEntities();
    setEntities(empty);
    setRawText('');
    setResult(evaluateAICTERules(empty, programme));
  };

  const openReportPreview = () => {
    setIsReportModalOpen(true);
  };

  const currentNorms = AICTE_NORMS[programme];

  // Document labels and metadata
  const docMetadata: Record<keyof ExtractedEntities, { name: string; code: string; desc: string }> = {
    soc_reg: { name: 'Society Registration Certificate', code: 'soc_reg', desc: 'Promoting Trust/Society registration and legal charter' },
    land_doc: { name: 'Land Ownership / Lease Document', code: 'land_doc', desc: 'Title deed, revenue records, and trust encumbrance certificate' },
    bldg_plan: { name: 'Approved Building Plan', code: 'bldg_plan', desc: 'Competent municipal town planning authority sanction & built-up area' },
    fire_cert: { name: 'Fire & Life Safety NOC Certificate', code: 'fire_cert', desc: 'Fire department certificate of operational compliance & validity' },
    affil_let: { name: 'University Affiliation Order', code: 'affil_let', desc: 'Sanctioned programmes, disciplines, and approved student intake' },
    fac_list: { name: 'Faculty Roll & Cadre Distribution', code: 'fac_list', desc: 'Teaching faculty list, cadre ratios, and qualification compliance' },
    infra_stmt: { name: 'Infrastructure & Computer Assets', code: 'infra_stmt', desc: 'Laboratories, classrooms, servers, and desktop PC inventory' },
    audit_fin: { name: 'Audited Financial Statements', code: 'audit_fin', desc: 'Chartered Accountant balance sheet, income, expenditure, and surplus' },
    app_aff: { name: 'Institutional Application Affidavit', code: 'app_aff', desc: 'Judicial stamp legal declaration by Chairman/Trustee' },
  };

  const ruleIcons: Record<string, React.ReactNode> = {
    R001: <Users className="w-5 h-5 text-indigo-600" />,
    R002: <Building2 className="w-5 h-5 text-blue-600" />,
    R003: <Cpu className="w-5 h-5 text-purple-600" />,
    R004: <Flame className="w-5 h-5 text-orange-600" />,
    R008: <Scale className="w-5 h-5 text-emerald-600" />,
    R014: <Calculator className="w-5 h-5 text-cyan-600" />,
  };

  // Status color logic
  const getRiskStatus = (score: number) => {
    if (score === 0) {
      return {
        label: 'APPROVED (COMPLIANT)',
        badgeBg: 'bg-emerald-600 text-white',
        cardBorder: 'border-emerald-500',
        textColor: 'text-emerald-700',
        barColor: 'bg-emerald-500',
        icon: <CheckCircle2 className="w-6 h-6 text-emerald-600" />,
        desc: 'Institutional dossier satisfies all AICTE Approval Process Handbook (APH) mathematical norms and cross-document statutory consistency criteria.',
      };
    }
    if (score < 50) {
      return {
        label: 'ACTION REQUIRED (DEFICIENT)',
        badgeBg: 'bg-amber-600 text-white',
        cardBorder: 'border-amber-500',
        textColor: 'text-amber-700',
        barColor: 'bg-amber-500',
        icon: <AlertTriangle className="w-6 h-6 text-amber-600" />,
        desc: 'Deficiencies noted in institutional paperwork or audit calculations. Requires Standing Hearing Committee (SHC) review.',
      };
    }
    return {
      label: 'APPLICATION REJECTED (HIGH RISK)',
      badgeBg: 'bg-rose-600 text-white',
      cardBorder: 'border-rose-500',
      textColor: 'text-rose-700',
      barColor: 'bg-rose-600',
      icon: <XCircle className="w-6 h-6 text-rose-600" />,
      desc: 'Critical non-compliance detected (e.g. expired fire safety NOC, mismatched trust title deed, or deficit faculty/infrastructure).',
    };
  };

  const riskStatus = getRiskStatus(result.score);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col font-sans">
      {/* Official Government Tricolor Bar */}
      <div className="tricolor-stripe w-full"></div>

      {/* Official AICTE Portal Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {/* AICTE Emblem / Seal */}
            <div className="w-12 h-12 rounded-lg bg-orange-600 flex flex-col items-center justify-center text-white shadow font-black tracking-widest border border-orange-500/50">
              <span className="text-xs leading-none">अभातशि</span>
              <span className="text-[9px] font-bold tracking-tighter opacity-90">AICTE</span>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold tracking-widest text-orange-400">
                  Government of India • Ministry of Education
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-[10px] text-slate-400">Smart India Hackathon SIH26261</span>
              </div>
              <h1 className="text-base sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
                All India Council for Technical Education
                <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-orange-600/30 text-orange-300 border border-orange-500/30">
                  Validation Engine
                </span>
              </h1>
              <p className="text-xs text-slate-300">
                Institutional Approval Process Handbook (APH 2026-27) • Automated Scrutiny &amp; Verification Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors shadow-2xs"
              title="Upload your local aicte_validator_prototype.html or document file"
            >
              <Upload className="w-3.5 h-3.5 text-orange-400" />
              <span>Load Local Prototype HTML</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".html,.htm,.txt,.json"
              className="hidden"
              onChange={handleFileUpload}
            />

            <button
              onClick={openReportPreview}
              className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Preview &amp; Print Report</span>
            </button>
          </div>
        </div>
      </header>

      {/* Local File Imported Notification (If file loaded) */}
      {uploadedFileName && (
        <div className="bg-orange-500 text-white px-4 py-2 text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
            <FileCode className="w-4 h-4 shrink-0" />
            <span>
              Loaded local file: <strong className="font-mono">{uploadedFileName}</strong>. Document texts extracted and evaluated against AICTE norms.
            </span>
            <button
              onClick={() => setInputMode('prototype_preview')}
              className="ml-auto underline hover:text-orange-100 font-semibold flex items-center gap-1"
            >
              View Uploaded Prototype HTML <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex-1 w-full space-y-6">
        {/* Top Control Bar & Quick Benchmarks */}
        <section className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <BookOpen className="w-4 h-4 text-orange-600" />
              <span>SIH26261 Institutional Evaluation Benchmarks:</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Academic Programme:</span>
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs font-semibold">
                {(['Engineering', 'MBA', 'Polytechnic'] as ProgrammeType[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => {
                      setProgramme(p);
                      setResult(evaluateAICTERules(entities, p));
                    }}
                    className={`px-3 py-1 rounded-md transition-all ${
                      programme === p
                        ? 'bg-orange-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {BENCHMARK_CASES.map((b) => (
              <button
                key={b.id}
                onClick={() => handleLoadBenchmark(b)}
                className={`text-left p-3 rounded-lg border transition-all ${
                  selectedBenchmark === b.id
                    ? 'border-orange-500 bg-orange-50/70 ring-2 ring-orange-400/20 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="font-bold text-xs text-slate-900 truncate">
                    {b.name.split('(')[0]}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      b.expectedScore === 0
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : b.expectedScore >= 100
                        ? 'bg-rose-100 text-rose-800 border border-rose-300'
                        : 'bg-amber-100 text-amber-800 border border-amber-300'
                    }`}
                  >
                    {b.expectedScore} Risk Pts
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                  {b.description}
                </p>
                <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                  <span className="font-semibold text-slate-700">{b.programme}</span>
                  <span>{b.expectedOutcome.split(' ')[0]}</span>
                </div>
              </button>
            ))}

            <button
              onClick={resetToBlank}
              className={`text-left p-3 rounded-lg border transition-all ${
                selectedBenchmark === 'blank'
                  ? 'border-orange-500 bg-orange-50/70 ring-2 ring-orange-400/20 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="font-bold text-xs text-slate-900">Blank / Missing Documents</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                  75 Risk Pts
                </span>
              </div>
              <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                Evaluates prompt instruction #1: missing documents use null or 0 for numerical fields.
              </p>
              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                <span className="font-semibold text-slate-700">All Null / 0</span>
                <span>Missing Baseline</span>
              </div>
            </button>
          </div>
        </section>

        {/* AICTE Mathematical Norms Quick Reference */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                R001 • Faculty Student Ratio
              </div>
              <div className="text-base font-bold text-slate-900">
                1 Faculty : {currentNorms.students_per_faculty} Students
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                Req &ge; ceil(Total Intake / {currentNorms.students_per_faculty}) • Penalty: 30 pts
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                R002 • Built-Up Area Norm
              </div>
              <div className="text-base font-bold text-slate-900">
                {currentNorms.builtup_sqm_per_60_intake.toLocaleString()} sqm / 60 Intake
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                Req &ge; ({currentNorms.builtup_sqm_per_60_intake} &times; Intake) / 60 • Penalty: 30 pts
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-700 shrink-0">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                R003 • PC / Seat Ratio
              </div>
              <div className="text-base font-bold text-slate-900">
                {currentNorms.pcs_per_intake_seat} Workstation / Seat
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                Req &ge; ceil(Intake &times; {currentNorms.pcs_per_intake_seat}) • Penalty: 25 pts
              </div>
            </div>
          </div>
        </section>

        {/* Primary Validation Scrutiny Result Header Card */}
        <section className={`bg-white rounded-xl border-2 ${riskStatus.cardBorder} p-6 shadow-sm`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-5">
              {/* Circular / Badge Score */}
              <div className="relative">
                <div
                  className={`w-24 h-24 rounded-2xl flex flex-col items-center justify-center font-black shadow-inner border-2 ${
                    result.score === 0
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                      : result.score >= 50
                      ? 'border-rose-500 bg-rose-50 text-rose-800'
                      : 'border-amber-500 bg-amber-50 text-amber-800'
                  }`}
                >
                  <span className="text-3xl tracking-tight leading-none">{result.score}</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mt-1">
                    Risk Score
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-xs px-3 py-1 rounded-md font-bold uppercase tracking-wider ${riskStatus.badgeBg}`}>
                    {riskStatus.label}
                  </span>
                  <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded border border-slate-200">
                    Programme: {programme}
                  </span>
                  <span className="text-xs text-slate-500">
                    Penalty Sum: {result.checks.reduce((sum, c) => sum + (c.st === 'fail' ? c.pts : 0), 0)} pts (Capped at 100)
                  </span>
                </div>

                <h2 className="text-lg font-bold text-slate-900">
                  Scrutiny Committee Automated Decision
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
                  {riskStatus.desc}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-center">
              <button
                onClick={openReportPreview}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors"
              >
                <Eye className="w-4 h-4 text-orange-600" />
                <span>Preview Report</span>
              </button>

              <button
                onClick={downloadReport}
                className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Export Validation Report</span>
              </button>
            </div>
          </div>

          {/* Linear Meter bar */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
              <span>Risk Penalty Scale (0 = Compliant, 100 = Rejection Threshold)</span>
              <span className="font-mono">{result.score} / 100</span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden p-0.5">
              <div
                className={`h-full rounded-full transition-all duration-500 ${riskStatus.barColor}`}
                style={{ width: `${Math.min(100, result.score)}%` }}
              ></div>
            </div>
          </div>
        </section>

        {/* 6 AICTE Rules Evaluation Matrix (R001, R002, R003, R004, R008, R014) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-orange-600" />
              AICTE Regulatory Rules Audit (6 Mandatory Rules)
            </h2>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                {result.checks.filter((c) => c.st === 'pass').length} Passed
              </span>
              <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                {result.checks.filter((c) => c.st === 'fail').length} Failed
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.checks.map((c) => {
              const isPass = c.st === 'pass';
              return (
                <div
                  key={c.rule}
                  className={`bg-white rounded-xl border p-4 shadow-2xs transition-all flex flex-col justify-between ${
                    isPass
                      ? 'border-slate-200 hover:border-emerald-300'
                      : 'border-rose-300 bg-rose-50/20 ring-1 ring-rose-400/20'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                          {ruleIcons[c.rule] || <ShieldCheck className="w-5 h-5 text-slate-600" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">
                              {c.rule}
                            </span>
                            <h3 className="font-bold text-sm text-slate-900">{c.title}</h3>
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center gap-1 ${
                          isPass
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}
                      >
                        {isPass ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5" /> FAIL (+{c.pts})
                          </>
                        )}
                      </span>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-100 space-y-2 text-xs">
                      <div className="flex justify-between items-center text-slate-600">
                        <span className="font-semibold text-slate-500">Expected:</span>
                        <span className="font-mono text-slate-900 font-bold bg-white px-2 py-0.5 rounded border border-slate-200">
                          {c.exp}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-slate-600">
                        <span className="font-semibold text-slate-500">Found:</span>
                        <span
                          className={`font-mono font-bold px-2 py-0.5 rounded border ${
                            isPass
                              ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                              : 'text-rose-800 bg-rose-50 border-rose-200'
                          }`}
                        >
                          {c.found}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-slate-600 pt-1.5 border-t border-slate-200">
                        <span className="font-semibold text-slate-500">Penalty Rule Point:</span>
                        <span className="font-mono font-bold text-slate-900">
                          {c.pts > 0 ? (
                            <span className="text-rose-600 font-extrabold">{c.pts} pts penalty</span>
                          ) : (
                            <span className="text-emerald-600">0 pts (Satisfied)</span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  {c.details && (
                    <p className="mt-3 text-[11px] text-slate-500 leading-relaxed italic border-t border-slate-100 pt-2">
                      {c.details}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Institutional Document Workspace (Text OCR / Tabs / Prototype Preview) */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-orange-600" />
              <span className="font-bold text-sm text-slate-900">Institutional Application Dossier Inspector</span>
              <span className="text-xs text-slate-500">(9 AICTE Standard Documents)</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-200/60 text-xs font-semibold">
                <button
                  onClick={() => setInputMode('text')}
                  className={`px-3 py-1 rounded-md transition-all ${
                    inputMode === 'text' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Raw OCR Stream
                </button>
                <button
                  onClick={() => setInputMode('tabs')}
                  className={`px-3 py-1 rounded-md transition-all ${
                    inputMode === 'tabs' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Interactive Document Grid
                </button>
                {uploadedHtmlContent && (
                  <button
                    onClick={() => setInputMode('prototype_preview')}
                    className={`px-3 py-1 rounded-md transition-all flex items-center gap-1 ${
                      inputMode === 'prototype_preview'
                        ? 'bg-white text-orange-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Layout className="w-3 h-3" />
                    Uploaded Prototype View
                  </button>
                )}
              </div>

              <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none bg-white px-2.5 py-1 rounded-md border border-slate-200">
                <input
                  type="checkbox"
                  checked={useLLM}
                  onChange={(e) => setUseLLM(e.target.checked)}
                  className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                />
                <Sparkles className="w-3.5 h-3.5 text-orange-600" />
                <span className="font-medium">Gemini 3.8 Zero-Shot</span>
              </label>

              <button
                onClick={() => runValidation()}
                disabled={isValidating}
                className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all disabled:opacity-50"
              >
                {isValidating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Evaluating...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    Validate Dossier
                  </>
                )}
              </button>
            </div>
          </div>

          {inputMode === 'prototype_preview' && uploadedHtmlContent ? (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-600 bg-orange-50 p-2.5 rounded-lg border border-orange-200">
                <span>
                  Rendering local prototype file: <strong className="font-mono">{uploadedFileName}</strong>
                </span>
                <span className="text-slate-500">Interactive live preview</span>
              </div>
              <div className="border border-slate-300 rounded-lg overflow-hidden bg-white shadow-inner">
                <iframe
                  title="Uploaded Prototype Preview"
                  srcDoc={uploadedHtmlContent}
                  className="w-full h-[550px] border-0"
                  sandbox="allow-scripts allow-same-origin"
                />
              </div>
            </div>
          ) : inputMode === 'text' ? (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <p>
                  Paste institutional application OCR document text. Use separators such as{' '}
                  <code className="text-orange-700 bg-orange-50 px-1 py-0.5 rounded font-mono font-bold">
                    === SOC_REG ===
                  </code>{' '}
                  or paste the raw OCR stream directly.
                </p>
                <span className="font-mono">{rawText.length} characters</span>
              </div>
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="=== SOC_REG ===
Certificate of Registration...
Trust Name: ...

=== LAND_DOC ===
Title Deed...
Builtup Area: ... sqm

=== FIRE_CERT ===
Fire Safety NOC...
Valid Till: 2026-12-31"
                rows={12}
                className="w-full font-mono text-xs p-3.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 bg-slate-900 text-slate-100 leading-relaxed shadow-inner"
              />
            </div>
          ) : (
            <div className="p-4 space-y-4">
              {/* Document selection sub-tabs */}
              <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2.5">
                {(Object.keys(docMetadata) as (keyof ExtractedEntities)[]).map((key) => {
                  const isActive = activeDocTab === key;
                  return (
                    <button
                      key={key}
                      onClick={() => setActiveDocTab(key)}
                      className={`px-3 py-1.5 text-xs rounded-md font-semibold transition-all flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-orange-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      <span className="font-mono text-[10px] opacity-80">{key}</span>
                      <span>{docMetadata[key].name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active document fields editor */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <div className="mb-4">
                  <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-orange-100 text-orange-800 font-bold">
                      {activeDocTab}
                    </span>
                    {docMetadata[activeDocTab].name}
                  </h3>
                  <p className="text-xs text-slate-500">{docMetadata[activeDocTab].desc}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      Institution Name (inst)
                    </label>
                    <input
                      type="text"
                      value={entities[activeDocTab].inst || ''}
                      onChange={(e) =>
                        handleEntityFieldChange(activeDocTab, 'inst', e.target.value || null)
                      }
                      placeholder="e.g. Apex Institute of Technology"
                      className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 bg-white"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      Trust / Society Name (trust)
                    </label>
                    <input
                      type="text"
                      value={entities[activeDocTab].trust || ''}
                      onChange={(e) =>
                        handleEntityFieldChange(activeDocTab, 'trust', e.target.value || null)
                      }
                      placeholder="e.g. Apex Educational Foundation"
                      className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 bg-white"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      Programme (prog)
                    </label>
                    <input
                      type="text"
                      value={entities[activeDocTab].prog || ''}
                      onChange={(e) =>
                        handleEntityFieldChange(activeDocTab, 'prog', e.target.value || null)
                      }
                      placeholder="Engineering / MBA / Polytechnic"
                      className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 bg-white"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      Total Student Intake (intake)
                    </label>
                    <input
                      type="number"
                      value={entities[activeDocTab].intake}
                      onChange={(e) =>
                        handleEntityFieldChange(
                          activeDocTab,
                          'intake',
                          parseInt(e.target.value, 10) || 0
                        )
                      }
                      className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      Faculty Count (fac)
                    </label>
                    <input
                      type="number"
                      value={entities[activeDocTab].fac}
                      onChange={(e) =>
                        handleEntityFieldChange(
                          activeDocTab,
                          'fac',
                          parseInt(e.target.value, 10) || 0
                        )
                      }
                      className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      Built-Up Area sqm (sqm)
                    </label>
                    <input
                      type="number"
                      value={entities[activeDocTab].sqm}
                      onChange={(e) =>
                        handleEntityFieldChange(
                          activeDocTab,
                          'sqm',
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      Desktop Computers (pc)
                    </label>
                    <input
                      type="number"
                      value={entities[activeDocTab].pc}
                      onChange={(e) =>
                        handleEntityFieldChange(
                          activeDocTab,
                          'pc',
                          parseInt(e.target.value, 10) || 0
                        )
                      }
                      className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      Valid Till Date (validTo)
                    </label>
                    <input
                      type="text"
                      value={entities[activeDocTab].validTo || ''}
                      onChange={(e) =>
                        handleEntityFieldChange(activeDocTab, 'validTo', e.target.value || null)
                      }
                      placeholder="e.g. 2027-06-30"
                      className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      Audited Surplus (surp)
                    </label>
                    <input
                      type="number"
                      value={entities[activeDocTab].surp}
                      onChange={(e) =>
                        handleEntityFieldChange(
                          activeDocTab,
                          'surp',
                          parseFloat(e.target.value) || 0
                        )
                      }
                      className="w-full text-xs px-3 py-2 rounded-md border border-slate-300 bg-white font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Extracted Entities Schema Table (ex object) */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 bg-slate-50 flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-orange-600" />
              Extracted Entities Matrix (<code className="text-xs text-orange-700 font-bold">ex</code> Schema Object)
            </h3>
            <span className="text-xs text-slate-500">All 9 AICTE Institutional Documents</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-100 text-slate-800 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5">Doc ID</th>
                  <th className="px-3 py-2.5">Institution Name (inst)</th>
                  <th className="px-3 py-2.5">Trust / Society (trust)</th>
                  <th className="px-3 py-2.5">Prog</th>
                  <th className="px-3 py-2.5 text-right">Intake</th>
                  <th className="px-3 py-2.5 text-right">Faculty</th>
                  <th className="px-3 py-2.5 text-right">Area (sqm)</th>
                  <th className="px-3 py-2.5 text-right">PCs</th>
                  <th className="px-3 py-2.5">Valid Till</th>
                  <th className="px-3 py-2.5 text-right">Surplus (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                {Object.entries(result.ex).map(([key, doc]) => (
                  <tr key={key} className="hover:bg-slate-50 transition-colors">
                    <td className="px-3 py-2 font-bold text-orange-700">{key}</td>
                    <td className="px-3 py-2 font-sans truncate max-w-[150px]" title={doc.inst || 'null'}>
                      {doc.inst || <span className="text-slate-400 italic">null</span>}
                    </td>
                    <td className="px-3 py-2 font-sans truncate max-w-[150px]" title={doc.trust || 'null'}>
                      {doc.trust || <span className="text-slate-400 italic">null</span>}
                    </td>
                    <td className="px-3 py-2">{doc.prog || <span className="text-slate-400 italic">null</span>}</td>
                    <td className="px-3 py-2 text-right">{doc.intake}</td>
                    <td className="px-3 py-2 text-right">{doc.fac}</td>
                    <td className="px-3 py-2 text-right">{doc.sqm.toLocaleString()}</td>
                    <td className="px-3 py-2 text-right">{doc.pc}</td>
                    <td className="px-3 py-2">{doc.validTo || <span className="text-slate-400 italic">null</span>}</td>
                    <td className="px-3 py-2 text-right">{doc.surp.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Official Scrutiny Deficiency & Action Plan Report Summary */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-orange-600" />
              <h3 className="font-bold text-sm text-slate-900">
                Scrutiny Committee Deficiency &amp; Action Plan Report
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={openReportPreview}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Printer className="w-3.5 h-3.5 text-orange-600" />
                <span>Print / Save as PDF</span>
              </button>

              <button
                onClick={downloadReport}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-orange-400" />
                <span>Download Full HTML Report</span>
              </button>

              <button
                onClick={() => setShowRawSchema((prev) => !prev)}
                className="px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 text-xs font-medium flex items-center gap-1 transition-colors"
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>API Payload</span>
                {showRawSchema ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="p-4 space-y-4">
            {result.checks.every((c) => c.st === 'pass') ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-emerald-900">
                    All 6 Statutory AICTE Checks Cleared — Recommended for Approval
                  </h4>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    No faculty, built-up area, computing infrastructure, fire safety validity, trust title consistency, or financial arithmetic discrepancies were detected. Export the official scrutiny report for filing.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-rose-700 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>
                    {result.checks.filter((c) => c.st === 'fail').length} Deficienc
                    {result.checks.filter((c) => c.st === 'fail').length === 1 ? 'y' : 'ies'} Flagged for Remedial Submission:
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {result.checks
                    .filter((c) => c.st === 'fail')
                    .map((fc) => (
                      <div
                        key={fc.rule}
                        className="rounded-lg border border-rose-200 bg-rose-50/50 p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-rose-900">
                            [{fc.rule}] {fc.title}
                          </span>
                          <span className="text-[11px] font-mono font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded">
                            +{fc.pts} Penalty Pts
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          <strong className="text-slate-900">Required Action:</strong>{' '}
                          {getRuleRecommendation(fc)}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {showRawSchema && (
              <div className="bg-slate-900 rounded-lg border border-slate-800 overflow-hidden text-slate-100">
                <div className="border-b border-slate-800 px-3 py-2 bg-slate-950 flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold text-emerald-400">
                    Raw Validation Payload (SIH26261 Schema)
                  </span>
                  <button
                    onClick={copyJsonOutput}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-mono flex items-center gap-1 transition-colors"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copied ? 'Copied' : 'Copy JSON'}
                  </button>
                </div>
                <pre className="p-3 font-mono text-xs leading-relaxed overflow-x-auto text-emerald-300 max-h-[300px]">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Official Report Preview & Print Modal */}
      <ReportPreviewModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        reportHtml={reportHtml}
        filename={reportFilename}
        onDownload={downloadReport}
      />

      {/* Government Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-8 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p className="font-bold text-slate-700">
            All India Council for Technical Education (AICTE) • Ministry of Education, Government of India
          </p>
          <p>
            Nelson Mandela Marg, Vasant Kunj, New Delhi - 110070 • Prototype SIH26261
          </p>
        </div>
      </footer>
    </div>
  );
}
