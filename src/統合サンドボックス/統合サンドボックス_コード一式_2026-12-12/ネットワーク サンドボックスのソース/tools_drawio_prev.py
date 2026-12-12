import re, sys, html, xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright
def sty(s):
    d={}
    for kv in s.split(';'):
        if '=' in kv: k,v=kv.split('=',1); d[k]=v
    return d
def render(path, out):
    root=ET.parse(path).getroot()
    g=root.find('.//root'); cells=g.findall('mxCell'); geo={}; parts=[]; lines=[]
    W=H=0
    for c in cells:
        if c.get('vertex')=='1':
            gm=c.find('mxGeometry'); x,y,w,h=[float(gm.get(k,0)) for k in ('x','y','width','height')]
            geo[c.get('id')]=(x,y,w,h); W=max(W,x+w); H=max(H,y+h)
            s=sty(c.get('style',''))
            fill=s.get('fillColor','#fff'); fill='transparent' if fill=='none' else fill
            bd='%spx %s %s'%(s.get('strokeWidth','1'),'dashed' if s.get('dashed')=='1' else 'solid',s.get('strokeColor','#000') if s.get('strokeColor')!='none' else 'transparent')
            if c.get('style','').startswith('text;'): bd='none'
            va={'top':'flex-start','middle':'center'}.get(s.get('verticalAlign','middle'),'center')
            al={'left':'flex-start','center':'center'}.get(s.get('align','center'),'center')
            parts.append('<div style="position:absolute;left:%dpx;top:%dpx;width:%dpx;height:%dpx;background:%s;border:%s;box-sizing:border-box;display:flex;align-items:%s;justify-content:%s;text-align:%s;font:%spx sans-serif;color:%s;font-weight:%s;padding:2px 6px;border-radius:%s;overflow:hidden"><div>%s</div></div>'%(
                x,y,w,h,fill,bd,va,al,s.get('align','center'),s.get('fontSize','11'),s.get('fontColor','#000'),'bold' if s.get('fontStyle')=='1' else 'normal','6px' if s.get('rounded')=='1' else '0',c.get('value','')))
    for c in cells:
        if c.get('edge')=='1':
            a,b=geo.get(c.get('source')),geo.get(c.get('target'))
            if not a or not b: continue
            s=sty(c.get('style',''))
            x1,y1,x2,y2=a[0]+a[2]/2,a[1]+a[3]/2,b[0]+b[2]/2,b[1]+b[3]/2
            lines.append('<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="%s" stroke-width="%s" %s/>'%(x1,y1,x2,y2,s.get('strokeColor','#000'),s.get('strokeWidth','1'),'stroke-dasharray="5,4"' if s.get('dashed')=='1' else ''))
            if c.get('value'): parts.append('<div style="position:absolute;left:%dpx;top:%dpx;font:9px sans-serif;background:#fff;transform:translate(-50%%,-50%%);white-space:nowrap">%s</div>'%((x1+x2)/2,(y1+y2)/2,c.get('value')))
    doc='<html><body style="margin:0;background:#fff"><div style="position:relative;width:%dpx;height:%dpx">%s<svg style="position:absolute;left:0;top:0;pointer-events:none" width="%d" height="%d">%s</svg></div></body></html>'%(W+20,H+20,''.join(parts),W+20,H+20,''.join(lines))
    with sync_playwright() as p:
        b=p.chromium.launch(); pg=b.new_page(viewport={'width':int(W+20),'height':int(H+20)}); pg.set_content(doc); pg.screenshot(path=out,full_page=True); b.close()
for a in sys.argv[1:]:
    render(a, '/tmp/claude-0/prev/'+a.split('/')[-1].replace('.drawio','.png'))
