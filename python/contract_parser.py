#!/usr/bin/env python3
"""
ClauseDesk Python Legal Contract Structural Parser & Extractor
Reads TXT, MD, HTML, and DOCX contracts (plus raw extracted text from PDFs),
segments clauses/sections, extracts defined terms, monetary figures, dates,
durations, and deterministic legal risk signals.
"""

import base64
import io
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from typing import Any, Dict, List


class _HTMLTextExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self._skip = False
        self._chunks: List[str] = []

    def handle_starttag(self, tag: str, attrs: Any) -> None:
        if tag.lower() in ("script", "style", "noscript"):
            self._skip = True
        elif tag.lower() in ("p", "div", "br", "li", "h1", "h2", "h3", "h4", "tr"):
            self._chunks.append("\n")

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() in ("script", "style", "noscript"):
            self._skip = False
        elif tag.lower() in ("p", "div", "li", "h1", "h2", "h3", "h4", "tr"):
            self._chunks.append("\n")

    def handle_data(self, data: str) -> None:
        if not self._skip:
            self._chunks.append(data)

    def get_text(self) -> str:
        raw = "".join(self._chunks)
        return re.sub(r"\n{3,}", "\n\n", raw).strip()


def extract_docx_text(raw_bytes: bytes) -> str:
    """Extract structured paragraphs and tables from a .docx archive using stdlib."""
    paragraphs: List[str] = []
    with zipfile.ZipFile(io.BytesIO(raw_bytes)) as zf:
        if "word/document.xml" not in zf.namelist():
            raise ValueError("Invalid DOCX file: word/document.xml not found.")
        xml_content = zf.read("word/document.xml")

    root = ET.fromstring(xml_content)
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}

    for p in root.findall(".//w:p", ns):
        texts = [t.text for t in p.findall(".//w:t", ns) if t.text]
        line = "".join(texts).strip()
        if line:
            paragraphs.append(line)

    return "\n\n".join(paragraphs)


def extract_basic_pdf_text(raw_bytes: bytes) -> str:
    """Extract readable text from simple PDFs; complex or scanned PDFs fall back to multimodal AI."""
    try:
        import zlib
        chunks: List[str] = []

        # Attempt to decompress FlateDecode streams as well as uncompressed streams
        for match in re.finditer(rb"stream\r?\n(.*?)\r?\nendstream", raw_bytes, flags=re.DOTALL):
            stream_data = match.group(1)
            for candidate in (stream_data,):
                try:
                    decompressed = zlib.decompress(candidate)
                    chunks.append(decompressed.decode("latin-1", errors="ignore"))
                except Exception:
                    chunks.append(candidate.decode("latin-1", errors="ignore"))

        search_space = "\n".join(chunks) if chunks else raw_bytes.decode("latin-1", errors="ignore")
        text_blocks = re.findall(r"\(([^()]{2,300})\)\s*Tj", search_space)
        tj_arrays = re.findall(r"\[(.*?)\]\s*TJ", search_space, flags=re.DOTALL)
        for arr in tj_arrays:
            parts = re.findall(r"\(([^()]{1,200})\)", arr)
            if parts:
                text_blocks.append("".join(parts))

        cleaned = [
            re.sub(r"\\[nrt]", " ", b).replace(r"\(", "(").replace(r"\)", ")").replace(r"\\", "\\")
            for b in text_blocks
        ]
        joined = re.sub(r"\s{2,}", " ", " ".join(cleaned)).strip()
        words = [w for w in joined.split() if any(c.isalpha() for c in w)]
        alpha_ratio = sum(c.isalpha() or c.isspace() for c in joined) / max(len(joined), 1)
        if len(words) >= 40 and alpha_ratio > 0.72:
            return joined
    except Exception:
        pass
    return ""


