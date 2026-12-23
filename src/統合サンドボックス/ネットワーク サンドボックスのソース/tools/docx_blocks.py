# docx（Docs の書き出し）→ ブロックの文字列の一覧（段落・表のセル・図のキャプション）
import sys,json,docx
from docx.table import Table
from docx.text.paragraph import Paragraph
def blocks(path):
    d=docx.Document(path); out=[]
    def walk(parent_el):
        for el in parent_el.iterchildren():
            tag=el.tag.split('}')[1]
            if tag=='p':
                p=Paragraph(el,d); st=p.style.name if p.style is not None else ''
                img=bool(el.findall('.//{http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing}docPr'))
                out.append({'k':'img' if img else ('cap' if st=='Caption' else 'p'),'st':st,'t':p.text})
            elif tag=='tbl':
                tb=Table(el,d)
                for r in tb.rows:
                    for c in r.cells:
                        for p in c.paragraphs: out.append({'k':'cell','st':'','t':p.text})
                out.append({'k':'tblend','st':'','t':''})
    walk(d.element.body)
    return out
if __name__=='__main__':
    b=blocks(sys.argv[1]); json.dump(b,open(sys.argv[2],'w'),ensure_ascii=False)
    print(len(b), sum(1 for x in b if x['k']=='img'), sum(1 for x in b if x['k']=='cap'))
