#!/usr/bin/env python3
"""
Script chuẩn hóa, kiểm tra tính toàn vẹn 3NF và đồng bộ dữ liệu TCG (Gundam, Naruto, Riftbound).

Cách dùng:
  1. Trích xuất toàn bộ 17 bảng từ dữ liệu gốc `_raw/data/naruto_gundam_tcg.sqlite`:
     python3 scripts/sync_data.py --from-raw
  2. Kiểm tra toàn vẹn JSON, tái tạo `db/tcg_research.sqlite`, đồng bộ CSV, Markdown & `assets/db.js`:
     python3 scripts/sync_data.py
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import sqlite3
import unicodedata
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "_raw"
ASSETS_DIR = ROOT / "assets"
DB_DIR = ROOT / "db"
SCHEMA_PATH = DB_DIR / "schema.sql"
SQLITE_PATH = DB_DIR / "tcg_research.sqlite"

TCG_DIRS = {
    "Gundam": "gundam",
    "Naruto": "naruto",
    "Riftbound": "riftbound",
    "One Piece": "onepiece",
    "Pokemon CN": "pokemon",
    "Pokemon JP/CN": "pokemon",
}

PREFIX_TO_TCG = {
    "G": "Gundam",
    "N": "Naruto",
    "R": "Riftbound",
    "O": "One Piece",
    "P": "Pokemon CN",
}

# Bảng gộp thêm: (tên bảng SQL, thư mục, tên file). Thứ tự giữ đúng khóa ngoại.
EXTRA_TABLES = [
    ("cards", "onepiece", "onepiece_cards"),
    ("snkrdunk_quotes", "onepiece", "onepiece_snkrdunk_quotes"),
    ("komptcg_verified_sales", "onepiece", "onepiece_komptcg_sales"),
    ("ebay_listings", "onepiece", "onepiece_ebay_listings"),
    ("fee_profiles", "onepiece", "onepiece_fee_profiles"),
    ("pokemon_grading_pop", "pokemon", "pokemon_grading_pop"),
    ("pokemon_cn_sets", "pokemon", "pokemon_cn_sets"),
]


def slugify(text: str, max_len: int = 50) -> str:
    """Chuyển tiêu đề tiếng Việt thành slug ASCII an toàn cho tên file."""
    text = text.replace("đ", "d").replace("Đ", "D")
    text = unicodedata.normalize("NFD", text)
    text = "".join(ch for ch in text if unicodedata.category(ch) != "Mn")
    text = re.sub(r"[^a-zA-Z0-9]+", "_", text.lower()).strip("_")
    return text[:max_len].rstrip("_") or "doc"


def normalize_row(row: dict[str, Any]) -> dict[str, Any]:
    """Chuẩn hóa giá trị rỗng/khuyết thành None trong JSON."""
    cleaned: dict[str, Any] = {}
    for k, v in row.items():
        if isinstance(v, str):
            v_strip = v.strip()
            cleaned[k] = None if v_strip in ("", "N/A", "null") else v
        else:
            cleaned[k] = v
    return cleaned


def write_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def read_json(path: Path) -> Any:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def write_csv(path: Path, rows: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if not rows:
        path.write_text("", encoding="utf-8-sig")
        return
    fieldnames = list(rows[0].keys())
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            csv_row = {
                k: ("" if row.get(k) is None else row.get(k))
                for k in fieldnames
            }
            writer.writerow(csv_row)


def yaml_escape(val: Any) -> str:
    if val is None:
        return "null"
    s = str(val).replace('"', '\\"')
    return f'"{s}"'


def export_markdown_docs(
    tcg_slug: str,
    docs: list[dict[str, Any]],
    passages: list[dict[str, Any]],
) -> None:
    docs_dir = ROOT / tcg_slug / "docs"
    docs_dir.mkdir(parents=True, exist_ok=True)
    for old_md in docs_dir.glob("*.md"):
        old_md.unlink()

    passages_by_doc: dict[str, list[dict[str, Any]]] = {}
    for p in passages:
        passages_by_doc.setdefault(p["doc_id"], []).append(p)

    for doc in docs:
        doc_id = doc["doc_id"]
        title = doc["title"] or doc_id
        filename = f"{doc_id}_{slugify(title)}.md"
        doc_passages = sorted(
            passages_by_doc.get(doc_id, []),
            key=lambda x: (x.get("line_start") or 0, x["passage_id"]),
        )

        lines = [
            "---",
            f"doc_id: {yaml_escape(doc_id)}",
            f"tcg: {yaml_escape(doc.get('tcg'))}",
            f"title: {yaml_escape(title)}",
            f"category: {yaml_escape(doc.get('category'))}",
            f"source_status: {yaml_escape(doc.get('source_status'))}",
            f"publication_date: {yaml_escape(doc.get('publication_date'))}",
            f"verification: {yaml_escape(doc.get('verification'))}",
            f"line_start: {doc.get('line_start') if doc.get('line_start') is not None else 'null'}",
            f"line_end: {doc.get('line_end') if doc.get('line_end') is not None else 'null'}",
            "---",
            "",
            f"# {doc_id}: {title}",
            "",
        ]
        if doc.get("summary"):
            lines.extend([f"> **Tóm tắt:** {doc['summary']}", ""])

        for p in doc_passages:
            lines.append(
                f"## {p['passage_id']} (Dòng {p.get('line_start')}–{p.get('line_end')}, {p.get('source_id')})"
            )
            meta_parts = []
            if p.get("topics"):
                meta_parts.append(f"**Chủ đề:** {p['topics']}")
            if p.get("entities"):
                meta_parts.append(f"**Thực thể:** {p['entities']}")
            if meta_parts:
                lines.append(" · ".join(meta_parts))
                lines.append("")
            lines.append(p.get("text") or "")
            lines.append("")

        (docs_dir / filename).write_text("\n".join(lines), encoding="utf-8")


def extract_from_raw() -> None:
    raw_html = RAW_DIR / "index.html"
    raw_sqlite = RAW_DIR / "data" / "naruto_gundam_tcg.sqlite"
    raw_audit = RAW_DIR / "data" / "audit.json"

    if not raw_sqlite.exists() or not raw_html.exists():
        raise FileNotFoundError(f"Thiếu file gốc trong {RAW_DIR}")

    html_text = raw_html.read_text(encoding="utf-8")
    m = re.search(r"const DB = (\{.*?\});", html_text, flags=re.DOTALL)
    if not m:
        raise ValueError("Không tìm thấy `const DB = {...}` trong _raw/index.html")
    html_db = json.loads(m.group(1))

    conn = sqlite3.connect(raw_sqlite)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    def fetch_table(sql: str) -> list[dict[str, Any]]:
        return [normalize_row(dict(r)) for r in cur.execute(sql).fetchall()]

    # Hợp nhất documents (lấy bản đầy đủ nhất từ HTML DB + SQLite: 62 docs)
    sq_docs = {d["doc_id"]: d for d in fetch_table("SELECT * FROM documents ORDER BY doc_id")}
    for hd in html_db.get("documents", []):
        d = normalize_row(hd)
        if d["doc_id"] not in sq_docs:
            sq_docs[d["doc_id"]] = d
    documents = sorted(sq_docs.values(), key=lambda x: x["doc_id"])
    doc_meta = {d["doc_id"]: d for d in documents}

    # Hợp nhất passages (359 đoạn: lấy bổ sung has_number, verification từ SQLite nếu có)
    sq_passages = {
        p["passage_id"]: p
        for p in fetch_table(
            "SELECT passage_id, doc_id, source_id, line_start, line_end, text, topics, entities, has_number, claim_signals, verification FROM passages"
        )
    }
    passages_by_id: dict[str, dict[str, Any]] = {}
    for hp in html_db.get("passages", []):
        p = normalize_row(hp)
        p.pop("search_text", None)
        pid = p["passage_id"]
        sq_p = sq_passages.get(pid, {})
        tcg_name = p.get("tcg") or doc_meta[p["doc_id"]]["tcg"]
        passages_by_id[pid] = {
            "passage_id": pid,
            "doc_id": p["doc_id"],
            "tcg": tcg_name,
            "title": p.get("title") or doc_meta[p["doc_id"]]["title"],
            "source_id": p["source_id"],
            "line_start": p.get("line_start") if p.get("line_start") is not None else 0,
            "line_end": p.get("line_end") if p.get("line_end") is not None else 0,
            "text": p["text"],
            "topics": p.get("topics"),
            "entities": p.get("entities"),
            "has_number": sq_p.get("has_number", 1 if re.search(r"\d", p.get("text") or "") else 0),
            "claim_signals": p.get("claim_signals"),
            "verification": sq_p.get("verification") or "verified",
        }
    passages = sorted(passages_by_id.values(), key=lambda x: x["passage_id"])
    passage_tcg = {p["passage_id"]: p["tcg"] for p in passages}

    # Hợp nhất key_facts, sources, analysis_lenses, data_quality, rankings (tránh trùng lặp theo ID)
    facts_by_id = {normalize_row(r)["fact_id"]: normalize_row(r) for r in html_db.get("key_facts", [])}
    rankings = [normalize_row(r) for r in html_db.get("rankings", [])]
    entity_mentions = fetch_table(
        "SELECT passage_id, entity_type, entity FROM entity_mentions ORDER BY passage_id, entity_type, entity"
    )
    numeric_mentions = fetch_table("SELECT * FROM numeric_mentions ORDER BY mention_id")

    # Chuẩn bị sources trước khi merge custom_sources
    sq_sources = {
        s["source_id"]: s
        for s in fetch_table(
            "SELECT source_id, tcg, file_id, original_name, source_type, duplicate_of, sha256, byte_count, line_count, archive_path, note FROM sources ORDER BY source_id"
        )
    }
    for hs in html_db.get("sources", []):
        s = normalize_row(hs)
        if s["source_id"] not in sq_sources:
            sq_sources[s["source_id"]] = s

    # Merge các nguồn bổ sung từ shared/custom_sources/*.json (tránh trùng ID)
    custom_dir = ROOT / "shared" / "custom_sources"
    if custom_dir.exists():
        for cf in sorted(custom_dir.glob("*.json")):
            cdata = read_json(cf)
            for s in cdata.get("sources", []):
                sn = normalize_row(s)
                if sn["source_id"] not in sq_sources:
                    sq_sources[sn["source_id"]] = sn
            for d in cdata.get("documents", []):
                dn = normalize_row(d)
                if dn["doc_id"] not in sq_docs:
                    sq_docs[dn["doc_id"]] = dn
            for p in cdata.get("passages", []):
                pn = normalize_row(p)
                if pn["passage_id"] not in passages_by_id:
                    passages_by_id[pn["passage_id"]] = pn
            for kf in cdata.get("key_facts", []):
                kfn = normalize_row(kf)
                if kfn["fact_id"] not in facts_by_id:
                    facts_by_id[kfn["fact_id"]] = kfn

    documents = sorted(sq_docs.values(), key=lambda x: x["doc_id"])
    doc_meta = {d["doc_id"]: d for d in documents}
    passages = sorted(passages_by_id.values(), key=lambda x: x["passage_id"])
    passage_tcg = {p["passage_id"]: p["tcg"] for p in passages}
    key_facts = sorted(facts_by_id.values(), key=lambda x: x["fact_id"])

    slug_to_tcgs: dict[str, set[str]] = {}
    for tcg_name, tcg_slug in TCG_DIRS.items():
        slug_to_tcgs.setdefault(tcg_slug, set()).add(tcg_name)

    for tcg_slug, tcg_names in slug_to_tcgs.items():
        tcg_dir = ROOT / tcg_slug
        write_json(tcg_dir / "documents.json", [d for d in documents if d["tcg"] in tcg_names])
        write_json(tcg_dir / "passages.json", [p for p in passages if p["tcg"] in tcg_names])
        write_json(tcg_dir / "key_facts.json", [k for k in key_facts if doc_meta[k["doc_id"]]["tcg"] in tcg_names])
        write_json(tcg_dir / "rankings.json", [r for r in rankings if doc_meta[r["doc_id"]]["tcg"] in tcg_names])
        write_json(
            tcg_dir / "entity_mentions.json",
            [e for e in entity_mentions if passage_tcg.get(e["passage_id"]) in tcg_names],
        )
        write_json(
            tcg_dir / "numeric_mentions.json",
            [n for n in numeric_mentions if doc_meta.get(n["doc_id"], {}).get("tcg") in tcg_names],
        )

    # Bảng riêng theo từng game
    write_json(ROOT / "gundam" / "gundam_sets.json", [normalize_row(r) for r in html_db["gundam_sets"]])
    write_json(ROOT / "riftbound" / "riftbound_sets.json", [normalize_row(r) for r in html_db["riftbound_sets"]])
    write_json(ROOT / "riftbound" / "riftbound_alpha.json", [normalize_row(r) for r in html_db["riftbound_alpha"]])
    write_json(ROOT / "onepiece" / "onepiece_arbitrage_slabs.json", fetch_table("SELECT * FROM onepiece_arbitrage_slabs ORDER BY slab_id"))
    write_json(ROOT / "onepiece" / "onepiece_snkrdunk_collection.json", fetch_table("SELECT * FROM onepiece_snkrdunk_collection ORDER BY slot_id"))

    sources_merged = sorted(sq_sources.values(), key=lambda x: x["source_id"])

    shared_dir = ROOT / "shared"
    write_json(shared_dir / "sources.json", sources_merged)
    source_lines_raw = [dict(r) for r in cur.execute("SELECT source_id, line_no, text FROM source_lines ORDER BY source_id, line_no").fetchall()]
    write_json(shared_dir / "source_lines.json", source_lines_raw)
    write_json(shared_dir / "tcg_benchmarks.json", [normalize_row(r) for r in html_db["tcg_benchmarks"]])
    write_json(shared_dir / "gbbi_indices.json", [normalize_row(r) for r in html_db["gbbi_indices"]])
    write_json(shared_dir / "analysis_lenses.json", [normalize_row(r) for r in html_db["analysis_lenses"]])
    write_json(shared_dir / "data_quality.json", [normalize_row(r) for r in html_db["data_quality"]])
    write_json(shared_dir / "aliases.json", fetch_table("SELECT * FROM aliases ORDER BY entity_type, entity, alias"))

    metadata_rows = fetch_table("SELECT key, value FROM metadata ORDER BY key")
    write_json(shared_dir / "metadata.json", {r["key"]: r["value"] for r in metadata_rows})

    if raw_audit.exists():
        write_json(shared_dir / "audit.json", read_json(raw_audit))

    conn.close()
    print(f"Đã trích xuất bản đầy đủ nhất (HTML+SQLite): {len(documents)} docs, {len(passages)} passages, {len(key_facts)} key_facts.")


def insert_rows(cur: sqlite3.Cursor, table: str, rows: list[dict[str, Any]], columns: list[str]) -> None:
    if not rows:
        return
    placeholders = ", ".join("?" for _ in columns)
    col_list = ", ".join(columns)
    sql = f"INSERT INTO {table} ({col_list}) VALUES ({placeholders})"
    values = [tuple(r.get(c) for c in columns) for r in rows]
    cur.executemany(sql, values)


def build_clean_sqlite(data: dict[str, Any]) -> None:
    """Tạo mới db/tcg_research.sqlite chuẩn 3NF từ schema.sql và dữ liệu JSON sạch."""
    if not SCHEMA_PATH.exists():
        raise FileNotFoundError(f"Không tìm thấy schema SQL: {SCHEMA_PATH}")

    DB_DIR.mkdir(parents=True, exist_ok=True)
    if SQLITE_PATH.exists():
        SQLITE_PATH.unlink()

    conn = sqlite3.connect(SQLITE_PATH)
    cur = conn.cursor()
    cur.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))

    metadata_rows = [{"key": k, "value": v} for k, v in data["metadata"].items()]
    insert_rows(cur, "metadata", metadata_rows, ["key", "value"])
    insert_rows(
        cur,
        "sources",
        data["sources"],
        ["source_id", "tcg", "file_id", "original_name", "source_type", "duplicate_of", "sha256", "byte_count", "line_count", "archive_path", "note"],
    )
    insert_rows(cur, "source_lines", data["source_lines"], ["source_id", "line_no", "text"])
    insert_rows(
        cur,
        "documents",
        data["documents"],
        ["doc_id", "tcg", "title", "category", "summary", "source_status", "publication_date", "verification", "line_start", "line_end"],
    )
    insert_rows(
        cur,
        "passages",
        data["passages"],
        ["passage_id", "doc_id", "tcg", "title", "source_id", "line_start", "line_end", "text", "topics", "entities", "has_number", "claim_signals", "verification"],
    )
    insert_rows(cur, "aliases", data["aliases"], ["entity_type", "entity", "alias"])
    insert_rows(cur, "entity_mentions", data["entity_mentions"], ["passage_id", "entity_type", "entity"])
    insert_rows(
        cur,
        "numeric_mentions",
        data["numeric_mentions"],
        ["mention_id", "passage_id", "doc_id", "source_id", "line_no", "raw_token", "unit_hint", "context", "verification"],
    )
    insert_rows(
        cur,
        "key_facts",
        data["key_facts"],
        ["fact_id", "doc_id", "source_id", "subject", "metric", "value_text", "unit", "claim_type", "line_start", "line_end", "evidence", "note"],
    )
    insert_rows(
        cur,
        "rankings",
        data["rankings"],
        ["rank_id", "doc_id", "subject", "rank_label", "basis", "source_id", "note"],
    )
    insert_rows(
        cur,
        "gundam_sets",
        data["gundam_sets"],
        [
            "code", "set_name", "release_date_en", "msrp_usd", "ath_usd", "atl_usd",
            "fmv_sold_usd", "jp_fmv_usd", "set_value_usd", "top1_chase_usd", "avg_lrpp_usd",
            "ev_gross_base_usd", "ev_gross_cons_usd", "ev_net_15pct_usd", "sealed_premium_pct",
            "rerating_score", "reprint_risk_100", "total_score_100", "tier", "roi_vs_msrp_pct",
            "drawdown_ath_pct",
        ],
    )
    insert_rows(
        cur,
        "riftbound_sets",
        data["riftbound_sets"],
        [
            "code", "set_name", "release_date_en", "release_date_cn", "msrp_usd",
            "tcgplayer_box_usd", "cardmarket_box_eur", "ev_gross_usd", "ev_net_usd",
            "sealed_prem_gross_pct", "sealed_prem_net_pct", "ddp_us_vnd_m",
            "vn_lgs_vnd_m", "vn_lgs_spread", "status_note",
        ],
    )
    insert_rows(
        cur,
        "riftbound_alpha_signals",
        data["riftbound_alpha"],
        ["signal_id", "segment", "alpha_signal", "recommended_action", "core_risk"],
    )
    insert_rows(
        cur,
        "gbbi_indices",
        data["gbbi_indices"],
        ["index_code", "scope_weighting", "base_100", "level_dec2026", "ath_level", "drawdown_pct", "status_note"],
    )
    insert_rows(
        cur,
        "tcg_benchmarks",
        data["tcg_benchmarks"],
        [
            "bench_id", "tcg", "set_name", "wave_print", "release_date", "msrp_usd",
            "atl_usd", "price_dec2026_usd", "roi_msrp_pct", "cagr_msrp_pct",
            "roi_atl_pct", "liquidity", "identifier",
        ],
    )
    insert_rows(
        cur,
        "analysis_lenses",
        data["analysis_lenses"],
        ["insight_id", "lens", "principle", "source_docs", "limitation"],
    )
    insert_rows(
        cur,
        "data_quality",
        data["data_quality"],
        ["issue_id", "doc_ids", "issue", "handling"],
    )
    insert_rows(
        cur,
        "onepiece_arbitrage_slabs",
        data["onepiece_arbitrage_slabs"],
        [
            "slab_id", "group_no", "group_name", "card_code", "card_name", "set_name",
            "year", "language", "character_name", "psa10_pop", "total_graded",
            "gem_rate_pct", "raw_price_usd", "target_slab_price_usd",
            "en_or_bl_benchmark_usd", "multiplier_note", "volume_30d", "risk_note",
            "source_url", "is_top5",
        ],
    )
    insert_rows(
        cur,
        "onepiece_snkrdunk_collection",
        data["onepiece_snkrdunk_collection"],
        [
            "slot_id", "tier_no", "tier_name", "card_code", "card_name", "target_grade",
            "snkrdunk_price_usd", "buyer_fee_3_5_usd", "raw_a_usd", "psa10_usd",
            "psa9_usd", "ceiling_note", "snkrdunk_url", "thesis",
        ],
    )
    insert_rows(
        cur,
        "onepiece_manga_catalog",
        data["onepiece_manga_catalog"],
        [
            "variant_id", "card_code", "character_name", "set_name", "tier",
            "rank_order", "is_reprint", "block_x_shield", "rationale",
            "card_url", "image_url", "local_image_path",
        ],
    )
    insert_rows(
        cur,
        "onepiece_manga_prices",
        data["onepiece_manga_prices"],
        [
            "variant_id", "card_code", "character_name", "set_name", "tier",
            "rank_order", "snkr_psa9_usd", "snkr_psa10_usd", "snkr_raw_a_usd",
            "snkr_psa9_jpy", "snkr_psa10_jpy", "snkr_raw_a_jpy",
            "collectr_en_usd", "collectr_jp_usd", "fanatics_note",
            "max_bid_psa9_usd", "target_offer_usd", "est_psa9_usd",
            "is_estimated_psa9", "game_theory_signal", "currency_note",
            "snkrdunk_url", "evidence_image_path",
            "ebay_jp_sold_median_usd", "ebay_en_sold_median_usd",
            "ebay_unspec_sold_median_usd", "ebay_lowest_bin_usd",
            "ebay_lowest_bin_lang", "ebay_top_seller",
            "ebay_search_url", "ebay_evidence_image_path",
        ],
    )
    insert_rows(
        cur,
        "onepiece_sp_floral_prices",
        data["onepiece_sp_floral_prices"],
        [
            "variant_id", "card_code", "card_name", "sp_set_id", "sp_set_name", "color",
            "local_image_path", "evidence_snkr_path", "snkrdunk_url",
            "en_market_usd", "jp_raw_a_jpy", "jp_raw_a_usd", "jp_psa10_jpy", "jp_psa10_usd",
            "jp_last_sold_jpy", "jp_last_sold_usd", "jp_last_sold_cond", "jp_last_sold_date",
            "jp_last_sold_a_jpy", "jp_last_sold_a_usd", "jp_last_sold_a_date",
            "jp_trend", "jp_vs_en_discount_pct",
            "target_offer_jpy", "target_offer_usd", "max_bid_raw_jpy", "max_bid_raw_usd",
            "target_offer_vnd", "action_signal",
            "ebay_jp_raw_sold_usd", "ebay_en_raw_sold_usd", "ebay_raw_min_bin_usd",
            "ebay_sold_url", "evidence_ebay_path",
        ],
    )

    for table, _, _ in EXTRA_TABLES:
        insert_rows(cur, table, data[table], list(data[table][0].keys()))

    conn.commit()
    fk_errors = cur.execute("PRAGMA foreign_key_check").fetchall()
    assert not fk_errors, f"Lỗi khóa ngoại SQLite: {fk_errors}"
    integrity = cur.execute("PRAGMA integrity_check").fetchone()[0]
    assert integrity == "ok", f"Lỗi integrity_check: {integrity}"

    # Lấy dữ liệu tổng hợp từ SQL View để đưa lên web viewer
    entity_summary = [
        {
            "tcg": r[0],
            "entity_type": r[1],
            "entity": r[2],
            "mention_count": r[3],
            "passage_count": r[4],
            "doc_count": r[5],
        }
        for r in cur.execute("SELECT * FROM v_entity_frequency LIMIT 120").fetchall()
    ]
    conn.close()
    data["entity_summary"] = entity_summary


def sync_and_verify() -> None:
    """Kiểm tra toàn vẹn JSON, đồng bộ CSV, Markdown, SQLite 3NF và assets/db.js."""
    all_docs: list[dict[str, Any]] = []
    all_passages: list[dict[str, Any]] = []
    all_key_facts: list[dict[str, Any]] = []
    all_rankings: list[dict[str, Any]] = []
    all_entity_mentions: list[dict[str, Any]] = []
    all_numeric_mentions: list[dict[str, Any]] = []

    for tcg_slug in dict.fromkeys(TCG_DIRS.values()):
        tcg_dir = ROOT / tcg_slug
        docs = read_json(tcg_dir / "documents.json")
        passages = read_json(tcg_dir / "passages.json")
        key_facts = read_json(tcg_dir / "key_facts.json")
        rankings = read_json(tcg_dir / "rankings.json")
        entity_mentions = read_json(tcg_dir / "entity_mentions.json")
        numeric_mentions = read_json(tcg_dir / "numeric_mentions.json")

        for name, rows in [
            ("documents", docs),
            ("passages", passages),
            ("key_facts", key_facts),
            ("rankings", rankings),
            ("entity_mentions", entity_mentions),
            ("numeric_mentions", numeric_mentions),
        ]:
            write_csv(tcg_dir / f"{name}.csv", rows)

        export_markdown_docs(tcg_slug, docs, passages)

        all_docs.extend(docs)
        all_passages.extend(passages)
        all_key_facts.extend(key_facts)
        all_rankings.extend(rankings)
        all_entity_mentions.extend(entity_mentions)
        all_numeric_mentions.extend(numeric_mentions)

    gundam_sets = read_json(ROOT / "gundam" / "gundam_sets.json")
    write_csv(ROOT / "gundam" / "gundam_sets.csv", gundam_sets)

    riftbound_sets = read_json(ROOT / "riftbound" / "riftbound_sets.json")
    riftbound_alpha = read_json(ROOT / "riftbound" / "riftbound_alpha.json")
    write_csv(ROOT / "riftbound" / "riftbound_sets.csv", riftbound_sets)
    write_csv(ROOT / "riftbound" / "riftbound_alpha.csv", riftbound_alpha)

    op_slabs = read_json(ROOT / "onepiece" / "onepiece_arbitrage_slabs.json")
    op_snkr = read_json(ROOT / "onepiece" / "onepiece_snkrdunk_collection.json")
    op_manga = read_json(ROOT / "onepiece" / "onepiece_manga_catalog.json")
    op_manga_prices = read_json(ROOT / "onepiece" / "onepiece_manga_prices.json")
    op_sp_floral = read_json(ROOT / "onepiece" / "onepiece_sp_floral_prices.json")
    write_csv(ROOT / "onepiece" / "onepiece_arbitrage_slabs.csv", op_slabs)
    write_csv(ROOT / "onepiece" / "onepiece_snkrdunk_collection.csv", op_snkr)
    write_csv(ROOT / "onepiece" / "onepiece_manga_catalog.csv", op_manga)
    write_csv(ROOT / "onepiece" / "onepiece_manga_prices.csv", op_manga_prices)
    write_csv(ROOT / "onepiece" / "onepiece_sp_floral_prices.csv", op_sp_floral)

    shared_dir = ROOT / "shared"
    shared_names = [
        "tcg_benchmarks",
        "gbbi_indices",
        "analysis_lenses",
        "data_quality",
        "sources",
        "source_lines",
        "aliases",
    ]
    shared_data: dict[str, Any] = {}
    for name in shared_names:
        rows = read_json(shared_dir / f"{name}.json")
        write_csv(shared_dir / f"{name}.csv", rows)
        shared_data[name] = rows
    shared_data["metadata"] = read_json(shared_dir / "metadata.json")

    db_payload = {
        "metadata": shared_data["metadata"],
        "sources": shared_data["sources"],
        "source_lines": shared_data["source_lines"],
        "documents": all_docs,
        "passages": all_passages,
        "aliases": shared_data["aliases"],
        "entity_mentions": all_entity_mentions,
        "numeric_mentions": all_numeric_mentions,
        "key_facts": all_key_facts,
        "rankings": all_rankings,
        "gundam_sets": gundam_sets,
        "riftbound_sets": riftbound_sets,
        "riftbound_alpha": riftbound_alpha,
        "gbbi_indices": shared_data["gbbi_indices"],
        "tcg_benchmarks": shared_data["tcg_benchmarks"],
        "analysis_lenses": shared_data["analysis_lenses"],
        "data_quality": shared_data["data_quality"],
        "onepiece_arbitrage_slabs": op_slabs,
        "onepiece_snkrdunk_collection": op_snkr,
        "onepiece_manga_catalog": op_manga,
        "onepiece_manga_prices": op_manga_prices,
        "onepiece_sp_floral_prices": op_sp_floral,
    }
    for table, folder, name in EXTRA_TABLES:
        rows = read_json(ROOT / folder / f"{name}.json")
        write_csv(ROOT / folder / f"{name}.csv", rows)
        db_payload[table] = rows
    build_clean_sqlite(db_payload)

    # Sinh assets/db.js cho web viewer
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    viewer_bundle = {
        "documents": all_docs,
        "passages": all_passages,
        "key_facts": all_key_facts,
        "gundam_sets": gundam_sets,
        "riftbound_sets": riftbound_sets,
        "riftbound_alpha": riftbound_alpha,
        "gbbi_indices": shared_data["gbbi_indices"],
        "tcg_benchmarks": shared_data["tcg_benchmarks"],
        "rankings": all_rankings,
        "analysis_lenses": shared_data["analysis_lenses"],
        "data_quality": shared_data["data_quality"],
        "sources": shared_data["sources"],
        "onepiece_arbitrage_slabs": op_slabs,
        "onepiece_snkrdunk_collection": op_snkr,
        "onepiece_manga_catalog": op_manga,
        "onepiece_manga_prices": op_manga_prices,
        "onepiece_sp_floral_prices": op_sp_floral,
        "entity_summary": db_payload["entity_summary"],
        "counts": {
            "source_lines": len(shared_data["source_lines"]),
            "entity_mentions": len(all_entity_mentions),
            "numeric_mentions": len(all_numeric_mentions),
            "aliases": len(shared_data["aliases"]),
        },
    }
    db_js_path = ASSETS_DIR / "db.js"
    with db_js_path.open("w", encoding="utf-8") as f:
        f.write("// Tự động sinh bởi scripts/sync_data.py — không sửa tay file này.\n")
        f.write("window.DB = ")
        json.dump(viewer_bundle, f, ensure_ascii=False)
        f.write(";\n")

    print(
        f"Đồng bộ SQL 3NF thành công: {len(all_docs)} docs, {len(all_passages)} passages, "
        f"{len(all_entity_mentions)} entity_mentions, {len(all_numeric_mentions)} numeric_mentions, "
        f"{len(shared_data['source_lines'])} source_lines -> db/tcg_research.sqlite"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Chuẩn hóa 3NF và đồng bộ dữ liệu DATA TCG.")
    parser.add_argument(
        "--from-raw",
        action="store_true",
        help="Trích xuất toàn bộ 17 bảng từ _raw/data/naruto_gundam_tcg.sqlite.",
    )
    args = parser.parse_args()
    if args.from_raw:
        extract_from_raw()
    sync_and_verify()


if __name__ == "__main__":
    main()
