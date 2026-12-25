# Kho Dữ Liệu Nghiên Cứu TCG (Naruto, Gundam & Riftbound)

Kho dữ liệu được tải từ Firebase Hosting (`data-tcg-with-hung`), làm sạch, chuẩn hóa và phân tách ngăn nắp theo từng dòng TCG. Mọi bảng số liệu đều có cả **JSON** (chuẩn UTF-8, pretty-print) và **CSV** (chuẩn UTF-8 BOM mở trực tiếp trên Excel/Google Sheets không lỗi font).

---

## 1. Cấu trúc thư mục

```text
DATA TCG/
├── README.md                  # Tài liệu hướng dẫn, ERD & Từ điển dữ liệu
├── index.html                 # Web viewer offline (mở trực tiếp bằng trình duyệt)
├── db/                        # Cơ sở dữ liệu SQLite chuẩn 3NF (17 bảng + 5 Views)
│   ├── schema.sql             # DDL: Primary Keys, Foreign Keys, Checks, Indexes, Views
│   └── tcg_research.sqlite    # Database SQLite sạch, không chứa BLOB thừa
├── assets/
│   ├── styles.css             # Giao diện tách riêng
│   ├── app.js                 # Logic lọc & tìm kiếm không dấu trên RAM
│   └── db.js                  # Bundle dữ liệu cho web viewer (tự sinh bởi script)
├── gundam/                    # Dữ liệu Gundam Card Game (10 sets, 14 docs)
│   ├── gundam_sets.{json,csv}
│   ├── documents.{json,csv}
│   ├── passages.{json,csv}
│   ├── key_facts.{json,csv}
│   ├── rankings.{json,csv}
│   └── docs/                  # 14 file Markdown (G00_*.md ... G13_*.md)
├── naruto/                    # Dữ liệu Naruto CCG (20 docs)
│   ├── documents.{json,csv}
│   ├── passages.{json,csv}
│   ├── key_facts.{json,csv}
│   ├── rankings.{json,csv}
│   └── docs/                  # 20 file Markdown (N00_*.md ... N19_*.md)
├── riftbound/                 # Dữ liệu Riftbound TCG (7 sets, 5 alpha, 16 docs)
│   ├── riftbound_sets.{json,csv}
│   ├── riftbound_alpha.{json,csv}
│   ├── documents.{json,csv}
│   ├── passages.{json,csv}
│   ├── key_facts.{json,csv}
│   ├── rankings.{json,csv}
│   └── docs/                  # 16 file Markdown (R00_*.md ... R15_*.md)
├── shared/                    # Dữ liệu dùng chung & đối chiếu liên TCG
│   ├── tcg_benchmarks.{json,csv}   # 21 case study TCG đối chiếu (One Piece, Pokemon, ...)
│   ├── gbbi_indices.{json,csv}     # 13 chỉ số GBBI (Gundam Booster Box Index)
│   ├── analysis_lenses.{json,csv}  # 14 góc nhìn phân tích chiến lược
│   ├── data_quality.{json,csv}     # 13 ghi nhận kiểm toán chất lượng dữ liệu
│   ├── sources.{json,csv}          # 4 nguồn tài liệu gốc (SHA-256, số dòng)
│   ├── aliases.{json,csv}          # 104 tên gọi thay thế / thực thể
│   ├── metadata.json               # Thông tin phiên bản & ngày chốt dữ liệu
│   └── audit.json                  # Báo cáo kiểm toán toàn vẹn từ bản gốc
├── scripts/
│   └── sync_data.py           # Script kiểm tra toàn vẹn & đồng bộ CSV / Markdown / db.js
└── _raw/                      # Bản sao lưu nguyên bản tải từ Firebase (không chỉnh sửa)
```

---

## 2. Từ điển dữ liệu (Data Dictionary)

### A. Các bảng theo từng TCG (`gundam/`, `naruto/`, `riftbound/`)
| File | Ý nghĩa | Các cột chính |
| :--- | :--- | :--- |
| `documents` | Mục lục tài liệu nghiên cứu (tổng 50 mục) | `doc_id`, `tcg`, `title`, `category`, `summary`, `source_status`, `publication_date`, `verification`, `line_start`, `line_end` |
| `passages` | Các đoạn văn trích xuất chi tiết (tổng 322 đoạn, đã bỏ `search_text` thừa) | `passage_id`, `doc_id`, `tcg`, `title`, `source_id`, `line_start`, `line_end`, `text`, `topics`, `entities`, `claim_signals` |
| `key_facts` | Số liệu chọn lọc có bằng chứng (tổng 29 dòng) | `fact_id`, `doc_id`, `source_id`, `subject`, `metric`, `value_text`, `unit`, `claim_type`, `evidence`, `note` |
| `rankings` | Bảng xếp hạng & khuyến nghị chiến lược (tổng 14 dòng) | `rank_id`, `doc_id`, `subject`, `rank_label`, `basis`, `source_id`, `note` |
| `entity_mentions` | Bảng nối Thực thể – Đoạn văn chuẩn 3NF (tổng 1,069 dòng) | `passage_id`, `entity_type`, `entity` |
| `numeric_mentions` | Toàn bộ giá trị số trích xuất kèm ngữ cảnh (tổng 7,452 dòng) | `mention_id`, `passage_id`, `doc_id`, `source_id`, `line_no`, `raw_token`, `unit_hint`, `context`, `verification` |
| `docs/*.md` | Tài liệu đọc trực tiếp gồm YAML frontmatter + toàn bộ `passages` ghép theo `doc_id` | — |

