import React, { useState } from "react";
import { AlertTriangle, AlertCircle, CheckCircle2, ShieldAlert, CheckSquare, Square } from "lucide-react";
import type { AnalyzedContractRecord, ClauseRiskLevel, RiskLevel } from "../types/contract";

interface OverviewViewProps {
  record: AnalyzedContractRecord;
  onInspectClause: (clauseId: string) => void;
}

export function RiskIndicator({ level }: { level: RiskLevel | ClauseRiskLevel }) {
  if (level === "Critical" || level === "High") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>{level} Risk</span>
      </span>
    );
  }
  if (level === "Medium") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap shrink-0">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Medium Risk</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      <span>Low Risk</span>
    </span>
  );
}

export const OverviewView: React.FC<OverviewViewProps> = ({ record, onInspectClause }) => {
  const { analysis, pythonAnalysis } = record;
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});

  const highRiskCount = analysis.clauses.filter((c) => c.riskLevel === "High").length;
  const mediumRiskCount = analysis.clauses.filter((c) => c.riskLevel === "Medium").length;

  const toggleChecklist = (idx: number) => {
    setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="space-y-8">
      {/* 4-column quantitative metrics strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Document Volume</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums font-mono">
            {pythonAnalysis.metrics.wordCount.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            words · {pythonAnalysis.sectionCount} Python sections
          </p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Clauses Reviewed</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums font-mono">
            {analysis.clauses.length}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {pythonAnalysis.definedTerms.length} defined terms
          </p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Attention Flags</p>
          <p className="text-2xl font-semibold text-red-700 tabular-nums font-mono">
            {highRiskCount}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            high risk · {mediumRiskCount} medium review
          </p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Missing Protections</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums font-mono">
            {analysis.missingProtections.length}
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            {analysis.actionChecklist.length} action items
          </p>
        </div>
      </div>

      {/* Executive Brief */}
      <section className="p-6 bg-white border border-slate-200 rounded-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100">
          <h2 className="font-editorial text-xl font-semibold text-slate-900">
            Executive Brief &amp; Risk Assessment
          </h2>
          <RiskIndicator level={analysis.overallRiskLevel} />
        </div>
        <p className="text-[15px] leading-relaxed text-slate-700">
          {analysis.executiveSummary}
        </p>
        <div className="pt-2 text-sm text-slate-600">
          <span className="font-semibold text-slate-900">Primary Risk Driver: </span>
          {analysis.overallRiskRationale}
        </div>
      </section>

      {/* Parties & Obligations Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-editorial text-lg font-semibold text-slate-900">
            Contracting Parties
          </h2>
        </div>
        {analysis.parties.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No explicit contracting parties detected.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-stone-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-6">Party Name</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-6">Core Obligations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analysis.parties.map((party, idx) => (
                  <tr key={idx} className="hover:bg-stone-50/50">
                    <td className="py-3 px-6 font-medium text-slate-900 whitespace-nowrap">
                      {party.name}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{party.role}</td>
                    <td className="py-3 px-6 text-slate-700 leading-relaxed">
                      {party.obligationsSummary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Dates & Financials Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-editorial text-lg font-semibold text-slate-900">
              Key Dates, Notice &amp; Term
            </h2>
          </div>
          {analysis.keyDatesAndTerms.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No explicit term dates extracted.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-stone-50/80 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-5">Term</th>
                    <th className="py-2.5 px-4">Value</th>
                    <th className="py-2.5 px-5">Impact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analysis.keyDatesAndTerms.map((item, idx) => (
                    <tr key={idx} className="hover:bg-stone-50/50">
                      <td className="py-3 px-5 font-medium text-slate-900">
                        <div>{item.label}</div>
                        <div className="text-xs font-mono text-slate-500">{item.clauseRef}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                        {item.value}
                      </td>
                      <td className="py-3 px-5 text-slate-600 text-xs leading-relaxed">
                        {item.impact}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-editorial text-lg font-semibold text-slate-900">
              Financial &amp; Liability Figures
            </h2>
          </div>
          {analysis.financialTerms.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No monetary figures specified in this agreement.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-stone-50/80 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-5">Item</th>
                    <th className="py-2.5 px-4">Schedule</th>
                    <th className="py-2.5 px-5 text-right">Amount / Cap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analysis.financialTerms.map((fin, idx) => (
                    <tr key={idx} className="hover:bg-stone-50/50">
                      <td className="py-3 px-5 font-medium text-slate-900">
                        <div>{fin.item}</div>
                        <div className="text-xs font-mono text-slate-500">{fin.clauseRef}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{fin.schedule}</td>
                      <td className="py-3 px-5 text-right font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        {fin.amountOrRate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Missing Protections & Action Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="p-6 bg-white border border-slate-200 rounded-xl space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-slate-700" />
            <h2 className="font-editorial text-lg font-semibold text-slate-900">
              Missing Standard Protections
            </h2>
          </div>
          {analysis.missingProtections.length === 0 ? (
            <p className="text-sm text-slate-500">No major standard protections appear omitted.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {analysis.missingProtections.map((gap, idx) => (
                <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-slate-900">{gap.title}</h3>
                    <RiskIndicator level={gap.severity} />
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">{gap.recommendation}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="p-6 bg-white border border-slate-200 rounded-xl space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-editorial text-lg font-semibold text-slate-900">
              Negotiation Action Checklist
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {Object.values(checkedItems).filter(Boolean).length}/{analysis.actionChecklist.length} resolved
            </span>
          </div>
          {analysis.actionChecklist.length === 0 ? (
            <p className="text-sm text-slate-500">No urgent negotiation edits flagged.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {analysis.actionChecklist.map((item, idx) => {
                const checked = !!checkedItems[idx];
                const matchingClause = analysis.clauses.find(
                  (c) =>
                    c.title.toLowerCase().includes(item.targetClause.toLowerCase()) ||
                    item.targetClause.toLowerCase().includes(c.id.toLowerCase())
                );
              return (
                <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleChecklist(idx)}
                    aria-label={`Mark ${item.action} complete`}
                    className="mt-0.5 text-slate-500 hover:text-slate-900 cursor-pointer shrink-0"
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-blue-900" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                  <div className="flex-1 space-y-1">
                    <p
                      className={`text-sm leading-relaxed ${
                        checked ? "line-through text-slate-400" : "text-slate-800"
                      }`}
                    >
                      {item.action}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>Priority: {item.priority}</span>
                      <span aria-hidden="true">·</span>
                      {matchingClause ? (
                        <button
                          type="button"
                          onClick={() => onInspectClause(matchingClause.id)}
                          className="text-blue-900 hover:underline font-medium cursor-pointer"
                        >
                          Inspect {item.targetClause}
                        </button>
                      ) : (
                        <span>{item.targetClause}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
