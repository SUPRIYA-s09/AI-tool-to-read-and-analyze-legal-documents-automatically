import "dotenv/config";
import express, { type Request, type Response } from "express";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type, type GenerateContentResponse } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL_NAME = "gemini-4-hydrogen";

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

interface PythonParserPayload {
  text?: string;
  fileName?: string;
  mimeType?: string;
  base64Data?: string;
}

interface PythonParserResult {
  cleanText: string;
  extractionMethod: string;
  needsMultimodalExtraction?: boolean;
  sectionCount?: number;
  sections: Array<{
    index: number;
    title: string;
    wordCount: number;
    preview: string;
  }>;
  definedTerms: string[];
  amounts: string[];
  datesAndDurations: string[];
  keywordFlags: Array<{
    signal: string;
    severity: "Low" | "Medium" | "High";
    occurrences: number;
    matchedPhrase: string;
  }>;
  metrics: {
    wordCount: number;
    characterCount: number;
    sentenceCount: number;
    avgWordsPerSentence: number;
    estimatedReadMinutes: number;
  };
  error?: string;
}

function runPythonContractParser(payload: PythonParserPayload): Promise<PythonParserResult> {
  return new Promise((resolve, reject) => {
    const scriptPath = path.resolve(__dirname, "python", "contract_parser.py");
    const proc = spawn("python3", [scriptPath], { stdio: ["pipe", "pipe", "pipe"] });

    let stdout = "";
    let stderr = "";

    proc.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf-8");
    });

    proc.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf-8");
    });

    proc.on("error", (err) => {
      reject(new Error(`Failed to start Python contract parser: ${err.message}`));
    });

    proc.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(stderr.trim() || `Python parser exited with code ${code}`));
        return;
      }
      try {
        const parsed = JSON.parse(stdout) as PythonParserResult;
        if (parsed.error) {
          reject(new Error(parsed.error));
          return;
        }
        resolve(parsed);
      } catch (err) {
        reject(new Error(`Failed to parse Python output: ${(err as Error).message}`));
      }
    });

    proc.stdin.write(JSON.stringify(payload));
    proc.stdin.end();
  });
}

function extractReadableErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "Unknown error");
  // Unwrap JSON error payloads returned by SDK/HTTP transport
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string; status?: string; code?: number } };
    if (parsed?.error?.message) {
      return parsed.error.message;
    }
  } catch {
    // Check if raw contains embedded JSON
    const jsonStart = raw.indexOf("{");
    if (jsonStart !== -1) {
      try {
        const parsed = JSON.parse(raw.slice(jsonStart)) as { error?: { message?: string } };
        if (parsed?.error?.message) {
          return parsed.error.message;
        }
      } catch {
        // Ignore parse fallback
      }
    }
  }
  return raw;
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("429") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("ECONNRESET") ||
    msg.includes("ETIMEDOUT") ||
    msg.includes("fetch failed")
  );
}

const FALLBACK_MODEL_NAME = "gemini-3.5-flash-lite";

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === maxAttempts || !isTransientError(err)) {
        throw err;
      }
      const delayMs = 700 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 250);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

async function generateWithFallback(
  runForModel: (modelName: string) => Promise<GenerateContentResponse>
): Promise<GenerateContentResponse> {
  try {
    return await withRetry(() => runForModel(MODEL_NAME), 1);
  } catch (err) {
    if (isTransientError(err)) {
      await new Promise((resolve) => setTimeout(resolve, 600));
      return await withRetry(() => runForModel(FALLBACK_MODEL_NAME), 2);
    }
    throw err;
  }
}

