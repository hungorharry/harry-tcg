const DB = window.DB || {};

const TABS = [
  { id: "passages", label: "Toàn văn & Đoạn" },
  { id: "key_facts", label: "Số liệu chọn lọc" },
  { id: "riftbound_sets", label: "Riftbound Sets & EV" },
  { id: "onepiece_slabs", label: "One Piece Slabs & SNKRDUNK" },
  { id: "onepiece_manga", label: `Manga Art PSA 9 (${(DB.onepiece_manga_prices || []).length})` },
  { id: "onepiece_sp_floral", label: `SP Nền Nhật & Mandala (${(DB.onepiece_sp_floral_prices || []).length})` },
  { id: "gbbi", label: "Chỉ số GBBI" },
  { id: "benchmarks", label: "21 Case Study TCG" },
  { id: "documents", label: `Mục lục (${(DB.documents || []).length})` },
  { id: "rankings", label: "Xếp hạng & Chiến lược" },
  { id: "lenses", label: "Góc nhìn & Chất lượng" },
  { id: "sql_entities", label: "Thực thể & Nguồn (SQL)" },
];

let activeTab = "passages";

function norm(s) {
  return (s || "").toString().replace(/đ/g, "d").replace(/Đ/g, "D")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

// Tạo chỉ mục tìm kiếm không dấu trên RAM (tránh lưu trùng lặp trong JSON)
const passageSearchIndex = new Map(
  (DB.passages || []).map(p => [
    p.passage_id,
    norm(`${p.text || ""} ${p.title || ""} ${p.topics || ""} ${p.entities || ""}`),
  ])
);

function esc(s) {
  return (s ?? "").toString()
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function renderStats() {
  const s = [
    ["Tài liệu/Mục", DB.documents.length],
    ["Đoạn văn", DB.passages.length],
    ["Số liệu chọn lọc", DB.key_facts.length],
    ["Riftbound Sets", DB.riftbound_sets.length],
    ["Manga Art PSA 9", (DB.onepiece_manga_prices || []).length],
    ["SP Hoa Hoa Raw", (DB.onepiece_sp_floral_prices || []).length],
    ["Chỉ số GBBI", DB.gbbi_indices.length],
    ["TCG Benchmarks", DB.tcg_benchmarks.length],
  ];
  document.getElementById("stats").innerHTML = s
    .map(([k, v]) => `<div class="stat">${k}: <b>${v}</b></div>`)
    .join("");
}

function renderTabs() {
  document.getElementById("tabs").innerHTML = TABS.map(t =>
    `<button class="tab ${t.id === activeTab ? "active" : ""}" onclick="setTab('${t.id}')">${t.label}</button>`
  ).join("");
}

function setTab(id) {
  activeTab = id;
  renderTabs();
  render();
}

function fmtPct(v) {
  if (v === null || v === undefined) return "—";
  const cls = v >= 0 ? "pos" : "neg";
  return `<span class="${cls}">${v >= 0 ? "+" : ""}${v}%</span>`;
}

function fmtUsd(v) {
  if (v === null || v === undefined) return "—";
  return "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function render() {
  const q = norm(document.getElementById("q").value.trim());
  const tcg = document.getElementById("tcgFilter").value;
  const el = document.getElementById("content");

  if (activeTab === "passages") {
    const rows = DB.passages.filter(p => {
      if (tcg !== "ALL" && p.tcg !== tcg) return false;
      if (!q) return true;
      return (passageSearchIndex.get(p.passage_id) || "").includes(q);
    });
    const shown = rows.slice(0, 80);
    el.innerHTML = `<div class="count-note">Hiển thị ${shown.length} / ${rows.length} đoạn khớp điều kiện.</div>` +
      shown.map(p => `
        <div class="card">
          <div class="meta">
            <span class="badge ${p.tcg}">${p.tcg}</span>
            <span class="badge">${p.doc_id} · ${p.passage_id}</span>
            <span>Dòng ${p.line_start}–${p.line_end} (${p.source_id})</span>
            <span>· ${esc(p.title)}</span>
          </div>
          <div class="pre">${esc(p.text)}</div>
        </div>
      `).join("");
  }
  else if (activeTab === "key_facts") {
    const rows = DB.key_facts.filter(k => {
      if (k.doc_id.startsWith("G")) return false;
      const kTcg = k.doc_id.startsWith("N") ? "Naruto" : (k.doc_id.startsWith("O") ? "One Piece" : "Riftbound");
      if (tcg !== "ALL" && kTcg !== tcg) return false;
      if (!q) return true;
      return norm(JSON.stringify(k)).includes(q);
    });
    el.innerHTML = `<div class="count-note">Tìm thấy ${rows.length} số liệu chọn lọc.</div>
      <div class="table-wrap"><table><thead><tr>
        <th>ID</th><th>Doc</th><th>Đối tượng</th><th>Chỉ số</th><th>Giá trị</th><th>Loại</th><th>Bằng chứng &amp; Ghi chú</th>
      </tr></thead><tbody>` +
      rows.map(k => `<tr>
        <td>${k.fact_id}</td><td>${k.doc_id}</td><td><b>${esc(k.subject)}</b></td>
        <td>${esc(k.metric)}</td><td><b>${esc(k.value_text)}</b></td><td>${esc(k.claim_type)}</td>
        <td><small>${esc(k.evidence)}<br><i>${esc(k.note)}</i></small></td>
      </tr>`).join("") + `</tbody></table></div>`;
  }
  else if (activeTab === "riftbound_sets") {
    const rows = DB.riftbound_sets.filter(r => !q || norm(JSON.stringify(r)).includes(q));
    const alphas = DB.riftbound_alpha.filter(a => !q || norm(JSON.stringify(a)).includes(q));
    el.innerHTML = `<div class="table-wrap"><table><thead><tr>
      <th>Mã</th><th>Tên Set</th><th>EN Release</th><th>CN Release</th><th>TCGplayer</th><th>Cardmarket</th><th>Gross EV</th><th>Net EV</th><th>Sealed Prem (G/N)</th><th>DDP Mỹ</th><th>LGS VN</th><th>Độ lệch VN</th><th>Trạng thái</th>
    </tr></thead><tbody>` +
      rows.map(r => `<tr>
        <td><b>${r.code}</b></td><td>${esc(r.set_name)}</td><td>${r.release_date_en || "—"}</td><td>${r.release_date_cn || "—"}</td>
        <td><b>${fmtUsd(r.tcgplayer_box_usd)}</b></td><td>${r.cardmarket_box_eur ? "€"+r.cardmarket_box_eur : "—"}</td>
        <td>${fmtUsd(r.ev_gross_usd)}</td><td>${fmtUsd(r.ev_net_usd)}</td>
        <td>${fmtPct(r.sealed_prem_gross_pct)} / ${fmtPct(r.sealed_prem_net_pct)}</td>
        <td>${r.ddp_us_vnd_m ? r.ddp_us_vnd_m+"M" : "—"}</td><td>${esc(r.vn_lgs_vnd_m || "—")}</td><td>${esc(r.vn_lgs_spread || "—")}</td>
        <td><small>${esc(r.status_note)}</small></td>
      </tr>`).join("") + `</tbody></table></div>` +
      `<h3 style="margin-top:20px">Định vị Alpha 6 Trục (Tháng 12/2026)</h3>` +
      alphas.map(a => `<div class="card"><b>${esc(a.segment)}</b><div style="margin-top:4px">${esc(a.alpha_signal)}</div><div style="color:var(--good);margin-top:4px;font-size:13px"><b>Hành động:</b> ${esc(a.recommended_action)}</div><div style="color:var(--muted);margin-top:4px;font-size:12px"><b>Rủi ro:</b> ${esc(a.core_risk)}</div></div>`).join("");
  }
  else if (activeTab === "onepiece_slabs") {
    const slabs = (DB.onepiece_arbitrage_slabs || []).filter(s => !q || norm(JSON.stringify(s)).includes(q));
    const snkr = (DB.onepiece_snkrdunk_collection || []).filter(x => !q || norm(JSON.stringify(x)).includes(q));
    el.innerHTML = `<h3>One Piece Arbitrage Slabs (${slabs.length})</h3>
      <div class="table-wrap"><table><thead><tr>
        <th>Nhóm</th><th>Mã</th><th>Tên thẻ</th><th>Ngôn ngữ</th><th>Gem Rate</th><th>Giá Raw</th><th>Giá Slab Mục tiêu</th><th>Benchmark EN/BL</th><th>Ghi chú</th>
      </tr></thead><tbody>` +
      slabs.map(s => `<tr>
        <td><small>${esc(s.group_name)}</small></td><td><b>${esc(s.card_code)}</b></td>
        <td>${esc(s.card_name)}</td><td>${esc(s.language)}</td>
        <td>${s.gem_rate_pct !== null && s.gem_rate_pct !== undefined ? s.gem_rate_pct + "%" : "—"}</td>
        <td>${esc(s.raw_price_usd || "—")}</td><td><b>${esc(s.target_slab_price_usd || "—")}</b></td>
        <td>${esc(s.en_or_bl_benchmark_usd || "—")}</td><td><small>${esc(s.multiplier_note || "")}</small></td>
      </tr>`).join("") + `</tbody></table></div>
      <h3 style="margin-top:20px">SNKRDUNK Long-Term Collection (${snkr.length})</h3>
      <div class="table-wrap"><table><thead><tr>
        <th>Tầng</th><th>Mã</th><th>Tên thẻ</th><th>Grade</th><th>Giá SNKRDUNK</th><th>Raw A</th><th>PSA 10</th><th>Luận điểm</th>
      </tr></thead><tbody>` +
      snkr.map(x => `<tr>
        <td><small>${esc(x.tier_name)}</small></td><td><b>${esc(x.card_code)}</b></td>
        <td>${esc(x.card_name)}</td><td>${esc(x.target_grade)}</td>
        <td><b>${fmtUsd(x.snkrdunk_price_usd)}</b></td><td>${fmtUsd(x.raw_a_usd)}</td>
        <td>${fmtUsd(x.psa10_usd)}</td><td><small>${esc(x.thesis)}</small></td>
      </tr>`).join("") + `</tbody></table></div>`;
  }
  else if (activeTab === "onepiece_manga") {
    const overrides = JSON.parse(localStorage.getItem("harry_manga_overrides") || "{}");
    const catMap = new Map((DB.onepiece_manga_catalog || []).map(c => [c.variant_id, c]));
    const tierFilter = window._mangaTier || "ALL";
    const sigFilter = window._mangaSig || "ALL";
    const viewMode = window._mangaView || "table";
    const ownedFilter = window._mangaOwned || "ALL";
    const rows = (DB.onepiece_manga_prices || []).map(p => {
      const ov = overrides[p.variant_id] || {};
      return {
        ...p,
        cat: catMap.get(p.variant_id) || {},
        effTier: ov.tier || p.tier,
        owned: !!ov.owned,
        customPrice: ov.customPrice ?? "",
        customNote: ov.customNote ?? "",
      };
    }).filter(x => {
      if (tierFilter !== "ALL" && x.effTier !== tierFilter) return false;
      if (ownedFilter === "OWNED" && !x.owned) return false;
      if (ownedFilter === "MISSING" && x.owned) return false;
      if (sigFilter === "BUY_NOW" && !(x.game_theory_signal || "").startsWith("MUA NGAY")) return false;
      if (sigFilter === "TRAP" && !(x.game_theory_signal || "").startsWith("BẪY")) return false;
      if (sigFilter === "TARGET" && !(x.game_theory_signal || "").startsWith("ĐẠT")) return false;
      return !q || norm(JSON.stringify(x)).includes(q);
    });
    const allWithOv = (DB.onepiece_manga_prices || []).map(p => ({ ...p, ov: overrides[p.variant_id] || {} }));
    const ownedCount = allWithOv.filter(x => x.ov.owned).length;
    const ownedVal = allWithOv.filter(x => x.ov.owned).reduce((s, x) => s + (Number(x.ov.customPrice) || x.est_psa9_usd || 0), 0);
    const buyNowCount = (DB.onepiece_manga_prices || []).filter(x => (x.game_theory_signal || "").startsWith("MUA NGAY")).length;
    el.innerHTML = `
      <div class="manga-toolbar">
        <div class="count-note" style="margin:0">
          Hiển thị <b>${rows.length}</b> / ${(DB.onepiece_manga_prices || []).length} ·
          Đã sở hữu: <b class="pos">${ownedCount}/53</b> (~<b>${fmtUsd(ownedVal)}</b>) ·
          <span class="pos"><b>${buyNowCount}</b> mã PSA 9 &le; Raw A</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn-view ${viewMode==="table"?"active":""}" onclick="window._mangaView='table';render()">Bảng phân tích</button>
          <button class="btn-view ${viewMode==="catalog"?"active":""}" onclick="window._mangaView='catalog';render()">Catalog Bộ sưu tập</button>
          <select onchange="window._mangaTier=this.value;render()">
            <option value="ALL" ${tierFilter==="ALL"?"selected":""}>Tất cả Tier (S/A/B/C/D)</option>
            <option value="S" ${tierFilter==="S"?"selected":""}>Tier S (Holy Grails)</option>
            <option value="A" ${tierFilter==="A"?"selected":""}>Tier A (Chủ lực)</option>
            <option value="B" ${tierFilter==="B"?"selected":""}>Tier B (Tầm trung)</option>
            <option value="C" ${tierFilter==="C"?"selected":""}>Tier C (Reprint PRB01)</option>
            <option value="D" ${tierFilter==="D"?"selected":""}>Tier D (Loại bỏ)</option>
          </select>
          <select onchange="window._mangaOwned=this.value;render()">
            <option value="ALL" ${ownedFilter==="ALL"?"selected":""}>Tất cả (Đã có &amp; Chưa có)</option>
            <option value="OWNED" ${ownedFilter==="OWNED"?"selected":""}>Đã sở hữu (${ownedCount})</option>
            <option value="MISSING" ${ownedFilter==="MISSING"?"selected":""}>Chưa có (${53-ownedCount})</option>
          </select>
          <select onchange="window._mangaSig=this.value;render()">
            <option value="ALL" ${sigFilter==="ALL"?"selected":""}>Tất cả tín hiệu</option>
            <option value="BUY_NOW" ${sigFilter==="BUY_NOW"?"selected":""}>MUA NGAY (PSA 9 &le; Raw A)</option>
            <option value="TARGET" ${sigFilter==="TARGET"?"selected":""}>ĐẠT NGƯỠNG (&le; 72% PSA 10)</option>
            <option value="TRAP" ${sigFilter==="TRAP"?"selected":""}>BẪY GIÁ NGƯỢC</option>
          </select>
          <button class="btn-export" onclick="exportMangaOverrides()">Xuất JSON cập nhật</button>
        </div>
      </div>` + (viewMode === "catalog" ? `
      <div class="catalog-grid">` + rows.map(x => {
        const cardImg = `onepiece/images/manga_art/${encodeURIComponent(x.variant_id)}.jpg`;
        const snkrImg = `onepiece/images/price_evidence/${encodeURIComponent(x.variant_id)}_snkr_jp.jpg`;
        const ebayImg = x.ebay_evidence_image_path ? `onepiece/images/price_evidence/${encodeURIComponent(x.variant_id)}_ebay.jpg` : "";
        const fmtJpy = v => v ? "¥" + Number(v).toLocaleString("en-US") : "—";
        return `<div class="catalog-card ${x.owned ? "is-owned" : ""}">
          <div class="catalog-head">
            <span class="badge tier-${x.effTier}">Tier ${x.effTier}</span>
            <b>#${x.rank_order} · ${esc(x.card_code)}</b>
            <label class="own-chk"><input type="checkbox" ${x.owned?"checked":""} onchange="saveMangaOverride('${esc(x.variant_id)}','owned',this.checked)"> Đã có</label>
          </div>
          <img src="${cardImg}" class="catalog-img" onclick="openImgModal('${cardImg}','${esc(x.card_code)} ${esc(x.character_name)}')">
          <div class="catalog-body">
            <div><b>${esc(x.character_name)}</b> ${x.cat.block_x_shield ? '<span class="badge">Block X</span>' : ''}</div>
            <small style="color:var(--muted)">${esc(x.set_name)}</small>
            <div class="catalog-prices">
              <div>SNKR PSA9: <b>${fmtJpy(x.snkr_psa9_jpy)}</b> (${fmtUsd(x.snkr_psa9_usd)})</div>
              <div>eBay JP/BIN: <b>${fmtUsd(x.ebay_jp_sold_median_usd ?? x.ebay_lowest_bin_usd)}</b></div>
              <div>Collectr JP: <b>${fmtUsd(x.collectr_jp_usd)}</b></div>
              <div>Offer mục tiêu: <b class="pos">${fmtUsd(x.target_offer_usd)}</b></div>
            </div>
            <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
              <button class="btn-mini" onclick="openImgModal('${snkrImg}','SNKRDUNK JP — ${esc(x.variant_id)}')">Ảnh SNKR</button>
              ${ebayImg ? `<button class="btn-mini" onclick="openImgModal('${ebayImg}','eBay — ${esc(x.variant_id)}')">Ảnh eBay</button>` : ""}
              ${x.snkrdunk_url ? `<a class="btn-mini" href="${esc(x.snkrdunk_url)}" target="_blank">SNKR</a>` : ""}
            </div>
          </div>
        </div>`;
      }).join("") + `</div>` : `
      <div class="table-wrap"><table><thead><tr>
        <th>#</th><th>Thẻ &amp; Xếp hạng</th><th>SNKRDUNK JP (¥ / $)</th><th>eBay PSA 9 (Seller uy tín)</th>
        <th>Collectr (JP / EN)</th><th>Game Theory (Max Bid / Offer)</th><th>Bằng chứng ảnh (Bấm phóng to)</th><th>Cập nhật Harry TCG</th>
      </tr></thead><tbody>` +
      rows.map(x => {
        const cardImg = `onepiece/images/manga_art/${encodeURIComponent(x.variant_id)}.jpg`;
        const snkrImg = `onepiece/images/price_evidence/${encodeURIComponent(x.variant_id)}_snkr_jp.jpg`;
        const ebayImg = x.ebay_evidence_image_path ? `onepiece/images/price_evidence/${encodeURIComponent(x.variant_id)}_ebay.jpg` : "";
        const fmtJpy = v => v ? "¥" + Number(v).toLocaleString("en-US") : "—";
        const sigCls = (x.game_theory_signal || "").startsWith("MUA NGAY") ? "pos" : ((x.game_theory_signal || "").startsWith("BẪY") ? "neg" : "");
        return `<tr>
          <td>${x.rank_order}<br><label style="font-size:11px;cursor:pointer"><input type="checkbox" ${x.owned?"checked":""} onchange="saveMangaOverride('${esc(x.variant_id)}','owned',this.checked)"> Có</label></td>
          <td>
            <div style="display:flex;gap:8px;align-items:center">
              <img src="${cardImg}" class="thumb-card" onclick="openImgModal('${cardImg}','${esc(x.card_code)} ${esc(x.character_name)}')" alt="${esc(x.variant_id)}">
              <div>
                <b>${esc(x.card_code)}</b> ${x.cat.block_x_shield ? '<span class="badge">Block X</span>' : ''}<br>
                <span>${esc(x.character_name)}</span><br>
                <small style="color:var(--muted)">${esc(x.set_name)}</small><br>
                <select class="tier-select tier-${x.effTier}" onchange="saveMangaOverride('${esc(x.variant_id)}','tier',this.value)">
                  ${["S","A","B","C","D"].map(t => `<option value="${t}" ${x.effTier===t?"selected":""}>Tier ${t}</option>`).join("")}
                </select>
              </div>
            </div>
          </td>
          <td>
            <div>PSA 9: <b>${fmtJpy(x.snkr_psa9_jpy)}</b> <small>(${fmtUsd(x.snkr_psa9_usd)})</small></div>
            <div>Raw A: ${fmtJpy(x.snkr_raw_a_jpy)} <small>(${fmtUsd(x.snkr_raw_a_usd)})</small></div>
            <div>PSA 10: ${fmtJpy(x.snkr_psa10_jpy)} <small>(${fmtUsd(x.snkr_psa10_usd)})</small></div>
            ${x.snkrdunk_url ? `<a href="${esc(x.snkrdunk_url)}" target="_blank">Link SNKR</a>` : ""}
          </td>
          <td>
            <div>JP Sold: <b>${fmtUsd(x.ebay_jp_sold_median_usd)}</b></div>
            <div>Unspec/EN: ${fmtUsd(x.ebay_unspec_sold_median_usd ?? x.ebay_en_sold_median_usd)}</div>
            <div>Min BIN: <b>${fmtUsd(x.ebay_lowest_bin_usd)}</b></div>
            <small style="color:var(--muted)">${esc(x.ebay_top_seller || "—")}</small><br>
            ${x.ebay_search_url ? `<a href="${esc(x.ebay_search_url)}" target="_blank">Link eBay</a>` : ""}
          </td>
          <td>
            <div>JP: <b>${fmtUsd(x.collectr_jp_usd)}</b></div>
            <div>EN: ${fmtUsd(x.collectr_en_usd)}</div>
          </td>
          <td>
            <div>Max Bid: <b>${fmtUsd(x.max_bid_psa9_usd)}</b></div>
            <div>Offer: <b>${fmtUsd(x.target_offer_usd)}</b></div>
            <div class="${sigCls}"><small><b>${esc(x.game_theory_signal)}</b></small></div>
          </td>
          <td>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <img src="${snkrImg}" class="thumb-ev" title="SNKRDUNK JP" onclick="openImgModal('${snkrImg}','SNKRDUNK JP — ${esc(x.variant_id)}')">
              ${ebayImg ? `<img src="${ebayImg}" class="thumb-ev" title="eBay Sold/BIN" onclick="openImgModal('${ebayImg}','eBay — ${esc(x.variant_id)}')">` : '<small style="color:var(--muted)">No eBay shot</small>'}
            </div>
          </td>
          <td>
            <input type="text" class="mini-input" placeholder="Giá mới ($)" value="${esc(x.customPrice)}" onchange="saveMangaOverride('${esc(x.variant_id)}','customPrice',this.value)">
            <input type="text" class="mini-input" placeholder="Ghi chú..." value="${esc(x.customNote)}" onchange="saveMangaOverride('${esc(x.variant_id)}','customNote',this.value)" style="margin-top:4px">
          </td>
        </tr>`;
      }).join("") + `</tbody></table></div>`);
  }
  else if (activeTab === "onepiece_sp_floral") {
    const overrides = JSON.parse(localStorage.getItem("harry_sp_floral_overrides") || "{}");
    const setFilter = window._spSet || "ALL";
    const styleFilter = window._spStyle || "ALL";
    const sigFilter = window._spSig || "ALL";
    const viewMode = window._spView || "table";
    const ownedFilter = window._spOwned || "ALL";
    const wagaraIds = new Set(["OP06-093_p5", "OP10-065_p1", "OP12-030_p2", "EB01-003_p5", "OP07-046_p2", "OP14-112_p3"]);
    const mandalaIds = new Set(["OP12-014_p2", "ST26-005_p1", "OP13-031_p1", "OP13-042_p2", "EB02-052_p2", "P-105_sp"]);
    const getStyleTag = p => {
      if (wagaraIds.has(p.variant_id)) return "WAGARA";
      if (mandalaIds.has(p.variant_id)) return "MANDALA";
      return "OTHER";
    };
    const styleLabel = s => s === "WAGARA" ? "Wa-gara (OP-14)" : s === "MANDALA" ? "Mandala (OP-15)" : "Set khác";
    const allRows = (DB.onepiece_sp_floral_prices || []).map(p => {
      const ov = overrides[p.variant_id] || {};
      const styleTag = getStyleTag(p);
      return { ...p, styleTag, styleName: styleLabel(styleTag), owned: !!ov.owned, customPrice: ov.customPrice ?? "", customNote: ov.customNote ?? "" };
    });
    const rows = allRows.filter(x => {
      if (setFilter !== "ALL" && x.sp_set_id !== setFilter) return false;
      if (styleFilter === "WAGARA" && x.styleTag !== "WAGARA") return false;
      if (styleFilter === "UKIYO" && x.styleTag !== "UKIYO") return false;
      if (styleFilter === "WAGARA_MANDALA" && x.styleTag !== "WAGARA" && x.styleTag !== "MANDALA") return false;
      if (styleFilter === "MANDALA" && x.styleTag !== "MANDALA") return false;
      if (styleFilter === "OTHER" && x.styleTag !== "OTHER") return false;
      if (ownedFilter === "OWNED" && !x.owned) return false;
      if (ownedFilter === "MISSING" && x.owned) return false;
      if (sigFilter === "DROP" && !(x.jp_trend || "").startsWith("GIẢM")) return false;
      if (sigFilter === "HOT" && !(x.jp_trend || "").startsWith("TĂNG")) return false;
      if (sigFilter === "BUY" && !(x.action_signal || "").startsWith("MUA NGAY")) return false;
      if (sigFilter === "OFFER" && !(x.action_signal || "").startsWith("TRẢ GIÁ")) return false;
      if (sigFilter === "OOS" && !(x.action_signal || "").startsWith("HẾT") && !(x.action_signal || "").startsWith("BẪY")) return false;
      return !q || norm(JSON.stringify(x)).includes(q);
    });
    const ownedCount = allRows.filter(x => x.owned).length;
    const ownedVal = allRows.filter(x => x.owned).reduce((s, x) => s + (Number(x.customPrice) || x.jp_raw_a_usd || x.target_offer_usd || 0), 0);
    const totalJpUsd = allRows.reduce((s, x) => s + (x.jp_raw_a_usd || 0), 0);
    const totalOfferUsd = allRows.reduce((s, x) => s + (x.target_offer_usd || 0), 0);
    const fmtJpy = v => (v !== null && v !== undefined && v !== "") ? `¥${Number(v).toLocaleString("en-US")}` : "—";
    const fmtVndM = v => (v !== null && v !== undefined && v !== "") ? `${(Number(v) / 1e6).toFixed(2)}tr` : "—";
    el.innerHTML = `
      <div class="manga-toolbar">
        <div class="count-note" style="margin:0">
          Hiển thị <b>${rows.length}</b> / ${allRows.length} ·
          Đã có: <b class="pos">${ownedCount}/${allRows.length}</b> (~<b>${fmtUsd(ownedVal)}</b>) ·
          Tổng JP Raw A đang list: <b>${fmtUsd(totalJpUsd)}</b> ·
          Tổng Target Offer (39 lá): <b class="pos">${fmtUsd(totalOfferUsd)}</b>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="btn-view ${viewMode==="table"?"active":""}" onclick="window._spView='table';render()">Bảng phân tích</button>
          <button class="btn-view ${viewMode==="catalog"?"active":""}" onclick="window._spView='catalog';render()">Catalog Bộ sưu tập</button>
          <select onchange="window._spStyle=this.value;render()">
            <option value="ALL" ${styleFilter==="ALL"?"selected":""}>Tất cả 43 lá bạn chốt</option>
            <option value="WAGARA" ${styleFilter==="WAGARA"?"selected":""}>Wa-gara Kimono (6 lá: OP-14)</option>
            <option value="MANDALA" ${styleFilter==="MANDALA"?"selected":""}>Mandala Kính màu (6 lá: OP-15)</option>
            <option value="WAGARA_MANDALA" ${styleFilter==="WAGARA_MANDALA"?"selected":""}>Wa-gara + Mandala (12 lá)</option>
            <option value="OTHER" ${styleFilter==="OTHER"?"selected":""}>OP-05, OP-08, OP-09, OP-11, OP-18, Buggy (31 lá)</option>
          </select>
          <select onchange="window._spSet=this.value;render()">
            <option value="ALL" ${setFilter==="ALL"?"selected":""}>Tất cả 7 Set (43 lá)</option>
            <option value="OP-05" ${setFilter==="OP-05"?"selected":""}>OP-05 (6 lá)</option>
            <option value="OP-08" ${setFilter==="OP-08"?"selected":""}>OP-08 (6 lá)</option>
            <option value="OP-09" ${setFilter==="OP-09"?"selected":""}>OP-09 (5 lá)</option>
            <option value="OP-11" ${setFilter==="OP-11"?"selected":""}>OP-11 (6 lá)</option>
            <option value="OP-14" ${setFilter==="OP-14"?"selected":""}>OP-14 (6 lá mới)</option>
            <option value="OP14-EB04" ${setFilter==="OP14-EB04"?"selected":""}>OP14-EB04 (7 lá)</option>
            <option value="OP-15" ${setFilter==="OP-15"?"selected":""}>OP-15 (P-105 Sabo)</option>
            <option value="OP15-EB04" ${setFilter==="OP15-EB04"?"selected":""}>OP15-EB04 (5 lá)</option>
            <option value="OP-18" ${setFilter==="OP-18"?"selected":""}>OP-18 (6 lá)</option>
          </select>
          <select onchange="window._spSig=this.value;render()">
            <option value="ALL" ${sigFilter==="ALL"?"selected":""}>Tất cả Xu hướng / Tín hiệu</option>
            <option value="DROP" ${sigFilter==="DROP"?"selected":""}>Đang GIẢM (Ask &lt; Khớp)</option>
            <option value="HOT" ${sigFilter==="HOT"?"selected":""}>Đang TĂNG NÓNG (Hét giá)</option>
            <option value="BUY" ${sigFilter==="BUY"?"selected":""}>MUA NGAY</option>
            <option value="OFFER" ${sigFilter==="OFFER"?"selected":""}>TRẢ GIÁ (Offer)</option>
            <option value="OOS" ${sigFilter==="OOS"?"selected":""}>Hết Raw A / Bẫy giá</option>
          </select>
          <select onchange="window._spOwned=this.value;render()">
            <option value="ALL" ${ownedFilter==="ALL"?"selected":""}>Tất cả sở hữu</option>
            <option value="OWNED" ${ownedFilter==="OWNED"?"selected":""}>Đã có (${ownedCount})</option>
            <option value="MISSING" ${ownedFilter==="MISSING"?"selected":""}>Còn thiếu (${allRows.length - ownedCount})</option>
          </select>
          <button class="btn-view" onclick="exportSpFloralJson()">Xuất JSON cập nhật</button>
        </div>
      </div>` +
      (viewMode === "catalog" ? `
      <div class="catalog-grid">` + rows.map(x => {
        const img = x.local_image_path;
        const snkrImg = x.evidence_snkr_path;
        const sigCls = (x.action_signal || "").startsWith("MUA NGAY") ? "pos" : (x.action_signal || "").startsWith("BẪY") ? "neg" : "";
        return `
        <div class="catalog-card ${x.owned ? "is-owned" : ""}">
          <div class="catalog-head">
            <span class="badge">${esc(x.sp_set_id)} · ${esc(x.styleName)}</span>
            <label class="own-chk">
              <input type="checkbox" ${x.owned?"checked":""} onchange="saveSpFloralOverride('${esc(x.variant_id)}','owned',this.checked)"> Đã có
            </label>
          </div>
          <img class="catalog-img" src="${img}" alt="${esc(x.card_name)}" onclick="openImgModal('${img}','${esc(x.card_code)} — ${esc(x.card_name)} (${esc(x.sp_set_id)})')">
          <div>
            <b>${esc(x.card_name)}</b> <small>(${esc(x.card_code)})</small><br>
            <small class="${sigCls}"><b>${esc(x.action_signal)}</b></small><br>
            <small>JP Raw A: <b>${fmtJpy(x.jp_raw_a_jpy)}</b> (${fmtUsd(x.jp_raw_a_usd)})</small><br>
            <small>EN Market: <b>${fmtUsd(x.en_market_usd)}</b> · Trend: <b>${esc(x.jp_trend)}</b></small><br>
            <small>Trả giá (Offer): <b class="pos">${fmtJpy(x.target_offer_jpy)}</b> (${fmtUsd(x.target_offer_usd)} / ${fmtVndM(x.target_offer_vnd)})</small>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${snkrImg ? `<button class="btn-view" style="padding:3px 7px;font-size:11px" onclick="openImgModal('${snkrImg}','SNKRDUNK JP — ${esc(x.variant_id)}')">Bằng chứng SNKR</button>` : ""}
            ${x.snkrdunk_url ? `<a href="${esc(x.snkrdunk_url)}" target="_blank" style="font-size:11px;padding:3px 6px">Link SNKR</a>` : ""}
          </div>
        </div>`;
      }).join("") + `</div>` : `
      <div class="table-wrap"><table><thead><tr>
        <th>#</th><th>Có</th><th>Thẻ &amp; Set</th><th>JP Raw A (SNKR)</th><th>Giao dịch đã hoàn thành (JP)</th><th>EN Market &amp; Chênh lệch</th><th>Xu hướng &amp; Giá Trả Giá</th><th>Bằng chứng SNKR</th><th>Ghi chú</th>
      </tr></thead><tbody>` + rows.map((x, idx) => {
        const img = x.local_image_path;
        const snkrImg = x.evidence_snkr_path;
        const sigCls = (x.action_signal || "").startsWith("MUA NGAY") ? "pos" : (x.action_signal || "").startsWith("BẪY") ? "neg" : "";
        const trCls = (x.jp_trend || "").startsWith("GIẢM") ? "pos" : (x.jp_trend || "").startsWith("TĂNG") ? "neg" : "";
        return `
        <tr class="${x.owned?"row-owned":""}">
          <td>${idx + 1}</td>
          <td><input type="checkbox" ${x.owned?"checked":""} onchange="saveSpFloralOverride('${esc(x.variant_id)}','owned',this.checked)"></td>
          <td>
            <div style="display:flex;gap:8px;align-items:center">
              <img src="${img}" style="width:42px;height:59px;object-fit:cover;border-radius:4px;cursor:pointer" onclick="openImgModal('${img}','${esc(x.card_code)} — ${esc(x.card_name)}')">
              <div>
                <b>${esc(x.card_code)}</b> · <span class="badge">${esc(x.sp_set_id)}</span><br>
                <b>${esc(x.card_name)}</b><br>
                <small style="color:var(--muted)">${esc(x.sp_set_name)}</small>
              </div>
            </div>
          </td>
          <td>
            <div>Raw A: <b>${fmtJpy(x.jp_raw_a_jpy)}</b> <small>(${fmtUsd(x.jp_raw_a_usd)})</small></div>
            <div>PSA 10: ${fmtJpy(x.jp_psa10_jpy)} <small>(${fmtUsd(x.jp_psa10_usd)})</small></div>
            ${x.snkrdunk_url ? `<a href="${esc(x.snkrdunk_url)}" target="_blank">Link SNKR</a>` : ""}
          </td>
          <td>
            <div>Khớp A: <b>${fmtJpy(x.jp_last_sold_a_jpy)}</b> <small>(${esc(x.jp_last_sold_a_date || "—")})</small></div>
            <div>Gần nhất (${esc(x.jp_last_sold_cond || "—")}): <b>${fmtJpy(x.jp_last_sold_jpy)}</b> <small>(${esc(x.jp_last_sold_date || "—")})</small></div>
          </td>
          <td>
            <div>EN Raw: <b>${fmtUsd(x.en_market_usd)}</b></div>
            <div>JP rẻ hơn EN: <b class="pos">${x.jp_vs_en_discount_pct !== null ? x.jp_vs_en_discount_pct + "%" : "—"}</b></div>
          </td>
          <td>
            <div class="${trCls}"><b>${esc(x.jp_trend)}</b></div>
            <div>Offer: <b class="pos">${fmtJpy(x.target_offer_jpy)}</b> <small>(${fmtUsd(x.target_offer_usd)} / ${fmtVndM(x.target_offer_vnd)})</small></div>
            <div>Max Bid: <b>${fmtJpy(x.max_bid_raw_jpy)}</b> <small>(${fmtUsd(x.max_bid_raw_usd)})</small></div>
            <div class="${sigCls}"><small><b>${esc(x.action_signal)}</b></small></div>
          </td>
          <td>
            ${snkrImg ? `<img src="${snkrImg}" class="thumb-ev" title="SNKRDUNK JP" onclick="openImgModal('${snkrImg}','SNKRDUNK JP — ${esc(x.variant_id)}')">` : "—"}
          </td>
          <td>
            <input type="text" class="mini-input" placeholder="Giá mua ($)" value="${esc(x.customPrice)}" onchange="saveSpFloralOverride('${esc(x.variant_id)}','customPrice',this.value)">
            <input type="text" class="mini-input" placeholder="Ghi chú..." value="${esc(x.customNote)}" onchange="saveSpFloralOverride('${esc(x.variant_id)}','customNote',this.value)" style="margin-top:4px">
          </td>
        </tr>`;
      }).join("") + `</tbody></table></div>`);
  }
  else if (activeTab === "gbbi") {
    const rows = DB.gbbi_indices.filter(x => !q || norm(JSON.stringify(x)).includes(q));
    el.innerHTML = `<div class="table-wrap"><table><thead><tr>
      <th>Chỉ số</th><th>Phạm vi &amp; Trọng số</th><th>Cơ sở 100</th><th>Mức 12/2026</th><th>ATH</th><th>Drawdown</th><th>Ghi chú</th>
    </tr></thead><tbody>` +
      rows.map(x => `<tr>
        <td><b>${esc(x.index_code)}</b></td><td>${esc(x.scope_weighting)}</td><td>${esc(x.base_100)}</td>
        <td><b>${x.level_dec2026}</b></td><td>${x.ath_level ?? "—"}</td><td>${fmtPct(x.drawdown_pct)}</td>
        <td>${esc(x.status_note)}</td>
      </tr>`).join("") + `</tbody></table></div>`;
  }
  else if (activeTab === "benchmarks") {
    const rows = DB.tcg_benchmarks.filter(b => !q || norm(JSON.stringify(b)).includes(q));
    el.innerHTML = `<div class="table-wrap"><table><thead><tr>
      <th>TCG</th><th>Set</th><th>Wave/Print</th><th>Phát hành</th><th>MSRP</th><th>Giá 12/26</th><th>ROI MSRP</th><th>CAGR</th><th>Thanh khoản</th><th>Nhận diện</th>
    </tr></thead><tbody>` +
      rows.map(b => `<tr>
        <td><b>${esc(b.tcg)}</b></td><td>${esc(b.set_name)}</td><td>${esc(b.wave_print)}</td><td>${b.release_date}</td>
        <td>${fmtUsd(b.msrp_usd)}</td><td><b>${fmtUsd(b.price_dec2026_usd)}</b></td>
        <td>${fmtPct(b.roi_msrp_pct)}</td><td>${fmtPct(b.cagr_msrp_pct)}</td>
        <td>${esc(b.liquidity)}</td><td>${esc(b.identifier)}</td>
      </tr>`).join("") + `</tbody></table></div>`;
  }
  else if (activeTab === "documents") {
    const rows = DB.documents.filter(d => {
      if (tcg !== "ALL" && d.tcg !== tcg) return false;
      return !q || norm(JSON.stringify(d)).includes(q);
    });
    el.innerHTML = rows.map(d => `
      <div class="card">
        <div class="meta">
          <span class="badge ${d.tcg}">${d.tcg}</span>
          <span class="badge">${d.doc_id}</span>
          <span>${esc(d.category)}</span>
          <span>· Dòng ${d.line_start}–${d.line_end}</span>
        </div>
        <b>${esc(d.title)}</b>
        <div style="color:var(--muted);font-size:13px;margin-top:4px">${esc(d.summary)}</div>
      </div>
    `).join("");
  }
  else if (activeTab === "rankings") {
    const rows = DB.rankings.filter(r => {
      const rTcg = r.doc_id.startsWith("N") ? "Naruto" : (r.doc_id.startsWith("G") ? "Gundam" : (r.doc_id.startsWith("O") ? "One Piece" : "Riftbound"));
      if (tcg !== "ALL" && rTcg !== tcg) return false;
      return !q || norm(JSON.stringify(r)).includes(q);
    });
    el.innerHTML = `<div class="table-wrap"><table><thead><tr>
      <th>ID</th><th>Doc</th><th>Đối tượng</th><th>Xếp hạng</th><th>Cơ sở</th>
    </tr></thead><tbody>` +
      rows.map(r => `<tr>
        <td>${r.rank_id}</td><td>${r.doc_id}</td><td><b>${esc(r.subject)}</b></td>
        <td>${esc(r.rank_label)}</td><td>${esc(r.basis)}</td>
      </tr>`).join("") + `</tbody></table></div>`;
  }
  else if (activeTab === "lenses") {
    const lenses = DB.analysis_lenses.filter(l => !q || norm(JSON.stringify(l)).includes(q));
    const dq = DB.data_quality.filter(d => !q || norm(JSON.stringify(d)).includes(q));
    el.innerHTML = `<h3>Góc nhìn phân tích chiến lược (${lenses.length})</h3>` +
      lenses.map(l => `<div class="card"><div class="meta"><span class="badge">${l.insight_id}</span><b>${esc(l.lens)}</b><span>(${l.source_docs})</span></div><div>${esc(l.principle)}</div><div style="color:var(--muted);font-size:12px;margin-top:4px">Giới hạn: ${esc(l.limitation)}</div></div>`).join("") +
      `<h3>Kiểm toán chất lượng dữ liệu &amp; Khoảng trống (${dq.length})</h3>` +
      dq.map(d => `<div class="card"><div class="meta"><span class="badge">${d.issue_id}</span><span>Docs: ${d.doc_ids}</span></div><div><b>${esc(d.issue)}</b></div><div style="color:var(--muted);font-size:13px;margin-top:4px">Xử lý: ${esc(d.handling)}</div></div>`).join("");
  }
  else if (activeTab === "sql_entities") {
    const entities = (DB.entity_summary || []).filter(e => {
      if (tcg !== "ALL" && e.tcg !== tcg) return false;
      return !q || norm(JSON.stringify(e)).includes(q);
    });
    const sources = (DB.sources || []).filter(s => {
      if (tcg !== "ALL" && s.tcg !== tcg) return false;
      return !q || norm(JSON.stringify(s)).includes(q);
    });
    const c = DB.counts || {};
    el.innerHTML = `
      <div class="count-note">Tổng quan SQL 3NF: <b>${c.entity_mentions || 0}</b> entity_mentions · <b>${c.numeric_mentions || 0}</b> numeric_mentions · <b>${c.source_lines || 0}</b> source_lines · <b>${c.aliases || 0}</b> aliases.</div>
      <h3>Nguồn tài liệu gốc (sources: ${sources.length})</h3>
      <div class="table-wrap"><table><thead><tr>
        <th>Source ID</th><th>TCG</th><th>Loại</th><th>Số dòng</th><th>Dung lượng</th><th>SHA-256</th><th>Ghi chú</th>
      </tr></thead><tbody>` +
      sources.map(s => `<tr>
        <td><b>${esc(s.source_id)}</b></td><td><span class="badge ${s.tcg}">${esc(s.tcg)}</span></td>
        <td>${esc(s.source_type)}</td><td>${s.line_count}</td>
        <td>${(s.byte_count / 1024).toFixed(1)} KB</td>
        <td><code>${esc((s.sha256 || "").slice(0, 12))}…</code></td>
        <td><small>${esc(s.note || "—")}</small></td>
      </tr>`).join("") +
      `</tbody></table></div>
      <h3 style="margin-top:20px">Top Thực thể xuất hiện nhiều nhất (SQL View: v_entity_frequency)</h3>
      <div class="table-wrap"><table><thead><tr>
        <th>TCG</th><th>Loại thực thể</th><th>Thực thể</th><th>Số lần nhắc</th><th>Số đoạn</th><th>Số tài liệu</th>
      </tr></thead><tbody>` +
      entities.map(e => `<tr>
        <td><span class="badge ${e.tcg}">${esc(e.tcg)}</span></td>
        <td>${esc(e.entity_type)}</td><td><b>${esc(e.entity)}</b></td>
        <td>${e.mention_count}</td><td>${e.passage_count}</td><td>${e.doc_count}</td>
      </tr>`).join("") +
      `</tbody></table></div>`;
  }
}

document.getElementById("q").addEventListener("input", render);
document.getElementById("tcgFilter").addEventListener("change", render);

window.saveMangaOverride = function(vid, field, val) {
  const ov = JSON.parse(localStorage.getItem("harry_manga_overrides") || "{}");
  ov[vid] = ov[vid] || {};
  ov[vid][field] = val;
  localStorage.setItem("harry_manga_overrides", JSON.stringify(ov));
  if (field === "tier" || field === "owned") render();
};

window.exportMangaOverrides = function() {
  const ov = JSON.parse(localStorage.getItem("harry_manga_overrides") || "{}");
  const merged = (DB.onepiece_manga_prices || []).map(p => ({
    variant_id: p.variant_id,
    card_code: p.card_code,
    character_name: p.character_name,
    tier: (ov[p.variant_id] && ov[p.variant_id].tier) || p.tier,
    custom_price_usd: (ov[p.variant_id] && ov[p.variant_id].customPrice) || null,
    custom_note: (ov[p.variant_id] && ov[p.variant_id].customNote) || null,
    snkr_psa9_jpy: p.snkr_psa9_jpy,
    ebay_jp_sold_median_usd: p.ebay_jp_sold_median_usd,
    collectr_jp_usd: p.collectr_jp_usd,
  }));
  const blob = new Blob([JSON.stringify(merged, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "harry_tcg_manga_updated.json";
  a.click();
};

window.openImgModal = function(src, caption) {
  let modal = document.getElementById("imgModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "imgModal";
    modal.className = "img-modal";
    modal.innerHTML = `<div class="img-modal-box"><div class="img-modal-head"><span id="imgModalCap"></span><button onclick="document.getElementById('imgModal').style.display='none'">Đóng</button></div><img id="imgModalPic"></div>`;
    modal.onclick = e => { if (e.target === modal) modal.style.display = "none"; };
    document.body.appendChild(modal);
  }
  document.getElementById("imgModalCap").textContent = caption;
  document.getElementById("imgModalPic").src = src;
  modal.style.display = "flex";
};

window.saveSpFloralOverride = function(vid, field, val) {
  const ov = JSON.parse(localStorage.getItem("harry_sp_floral_overrides") || "{}");
  ov[vid] = ov[vid] || {};
  ov[vid][field] = val;
  localStorage.setItem("harry_sp_floral_overrides", JSON.stringify(ov));
  if (field === "owned") render();
};

window.exportSpFloralJson = function() {
  const ov = JSON.parse(localStorage.getItem("harry_sp_floral_overrides") || "{}");
  const merged = (DB.onepiece_sp_floral_prices || []).map(p => ({
    variant_id: p.variant_id,
    card_code: p.card_code,
    card_name: p.card_name,
    sp_set_id: p.sp_set_id,
    owned: !!(ov[p.variant_id] && ov[p.variant_id].owned),
    custom_price_usd: (ov[p.variant_id] && ov[p.variant_id].customPrice) || null,
    custom_note: (ov[p.variant_id] && ov[p.variant_id].customNote) || null,
    jp_raw_a_jpy: p.jp_raw_a_jpy,
    target_offer_jpy: p.target_offer_jpy,
  }));
  const blob = new Blob([JSON.stringify(merged, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "harry_tcg_sp_floral_updated.json";
  a.click();
};

renderStats();
renderTabs();
render();
