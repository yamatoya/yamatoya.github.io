#!/usr/bin/env python3
"""Extract complete crypto-related sections of the archived MOF FY2026 explanation.
Requires pypdf[crypto]. Printed pages start at 210; PDF pages start at 1.
"""
from pathlib import Path
import hashlib, html, json, re
from pypdf import PdfReader
ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / 'docs/mof/fy2026'
URL = 'https://www.mof.go.jp/tax_policy/tax_reform/outline/fy2026/explanation/PDF/p0210-0436.pdf'
LOCAL = '/docs/mof/fy2026/p0210-0436.pdf'
# Retain entire sections, including definitions, prior rules and applicability.
SECTIONS = [
 ('separate',329,335,'二　特定暗号資産の譲渡による所得に係る申告分離課税制度等の創設','三　特定暗号資産'),
 ('loss',335,337,'三　特定暗号資産に係る譲渡損失の繰越控除制度の創設',None),
 ('etf',343,344,'五　上場証券投資信託等の償還金等に係る課税の特例の改正','六　一般株式等'),
 ('derivatives',349,352,'九　先物取引に係る雑所得等の課税の特例等の改正','十　年齢23歳未満'),
 ('minimum',422,425,'一　特定の基準所得金額の課税の特例の改正','二　青色申告特別控除'),
]
def clean(text):
 text = text.replace('\b','').replace('\x1a','［参照番号は原本参照］')
 text = re.sub(r'─\s*\d+\s*─','',text)
 return text.replace('――租税特別措置法等（所得税関係）の改正――','').strip()
def compact(text): return re.sub(r'\s+','',text)
def boundary(text, heading):
 # Match heading despite PDF line wraps and spacing.
 match = re.search(r'\s*'.join(map(re.escape,compact(heading))),text)
 if not match: raise ValueError(heading)
 return match.start()
def main():
 reader = PdfReader(ARCHIVE / 'p0210-0436.pdf')
 pages = [clean(p.extract_text()) for p in reader.pages]
 tweets=[]; manifest=[]
 for key,start,end,title,stop in SECTIONS:
  retained=[]
  for printed in range(start,end+1):
   body=pages[printed-210]
   if printed==start: body=body[boundary(body,title):]
   if printed==end and stop: body=body[:boundary(body,stop)]
   body=body.strip()
   pdfpage=printed-209
   # Preserve table line boundaries; all other lines are joined for phrase search.
   content='<br>'.join(html.escape(line.strip()) for line in body.splitlines()) if printed==333 else html.escape(''.join(line.strip() for line in body.splitlines()))
   assert compact(html.unescape(content.replace('<br>',''))) == compact(body)
   tweets.append({'id':f'mof-fy2026-{key}-p{printed}','index':f'{title}（冊子{printed}頁）','content':content+f'<br><br><a href="{LOCAL}#page={pdfpage}" target="_blank" rel="noopener noreferrer">原本PDF（{pdfpage}ページ／冊子{printed}頁）</a>','sourcePages':[pdfpage,pdfpage],'printedPages':[printed,printed]})
   retained.append({'printedPage':printed,'pdfPage':pdfpage,'text':body})
  manifest.append({'id':key,'title':title,'printedPages':[start,end],'pages':retained})
 sha=hashlib.sha256((ARCHIVE/'p0210-0436.pdf').read_bytes()).hexdigest()
 doc={'displayName':'財務省 令和8年度税制改正の解説（暗号資産関連抜粋）','accountId':'mof_fy2026_crypto','description':'財務省「租税特別措置法等（所得税関係）の改正」から暗号資産関連の5節を原文抽出。定義・従前の制度・適用関係を含む節単位の抜粋です。税制改正の解説資料であり法令本文ではありません。2026-12-26取得。取得日は施行日を意味しません。本文に記載された適用開始条件を確認してください。表の配置・文字の対応は原本PDFを参照してください。','url':URL,'source':{'localUrl':LOCAL,'sha256':sha,'pages':len(pages),'fetchedAt':'2026-12-26','splitMode':'selected-section-pages'},'tweets':tweets}
 (ARCHIVE/'documents.json').write_text(json.dumps({'mof_fy2026_crypto':doc},ensure_ascii=False,indent=2)+'\n')
 (ARCHIVE/'extraction.json').write_text(json.dumps({'url':URL,'sha256':sha,'fetchedAt':'2026-12-26','sections':manifest},ensure_ascii=False,indent=2)+'\n')
 print(f'Extracted {len(manifest)} sections, {len(tweets)} items')
if __name__=='__main__': main()
