---
doc_id: "G20"
tcg: "Gundam"
title: "Dashboard Phong cách Bloomberg Terminal × TradingView và Dữ liệu Gốc CSV"
category: "Kiểm toán & Kết luận"
source_status: "ĐẦY ĐỦ – Báo cáo nghiên cứu gốc (chốt 11/12/2026)"
publication_date: "2026-12-11"
verification: "Kiểm chứng độc lập từ nguồn công bố hãng, TCGplayer/eBay/PriceCharting, GSO đến 11/12/2026."
line_start: 367
line_end: 386
---

# G20: Dashboard Phong cách Bloomberg Terminal × TradingView và Dữ liệu Gốc CSV

> **Tóm tắt:** Bảng điều khiển tương tác dưới đây tích hợp toàn bộ 18 nhóm chỉ số cốt lõi của Gundam Booster Box Investment Index tại ngày 11/12/2026, cho phép bạn sắp xếp danh sách set theo Điểm tổng, Tỷ lệ EV/Box hoặc Rủi ro Reprint, xem chi tiết vùng m...

## S002_P099 (Dòng 367–367, S002)
**Chủ đề:** Tổng quan · **Thực thể:** RAD

## 20. Dashboard Phong cách Bloomberg Terminal × TradingView và Dữ liệu Gốc CSV

## S002_P100 (Dòng 369–369, S002)
**Chủ đề:** Giá / định giá; Cung / tái in; Rủi ro & Tâm lý; Chiến lược tích lũy

Bảng điều khiển tương tác dưới đây tích hợp toàn bộ 18 nhóm chỉ số cốt lõi của Gundam Booster Box Investment Index tại ngày 11/12/2026, cho phép bạn sắp xếp danh sách set theo Điểm tổng, Tỷ lệ EV/Box hoặc Rủi ro Reprint, xem chi tiết vùng mua/bán và chạy trực tiếp mô phỏng Net Worth DCA với giá trị thanh lý ròng.

## S002_P101 (Dòng 371–371, S002)
**Chủ đề:** Tổng quan

### Tệp Dữ liệu Gốc CSV và Công thức Excel (Chốt 11/12/2026)

## S002_P102 (Dòng 373–376, S002)
**Chủ đề:** Giá / định giá; Cung / tái in; Cầu / thanh khoản · **Thực thể:** eBay; ED-BETA; GD01

```csv
Code,Set_Name,Release_Date_EN,MSRP_USD,ATH_USD,ATL_USD,Dec2026_FMV_Sold_USD,JP_FMV_USD,Set_Value_USD,Top1_Chase_USD,Avg_LRpp_USD,EV_Gross_Base_USD,EV_Gross_Cons_USD,ReRating_Score,Reprint_Risk_100,Total_Score_100,Tier,ROI_vs_MSRP_Formula,Drawdown_ATH_Formula,EV_to_Box_Formula,Sealed_Premium_Formula,EV_Net_15pct_Formula,eBay_Net_Proceeds_Formula,Quick_Liq_70pct_Formula
ED-BETA,Edition Beta (Limited BOX Ver.B),2024-12-07,69.99,4800.00,69.99,2350.00,540.00,26248,6000.00,0.00,1988.00,1710.50,87,5,88.0,A Tier,"=(G2/D2)-1","=(G2/E2)-1","=L2/G2","=(G2/L2)-1","=L2*0.85","=G2-(G2*1.08*0.1325+0.4+15)","=G2*0.70"
GD01,Newtype Rising,2025-07-25,119.76,459.95,119.76,320.00,72.00,5148,2650.30,1906.00,216.58,190.11,90,42,86.0,A Tier,"=(G3/D3)-1","=(G3/E3)-1","=L3/G3","=(G3/L3)-1","=L3*0.85","=G3-(G3*1.08*0.1325+0.4+15)","=G3*0.70"

## S002_P103 (Dòng 377–380, S002)
**Chủ đề:** Tổng quan · **Thực thể:** EB01; GD02; GD03; GD04

GD02,Dual Impact,2025-10-24,119.76,164.99,82.34,142.00,62.00,2211,1117.49,790.00,104.33,93.36,63,52,66.0,C Tier,"=(G4/D4)-1","=(G4/E4)-1","=L4/G4","=(G4/L4)-1","=L4*0.85","=G4-(G4*1.08*0.1325+0.4+15)","=G4*0.70"
GD03,Steel Requiem,2026-01-30,119.76,148.00,91.96,116.00,65.00,1791,450.76,455.00,95.54,89.22,57,62,59.5,D Tier,"=(G5/D5)-1","=(G5/E5)-1","=L5/G5","=(G5/L5)-1","=L5*0.85","=G5-(G5*1.08*0.1325+0.4+15)","=G5*0.70"
GD04,Phantom Aria,2026-04-24,119.76,144.99,81.67,107.00,64.00,2579,1132.18,836.00,117.83,106.22,70,68,65.5,C Tier,"=(G6/D6)-1","=(G6/E6)-1","=L6/G6","=(G6/L6)-1","=L6*0.85","=G6-(G6*1.08*0.1325+0.4+15)","=G6*0.70"
EB01,Eternal Nexus,2026-06-26,119.76,130.00,82.99,89.98,48.00,1215,800.00,650.00,74.42,65.39,43,65,50.0,D Tier,"=(G7/D7)-1","=(G7/E7)-1","=L7/G7","=(G7/L7)-1","=L7*0.85","=G7-(G7*1.08*0.1325+0.4+15)","=G7*0.70"

## S002_P104 (Dòng 381–384, S002)
**Chủ đề:** Tổng quan · **Thực thể:** EB02; GD05; GD06; GD07

GD05,Freedom Ascension,2026-07-24,119.76,215.00,139.01,160.00,78.00,12526,3811.16,2153.00,211.71,181.81,93,58,85.0,A Tier,"=(G8/D8)-1","=(G8/E8)-1","=L8/G8","=(G8/L8)-1","=L8*0.85","=G8-(G8*1.08*0.1325+0.4+15)","=G8*0.70"
GD06,Stardust Trails,2026-10-30,119.76,143.76,100.00,108.00,58.00,2109,650.79,762.00,109.92,99.33,67,72,64.0,C Tier,"=(G9/D9)-1","=(G9/E9)-1","=L9/G9","=(G9/L9)-1","=L9*0.85","=G9-(G9*1.08*0.1325+0.4+15)","=G9*0.70"
GD07,Blazing Fist,2027-01-29,119.76,,,,,,,,,,,,,,,NR,,,,,,,
EB02,Cosmic Crisis,2027-02-26,119.76,,,,,,,,,,,,,,,NR,,,,,,,

## S002_P105 (Dòng 385–385, S002)
**Chủ đề:** Tổng quan

```
