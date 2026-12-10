export type RiskLevel = "Low" | "Medium" | "High" | "Critical";
export type ClauseRiskLevel = "Low" | "Medium" | "High";
export type RedlineStance = "Balanced" | "Protective" | "Vendor-Friendly";

export interface ContractParty {
  name: string;
  role: string;
  obligationsSummary: string;
}

export interface KeyDateOrTerm {
  label: string;
  value: string;
  clauseRef: string;
  impact: string;
}

export interface FinancialTerm {
  item: string;
  amountOrRate: string;
  schedule: string;
  clauseRef: string;
}

export interface ContractClause {
  id: string;
  title: string;
  category: string;
  riskLevel: ClauseRiskLevel;
  plainEnglishSummary: string;
  originalExcerpt: string;
  keyObligations: string[];
  redFlags: string[];
  negotiationSuggestion: string;
}

export interface MissingProtection {
  title: string;
  severity: ClauseRiskLevel;
  recommendation: string;
}

export interface ActionChecklistItem {
  priority: ClauseRiskLevel;
  action: string;
  targetClause: string;
}

export interface ContractAnalysis {
  contractTitle: string;
  contractType: string;
  executiveSummary: string;
  overallRiskLevel: RiskLevel;
  overallRiskRationale: string;
  parties: ContractParty[];
  keyDatesAndTerms: KeyDateOrTerm[];
  financialTerms: FinancialTerm[];
  clauses: ContractClause[];
  missingProtections: MissingProtection[];
  actionChecklist: ActionChecklistItem[];
}

export interface PythonSection {
  index: number;
  title: string;
  wordCount: number;
  preview: string;
}

export interface PythonKeywordFlag {
  signal: string;
  severity: ClauseRiskLevel;
  occurrences: number;
  matchedPhrase: string;
}

export interface PythonAnalysis {
  extractionMethod: string;
  sectionCount: number;
  sections: PythonSection[];
  definedTerms: string[];
  amounts: string[];
  datesAndDurations: string[];
  keywordFlags: PythonKeywordFlag[];
  metrics: {
    wordCount: number;
    characterCount: number;
    sentenceCount: number;
    avgWordsPerSentence: number;
    estimatedReadMinutes: number;
  };
}

export interface AnalyzedContractRecord {
  id: string;
  fileName: string;
  analyzedAt: string;
  extractedText: string;
  analysis: ContractAnalysis;
  pythonAnalysis: PythonAnalysis;
}

export interface CounselAnswer {
  answer: string;
  citedClauses: string[];
  riskNote: string;
}

export interface RedlineResult {
  revisedClause: string;
  rationale: string;
  talkingPoints: string[];
}

export interface ChatTurn {
  id: string;
  question: string;
  response?: CounselAnswer;
  error?: string;
  createdAt: string;
}
