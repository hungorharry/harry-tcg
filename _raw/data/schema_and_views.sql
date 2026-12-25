PRAGMA foreign_keys = ON;

DROP VIEW IF EXISTS v_snkrdunk_grading_roi;
DROP VIEW IF EXISTS v_ebay_vs_snkrdunk_spread;
DROP VIEW IF EXISTS v_manga_psa9_mispricing;
DROP TABLE IF EXISTS ebay_listings;
DROP TABLE IF EXISTS komptcg_verified_sales;
DROP TABLE IF EXISTS snkrdunk_quotes;
DROP TABLE IF EXISTS fee_profiles;
DROP TABLE IF EXISTS cards;

CREATE TABLE cards (
    card_id TEXT PRIMARY KEY,
    card_code TEXT NOT NULL,
    card_name TEXT NOT NULL,
    character_name TEXT,
    language TEXT NOT NULL DEFAULT 'JP',
    rarity TEXT,
    block_status TEXT,
    vn_liquidity_tier INTEGER DEFAULT 2
);

CREATE TABLE snkrdunk_quotes (
    quote_id INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id TEXT NOT NULL REFERENCES cards(card_id),
    market_region TEXT NOT NULL,
    currency TEXT NOT NULL,
    purchase_fee_pct REAL NOT NULL,
    raw_a_price REAL,
    raw_b_price REAL,
    psa9_price REAL,
    psa10_price REAL,
    snkrdunk_url TEXT,
    snapshot_date TEXT NOT NULL
);

CREATE TABLE komptcg_verified_sales (
    komp_id INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id TEXT NOT NULL REFERENCES cards(card_id),
    grade TEXT NOT NULL,
    komp_value_usd REAL NOT NULL,
    avg_last5_usd REAL,
    population INTEGER,
    sales_volume INTEGER,
    latest_sale_note TEXT
);

CREATE TABLE ebay_listings (
    item_id TEXT PRIMARY KEY,
    card_id TEXT NOT NULL REFERENCES cards(card_id),
    store_name TEXT NOT NULL,
    asking_price_usd REAL NOT NULL,
    has_best_offer INTEGER NOT NULL,
    is_1_of_1 INTEGER NOT NULL,
    local_image_webp TEXT,
    listing_url TEXT NOT NULL,
    scraped_date TEXT NOT NULL
);

CREATE TABLE fee_profiles (
    profile_id TEXT PRIMARY KEY,
    grading_fee_usd REAL NOT NULL,
    fx_pct REAL NOT NULL,
    ship_per_card_usd REAL NOT NULL,
    exit_slippage_pct REAL NOT NULL,
    turnaround_days INTEGER NOT NULL
);

CREATE VIEW v_snkrdunk_grading_roi AS
SELECT
    c.card_code,
    c.card_name,
    c.character_name,
    c.vn_liquidity_tier,
    sq.raw_a_price AS raw_a_jpy,
    ROUND(sq.raw_a_price / 155.0, 1) AS raw_a_usd,
    sq.psa10_price AS psa10_jpy,
    ROUND(sq.psa10_price / 155.0, 1) AS psa10_usd,
    ROUND(sq.psa10_price * 1.0 / NULLIF(sq.raw_a_price, 0), 2) AS psa10_to_raw_x,
    ROUND((sq.raw_a_price / 155.0) * 1.04 + 25.0, 1) AS cgc_hk_allin_usd,
    ROUND((sq.psa10_price / 155.0) * 0.70 * 0.85 - ((sq.raw_a_price / 155.0) * 1.04 + 25.0), 1) AS est_cgc10_net_pnl_usd,
    sq.snkrdunk_url
FROM cards c
JOIN snkrdunk_quotes sq ON c.card_id = sq.card_id
WHERE sq.market_region = 'JP' AND sq.currency = 'JPY' AND sq.raw_a_price IS NOT NULL AND sq.psa10_price IS NOT NULL
ORDER BY psa10_to_raw_x DESC;

CREATE VIEW v_ebay_vs_snkrdunk_spread AS
SELECT
    c.card_code,
    c.character_name,
    e.store_name,
    e.asking_price_usd AS ebay_asking_usd,
    ROUND(sq.raw_a_price / 155.0, 1) AS snkrdunk_raw_a_usd,
    ROUND(((e.asking_price_usd - (sq.raw_a_price / 155.0)) / (sq.raw_a_price / 155.0)) * 100.0, 1) AS ebay_premium_pct,
    kv.komp_value_usd AS komptcg_psa10_usd,
    e.local_image_webp,
    e.listing_url
FROM ebay_listings e
JOIN cards c ON e.card_id = c.card_id
JOIN snkrdunk_quotes sq ON c.card_id = sq.card_id AND sq.market_region = 'JP' AND sq.currency = 'JPY'
LEFT JOIN komptcg_verified_sales kv ON c.card_id = kv.card_id AND kv.grade = 'PSA 10'
WHERE sq.raw_a_price IS NOT NULL
ORDER BY ebay_premium_pct DESC;

CREATE VIEW v_manga_psa9_mispricing AS
SELECT
    c.card_code,
    c.card_name,
    c.block_status,
    sq.raw_a_price AS raw_a_jpy,
    sq.raw_b_price AS raw_b_jpy,
    sq.psa9_price AS psa9_jpy,
    sq.psa10_price AS psa10_jpy,
    (sq.raw_a_price - sq.psa9_price) AS psa9_discount_vs_raw_a_jpy,
    sq.snkrdunk_url
FROM cards c
JOIN snkrdunk_quotes sq ON c.card_id = sq.card_id
WHERE c.rarity = 'Manga' AND sq.currency = 'JPY'
ORDER BY psa9_discount_vs_raw_a_jpy DESC;