function parseModelJson<T>(rawText: string | undefined, fallback: T): T {
  let cleaned = (rawText ?? "").trim();
  if (!cleaned) return fallback;
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
  }
  return JSON.parse(cleaned) as T;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : "Unknown error occurred during AI analysis.";
  const readable = extractReadableErrorMessage(err);

  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED") || raw.includes("403")) {
    return {
      status: 403,
      message: "Gemini API key was rejected or missing. Please verify GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "Gemini API quota exceeded. Please retry shortly or select a billing-enabled key in Settings > Secrets.",
    };
  }
  if (raw.includes("503") || raw.includes("UNAVAILABLE")) {
    return {
      status: 503,
      message: "The AI analysis service is temporarily busy. Please click Retry in a few seconds.",
    };
  }
  if (raw.includes("GEMINI_API_KEY is not configured")) {
    return { status: 500, message: raw };
  }
  return { status: 500, message: readable };
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    contractTitle: { type: Type.STRING, description: "Formal title of the agreement." },
    contractType: {
      type: Type.STRING,
      description: "Category such as Master Services Agreement, Mutual NDA, Employment Agreement, SaaS Subscription, or Commercial Lease.",
    },
    executiveSummary: {
      type: Type.STRING,
      description: "Clear 3-4 sentence plain-English summary of purpose, scope, and commercial balance.",
    },
    overallRiskLevel: {
      type: Type.STRING,
      enum: ["Low", "Medium", "High", "Critical"],
    },
    overallRiskRationale: {
      type: Type.STRING,
      description: "Concise explanation for the overall risk assessment citing specific commercial or liability drivers.",
    },
    parties: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          role: { type: Type.STRING },
          obligationsSummary: { type: Type.STRING },
        },
        required: ["name", "role", "obligationsSummary"],
      },
    },
    keyDatesAndTerms: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          value: { type: Type.STRING },
          clauseRef: { type: Type.STRING },
          impact: { type: Type.STRING },
        },
        required: ["label", "value", "clauseRef", "impact"],
      },
    },
    financialTerms: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          item: { type: Type.STRING },
          amountOrRate: { type: Type.STRING },
          schedule: { type: Type.STRING },
          clauseRef: { type: Type.STRING },
        },
        required: ["item", "amountOrRate", "schedule", "clauseRef"],
      },
    },
    clauses: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          category: { type: Type.STRING },
          riskLevel: { type: Type.STRING, enum: ["Low", "Medium", "High"] },
          plainEnglishSummary: { type: Type.STRING },
          originalExcerpt: {
            type: Type.STRING,
            description: "Exact verbatim excerpt from the contract text so the UI can highlight it.",
          },
          keyObligations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          redFlags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          negotiationSuggestion: { type: Type.STRING },
        },
        required: [
          "id",
          "title",
          "category",
          "riskLevel",
          "plainEnglishSummary",
          "originalExcerpt",
          "keyObligations",
          "redFlags",
          "negotiationSuggestion",
        ],
      },
    },
    missingProtections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          severity: { type: Type.STRING, enum: ["Low", "Medium", "High"] },
          recommendation: { type: Type.STRING },
        },
        required: ["title", "severity", "recommendation"],
      },
    },
    actionChecklist: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          priority: { type: Type.STRING, enum: ["Low", "Medium", "High"] },
          action: { type: Type.STRING },
          targetClause: { type: Type.STRING },
        },
        required: ["priority", "action", "targetClause"],
      },
    },
  },
  required: [
    "contractTitle",
    "contractType",
    "executiveSummary",
    "overallRiskLevel",
    "overallRiskRationale",
    "parties",
    "keyDatesAndTerms",
    "financialTerms",
    "clauses",
    "missingProtections",
    "actionChecklist",
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "25mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ status: "ok" });
  });

  app.post("/api/analyze", async (req: Request, res: Response) => {
    try {
      const { fileName = "Untitled Contract.txt", mimeType = "text/plain", base64Data, text } =
        req.body as {
          fileName?: string;
          mimeType?: string;
          base64Data?: string;
          text?: string;
        };

      if (!text?.trim() && !base64Data) {
        res.status(400).json({ error: "Please provide contract text or upload a contract document." });
        return;
      }

      if (fileName.toLowerCase().endsWith(".doc") && !fileName.toLowerCase().endsWith(".docx")) {
        res.status(400).json({
          error: "Legacy binary .doc files are not supported. Please save as .docx or .pdf, or paste the contract text directly.",
        });
        return;
      }

      // Stage 1: Python structural extraction & signal analysis
      let pythonResult = await runPythonContractParser({
        text,
        fileName,
        mimeType,
        base64Data,
      });

      const ai = getAiClient();

      // If PDF/image requires multimodal OCR/extraction, transcribe cleanly via Gemini first, then re-run Python parser
      if (pythonResult.needsMultimodalExtraction && base64Data) {
        const supportedMime = mimeType || (fileName.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/png");
        const transcribeResponse: GenerateContentResponse = await generateWithFallback((modelName) =>
          ai.models.generateContent({
            model: modelName,
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: supportedMime,
                    data: base64Data,
                  },
                },
                {
                  text: "Extract the complete, verbatim plain text of this legal contract. Preserve all section numbers, headings, defined terms, numbers, and dates accurately. Output only the extracted contract text with no commentary.",
                },
              ],
            },
          })
        );

        const transcribedText = (transcribeResponse.text ?? "").trim();
        if (!transcribedText) {
          res.status(422).json({
            error: "Could not read text from the uploaded document. Please try another file or paste the contract text directly.",
          });
          return;
        }

        pythonResult = await runPythonContractParser({
          text: transcribedText,
          fileName,
          mimeType: "text/plain",
        });
        pythonResult.extractionMethod = `${pythonResult.extractionMethod}+gemini-document-ocr`;
      }

      const contractText = pythonResult.cleanText;
      if (!contractText || contractText.length < 40) {
        res.status(400).json({ error: "The contract text appears too short to analyze." });
        return;
      }

      // Stage 2: Deep legal clause-by-clause review via Gemini
      const pythonDigest = {
        sectionCount: pythonResult.sectionCount,
        sections: pythonResult.sections.map((s) => `${s.index}. ${s.title} (${s.wordCount} words)`),
        definedTerms: pythonResult.definedTerms,
        amounts: pythonResult.amounts,
        datesAndDurations: pythonResult.datesAndDurations,
        keywordFlags: pythonResult.keywordFlags,
        metrics: pythonResult.metrics,
      };

      const analysisResponse: GenerateContentResponse = await generateWithFallback((modelName) =>
        ai.models.generateContent({
          model: modelName,
          contents: `Analyze the following legal contract thoroughly.

PYTHON STRUCTURAL PRE-ANALYSIS:
${JSON.stringify(pythonDigest, null, 2)}

FULL CONTRACT TEXT:
${contractText.slice(0, 120000)}`,
          config: {
            systemInstruction:
              "You are a senior commercial contracts counsel. Read the contract carefully and produce an accurate, objective, clause-by-clause legal risk and obligations analysis. In 'originalExcerpt', copy an exact verbatim sentence or short passage from the contract so the interface can highlight it accurately. Do not invent facts not present in the contract.",
            responseMimeType: "application/json",
            responseSchema: analysisResponseSchema,
          },
        })
      );

      const rawAnalysis = parseModelJson<Record<string, unknown>>(analysisResponse.text, {});
      const analysis = {
        contractTitle: String(rawAnalysis.contractTitle || fileName.replace(/\.[^.]+$/, "")),
        contractType: String(rawAnalysis.contractType || "Commercial Agreement"),
        executiveSummary: String(rawAnalysis.executiveSummary || "Summary unavailable."),
        overallRiskLevel: (["Low", "Medium", "High", "Critical"].includes(
          String(rawAnalysis.overallRiskLevel)
        )
          ? rawAnalysis.overallRiskLevel
          : "Medium") as "Low" | "Medium" | "High" | "Critical",
        overallRiskRationale: String(rawAnalysis.overallRiskRationale || ""),
        parties: Array.isArray(rawAnalysis.parties) ? rawAnalysis.parties : [],
        keyDatesAndTerms: Array.isArray(rawAnalysis.keyDatesAndTerms) ? rawAnalysis.keyDatesAndTerms : [],
        financialTerms: Array.isArray(rawAnalysis.financialTerms) ? rawAnalysis.financialTerms : [],
        clauses: Array.isArray(rawAnalysis.clauses)
          ? rawAnalysis.clauses.map((c: Record<string, unknown>, idx: number) => ({
              id: String(c.id || `C${idx + 1}`),
              title: String(c.title || `Clause ${idx + 1}`),
              category: String(c.category || "General"),
              riskLevel: (["Low", "Medium", "High"].includes(String(c.riskLevel))
                ? c.riskLevel
                : "Medium") as "Low" | "Medium" | "High",
              plainEnglishSummary: String(c.plainEnglishSummary || ""),
              originalExcerpt: String(c.originalExcerpt || ""),
              keyObligations: Array.isArray(c.keyObligations) ? c.keyObligations : [],
              redFlags: Array.isArray(c.redFlags) ? c.redFlags : [],
              negotiationSuggestion: String(c.negotiationSuggestion || ""),
            }))
          : [],
        missingProtections: Array.isArray(rawAnalysis.missingProtections) ? rawAnalysis.missingProtections : [],
        actionChecklist: Array.isArray(rawAnalysis.actionChecklist) ? rawAnalysis.actionChecklist : [],
      };

      res.json({
        fileName,
        extractedText: contractText,
        pythonAnalysis: {
          extractionMethod: pythonResult.extractionMethod,
          sectionCount: pythonResult.sectionCount ?? pythonResult.sections.length,
          sections: Array.isArray(pythonResult.sections) ? pythonResult.sections : [],
          definedTerms: Array.isArray(pythonResult.definedTerms) ? pythonResult.definedTerms : [],
          amounts: Array.isArray(pythonResult.amounts) ? pythonResult.amounts : [],
          datesAndDurations: Array.isArray(pythonResult.datesAndDurations) ? pythonResult.datesAndDurations : [],
          keywordFlags: Array.isArray(pythonResult.keywordFlags) ? pythonResult.keywordFlags : [],
          metrics: pythonResult.metrics,
        },
        analysis,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/ask", async (req: Request, res: Response) => {
    try {
      const { contractText, contractTitle, question } = req.body as {
        contractText?: string;
        contractTitle?: string;
        question?: string;
      };

      if (!contractText || !question?.trim()) {
        res.status(400).json({ error: "Both contract text and a question are required." });
        return;
      }

      const ai = getAiClient();
      const response: GenerateContentResponse = await generateWithFallback((modelName) =>
        ai.models.generateContent({
          model: modelName,
          contents: `CONTRACT TITLE: ${contractTitle ?? "Agreement"}

CONTRACT TEXT:
${contractText.slice(0, 100000)}

USER QUESTION:
${question.trim()}`,
          config: {
            systemInstruction:
              "You are a commercial contracts attorney answering a client's question strictly based on the provided contract text. Cite exact clause/section numbers or titles. If the contract is silent on the question, explicitly state that it is not addressed and explain the practical risk.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                answer: {
                  type: Type.STRING,
                  description: "Direct, plain-English legal answer grounded in the contract.",
                },
                citedClauses: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Specific section titles or numbers referenced.",
                },
                riskNote: {
                  type: Type.STRING,
                  description: "Practical takeaway or negotiation caution in one concise sentence.",
                },
              },
              required: ["answer", "citedClauses", "riskNote"],
            },
          },
        })
      );

      const rawParsed = parseModelJson<Record<string, unknown>>(response.text, {});
      res.json({
        answer: String(rawParsed.answer || "No answer returned."),
        citedClauses: Array.isArray(rawParsed.citedClauses) ? rawParsed.citedClauses : [],
        riskNote: String(rawParsed.riskNote || ""),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/redline", async (req: Request, res: Response) => {
    try {
      const { contractTitle, clauseTitle, originalExcerpt, stance = "Balanced" } = req.body as {
        contractTitle?: string;
        clauseTitle?: string;
        originalExcerpt?: string;
        stance?: string;
      };

      if (!originalExcerpt?.trim()) {
        res.status(400).json({ error: "Original clause text is required to draft a redline." });
        return;
      }

      const ai = getAiClient();
      const response: GenerateContentResponse = await generateWithFallback((modelName) =>
        ai.models.generateContent({
          model: modelName,
          contents: `AGREEMENT: ${contractTitle ?? "Contract"}
CLAUSE: ${clauseTitle ?? "Clause"}
NEGOTIATION STANCE: ${stance}

ORIGINAL CLAUSE TEXT:
${originalExcerpt}`,
          config: {
            systemInstruction:
              "You are a commercial contract negotiator drafting clean, ready-to-send fallback contract language. Match the requested negotiation stance ('Balanced' = fair market mutual terms; 'Protective' = strongly client-protective caps/notice/carve-outs; 'Vendor-Friendly' = commercially accommodating with basic guardrails).",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                revisedClause: {
                  type: Type.STRING,
                  description: "Complete revised clause ready to paste into a contract.",
                },
                rationale: {
                  type: Type.STRING,
                  description: "Why these edits reduce risk or align with market practice.",
                },
                talkingPoints: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "2-3 short email talking points to send to counterparty counsel.",
                },
              },
              required: ["revisedClause", "rationale", "talkingPoints"],
            },
          },
        })
      );

      const rawParsed = parseModelJson<Record<string, unknown>>(response.text, {});
      res.json({
        revisedClause: String(rawParsed.revisedClause || ""),
        rationale: String(rawParsed.rationale || ""),
        talkingPoints: Array.isArray(rawParsed.talkingPoints) ? rawParsed.talkingPoints : [],
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ error: "API route not found." });
  });

  app.get("/favicon.ico", (_req: Request, res: Response) => {
    res.status(204).end();
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: false,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ClauseDesk server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
