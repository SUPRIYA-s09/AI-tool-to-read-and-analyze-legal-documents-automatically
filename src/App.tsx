import React, { useEffect, useState } from "react";
import { Download, Trash2, FileText, ChevronRight } from "lucide-react";
import { SAMPLE_CONTRACTS, type SampleContract } from "./data/sampleContracts";
import type { AnalyzedContractRecord } from "./types/contract";
import { ContractIntake } from "./components/ContractIntake";
import { OverviewView, RiskIndicator } from "./components/OverviewView";
import { ClauseMatrixView } from "./components/ClauseMatrixView";
import { AskCounselView } from "./components/AskCounselView";
import { PythonExtractView } from "./components/PythonExtractView";

type WorkspaceTab = "overview" | "clauses" | "ask" | "python";

const STORAGE_KEY = "clausedesk_history_v1";

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Could not read the selected file."));
    reader.readAsDataURL(file);
  });
}

function buildMarkdownBrief(record: AnalyzedContractRecord): string {
  const { analysis, pythonAnalysis } = record;
  const lines: string[] = [
    `# ${analysis.contractTitle}`,
    `**Type:** ${analysis.contractType} | **Source:** ${record.fileName} | **Overall Risk:** ${analysis.overallRiskLevel}`,
    `**Metrics:** ${pythonAnalysis.metrics.wordCount} words · ${pythonAnalysis.sectionCount} sections · ${pythonAnalysis.metrics.estimatedReadMinutes} min read`,
    "",
    "## Executive Summary",
    analysis.executiveSummary,
    "",
    `**Primary Risk Driver:** ${analysis.overallRiskRationale}`,
    "",
    "## Contracting Parties",
    ...analysis.parties.map((p) => `- **${p.name}** (${p.role}): ${p.obligationsSummary}`),
    "",
    "## Key Dates & Terms",
    ...analysis.keyDatesAndTerms.map(
      (d) => `- **${d.label}** (${d.clauseRef}): ${d.value} — ${d.impact}`
    ),
    "",
    "## Financial Terms",
    ...analysis.financialTerms.map(
      (f) => `- **${f.item}** (${f.clauseRef}): ${f.amountOrRate} (${f.schedule})`
    ),
    "",
    "## Clause-by-Clause Review",
    ...analysis.clauses.flatMap((c) => [
      `### ${c.id} · ${c.title} [${c.riskLevel} Risk]`,
      c.plainEnglishSummary,
      c.redFlags.length ? `- **Red Flags:** ${c.redFlags.join("; ")}` : "",
      `- **Suggestion:** ${c.negotiationSuggestion}`,
      "",
    ]),
    "## Missing Protections",
    ...analysis.missingProtections.map(
      (m) => `- **${m.title}** (${m.severity}): ${m.recommendation}`
    ),
  ];
  return lines.filter((l) => l !== "").join("\n");
}

