#!/usr/bin/env python3
"""
Fetch real LLM & agentic-AI paper metadata from the live arXiv API.
Stdlib only. Respects arXiv's >=3s rate limit and retries with backoff.
Outputs data/real.json with entries: {id, title, authors, year, url}.
"""

from __future__ import annotations

import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

API_URL = "https://export.arxiv.org/api/query"
ATOM_NS = {"atom": "http://www.w3.org/2005/Atom"}
USER_AGENT = "arxiv-vs-snarxiv-agents/1.0 (https://github.com/arxiv-vs-snarxiv-agents-google)"

MIN_DELAY_SEC = 3.2
MAX_RETRIES = 5
TARGET_COUNT = 200
MIN_COUNT = 150

CATEGORIES = "(cat:cs.CL OR cat:cs.AI OR cat:cs.SE OR cat:cs.LG)"

# Queries mixing recent 2026 papers with high-signal absurd/quirky title patterns
QUERIES = [
    (f'{CATEGORIES} AND (all:"coding agent" OR all:"SWE-bench" OR all:"software engineering agent")', "submittedDate", 80),
    (f'{CATEGORIES} AND (all:"multi-agent" OR all:"agentic" OR all:"tool use" OR all:"Model Context Protocol")', "submittedDate", 80),
    (f'{CATEGORIES} AND (all:"reward hacking" OR all:"sycophancy" OR all:"alignment" OR all:"test-time compute")', "submittedDate", 80),
    (f'{CATEGORIES} AND (all:"RAG" OR all:"retrieval-augmented" OR all:"prompting" OR all:"speculative decoding")', "submittedDate", 80),
    (f'{CATEGORIES} AND (ti:"All You Need" AND (all:LLM OR all:agent OR all:RAG))', "relevance", 60),
    (f'{CATEGORIES} AND (ti:"Do LLMs Really" OR ti:"Can LLMs" OR ti:"Why Do LLMs")', "submittedDate", 60),
    (f'{CATEGORIES} AND (all:"LLM" AND (all:"benchmark" OR all:"evaluation" OR all:"scaffold" OR all:"harness"))', "submittedDate", 80),
]

LATEX_RE = re.compile(r"(\$|\\[a-zA-Z]+|\{|\}|_\{|\^\{|\\mathbb|\\mathcal)")
ABSURD_PATTERNS = [
    (re.compile(r"is all you need", re.I), 5),
    (re.compile(r"^do (llms|agents|models) really", re.I), 5),
    (re.compile(r"^when .+ meets ", re.I), 4),
    (re.compile(r"^[A-Z][A-Za-z0-9-]{2,14}:\s"), 3),  # Cute acronym / CamelCase prefix
    (re.compile(r"\?"), 2),
    (re.compile(r"\b(not just|stop |beware|illusion|myth|secret|dark side|wild|revisited|redux)\b", re.I), 3),
    (re.compile(r"\b(sycophancy|reward hacking|hallucinat|jailbreak|swarm|vibe|laziness|amnesia|sandbox)\b", re.I), 3),
    (re.compile(r"\b(agent|agentic|mcp|rag|tool|coding|swe-bench|test-time|speculative|moe|kv)\b", re.I), 2),
]

def fetch_xml(search_query: str, sort_by: str, max_results: int) -> bytes:
    params = urllib.parse.urlencode({
        "search_query": search_query,
        "start": 0,
        "max_results": max_results,
        "sortBy": sort_by,
        "sortOrder": "descending",
    })
    url = f"{API_URL}?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})

    delay = MIN_DELAY_SEC
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                return resp.read()
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError) as exc:
            if attempt == MAX_RETRIES:
                raise RuntimeError(f"arXiv API failed after {MAX_RETRIES} tries: {exc}") from exc
            wait = delay * (2 ** (attempt - 1))
            print(f"[retry {attempt}/{MAX_RETRIES}] {exc} — sleeping {wait:.1f}s", file=sys.stderr)
            time.sleep(wait)
    raise RuntimeError("Unreachable")

def normalize_title(raw: str) -> str:
    return re.sub(r"\s+", " ", raw).strip()

def has_unrenderable_latex(title: str) -> bool:
    return bool(LATEX_RE.search(title))

def score_title(title: str, year: int) -> int:
    score = 0
    for pattern, weight in ABSURD_PATTERNS:
        if pattern.search(title):
            score += weight
    if year == 2026:
        score += 3
    elif year == 2025:
        score += 2
    elif year >= 2023:
        score += 1
    words = len(title.split())
    if 6 <= words <= 15:
        score += 2
    return score

def parse_entries(xml_bytes: bytes) -> list[dict]:
    root = ET.fromstring(xml_bytes)
    entries = []
    for entry in root.findall("atom:entry", ATOM_NS):
        id_el = entry.find("atom:id", ATOM_NS)
        title_el = entry.find("atom:title", ATOM_NS)
        pub_el = entry.find("atom:published", ATOM_NS)
        if id_el is None or title_el is None or pub_el is None:
            continue

        raw_id = id_el.text.strip().rsplit("/", 1)[-1]
        base_id = re.sub(r"v\d+$", "", raw_id)
        title = normalize_title(title_el.text or "")
        year = int((pub_el.text or "0000")[:4])

        if year < 2023 or year > 2026:
            continue
        if len(title) < 22 or len(title) > 145:
            continue
        if has_unrenderable_latex(title):
            continue

        authors = [
            normalize_title(a.text or "")
            for a in entry.findall("atom:author/atom:name", ATOM_NS)
            if a.text and a.text.strip()
        ][:3]
        if not authors:
            continue

        entries.append({
            "id": base_id,
            "title": title,
            "authors": authors,
            "year": year,
            "url": f"https://arxiv.org/abs/{base_id}",
            "_score": score_title(title, year),
        })
    return entries

def main() -> None:
    by_id: dict[str, dict] = {}
    seen_titles: set[str] = set()

    for idx, (query, sort_by, limit) in enumerate(QUERIES):
        if idx > 0:
            time.sleep(MIN_DELAY_SEC)
        print(f"Query {idx + 1}/{len(QUERIES)} ({sort_by}, n={limit})...", file=sys.stderr)
        xml_bytes = fetch_xml(query, sort_by, limit)
        for item in parse_entries(xml_bytes):
            norm_key = re.sub(r"[^a-z0-9]+", " ", item["title"].lower()).strip()
            if item["id"] in by_id or norm_key in seen_titles:
                continue
            seen_titles.add(norm_key)
            by_id[item["id"]] = item

    ranked = sorted(by_id.values(), key=lambda x: (x["_score"], x["year"], x["id"]), reverse=True)
    selected = ranked[:TARGET_COUNT]

    if len(selected) < MIN_COUNT:
        raise SystemExit(f"Only collected {len(selected)} entries (need >= {MIN_COUNT}).")

    output = [
        {
            "id": x["id"],
            "title": x["title"],
            "authors": x["authors"],
            "year": x["year"],
            "url": x["url"],
        }
        for x in selected
    ]

    out_path = Path("data/real.json")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(output, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    by_year = {}
    for x in output:
        by_year[x["year"]] = by_year.get(x["year"], 0) + 1
    print(f"Wrote {len(output)} entries to {out_path} (years: {dict(sorted(by_year.items()))})")

if __name__ == "__main__":
    main()

