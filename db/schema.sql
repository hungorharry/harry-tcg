-- ============================================================================
-- NARUTO, GUNDAM & RIFTBOUND TCG RESEARCH DATABASE — RELATIONAL SCHEMA (3NF)
-- ============================================================================
PRAGMA foreign_keys = ON;

-- 1. Metadata hệ thống
CREATE TABLE IF NOT EXISTS metadata (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

-- 2. Nguồn tài liệu gốc (4 nguồn)
CREATE TABLE IF NOT EXISTS sources (
    source_id TEXT PRIMARY KEY,
    tcg TEXT NOT NULL CHECK (tcg IN ('Gundam', 'Naruto', 'Riftbound', 'One Piece', 'Pokemon CN', 'Pokemon JP/CN')),
    file_id TEXT,
    original_name TEXT,
    source_type TEXT NOT NULL,
    duplicate_of TEXT REFERENCES sources(source_id),
    sha256 TEXT,
    byte_count INTEGER CHECK (byte_count IS NULL OR byte_count >= 0),
    line_count INTEGER CHECK (line_count IS NULL OR line_count >= 0),
    archive_path TEXT,
    note TEXT
);

-- 3. Từng dòng văn bản gốc (1,073 dòng — chuẩn 1NF truy vết từng dòng)
CREATE TABLE IF NOT EXISTS source_lines (
    source_id TEXT NOT NULL REFERENCES sources(source_id) ON DELETE CASCADE,
    line_no INTEGER NOT NULL CHECK (line_no >= 1),
    text TEXT NOT NULL,
    PRIMARY KEY (source_id, line_no)
);

-- 4. Mục lục tài liệu nghiên cứu (50 tài liệu)
CREATE TABLE IF NOT EXISTS documents (
    doc_id TEXT PRIMARY KEY,
    tcg TEXT NOT NULL CHECK (tcg IN ('Gundam', 'Naruto', 'Riftbound', 'One Piece', 'Pokemon CN', 'Pokemon JP/CN')),
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    summary TEXT NOT NULL,
    source_status TEXT NOT NULL,
    publication_date TEXT,
    verification TEXT NOT NULL,
    line_start INTEGER NOT NULL CHECK (line_start >= 0),
    line_end INTEGER NOT NULL CHECK (line_end >= 0)
);

-- 5. Các đoạn trích văn bản (322 đoạn)
CREATE TABLE IF NOT EXISTS passages (
    passage_id TEXT PRIMARY KEY,
    doc_id TEXT NOT NULL REFERENCES documents(doc_id) ON DELETE CASCADE,
    tcg TEXT NOT NULL CHECK (tcg IN ('Gundam', 'Naruto', 'Riftbound', 'One Piece', 'Pokemon CN', 'Pokemon JP/CN')),
    title TEXT NOT NULL,
    source_id TEXT NOT NULL REFERENCES sources(source_id),
    line_start INTEGER NOT NULL CHECK (line_start >= 0),
    line_end INTEGER NOT NULL CHECK (line_end >= 0),
    text TEXT NOT NULL,
    topics TEXT,
    entities TEXT,
    has_number INTEGER NOT NULL CHECK (has_number IN (0, 1)),
    claim_signals TEXT,
    verification TEXT NOT NULL
);

-- 6. Từ điển đồng nghĩa / tên gọi thực thể (104 mục)
CREATE TABLE IF NOT EXISTS aliases (
    entity_type TEXT NOT NULL,
    entity TEXT NOT NULL,
    alias TEXT NOT NULL,
    PRIMARY KEY (entity_type, entity, alias)
);

-- 7. Bảng nối Thực thể - Đoạn văn (1,069 dòng — chuẩn hóa nhiều-nhiều)
CREATE TABLE IF NOT EXISTS entity_mentions (
    passage_id TEXT NOT NULL REFERENCES passages(passage_id) ON DELETE CASCADE,
    entity_type TEXT NOT NULL,
    entity TEXT NOT NULL,
    PRIMARY KEY (passage_id, entity_type, entity)
);

-- 8. Các giá trị số được trích xuất tự động (7,452 dòng)
CREATE TABLE IF NOT EXISTS numeric_mentions (
    mention_id INTEGER PRIMARY KEY,
    passage_id TEXT NOT NULL REFERENCES passages(passage_id) ON DELETE CASCADE,
    doc_id TEXT NOT NULL REFERENCES documents(doc_id) ON DELETE CASCADE,
    source_id TEXT NOT NULL REFERENCES sources(source_id),
    line_no INTEGER NOT NULL CHECK (line_no >= 1),
    raw_token TEXT NOT NULL,
    unit_hint TEXT,
    context TEXT NOT NULL,
    verification TEXT NOT NULL
);

-- 9. Số liệu chọn lọc có bằng chứng (29 dòng)
CREATE TABLE IF NOT EXISTS key_facts (
    fact_id TEXT PRIMARY KEY,
    doc_id TEXT NOT NULL REFERENCES documents(doc_id) ON DELETE CASCADE,
    source_id TEXT NOT NULL REFERENCES sources(source_id),
    subject TEXT,
    metric TEXT,
    value_text TEXT,
    unit TEXT,
    claim_type TEXT,
    line_start INTEGER,
    line_end INTEGER,
    evidence TEXT,
    note TEXT
);

-- 10. Xếp hạng & khuyến nghị chiến lược (14 dòng)
CREATE TABLE IF NOT EXISTS rankings (
    rank_id TEXT PRIMARY KEY,
    doc_id TEXT NOT NULL REFERENCES documents(doc_id) ON DELETE CASCADE,
    subject TEXT,
    rank_label TEXT,
    basis TEXT,
    source_id TEXT NOT NULL REFERENCES sources(source_id),
    note TEXT
);

-- 11. Định giá Booster Box Gundam (10 sets)
CREATE TABLE IF NOT EXISTS gundam_sets (
    code TEXT PRIMARY KEY,
    set_name TEXT NOT NULL,
    release_date_en TEXT,
    msrp_usd REAL,
    ath_usd REAL,
    atl_usd REAL,
    fmv_sold_usd REAL,
    jp_fmv_usd REAL,
    set_value_usd REAL,
    top1_chase_usd REAL,
    avg_lrpp_usd REAL,
    ev_gross_base_usd REAL,
    ev_gross_cons_usd REAL,
    ev_net_15pct_usd REAL,
    sealed_premium_pct REAL,
    rerating_score REAL,
    reprint_risk_100 REAL,
    total_score_100 REAL,
    tier TEXT,
    roi_vs_msrp_pct REAL,
    drawdown_ath_pct REAL
);

-- 12. Định giá Booster Box Riftbound (7 sets)
CREATE TABLE IF NOT EXISTS riftbound_sets (
    code TEXT PRIMARY KEY,
    set_name TEXT NOT NULL,
    release_date_en TEXT,
    release_date_cn TEXT,
    msrp_usd REAL,
    tcgplayer_box_usd REAL,
    cardmarket_box_eur REAL,
    ev_gross_usd REAL,
    ev_net_usd REAL,
    sealed_prem_gross_pct REAL,
    sealed_prem_net_pct REAL,
    ddp_us_vnd_m REAL,
    vn_lgs_vnd_m TEXT,
    vn_lgs_spread TEXT,
    status_note TEXT
);

-- 13. Tín hiệu Alpha Riftbound (5 trục)
CREATE TABLE IF NOT EXISTS riftbound_alpha_signals (
    signal_id TEXT PRIMARY KEY,
    segment TEXT NOT NULL,
    alpha_signal TEXT NOT NULL,
    recommended_action TEXT NOT NULL,
    core_risk TEXT NOT NULL
);

-- 14. Chỉ số thị trường GBBI (13 chỉ số)
CREATE TABLE IF NOT EXISTS gbbi_indices (
    index_code TEXT PRIMARY KEY,
    scope_weighting TEXT NOT NULL,
    base_100 TEXT NOT NULL,
    level_dec2026 REAL NOT NULL,
    ath_level REAL,
    drawdown_pct REAL,
    status_note TEXT
);

-- 15. 21 Case Study đối chiếu liên TCG
CREATE TABLE IF NOT EXISTS tcg_benchmarks (
    bench_id TEXT PRIMARY KEY,
    tcg TEXT NOT NULL,
    set_name TEXT NOT NULL,
    wave_print TEXT,
    release_date TEXT,
    msrp_usd REAL,
    atl_usd REAL,
    price_dec2026_usd REAL,
    roi_msrp_pct REAL,
    cagr_msrp_pct REAL,
    roi_atl_pct REAL,
    liquidity TEXT,
    identifier TEXT
);

-- 16. Góc nhìn phân tích chiến lược (14 góc nhìn)
CREATE TABLE IF NOT EXISTS analysis_lenses (
    insight_id TEXT PRIMARY KEY,
    lens TEXT NOT NULL,
    principle TEXT NOT NULL,
    source_docs TEXT,
    limitation TEXT
);

-- 17. Kiểm toán chất lượng dữ liệu (13 vấn đề)
CREATE TABLE IF NOT EXISTS data_quality (
    issue_id TEXT PRIMARY KEY,
    doc_ids TEXT,
    issue TEXT NOT NULL,
    handling TEXT NOT NULL
);

-- 18. Bảng One Piece Arbitrage Slabs (24 dòng)
CREATE TABLE IF NOT EXISTS onepiece_arbitrage_slabs (
    slab_id INTEGER PRIMARY KEY,
    group_no INTEGER,
    group_name TEXT,
    card_code TEXT,
    card_name TEXT,
    set_name TEXT,
    year INTEGER,
    language TEXT,
    character_name TEXT,
    psa10_pop INTEGER,
    total_graded INTEGER,
    gem_rate_pct REAL,
    raw_price_usd TEXT,
    target_slab_price_usd TEXT,
    en_or_bl_benchmark_usd TEXT,
    multiplier_note TEXT,
    volume_30d TEXT,
    risk_note TEXT,
    source_url TEXT,
    is_top5 INTEGER DEFAULT 0
);

-- 19. Bảng One Piece SNKRDUNK Collection (10 dòng)
CREATE TABLE IF NOT EXISTS onepiece_snkrdunk_collection (
    slot_id INTEGER PRIMARY KEY,
    tier_no INTEGER,
    tier_name TEXT,
    card_code TEXT,
    card_name TEXT,
    target_grade TEXT,
    snkrdunk_price_usd REAL,
    buyer_fee_3_5_usd REAL,
    raw_a_usd REAL,
    psa10_usd REAL,
    psa9_usd REAL,
    ceiling_note TEXT,
    snkrdunk_url TEXT,
    thesis TEXT
);

CREATE TABLE IF NOT EXISTS onepiece_manga_catalog (
    variant_id TEXT PRIMARY KEY,
    card_code TEXT NOT NULL,
    character_name TEXT NOT NULL,
    set_name TEXT NOT NULL,
    tier TEXT NOT NULL,
    rank_order INTEGER NOT NULL,
    is_reprint INTEGER NOT NULL DEFAULT 0,
    block_x_shield INTEGER NOT NULL DEFAULT 0,
    rationale TEXT,
    card_url TEXT NOT NULL,
    image_url TEXT NOT NULL,
    local_image_path TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS onepiece_manga_prices (
    variant_id TEXT PRIMARY KEY,
    card_code TEXT NOT NULL,
    character_name TEXT NOT NULL,
    set_name TEXT NOT NULL,
    tier TEXT NOT NULL,
    rank_order INTEGER NOT NULL,
    snkr_psa9_usd REAL,
    snkr_psa10_usd REAL,
    snkr_raw_a_usd REAL,
    snkr_psa9_jpy INTEGER,
    snkr_psa10_jpy INTEGER,
    snkr_raw_a_jpy INTEGER,
    collectr_en_usd REAL,
    collectr_jp_usd REAL,
    fanatics_note TEXT,
    max_bid_psa9_usd REAL,
    target_offer_usd REAL,
    est_psa9_usd REAL,
    is_estimated_psa9 INTEGER NOT NULL DEFAULT 0,
    game_theory_signal TEXT,
    currency_note TEXT,
    snkrdunk_url TEXT,
    evidence_image_path TEXT,
    ebay_jp_sold_median_usd REAL,
    ebay_en_sold_median_usd REAL,
    ebay_unspec_sold_median_usd REAL,
    ebay_lowest_bin_usd REAL,
    ebay_lowest_bin_lang TEXT,
    ebay_top_seller TEXT,
    ebay_search_url TEXT,
    ebay_evidence_image_path TEXT
);

-- ============================================================================
-- INDEXES TỐI ƯU TRUY VẤN
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_documents_tcg ON documents(tcg);
CREATE INDEX IF NOT EXISTS idx_passages_doc_id ON passages(doc_id);
CREATE INDEX IF NOT EXISTS idx_passages_tcg ON passages(tcg);
CREATE INDEX IF NOT EXISTS idx_entity_mentions_entity ON entity_mentions(entity_type, entity);
CREATE INDEX IF NOT EXISTS idx_numeric_mentions_doc ON numeric_mentions(doc_id);
CREATE INDEX IF NOT EXISTS idx_numeric_mentions_unit ON numeric_mentions(unit_hint);
CREATE INDEX IF NOT EXISTS idx_key_facts_doc ON key_facts(doc_id);
CREATE INDEX IF NOT EXISTS idx_rankings_doc ON rankings(doc_id);

-- ============================================================================
-- ANALYTICAL SQL VIEWS (BÁO CÁO TỔNG HỢP)
-- ============================================================================
CREATE VIEW IF NOT EXISTS v_document_overview AS
SELECT
    d.doc_id,
    d.tcg,
    d.category,
    d.title,
    COUNT(DISTINCT p.passage_id) AS passage_count,
    COUNT(DISTINCT kf.fact_id) AS key_fact_count,
    COUNT(DISTINCT r.rank_id) AS ranking_count,
    COUNT(DISTINCT nm.mention_id) AS numeric_mention_count
FROM documents d
LEFT JOIN passages p ON p.doc_id = d.doc_id
LEFT JOIN key_facts kf ON kf.doc_id = d.doc_id
LEFT JOIN rankings r ON r.doc_id = d.doc_id
LEFT JOIN numeric_mentions nm ON nm.doc_id = d.doc_id
GROUP BY d.doc_id, d.tcg, d.category, d.title
ORDER BY d.doc_id;

CREATE VIEW IF NOT EXISTS v_entity_frequency AS
SELECT
    p.tcg,
    em.entity_type,
    em.entity,
    COUNT(*) AS mention_count,
    COUNT(DISTINCT em.passage_id) AS passage_count,
    COUNT(DISTINCT p.doc_id) AS doc_count
FROM entity_mentions em
JOIN passages p ON p.passage_id = em.passage_id
GROUP BY p.tcg, em.entity_type, em.entity
ORDER BY mention_count DESC, em.entity;

CREATE VIEW IF NOT EXISTS v_numeric_summary AS
SELECT
    d.tcg,
    COALESCE(nm.unit_hint, '(none)') AS unit_hint,
    COUNT(*) AS mention_count,
    COUNT(DISTINCT nm.doc_id) AS doc_count
FROM numeric_mentions nm
JOIN documents d ON d.doc_id = nm.doc_id
GROUP BY d.tcg, COALESCE(nm.unit_hint, '(none)')
ORDER BY d.tcg, mention_count DESC;

CREATE VIEW IF NOT EXISTS v_gundam_valuation AS
SELECT
    code,
    set_name,
    release_date_en,
    msrp_usd,
    fmv_sold_usd,
    ev_gross_base_usd,
    ev_net_15pct_usd,
    sealed_premium_pct,
    roi_vs_msrp_pct,
    reprint_risk_100,
    total_score_100,
    tier
FROM gundam_sets
ORDER BY total_score_100 DESC NULLS LAST, roi_vs_msrp_pct DESC NULLS LAST;

CREATE VIEW IF NOT EXISTS v_riftbound_valuation AS
SELECT
    code,
    set_name,
    release_date_en,
    msrp_usd,
    tcgplayer_box_usd,
    ev_gross_usd,
    ev_net_usd,
    sealed_prem_gross_pct,
    sealed_prem_net_pct,
    ddp_us_vnd_m,
    vn_lgs_vnd_m,
    vn_lgs_spread
FROM riftbound_sets
ORDER BY release_date_en NULLS LAST, code;

CREATE VIEW IF NOT EXISTS v_active_documents AS
SELECT
    d.doc_id,
    CASE
        WHEN d.tcg LIKE 'Pokemon%' THEN 'Pokemon'
        ELSE d.tcg
    END AS tcg_group,
    d.tcg AS tcg_raw,
    d.category,
    d.title,
    d.publication_date,
    COUNT(DISTINCT p.passage_id) AS passage_count,
    COUNT(DISTINCT kf.fact_id) AS key_fact_count
FROM documents d
LEFT JOIN passages p ON p.doc_id = d.doc_id
LEFT JOIN key_facts kf ON kf.doc_id = d.doc_id
WHERE d.tcg != 'Gundam'
GROUP BY d.doc_id, d.tcg, d.category, d.title, d.publication_date
ORDER BY tcg_group, d.doc_id;

CREATE VIEW IF NOT EXISTS v_onepiece_mispricing AS
SELECT
    slot_id,
    tier_no,
    tier_name,
    card_code,
    card_name,
    target_grade,
    snkrdunk_price_usd,
    raw_a_usd,
    psa9_usd,
    psa10_usd,
    CASE
        WHEN psa10_usd IS NOT NULL AND raw_a_usd IS NOT NULL AND psa10_usd < raw_a_usd THEN 'PSA 10 < Raw A'
        WHEN psa10_usd IS NOT NULL AND psa9_usd IS NOT NULL AND psa10_usd < psa9_usd THEN 'PSA 10 < PSA 9'
        WHEN psa9_usd IS NOT NULL AND raw_a_usd IS NOT NULL AND psa9_usd < raw_a_usd THEN 'PSA 9 < Raw A'
        ELSE 'Normal Spread'
    END AS mispricing_signal,
    snkrdunk_url,
    thesis
FROM onepiece_snkrdunk_collection
ORDER BY tier_no, slot_id;

CREATE VIEW IF NOT EXISTS v_onepiece_slabs_top AS
SELECT
    slab_id,
    is_top5,
    group_no,
    group_name,
    card_code,
    card_name,
    language,
    raw_price_usd,
    target_slab_price_usd,
    en_or_bl_benchmark_usd,
    multiplier_note,
    risk_note,
    source_url
FROM onepiece_arbitrage_slabs
ORDER BY is_top5 DESC, group_no, slab_id;

CREATE VIEW IF NOT EXISTS v_pokemon_overview AS
SELECT
    d.doc_id,
    d.tcg,
    d.title,
    d.publication_date,
    kf.metric,
    kf.value_text
FROM documents d
LEFT JOIN key_facts kf ON kf.doc_id = d.doc_id
WHERE d.tcg LIKE 'Pokemon%'
ORDER BY d.doc_id, kf.fact_id;

DROP VIEW IF EXISTS v_onepiece_manga_ranked;
CREATE VIEW v_onepiece_manga_ranked AS
SELECT
    m.rank_order,
    m.tier,
    m.variant_id,
    m.card_code,
    m.character_name,
    m.set_name,
    m.block_x_shield,
    m.is_reprint,
    m.rationale,
    m.card_url,
    m.local_image_path
FROM onepiece_manga_catalog m
ORDER BY m.rank_order ASC;

DROP VIEW IF EXISTS v_onepiece_manga_strategy;
CREATE VIEW v_onepiece_manga_strategy AS
SELECT
    p.rank_order,
    p.tier,
    p.variant_id,
    p.card_code,
    p.character_name,
    p.snkr_psa9_jpy,
    p.snkr_raw_a_jpy,
    p.snkr_psa10_jpy,
    p.snkr_psa9_usd,
    p.snkr_raw_a_usd,
    p.snkr_psa10_usd,
    p.collectr_en_usd,
    p.collectr_jp_usd,
    p.max_bid_psa9_usd,
    p.target_offer_usd,
    p.est_psa9_usd,
    p.game_theory_signal,
    p.snkrdunk_url,
    p.evidence_image_path,
    p.ebay_jp_sold_median_usd,
    p.ebay_en_sold_median_usd,
    p.ebay_unspec_sold_median_usd,
    p.ebay_lowest_bin_usd,
    p.ebay_top_seller,
    p.ebay_evidence_image_path
FROM onepiece_manga_prices p
ORDER BY p.rank_order ASC;

CREATE TABLE IF NOT EXISTS onepiece_sp_floral_prices (
    variant_id TEXT PRIMARY KEY,
    card_code TEXT NOT NULL,
    card_name TEXT NOT NULL,
    sp_set_id TEXT NOT NULL,
    sp_set_name TEXT,
    color TEXT,
    local_image_path TEXT,
    evidence_snkr_path TEXT,
    snkrdunk_url TEXT,
    en_market_usd REAL,
    jp_raw_a_jpy INTEGER,
    jp_raw_a_usd REAL,
    jp_psa10_jpy INTEGER,
    jp_psa10_usd REAL,
    jp_last_sold_jpy INTEGER,
    jp_last_sold_usd REAL,
    jp_last_sold_cond TEXT,
    jp_last_sold_date TEXT,
    jp_last_sold_a_jpy INTEGER,
    jp_last_sold_a_usd REAL,
    jp_last_sold_a_date TEXT,
    jp_trend TEXT,
    jp_vs_en_discount_pct REAL,
    target_offer_jpy INTEGER,
    target_offer_usd REAL,
    max_bid_raw_jpy INTEGER,
    max_bid_raw_usd REAL,
    target_offer_vnd INTEGER,
    action_signal TEXT,
    ebay_jp_raw_sold_usd REAL,
    ebay_en_raw_sold_usd REAL,
    ebay_raw_min_bin_usd REAL,
    ebay_sold_url TEXT,
    evidence_ebay_path TEXT
);

DROP VIEW IF EXISTS v_onepiece_sp_floral_strategy;
CREATE VIEW v_onepiece_sp_floral_strategy AS
SELECT
    variant_id,
    card_code,
    card_name,
    sp_set_id,
    en_market_usd,
    jp_raw_a_jpy,
    jp_raw_a_usd,
    jp_last_sold_a_jpy,
    jp_last_sold_a_date,
    jp_trend,
    jp_vs_en_discount_pct,
    target_offer_jpy,
    target_offer_usd,
    target_offer_vnd,
    action_signal,
    snkrdunk_url,
    evidence_snkr_path
FROM onepiece_sp_floral_prices
ORDER BY en_market_usd DESC NULLS LAST;

-- Bảng gộp từ Firebase 18/12/2026
DROP TABLE IF EXISTS pokemon_cn_sets;
DROP TABLE IF EXISTS pokemon_grading_pop;
DROP TABLE IF EXISTS fee_profiles;
DROP TABLE IF EXISTS ebay_listings;
DROP TABLE IF EXISTS komptcg_verified_sales;
DROP TABLE IF EXISTS snkrdunk_quotes;
DROP TABLE IF EXISTS cards;
CREATE TABLE cards (
    card_id TEXT PRIMARY KEY,
    card_code TEXT,
    card_name TEXT,
    character_name TEXT,
    language TEXT,
    rarity TEXT,
    block_status TEXT,
    vn_liquidity_tier INTEGER
);

CREATE TABLE snkrdunk_quotes (
    quote_id INTEGER PRIMARY KEY,
    card_id TEXT NOT NULL REFERENCES cards(card_id),
    market_region TEXT,
    currency TEXT,
    purchase_fee_pct REAL,
    raw_a_price REAL,
    raw_b_price REAL,
    psa9_price REAL,
    psa10_price REAL,
    snkrdunk_url TEXT,
    snapshot_date TEXT,
    note TEXT
);

CREATE TABLE komptcg_verified_sales (
    komp_id INTEGER PRIMARY KEY,
    card_id TEXT NOT NULL REFERENCES cards(card_id),
    grade TEXT,
    komp_value_usd REAL,
    avg_last5_usd REAL,
    population INTEGER,
    sales_volume INTEGER,
    latest_sale_note TEXT
);

CREATE TABLE ebay_listings (
    item_id TEXT PRIMARY KEY,
    card_id TEXT NOT NULL REFERENCES cards(card_id),
    store_name TEXT,
    asking_price_usd REAL,
    has_best_offer INTEGER,
    is_1_of_1 INTEGER,
    local_image_webp TEXT,
    listing_url TEXT,
    scraped_date TEXT,
    card_code TEXT,
    title TEXT,
    target_offer_18pct_usd REAL,
    landed_vn_bundle5_usd REAL,
    is_key_char INTEGER,
    multi_qty_note TEXT,
    local_ref TEXT,
    img_url TEXT
);

CREATE TABLE fee_profiles (
    profile_id TEXT PRIMARY KEY,
    grading_fee_usd REAL,
    fx_pct REAL,
    ship_per_card_usd REAL,
    exit_slippage_pct REAL,
    turnaround_days INTEGER
);

CREATE TABLE pokemon_grading_pop (
    pop_id INTEGER PRIMARY KEY,
    set_code TEXT,
    card_number TEXT,
    card_name TEXT,
    language TEXT,
    grader TEXT,
    total_pop INTEGER,
    pristine_10 INTEGER,
    gem_mint_10 INTEGER,
    grade_9_5 INTEGER,
    grade_9 INTEGER,
    grade_8_5_or_less INTEGER,
    pristine_pct REAL,
    snapshot_date TEXT,
    source_url TEXT
);

CREATE TABLE pokemon_cn_sets (
    row_id INTEGER PRIMARY KEY,
    tier TEXT,
    set_name_en TEXT,
    set_name_cn TEXT,
    set_code TEXT,
    box_type TEXT,
    release_ym TEXT,
    chase_card TEXT,
    msrp_rmb TEXT,
    cn_market_rmb TEXT,
    ebay_intl_usd TEXT,
    print_status TEXT,
    risks TEXT,
    source_url TEXT
);
