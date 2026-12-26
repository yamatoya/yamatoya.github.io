# 財務省 令和8年度税制改正の解説：暗号資産関連

出典：[租税特別措置法等（所得税関係）の改正](https://www.mof.go.jp/tax_policy/tax_reform/outline/fy2026/explanation/PDF/p0210-0436.pdf)。取得日：2026-12-26。取得日は施行日ではありません。

文書ID：`mof_fy2026_crypto`。参考資料として文書一覧・全文検索・共有ページ・公開APIに収録します。法令本文や事業者資料としては扱いません。

| 節 | 冊子ページ | PDFページ |
| --- | --- | --- |
| 申告分離課税・年間取引報告書 | 329–335 | 120–126 |
| 譲渡損失の繰越控除 | 335–337 | 126–128 |
| 上場証券投資信託等の償還金等（暗号資産ETF関連） | 343–344 | 134–135 |
| 先物取引の課税・損失繰越・支払調書 | 349–352 | 140–143 |
| 特定の基準所得金額の課税特例 | 422–425 | 213–216 |

各節の従前の制度・定義・注記・適用関係を含めて抽出し、境界ページの他節は除外しています。目次と冒頭の概要は本文と重なるため除外しています。元PDF全227ページを検索し、上記以外の暗号資産への言及がないことを確認しました。

原本は `p0210-0436.pdf`、ページごとの抽出記録とSHA-256は `extraction.json`、アプリ向け文書は `documents.json`。本文はページ単位の20項目で、各項目から該当PDFページに移動できます。PDF由来の改行は通常本文では連結し、年間取引報告書の表は改行を保持します。抽出できなかった参照番号は「参照番号は原本参照」と表示します。表の列対応は原本で確認してください。

適用時期は資料内の条件を保持しています。分離課税・損失繰越等は金商法等改正法の施行年の翌年から、現物の年間取引報告は翌々年からなど、制度によって異なります。この取込みでは特定の開始年を推定していません。

再生成（Python環境に `pypdf[crypto]` と、共有表紙用の `Pillow` が必要）：

```sh
python scripts/import-mof.py
node scripts/integrate-mof.mjs
SHARE_PYTHON=python node scripts/build-share-pages.mjs
node scripts/build-research.mjs
node scripts/build-api.mjs
node scripts/verify-mof.mjs
node scripts/verify-share.mjs
node scripts/verify-api.mjs
```
