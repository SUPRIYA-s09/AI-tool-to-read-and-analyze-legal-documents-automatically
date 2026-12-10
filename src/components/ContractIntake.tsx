import React, { useRef, useState } from "react";
import { Upload, FileText, ArrowRight, AlertCircle, Loader2 } from "lucide-react";
import { SAMPLE_CONTRACTS, type SampleContract } from "../data/sampleContracts";

interface ContractIntakeProps {
  isAnalyzing: boolean;
  analysisStage: string;
  error: string | null;
  canRetry?: boolean;
  onRetry?: () => void;
  onAnalyzeText: (fileName: string, text: string) => void;
  onAnalyzeFile: (file: File) => void;
  onSelectSample: (sample: SampleContract) => void;
}

export const ContractIntake: React.FC<ContractIntakeProps> = ({
  isAnalyzing,
  analysisStage,
  error,
  canRetry,
  onRetry,
  onAnalyzeText,
  onAnalyzeFile,
  onSelectSample,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onAnalyzeFile(file);
      e.target.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onAnalyzeFile(file);
    }
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedText.trim()) return;
    const name = customTitle.trim() ? `${customTitle.trim()}.txt` : "Pasted_Contract.txt";
    onAnalyzeText(name, pastedText);
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 lg:py-12 space-y-10">
      <div className="space-y-3 max-w-2xl">
        <h1 className="font-editorial text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900 text-balance">
          Read and analyze legal contracts automatically
        </h1>
        <p className="text-[15px] leading-relaxed text-slate-600">
          Upload a contract document or paste agreement text. Our Python structural parser extracts sections, defined terms, dates, and financial obligations before generating a clause-by-clause risk review.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-4 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-900"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-700" />
            <div className="space-y-1">
              <p className="font-medium">Analysis could not be completed</p>
              <p className="text-red-800">{error}</p>
            </div>
          </div>
          {canRetry && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-3.5 py-1.5 text-xs font-medium text-red-900 bg-white hover:bg-red-100 border border-red-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Retry Analysis
            </button>
          )}
        </div>
      )}

      {isAnalyzing ? (
        <div className="p-10 bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center text-center space-y-4">
          <Loader2 className="w-7 h-7 text-blue-900 animate-spin" />
          <div className="space-y-1">
            <p className="text-base font-semibold text-slate-900">{analysisStage}</p>
            <p className="text-sm text-slate-500">
              Segmenting clauses, extracting monetary obligations, and flagging risk terms.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 flex flex-col">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex-1 flex flex-col justify-between p-6 rounded-xl border transition-colors ${
                isDragging
                  ? "border-blue-900 bg-blue-50/40"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-lg bg-stone-100 border border-slate-200 flex items-center justify-center text-slate-700">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-editorial text-xl font-semibold text-slate-900">
                    Upload a contract file
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-600">
                    Drag and drop an agreement here or choose a file from your computer.
                  </p>
                </div>
                <p className="text-xs text-slate-500">
                  Supports PDF · DOCX · TXT · HTML · MD · Scanned PNG/JPG
                </p>
              </div>

              <div className="pt-6">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md,.html,.htm,.png,.jpg,.jpeg,.webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Choose Document
                </button>
              </div>
            </div>
          </div>

          <form
            onSubmit={handlePasteSubmit}
            className="lg:col-span-7 p-6 bg-white border border-slate-200 rounded-xl flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-editorial text-xl font-semibold text-slate-900">
                  Or paste contract text
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {pastedText.trim() ? `${pastedText.trim().split(/\s+/).length} words` : "Ready"}
                </span>
              </div>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Optional document title (e.g., Acme Vendor MSA)"
                className="w-full px-3.5 py-2 text-sm bg-stone-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-900"
              />
              <textarea
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                rows={7}
                placeholder="Paste full agreement text, clauses, or term sheet language here..."
                className="w-full px-3.5 py-3 text-sm leading-relaxed bg-stone-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-900 font-mono"
              />
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <span className="text-xs text-slate-500">
                Python parser + AI counsel pipeline
              </span>
              <button
                type="submit"
                disabled={pastedText.trim().length < 40}
                className="inline-flex items-center gap-2 py-2.5 px-5 bg-blue-900 hover:bg-blue-950 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Analyze Contract</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-4 pt-2 border-t border-slate-200">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-editorial text-xl font-semibold text-slate-900">
            Test with a sample contract
          </h2>
          <span className="text-xs text-slate-500">
            Pre-loaded legal agreements for immediate review
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SAMPLE_CONTRACTS.map((sample) => (
            <div
              key={sample.id}
              className="p-5 bg-white border border-slate-200 rounded-xl flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{sample.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{sample.wordHint}</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 leading-snug">
                  {sample.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{sample.summary}</p>
              </div>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => onSelectSample(sample)}
                className="w-full py-2 px-3 text-sm font-medium text-slate-900 bg-stone-100 hover:bg-stone-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Analyze Sample
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
