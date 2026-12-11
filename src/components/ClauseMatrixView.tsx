import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, PenLine, Copy, Check, Loader2, AlertCircle } from "lucide-react";
import type {
  AnalyzedContractRecord,
  ClauseRiskLevel,
  ContractClause,
  RedlineResult,
  RedlineStance,
} from "../types/contract";
import { RiskIndicator } from "./OverviewView";

interface ClauseMatrixViewProps {
  record: AnalyzedContractRecord;
  selectedClauseId: string | null;
  onSelectClause: (id: string) => void;
}

export const ClauseMatrixView: React.FC<ClauseMatrixViewProps> = ({
  record,
  selectedClauseId,
  onSelectClause,
}) => {
  const { analysis, extractedText } = record;
  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState<"All" | ClauseRiskLevel>("All");

  const [stance, setStance] = useState<RedlineStance>("Balanced");
  const [redlines, setRedlines] = useState<Record<string, RedlineResult>>({});
  const [redlineLoading, setRedlineLoading] = useState(false);
  const [redlineError, setRedlineError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const highlightRef = useRef<HTMLElement | null>(null);

  const filteredClauses = useMemo(() => {
    return analysis.clauses.filter((c) => {
      const matchesFilter = riskFilter === "All" || c.riskLevel === riskFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.plainEnglishSummary.toLowerCase().includes(q) ||
        c.originalExcerpt.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [analysis.clauses, riskFilter, searchQuery]);

  const activeClause: ContractClause | undefined = useMemo(() => {
    return (
      analysis.clauses.find((c) => c.id === selectedClauseId) ||
      filteredClauses[0] ||
      analysis.clauses[0]
    );
  }, [analysis.clauses, filteredClauses, selectedClauseId]);

  useEffect(() => {
    if (highlightRef.current) {
      highlightRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeClause?.id]);

  const handleGenerateRedline = async (clause: ContractClause) => {
    setRedlineLoading(true);
    setRedlineError(null);
    const cacheKey = `${clause.id}::${stance}`;
    try {
      const res = await fetch("/api/redline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contractTitle: analysis.contractTitle,
          clauseTitle: clause.title,
          originalExcerpt: clause.originalExcerpt,
          stance,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to draft redline language.");
      }
      setRedlines((prev) => ({ ...prev, [cacheKey]: data as RedlineResult }));
    } catch (err) {
      setRedlineError(err instanceof Error ? err.message : "Failed to draft redline.");
    } finally {
      setRedlineLoading(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // Highlight active excerpt inside full contract text
  const highlightedDocument = useMemo(() => {
    if (!activeClause?.originalExcerpt) {
      return <span>{extractedText}</span>;
    }
    const snippet = activeClause.originalExcerpt.trim();
    const idx = extractedText.toLowerCase().indexOf(snippet.toLowerCase());
    if (idx === -1) {
      // Try matching first 48 chars as fallback anchor
      const prefix = snippet.slice(0, 48).trim();
      const prefixIdx = prefix.length >= 16
        ? extractedText.toLowerCase().indexOf(prefix.toLowerCase())
        : -1;
      if (prefixIdx === -1) {
        return <span>{extractedText}</span>;
      }
      const endIdx = Math.min(extractedText.length, prefixIdx + snippet.length);
      return (
        <>
          <span>{extractedText.slice(0, prefixIdx)}</span>
          <mark
            ref={highlightRef}
            className="bg-amber-200/75 text-slate-950 px-1 py-0.5 rounded-sm"
          >
            {extractedText.slice(prefixIdx, endIdx)}
          </mark>
          <span>{extractedText.slice(endIdx)}</span>
        </>
      );
    }

    return (
      <>
        <span>{extractedText.slice(0, idx)}</span>
        <mark
          ref={highlightRef}
          className="bg-amber-200/75 text-slate-950 px-1 py-0.5 rounded-sm"
        >
          {extractedText.slice(idx, idx + snippet.length)}
        </mark>
        <span>{extractedText.slice(idx + snippet.length)}</span>
      </>
    );
  }, [extractedText, activeClause]);

  const activeRedlineKey = activeClause ? `${activeClause.id}::${stance}` : "";
  const activeRedline = activeRedlineKey ? redlines[activeRedlineKey] : undefined;

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white border border-slate-200 rounded-xl">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter clauses by topic, risk, or wording..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-stone-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-900"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
          {(["All", "High", "Medium", "Low"] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setRiskFilter(level)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                riskFilter === level
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {level === "All" ? `All (${analysis.clauses.length})` : `${level} Risk`}
            </button>
          ))}
        </div>
      </div>

      {/* Dual-Pane Clause Inspector + Document Reader */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Clause Cards + Selected Detail */}
        <div className="xl:col-span-7 space-y-4">
          {filteredClauses.length === 0 ? (
            <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-sm text-slate-500">
              No clauses match your current search or risk filter.
            </div>
          ) : (
            filteredClauses.map((clause, idx) => {
              const isSelected = activeClause?.id === clause.id;
              return (
                <div
                  key={`${clause.id}-${idx}`}
                  onClick={() => onSelectClause(clause.id)}
                  className={`p-5 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-white border-blue-900"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono">{clause.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{clause.category}</span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {clause.title}
                      </h3>
                    </div>
                    <RiskIndicator level={clause.riskLevel} />
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                    {clause.plainEnglishSummary}
                  </p>

                  {isSelected && (
                    <div
                      className="mt-5 pt-4 border-t border-slate-200 space-y-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {clause.keyObligations.length > 0 && (
                        <div className="space-y-1.5">
                          <h4 className="text-xs font-semibold text-slate-700">
                            Key Obligations
                          </h4>
                          <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                            {clause.keyObligations.map((ob, i) => (
                              <li key={i}>{ob}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {clause.redFlags.length > 0 && (
                        <div className="space-y-1.5">
                          <h4 className="text-xs font-semibold text-red-700">
                            Identified Red Flags
                          </h4>
                          <ul className="list-disc pl-5 space-y-1 text-sm text-red-900">
                            {clause.redFlags.map((flag, i) => (
                              <li key={i}>{flag}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="p-3.5 bg-stone-50 border border-slate-200 rounded-lg space-y-1">
                        <h4 className="text-xs font-semibold text-slate-900">
                          Negotiation Recommendation
                        </h4>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {clause.negotiationSuggestion}
                        </p>
                      </div>

                      {/* Redline Generator */}
                      <div className="pt-2 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
                            {(["Balanced", "Protective", "Vendor-Friendly"] as RedlineStance[]).map(
                              (opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => setStance(opt)}
                                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                    stance === opt
                                      ? "bg-white text-slate-900 shadow-xs"
                                      : "text-slate-600 hover:text-slate-900"
                                  }`}
                                >
                                  {opt}
                                </button>
                              )
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={redlineLoading}
                            onClick={() => handleGenerateRedline(clause)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-900 hover:bg-blue-950 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                          >
                            {redlineLoading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <PenLine className="w-3.5 h-3.5" />
                            )}
                            <span>Draft {stance} Redline</span>
                          </button>
                        </div>

                        {redlineError && (
                          <div className="flex items-center gap-2 text-xs text-red-700">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{redlineError}</span>
                          </div>
                        )}

                        {activeRedline && (
                          <div className="p-4 bg-stone-50 border border-slate-200 rounded-lg space-y-3">
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-xs font-semibold text-slate-900">
                                Suggested Fallback Clause ({stance})
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(activeRedline.revisedClause, activeRedlineKey)
                                }
                                className="inline-flex items-center gap-1 text-xs font-medium text-blue-900 hover:underline cursor-pointer"
                              >
                                {copiedId === activeRedlineKey ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Copy Clause</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <p className="text-sm font-mono leading-relaxed text-slate-900 bg-white p-3 border border-slate-200 rounded-md">
                              {activeRedline.revisedClause}
                            </p>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              <span className="font-semibold text-slate-800">Rationale: </span>
                              {activeRedline.rationale}
                            </p>
                            {activeRedline.talkingPoints.length > 0 && (
                              <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                                {activeRedline.talkingPoints.map((tp, idx) => (
                                  <li key={idx}>{tp}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Right: Synchronized Contract Document Reader */}
        <aside className="xl:col-span-5 xl:sticky xl:top-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-stone-50/70">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 truncate">
                Source Contract Reader
              </h3>
              <p className="text-xs text-slate-500 truncate">
                {activeClause ? `Highlighting: ${activeClause.title}` : record.fileName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(extractedText, "full-doc")}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedId === "full-doc" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Text</span>
                </>
              )}
            </button>
          </div>
          <div className="p-5 max-h-[680px] overflow-y-auto text-[13px] leading-relaxed text-slate-800 font-mono whitespace-pre-wrap">
            {highlightedDocument}
          </div>
        </aside>
      </div>
    </div>
  );
};
