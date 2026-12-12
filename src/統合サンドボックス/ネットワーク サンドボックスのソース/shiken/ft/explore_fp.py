import sys; sys.path.insert(0,'.')
from ftlib import *
which=sys.argv[1]
src={'99':'ts103_5','100':'ts104_5','101':'ts105_4','102':'ts106_5'}[which]
h=H(); open_tpl_build(h,src,'ft'+which)
print(h.js("App.net.data.devs.map(function(d){return d.label+':'+d.type}).join(', ')"))
P=lambda l,c,a=None,f=False: print(h.run(l,c,a,f))
if which=='99':
    P('CL01',['curl -s -m 5 http://www.youtube.com/ | head -3; echo rc=$?','curl -s -m 5 -k https://teams.microsoft.com/ | head -2; echo rc=$?'])
    power(h,'FTD1',False)
    P('CL01',['curl -s -m 5 -k https://teams.microsoft.com/ | head -2; echo rc=$?'])
    power(h,'FTD1',True)
    P('CL01',['curl -s -m 5 http://www.youtube.com/ | head -3; echo rc=$?','curl -s -m 5 -k https://teams.microsoft.com/ | head -2; echo rc=$?'])
    P('FTD1',['show access-control-config | include Block-SNS'])
if which=='100':
    P('CL01',['dig +short c2-beacon.example','curl -s -m 5 http://www.minato-partner.co.jp/ | head -2'])
    power(h,'PUB-DNS',False)
    P('CL01',['dig +short c2-beacon.example; echo rc=$?','dig +short news.example-press.jp; echo rc=$?','dig free-prize.example | grep status'])
    power(h,'PUB-DNS',True)
    power(h,'FTD1',False)
    P('CL01',['dig +short c2-beacon.example; echo rc=$?'])
    power(h,'FTD1',True)
    P('CL01',['dig +short c2-beacon.example'])
if which=='101':
    P('CL01',['cd /tmp','curl -s -m 10 -O http://cdn-patch.example/files/invoice_viewer.exe; echo rc=$?'])
    power(h,'FTD1',False); power(h,'FTD1',True)
    P('CL01',['curl -s -m 10 -O http://cdn-patch.example/files/invoice_viewer.exe; echo rc=$?'])
if which=='102':
    P('ATTACKER',['curl -s -m 5 http://203.0.113.80/ | head -2; echo rc=$?'])
    power(h,'FTD1',False)
    P('ATTACKER',['curl -s -m 5 http://203.0.113.80/ | head -2; echo rc=$?'])
    power(h,'FTD1',True)
    P('ATTACKER',['curl -s -m 5 http://203.0.113.80/ | head -2; echo rc=$?'])
h.done()