### B. Bảng định giá Booster Box riêng
- **`gundam/gundam_sets` (10 sets):** `code`, `set_name`, `release_date_en`, `msrp_usd`, `ath_usd`, `atl_usd`, `fmv_sold_usd`, `jp_fmv_usd`, `set_value_usd`, `top1_chase_usd`, `avg_lrpp_usd`, `ev_gross_base_usd`, `ev_gross_cons_usd`, `ev_net_15pct_usd`, `sealed_premium_pct`, `rerating_score`, `reprint_risk_100`, `total_score_100`, `tier`, `roi_vs_msrp_pct`, `drawdown_ath_pct`.
- **`riftbound/riftbound_sets` (7 sets):** `code`, `set_name`, `release_date_en`, `release_date_cn`, `msrp_usd`, `tcgplayer_box_usd`, `cardmarket_box_eur`, `ev_gross_usd`, `ev_net_usd`, `sealed_prem_gross_pct`, `sealed_prem_net_pct`, `ddp_us_vnd_m`, `vn_lgs_vnd_m`, `vn_lgs_spread`, `status_note`.
- **`riftbound/riftbound_alpha` (5 trục):** `signal_id`, `segment`, `alpha_signal`, `recommended_action`, `core_risk`.

### C. Bảng dùng chung (`shared/`)
- **`tcg_benchmarks` (21 case study):** `bench_id`, `tcg`, `set_name`, `wave_print`, `release_date`, `msrp_usd`, `atl_usd`, `price_dec2026_usd`, `roi_msrp_pct`, `cagr_msrp_pct`, `roi_atl_pct`, `liquidity`, `identifier`.
- **`gbbi_indices` (13 chỉ số):** `index_code`, `scope_weighting`, `base_100`, `level_dec2026`, `ath_level`, `drawdown_pct`, `status_note`.
- **`analysis_lenses` (14 góc nhìn):** `insight_id`, `lens`, `principle`, `source_docs`, `limitation`.
- **`data_quality` (13 cảnh báo):** `issue_id`, `doc_ids`, `issue`, `handling`.
- **`sources` (4 nguồn gốc):** `source_id`, `tcg`, `file_id`, `sha256`, `byte_count`, `line_count`, `archive_path`, `note`.
- **`source_lines` (1,073 dòng):** `source_id`, `line_no`, `text` (toàn bộ từng dòng văn bản gốc chuẩn 1NF).

---

### D. Bảng gộp từ Firebase 18/12/2026
| File / bảng | Số dòng | Ghi chú |
| :--- | :--- | :--- |
| `onepiece/onepiece_cards` | 34 | Danh mục thẻ, khóa `card_id` cho 3 bảng dưới |
| `onepiece/onepiece_snkrdunk_quotes` | 7 | Chỉ thẻ chưa có trong bảng manga/SP; cột `note` đánh dấu giá cần kiểm tra |
| `onepiece/onepiece_komptcg_sales` | 8 | Doanh số KomPTCG |
| `onepiece/onepiece_ebay_listings` | 35 | Tin eBay JP, ảnh ở `onepiece/images/ebay_jp/` |
| `onepiece/onepiece_fee_profiles` | 3 | Biểu phí chấm thẻ |
| `pokemon/pokemon_grading_pop` | 4 | Pop report M6a |
| `pokemon/pokemon_cn_sets` | 16 | Box Pokemon CN, kèm link nguồn |

---

## 2.5. Sơ đồ quan hệ SQL (ERD — 3NF)

```mermaid
erDiagram
    sources ||--o{ source_lines : "has lines"
    sources ||--o{ passages : "cites"
    sources ||--o{ key_facts : "cites"
    sources ||--o{ rankings : "cites"
    sources ||--o{ numeric_mentions : "cites"
    documents ||--o{ passages : "contains"
    documents ||--o{ key_facts : "contains"
    documents ||--o{ rankings : "contains"
    documents ||--o{ numeric_mentions : "contains"
    passages ||--o{ entity_mentions : "mentions"
    passages ||--o{ numeric_mentions : "contains"
```

Các **SQL Views** dựng sẵn trong `db/tcg_research.sqlite`: `v_document_overview`, `v_entity_frequency`, `v_numeric_summary`, `v_gundam_valuation`, `v_riftbound_valuation`.

---

## 3. Cách sử dụng & cập nhật dữ liệu

1. **Mở xem trực tiếp:** Mở file `index.html` bằng trình duyệt bất kỳ (hoạt động hoàn toàn offline).
2. **Đọc tài liệu:** Mở các file `.md` trong `gundam/docs/`, `naruto/docs/`, `riftbound/docs/`.
3. **Phân tích bảng tính:** Mở các file `.csv` bằng Excel hoặc Google Sheets.
4. **Cập nhật dữ liệu:** Khi bạn sửa bất kỳ file `.json` nào trong `gundam/`, `naruto/`, `riftbound/`, hoặc `shared/`, hãy chạy lệnh sau để kiểm tra khóa ngoại và tự động cập nhật lại toàn bộ `.csv`, `.md` và `assets/db.js`:

```bash
python3 scripts/sync_data.py
```

Nếu muốn trích xuất lại từ đầu từ bản gốc `_raw/`:

```bash
python3 scripts/sync_data.py --from-raw
```
