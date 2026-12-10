import React from "react";
import type { AnalyzedContractRecord } from "../types/contract";
import { RiskIndicator } from "./OverviewView";

interface PythonExtractViewProps {
  record: AnalyzedContractRecord;
}

export const PythonExtractView: React.FC<PythonExtractViewProps> = ({ record }) => {
  const { pythonAnalysis } = record;

  return (
    <div className="space-y-6">
      {/* Deterministic Parser Summary */}
      <div className="p-6 bg-white border border-slate-200 rounded-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-slate-900">
              Python Structural Extraction Report
            </h2>
            <p className="text-sm text-slate-600">
              Deterministic pre-processing output from <span className="font-mono text-xs">python/contract_parser.py</span> before AI semantic review.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-600">
            Pipeline: {pythonAnalysis.extractionMethod}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-1">
          <div>
            <p className="text-xs text-slate-500">Words</p>
            <p className="text-lg font-mono font-semibold text-slate-900 tabular-nums">
              {pythonAnalysis.metrics.wordCount.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Sentences</p>
            <p className="text-lg font-mono font-semibold text-slate-900 tabular-nums">
              {pythonAnalysis.metrics.sentenceCount.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Avg Words / Sentence</p>
            <p className="text-lg font-mono font-semibold text-slate-900 tabular-nums">
              {pythonAnalysis.metrics.avgWordsPerSentence}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Sections Parsed</p>
            <p className="text-lg font-mono font-semibold text-slate-900 tabular-nums">
              {pythonAnalysis.sectionCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Est. Read Time</p>
            <p className="text-lg font-mono font-semibold text-slate-900 tabular-nums">
              {pythonAnalysis.metrics.estimatedReadMinutes} min
            </p>
          </div>
        </div>
      </div>

      {/* Deterministic Keyword Signals */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-editorial text-lg font-semibold text-slate-900">
            Regex Legal Risk Signals Detected by Python
          </h3>
        </div>
        {pythonAnalysis.keywordFlags.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No standard risk pattern keywords matched in deterministic scan.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-stone-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-6">Legal Signal</th>
                  <th className="py-2.5 px-4">Severity</th>
                  <th className="py-2.5 px-4">Sample Match</th>
                  <th className="py-2.5 px-6 text-right">Occurrences</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pythonAnalysis.keywordFlags.map((flag, idx) => (
                  <tr key={idx} className="hover:bg-stone-50/50">
                    <td className="py-3 px-6 font-medium text-slate-900">{flag.signal}</td>
                    <td className="py-3 px-4">
                      <RiskIndicator level={flag.severity} />
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">
                      "{flag.matchedPhrase}"
                    </td>
                    <td className="py-3 px-6 text-right font-mono text-xs text-slate-900 tabular-nums">
                      {flag.occurrences}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Entities: Defined Terms, Amounts, Dates */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <section className="p-5 bg-white border border-slate-200 rounded-xl space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Defined Terms ({pythonAnalysis.definedTerms.length})
          </h3>
          {pythonAnalysis.definedTerms.length === 0 ? (
            <p className="text-xs text-slate-500">None extracted.</p>
          ) : (
            <ul className="space-y-1.5 text-xs font-mono text-slate-700">
              {pythonAnalysis.definedTerms.map((term, i) => (
                <li key={i} className="py-1 border-b border-slate-100 last:border-b-0">
                  "{term}"
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="p-5 bg-white border border-slate-200 rounded-xl space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Monetary &amp; Rate Figures ({pythonAnalysis.amounts.length})
          </h3>
          {pythonAnalysis.amounts.length === 0 ? (
            <p className="text-xs text-slate-500">None extracted.</p>
          ) : (
            <ul className="space-y-1.5 text-xs font-mono text-slate-700 tabular-nums">
              {pythonAnalysis.amounts.map((amt, i) => (
                <li key={i} className="py-1 border-b border-slate-100 last:border-b-0">
                  {amt}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="p-5 bg-white border border-slate-200 rounded-xl space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Dates &amp; Notice Durations ({pythonAnalysis.datesAndDurations.length})
          </h3>
          {pythonAnalysis.datesAndDurations.length === 0 ? (
            <p className="text-xs text-slate-500">None extracted.</p>
          ) : (
            <ul className="space-y-1.5 text-xs font-mono text-slate-700 tabular-nums">
              {pythonAnalysis.datesAndDurations.map((dt, i) => (
                <li key={i} className="py-1 border-b border-slate-100 last:border-b-0">
                  {dt}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Section Segmentation Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-editorial text-lg font-semibold text-slate-900">
            Segmented Document Sections
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-stone-50/80 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-6 w-14">#</th>
                <th className="py-2.5 px-4">Section Heading</th>
                <th className="py-2.5 px-4 text-right">Words</th>
                <th className="py-2.5 px-6">Excerpt Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pythonAnalysis.sections.map((sec) => (
                <tr key={sec.index} className="hover:bg-stone-50/50">
                  <td className="py-3 px-6 font-mono text-xs text-slate-500 tabular-nums">
                    {String(sec.index).padStart(2, "0")}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900">{sec.title}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                    {sec.wordCount}
                  </td>
                  <td className="py-3 px-6 text-xs text-slate-600 max-w-md truncate">
                    {sec.preview}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