def normalize_text(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


SECTION_HEADER_RE = re.compile(
    r"^(?:"
    r"(?:SECTION|ARTICLE|CLAUSE)\s+\d+(?:\.\d+)*[:.\-\s]+.+|"
    r"\d+(?:\.\d+){0,2}[.)]\s+[A-Z][A-Za-z0-9\s,&/\-()]{2,80}|"
    r"[A-Z][A-Z\s,&/\-]{4,60}"
    r")$"
)


def segment_sections(text: str) -> List[Dict[str, Any]]:
    lines = [ln.strip() for ln in text.split("\n")]
    sections: List[Dict[str, Any]] = []
    current_title = "Preamble & Parties"
    current_lines: List[str] = []

    for ln in lines:
        if not ln:
            continue
        is_header = bool(SECTION_HEADER_RE.match(ln)) and len(ln) <= 95 and not ln.endswith(",")
        if is_header and current_lines:
            body = "\n".join(current_lines).strip()
            sections.append({
                "index": len(sections) + 1,
                "title": current_title,
                "wordCount": len(body.split()),
                "preview": body[:180] + ("..." if len(body) > 180 else ""),
            })
            current_title = ln
            current_lines = []
        elif is_header and not current_lines and len(sections) == 0 and current_title == "Preamble & Parties":
            current_title = ln
        else:
            current_lines.append(ln)

    if current_lines:
        body = "\n".join(current_lines).strip()
        sections.append({
            "index": len(sections) + 1,
            "title": current_title,
            "wordCount": len(body.split()),
            "preview": body[:180] + ("..." if len(body) > 180 else ""),
        })

    return sections[:40]


def extract_entities_and_signals(text: str) -> Dict[str, Any]:
    # Defined terms in quotes followed by legal definition cues or capitalized terms
    defined_raw = re.findall(
        r'["\u201c]([A-Z][A-Za-z0-9\s\-]{1,40})["\u201d](?:\s*\([^)]{0,40}\))?\s*(?:means|shall mean|refers to|is defined as|\))',
        text,
    )
    if not defined_raw:
        defined_raw = re.findall(r'["\u201c]([A-Z][A-Za-z0-9\s\-]{2,35})["\u201d]', text)
    defined_terms = list(dict.fromkeys([d.strip() for d in defined_raw if len(d.strip()) > 2]))[:25]

    # Monetary amounts & percentages
    amounts = re.findall(
        r"(?:USD|EUR|GBP|INR|\$|€|£|₹)\s?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?(?:\s?(?:million|billion|thousand|M|K))?|\b\d+(?:\.\d+)?%",
        text,
        flags=re.IGNORECASE,
    )
    unique_amounts = list(dict.fromkeys([a.strip() for a in amounts]))[:20]

    # Dates and notice / term durations
    dates = re.findall(
        r"\b(?:\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}|"
        r"(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}|"
        r"\d{4}-\d{2}-\d{2}|"
        r"\d+\s+(?:calendar\s+|business\s+)?(?:days?|months?|years?))\b",
        text,
        flags=re.IGNORECASE,
    )
    unique_dates = list(dict.fromkeys([d.strip() for d in dates]))[:20]

    # Deterministic legal risk pattern matching
    risk_patterns = [
        ("Auto-Renewal / Evergreen", r"\b(?:auto(?:matically)?\s+renew|evergreen|successive\s+(?:one|1)[\-\s]?year\s+terms?)\b", "Medium"),
        ("Uncapped / Broad Liability", r"\b(?:unlimited\s+liability|without\s+limitation\s+of\s+liability|all\s+consequential\s+damages)\b", "High"),
        ("Indemnification", r"\b(?:indemnif(?:y|ies|ication)|hold\s+harmless|defend\s+and\s+indemnify)\b", "Medium"),
        ("Unilateral Modification", r"\b(?:sole\s+discretion|modify\s+(?:these\s+)?terms\s+at\s+any\s+time|without\s+prior\s+notice)\b", "High"),
        ("Non-Compete / Exclusivity", r"\b(?:non[\-\s]?compete|exclusiv(?:e|ity)|solicit\s+(?:employees|customers))\b", "High"),
        ("Termination for Convenience", r"\b(?:terminat(?:e|ion)\s+for\s+convenience|without\s+cause)\b", "Medium"),
        ("Mandatory Arbitration / Jury Waiver", r"\b(?:binding\s+arbitration|waiv(?:e|es)\s+(?:any\s+)?right\s+to\s+(?:a\s+)?jury\s+trial|class\s+action\s+waiver)\b", "Medium"),
        ("IP Assignment / Work Made for Hire", r"\b(?:work\s+made\s+for\s+hire|irrevocably\s+assigns?\s+all\s+(?:right|title|interest)|background\s+ip)\b", "Medium"),
        ("Liquidated Damages / Penalty", r"\b(?:liquidated\s+damages|early\s+termination\s+fee|acceleration\s+of\s+(?:all\s+)?fees)\b", "High"),
        ("Data & Confidentiality Survival", r"\b(?:perpetual|survive\s+termination|confidential\s+information)\b", "Low"),
    ]

    keyword_flags: List[Dict[str, Any]] = []
    for label, pattern, severity in risk_patterns:
        matches = re.findall(pattern, text, flags=re.IGNORECASE)
        if matches:
            keyword_flags.append({
                "signal": label,
                "severity": severity,
                "occurrences": len(matches),
                "matchedPhrase": matches[0],
            })

    words = text.split()
    sentences = [s.strip() for s in re.split(r"[.!?]+", text) if len(s.strip()) > 3]
    word_count = len(words)
    sentence_count = max(len(sentences), 1)
    avg_sentence_len = round(word_count / sentence_count, 1)
    reading_minutes = max(1, round(word_count / 200))

    return {
        "definedTerms": defined_terms,
        "amounts": unique_amounts,
        "datesAndDurations": unique_dates,
        "keywordFlags": keyword_flags,
        "metrics": {
            "wordCount": word_count,
            "characterCount": len(text),
            "sentenceCount": sentence_count,
            "avgWordsPerSentence": avg_sentence_len,
            "estimatedReadMinutes": reading_minutes,
        },
    }


def main() -> None:
    try:
        payload = json.loads(sys.stdin.read() or "{}")
    except Exception as exc:
        print(json.dumps({"error": f"Invalid JSON input to Python parser: {exc}"}))
        sys.exit(1)

    text = payload.get("text", "") or ""
    file_name = (payload.get("fileName") or "").lower()
    mime_type = (payload.get("mimeType") or "").lower()
    base64_data = payload.get("base64Data") or ""

    extraction_method = "direct-text"

    if not text and base64_data:
        raw_bytes = base64.b64decode(base64_data)
        if file_name.endswith(".docx") or "wordprocessingml" in mime_type:
            extraction_method = "python-docx-xml"
            text = extract_docx_text(raw_bytes)
        elif file_name.endswith((".html", ".htm")) or "text/html" in mime_type:
            extraction_method = "python-html-parser"
            parser = _HTMLTextExtractor()
            parser.feed(raw_bytes.decode("utf-8", errors="replace"))
            text = parser.get_text()
        elif file_name.endswith(".pdf") or "application/pdf" in mime_type:
            extraction_method = "python-pdf-stream"
            text = extract_basic_pdf_text(raw_bytes)
        else:
            extraction_method = "python-utf8-decode"
            text = raw_bytes.decode("utf-8", errors="replace")

    clean_text = normalize_text(text)

    if not clean_text:
        print(json.dumps({
            "cleanText": "",
            "extractionMethod": extraction_method,
            "needsMultimodalExtraction": True,
            "sections": [],
            "definedTerms": [],
            "amounts": [],
            "datesAndDurations": [],
            "keywordFlags": [],
            "metrics": {
                "wordCount": 0,
                "characterCount": 0,
                "sentenceCount": 0,
                "avgWordsPerSentence": 0,
                "estimatedReadMinutes": 0,
            },
        }))
        return

    sections = segment_sections(clean_text)
    signals = extract_entities_and_signals(clean_text)

    result = {
        "cleanText": clean_text,
        "extractionMethod": extraction_method,
        "needsMultimodalExtraction": False,
        "sections": sections,
        "sectionCount": len(sections),
        **signals,
    }
    print(json.dumps(result))


if __name__ == "__main__":
    main()