export default function App() {
  const [history, setHistory] = useState<AnalyzedContractRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item): item is AnalyzedContractRecord =>
          Boolean(item && item.id && item.analysis && item.pythonAnalysis && item.extractedText)
      );
    } catch {
      return [];
    }
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");
  const [selectedClauseId, setSelectedClauseId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState("Parsing contract structure with Python...");
  const [error, setError] = useState<string | null>(null);
  const [lastPayload, setLastPayload] = useState<{
    fileName: string;
    mimeType: string;
    text?: string;
    base64Data?: string;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 12)));
    } catch {
      // Ignore storage quota issues
    }
  }, [history]);

  const activeRecord = history.find((item) => item.id === activeId) ?? null;

  const runAnalysisRequest = async (payload: {
    fileName: string;
    mimeType: string;
    text?: string;
    base64Data?: string;
  }) => {
    setLastPayload(payload);
    setIsAnalyzing(true);
    setError(null);
    setActiveId(null);
    setAnalysisStage("Stage 1: Extracting contract structure with Python...");

    const stageTimer = setTimeout(() => {
      setAnalysisStage("Stage 2: Reviewing clauses, obligations, and legal risks...");
    }, 1100);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Contract analysis failed.");
      }

      const newRecord: AnalyzedContractRecord = {
        id: `contract-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        fileName: data.fileName || payload.fileName,
        analyzedAt: new Date().toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        extractedText: data.extractedText,
        analysis: data.analysis,
        pythonAnalysis: data.pythonAnalysis,
      };

      setHistory((prev) => [newRecord, ...prev.slice(0, 11)]);
      setActiveId(newRecord.id);
      setActiveTab("overview");
      setSelectedClauseId(newRecord.analysis.clauses[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze contract.");
    } finally {
      clearTimeout(stageTimer);
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeText = (fileName: string, text: string) => {
    runAnalysisRequest({ fileName, mimeType: "text/plain", text });
  };

  const handleAnalyzeFile = async (file: File) => {
    try {
      const isPlainText =
        file.type === "text/plain" ||
        file.name.toLowerCase().endsWith(".txt") ||
        file.name.toLowerCase().endsWith(".md");

      if (isPlainText) {
        const text = await file.text();
        runAnalysisRequest({ fileName: file.name, mimeType: "text/plain", text });
        return;
      }

      const base64Data = await fileToBase64(file);
      runAnalysisRequest({
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        base64Data,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to read uploaded file.");
    }
  };

  const handleSelectSample = (sample: SampleContract) => {
    runAnalysisRequest({
      fileName: sample.fileName,
      mimeType: "text/plain",
      text: sample.text,
    });
  };

  const handleDeleteRecord = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (activeId === id) {
      setActiveId(null);
    }
  };

  const handleExportBrief = () => {
    if (!activeRecord) return;
    const md = buildMarkdownBrief(activeRecord);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${activeRecord.fileName.replace(/\.[^.]+$/, "")}_Legal_Brief.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleInspectClause = (clauseId: string) => {
    setSelectedClauseId(clauseId);
    setActiveTab("clauses");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF9] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveId(null)}
            className="font-editorial text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            ClauseDesk
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {activeRecord ? (
              <>
                {(
                  [
                    { id: "overview", label: "Overview" },
                    { id: "clauses", label: "Clause Matrix" },
                    { id: "ask", label: "Ask Counsel" },
                    { id: "python", label: "Python Extract" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === tab.id
                        ? "border-blue-900 text-slate-900"
                        : "border-transparent text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </>
            ) : (
              <>
                <span className="py-5 border-b-2 border-blue-900 text-slate-900 whitespace-nowrap shrink-0">
                  Contract Intake
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectSample(SAMPLE_CONTRACTS[0])}
                  className="py-5 border-b-2 border-transparent text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sample SaaS MSA
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectSample(SAMPLE_CONTRACTS[1])}
                  className="py-5 border-b-2 border-transparent text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sample Mutual NDA
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectSample(SAMPLE_CONTRACTS[2])}
                  className="py-5 border-b-2 border-transparent text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Employment &amp; IP
                </button>
              </>
            )}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveId(null);
                setError(null);
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Contract
            </button>
          </div>
        </div>
      </header>

      {/* Main 1440px Workspace */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex flex-col md:flex-row">
        {/* Left Sidebar */}
        <aside className="w-full md:w-64 lg:w-72 shrink-0 border-b md:border-b-0 md:border-r border-slate-200 bg-stone-50/70 p-5 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-500">Recent Contracts</h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {history.length}
              </span>
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                Analyzed contracts appear here for quick switching during your session.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {history.map((item) => {
                  const isCurrent = item.id === activeRecord?.id;
                  return (
                    <li key={item.id}>
                      <div
                        onClick={() => {
                          setActiveId(item.id);
                          setActiveTab("overview");
                          setSelectedClauseId(item.analysis.clauses[0]?.id ?? null);
                        }}
                        className={`group flex items-start justify-between gap-2 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                          isCurrent
                            ? "bg-white border-slate-300 text-slate-900"
                            : "bg-transparent border-transparent hover:bg-white/70 hover:border-slate-200 text-slate-700"
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-semibold truncate">
                            {item.analysis.contractTitle}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {item.analysis.overallRiskLevel} Risk · {item.analyzedAt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteRecord(item.id, e)}
                          aria-label={`Remove ${item.analysis.contractTitle}`}
                          className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-700 p-1 transition-opacity cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {activeRecord ? (
            <div className="space-y-3 pt-4 border-t border-slate-200">
              <h2 className="text-xs font-semibold text-slate-500">
                Python Section Outline
              </h2>
              <ul className="space-y-1">
                {activeRecord.pythonAnalysis.sections.map((sec, idx) => (
                  <li key={`${sec.index}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => {
                        const secWords = sec.title
                          .toLowerCase()
                          .replace(/[^a-z0-9\s]/g, " ")
                          .split(/\s+/)
                          .filter((w) => w.length >= 3);
                        const match = activeRecord.analysis.clauses.find((c) => {
                          const cTitle = c.title.toLowerCase();
                          return (
                            secWords.some((w) => cTitle.includes(w)) ||
                            c.originalExcerpt.toLowerCase().includes(sec.preview.slice(0, 24).toLowerCase())
                          );
                        });
                        if (match) {
                          setSelectedClauseId(match.id);
                        }
                        setActiveTab("clauses");
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2 py-1.5 text-left text-xs text-slate-600 hover:text-slate-900 hover:bg-white rounded-md transition-colors cursor-pointer"
                    >
                      <span className="truncate">{sec.title}</span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                        {sec.wordCount}w
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="space-y-2.5 pt-4 border-t border-slate-200">
              <h2 className="text-xs font-semibold text-slate-500">Quick Samples</h2>
              <ul className="space-y-1">
                {SAMPLE_CONTRACTS.map((sample) => (
                  <li key={sample.id}>
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => handleSelectSample(sample)}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-white hover:text-slate-900 rounded-md transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{sample.title}</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 min-w-0">
          {!activeRecord ? (
            <ContractIntake
              isAnalyzing={isAnalyzing}
              analysisStage={analysisStage}
              error={error}
              canRetry={Boolean(lastPayload)}
              onRetry={() => {
                if (lastPayload) runAnalysisRequest(lastPayload);
              }}
              onAnalyzeText={handleAnalyzeText}
              onAnalyzeFile={handleAnalyzeFile}
              onSelectSample={handleSelectSample}
            />
          ) : (
            <div className="p-6 lg:p-8 space-y-6">
              {/* Contextual Document Sub-Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{activeRecord.analysis.contractType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{activeRecord.fileName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {activeRecord.pythonAnalysis.metrics.wordCount.toLocaleString()} words
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {activeRecord.pythonAnalysis.metrics.estimatedReadMinutes} min read
                    </span>
                  </div>
                  <h1 className="font-editorial text-2xl lg:text-3xl font-semibold text-slate-900 text-balance">
                    {activeRecord.analysis.contractTitle}
                  </h1>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <RiskIndicator level={activeRecord.analysis.overallRiskLevel} />
                  <button
                    type="button"
                    onClick={handleExportBrief}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white hover:bg-stone-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Brief</span>
                  </button>
                </div>
              </div>

              {/* Mobile Workspace Tab Switcher */}
              <div className="flex md:hidden items-center gap-1 p-1 bg-stone-100 rounded-lg overflow-x-auto">
                {(
                  [
                    { id: "overview", label: "Overview" },
                    { id: "clauses", label: "Clauses" },
                    { id: "ask", label: "Ask Counsel" },
                    { id: "python", label: "Python" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === tab.id
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === "overview" && (
                <OverviewView
                  key={activeRecord.id}
                  record={activeRecord}
                  onInspectClause={handleInspectClause}
                />
              )}

              {activeTab === "clauses" && (
                <ClauseMatrixView
                  key={activeRecord.id}
                  record={activeRecord}
                  selectedClauseId={selectedClauseId}
                  onSelectClause={setSelectedClauseId}
                />
              )}

              {activeTab === "ask" && (
                <AskCounselView key={activeRecord.id} record={activeRecord} />
              )}

              {activeTab === "python" && (
                <PythonExtractView key={activeRecord.id} record={activeRecord} />
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
