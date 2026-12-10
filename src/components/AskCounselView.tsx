import React, { useState } from "react";
import { Send, Loader2, AlertCircle, BookOpen } from "lucide-react";
import type { AnalyzedContractRecord, ChatTurn } from "../types/contract";

interface AskCounselViewProps {
  record: AnalyzedContractRecord;
}

const STARTER_QUESTIONS = [
  "What are the exact renewal dates and cancellation notice deadlines?",
  "Is our liability capped fairly or are there uncapped exclusions?",
  "Who owns custom work product, data, or inventions created under this agreement?",
  "Under what conditions can either party terminate early?",
];

export const AskCounselView: React.FC<AskCounselViewProps> = ({ record }) => {
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [isAsking, setIsAsking] = useState(false);

  const askQuestion = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isAsking) return;

    const turnId = `turn-${Date.now()}`;
    setTurns((prev) => [
      ...prev,
      { id: turnId, question: trimmed, createdAt: new Date().toLocaleTimeString() },
    ]);
    setQuestion("");
    setIsAsking(true);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contractTitle: record.analysis.contractTitle,
          contractText: record.extractedText,
          question: trimmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to answer question.");
      }

      setTurns((prev) =>
        prev.map((t) => (t.id === turnId ? { ...t, response: data } : t))
      );
    } catch (err) {
      setTurns((prev) =>
        prev.map((t) =>
          t.id === turnId
            ? {
                ...t,
                error: err instanceof Error ? err.message : "Failed to process question.",
              }
            : t
        )
      );
    } finally {
      setIsAsking(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    askQuestion(question);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="p-6 bg-white border border-slate-200 rounded-xl space-y-4">
        <div className="space-y-1">
          <h2 className="font-editorial text-xl font-semibold text-slate-900">
            Ask Counsel About This Agreement
          </h2>
          <p className="text-sm text-slate-600">
            Ask specific questions about obligations, notice periods, remedies, or missing terms. Answers cite exact sections from {record.fileName}.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question about this contract..."
            className="flex-1 px-4 py-2.5 text-sm bg-stone-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-900"
          />
          <button
            type="submit"
            disabled={isAsking || !question.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-900 hover:bg-blue-950 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            {isAsking ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>Ask Question</span>
          </button>
        </form>

        <div className="pt-2 space-y-2">
          <p className="text-xs font-medium text-slate-500">Suggested Legal Prompts</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {STARTER_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isAsking}
                onClick={() => askQuestion(q)}
                className="text-left px-3.5 py-2.5 text-xs text-slate-700 bg-stone-50 hover:bg-stone-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      {turns.length === 0 ? (
        <div className="p-10 bg-white border border-slate-200 rounded-xl text-center space-y-2">
          <BookOpen className="w-6 h-6 text-slate-400 mx-auto" />
          <p className="text-sm font-medium text-slate-700">No questions asked yet</p>
          <p className="text-xs text-slate-500">
            Select a prompt above or enter your own legal question to get clause-cited analysis.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {turns.map((turn) => (
            <div
              key={turn.id}
              className="p-6 bg-white border border-slate-200 rounded-xl space-y-4"
            >
              <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-slate-900">{turn.question}</h3>
                <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
                  {turn.createdAt}
                </span>
              </div>

              {!turn.response && !turn.error && (
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-900" />
                  <span>Reviewing contract clauses...</span>
                </div>
              )}

              {turn.error && (
                <div className="flex items-center gap-2 text-sm text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{turn.error}</span>
                </div>
              )}

              {turn.response && (
                <div className="space-y-3">
                  <p className="text-sm leading-relaxed text-slate-800 whitespace-pre-line">
                    {turn.response.answer}
                  </p>

                  {turn.response.citedClauses.length > 0 && (
                    <div className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">Cited Sections: </span>
                      {turn.response.citedClauses.join(" · ")}
                    </div>
                  )}

                  {turn.response.riskNote && (
                    <div className="p-3 bg-stone-50 border border-slate-200 rounded-lg text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">Practical Takeaway: </span>
                      {turn.response.riskNote}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
