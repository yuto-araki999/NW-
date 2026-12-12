"""調べる用：python3 probe.py tsBase_xxx 'DEV|cmd1;;cmd2' 'DEV2|...'"""
import sys; sys.path.insert(0, '.')
from ftlib import *
fn = sys.argv[1]
h = H(); h.js("TEMPLATES.push({id:'pb',name:'pb',saved:true,build:function(B){ %s(B,{}); B.net.recompute(); }}),1" % fn); h.tpl('pb')
C = ['netadmin', 'Minato#Adm1n', 'Minato#En4ble']
for a in sys.argv[2:]:
    d, cs = a.split('|', 1); cmds = cs.split(';;')
    print('#####', d); print(h.run(d, cmds, C))
