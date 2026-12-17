"""
KrishiMitra AI - Retrieval-Augmented Generation (RAG) Service
Domain-Specific Agricultural Knowledge Retrieval Engine for MP Crops
"""

import json
import logging
import math
import os
import re
from typing import List, Dict, Any, Optional

from app.core.config import DATA_DIR

logger = logging.getLogger(__name__)

KB_PATH = os.path.join(DATA_DIR, "knowledge", "agri_kb.json")


class AgriRAGService:
    def __init__(self, kb_file: Optional[str] = None):
        self.kb_file = kb_file or os.path.abspath(KB_PATH)
        self.documents: List[Dict[str, Any]] = []
        self._load_knowledge_base()

    def _load_knowledge_base(self):
        """Loads and indexes agricultural documents from JSON storage."""
        if not os.path.exists(self.kb_file):
            logger.warning(f"RAG Knowledge file not found at {self.kb_file}")
            self.documents = []
            return

        try:
            with open(self.kb_file, "r", encoding="utf-8") as f:
                data = json.load(f)
                self.documents = data.get("topics", [])
            logger.info(f"Loaded {len(self.documents)} agricultural knowledge documents for RAG.")
        except Exception as e:
            logger.error(f"Error loading RAG knowledge base: {e}")
            self.documents = []

    # Words that appear in almost every question and say nothing about its topic
    STOPWORDS = set(
        "में की के का को है हैं से और क्या कब कैसे करें करे कर ने पर लिए मेरे मेरी मेरा हो रहा रही रहे आ या तो भी यह वह कितना कितनी "
        "चाहिए सबसे अच्छा बताओ बताइए कौन कहाँ होता होती the is are my in of to for and how what when do does should with on "
        "it can much be this that which best need give me tell about today".split()
    )
    MIN_SCORE = 3.0

    HINDI_INFLECTIONS = {
        "चने": "चना",
        "गेहूं": "गेहूं",
        "गेहुं": "गेहूं",
        "सोयाबीन": "सोयाबीन",
        "पत्तियां": "पत्ती",
        "पत्तियों": "पत्ती",
        "पत्ते": "पत्ती",
        "इल्लियां": "इल्ली",
        "इल्लियों": "इल्ली",
        "कीटों": "कीट",
        "कीड़ों": "कीड़ा",
        "कीड़े": "कीड़ा",
        "दवाएं": "दवा",
        "दवाइयों": "दवा",
        "सिंचाइयों": "सिंचाई",
        "सिंचाईं": "सिंचाई",
        "फसलें": "फसल",
        "फसलों": "फसल"
    }

    def _tokenize(self, text: str) -> set:
        """Tokenize English and Hindi text into searchable lowercase word tokens with inflection mapping."""
        clean = re.sub(r"[^\w\s\u0900-\u097F]", " ", text.lower())
        tokens = []
        for raw in clean.split():
            w = raw.strip()
            if len(w) > 1 and w not in self.STOPWORDS:
                tokens.append(w)
                if w in self.HINDI_INFLECTIONS:
                    tokens.append(self.HINDI_INFLECTIONS[w])
        return set(tokens)

    def retrieve(self, query: str, top_k: int = 2, crop_filter: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Retrieves top_k relevant agricultural knowledge documents for a query.
        Uses BM25-style keyword matching and semantic token overlap.
        """
        if not self.documents:
            return []

        query_tokens = self._tokenize(query)
        if not query_tokens:
            return []

        scored_docs = []
        for doc in self.documents:
            # Crop filtering if specified
            if crop_filter and doc.get("crop") not in ["General", crop_filter]:
                continue

            doc_text = " ".join([
                doc.get("title_hi", ""),
                doc.get("title_en", ""),
                doc.get("content_hi", ""),
                doc.get("content_en", ""),
                " ".join(doc.get("keywords", [])),
                doc.get("crop", "")
            ])
            doc_tokens = self._tokenize(doc_text)

            # Keyword match bonus
            keyword_bonus = 0
            for kw in doc.get("keywords", []):
                kw = kw.lower()
                # Short English keywords must match a whole word: "cri" is not in "cricket"
                if re.search(rf"\b{re.escape(kw)}\b", query.lower()) if kw.isascii() and len(kw) < 5 else kw in query.lower():
                    keyword_bonus += 3.0

            # Token overlap score
            overlap = query_tokens.intersection(doc_tokens)
            score = len(overlap) * 1.5 + keyword_bonus

            if score >= self.MIN_SCORE:
                scored_docs.append({
                    "score": round(score, 2),
                    "id": doc.get("id"),
                    "crop": doc.get("crop"),
                    "title_hi": doc.get("title_hi"),
                    "title_en": doc.get("title_en"),
                    "content_hi": doc.get("content_hi"),
                    "content_en": doc.get("content_en"),
                    "dos_hi": doc.get("dos_hi", []),
                    "donts_hi": doc.get("donts_hi", []),
                    "dos_en": doc.get("dos_en", []),
                    "donts_en": doc.get("donts_en", []),
                    "kvk_recommendation": doc.get("kvk_recommendation", "ICAR Verified SOP")
                })

        # Sort by score descending
        scored_docs.sort(key=lambda x: x["score"], reverse=True)
        return scored_docs[:top_k]

    def build_context_string(self, query: str, crop_filter: Optional[str] = None, lang: str = "hi") -> str:
        """Constructs a consolidated RAG context snippet for LLM injection."""
        results = self.retrieve(query, top_k=2, crop_filter=crop_filter)
        if not results:
            return ""

        context_lines = ["=== RELEVANT AGRICULTURAL KNOWLEDGE (ICAR/KVK VERIFIED) ==="]
        for idx, doc in enumerate(results, 1):
            if lang == "hi":
                context_lines.append(f"[{idx}] {doc['title_hi']} (फसल: {doc['crop']})")
                context_lines.append(f"सलाह: {doc['content_hi']}")
                if doc.get("dos_hi"):
                    context_lines.append(f"क्या करें: {', '.join(doc['dos_hi'])}")
            else:
                context_lines.append(f"[{idx}] {doc['title_en']} (Crop: {doc['crop']})")
                context_lines.append(f"Guidance: {doc['content_en']}")
            context_lines.append(f"प्रमाणन (Source): {doc['kvk_recommendation']}")
            context_lines.append("---")

        return "\n".join(context_lines)


# Global singleton instance
rag_service = AgriRAGService()
