# Remove this chat's additions (ACI build lab + SD-WAN build lab) from the network sandbox.
import re
L=open('net_df3d.html',encoding='utf-8').read().split('\n')
s0,e0=49924-1,51259-1   # 0-based inclusive range of the two injected lab blocks
assert L[s0].startswith('/* ====') and 'ACI build lab' in L[s0+1]
assert L[e0+1].startswith('/* ---------------- boot ---------------- */'), L[e0+1]
t='\n'.join(L[:s0]+L[e0+1:])
def unrep(a,b,cnt=1):
    global t
    n=t.count(b)
    if n!=cnt: raise SystemExit('UNPATCH FAIL (%d): %s'%(n,b[:100]))
    t=t.replace(b,a)
pairs=[]
def rep(a,b): pairs.append((a,b))
exec(open('aci_patches.py',encoding='utf-8').read())
for a,b in pairs: unrep(a,b)
unrep('"Cisco IOS Software [Dublin], c8000be Software (X86_64_LINUX_IOSD-UNIVERSALK9-M), Version 17.12.3a, RELEASE SOFTWARE (fc1)"',
      '"Cisco IOS Software ["+SDW.train+"], c8000be Software (X86_64_LINUX_IOSD-UNIVERSALK9-M), Version "+SDW.xeRel+", RELEASE SOFTWARE (fc1)"',2)
unrep('"  loss    2"','"  loss    "+(sdwlOn()?1:2)')
unrep('損失 2%','損失 "+(sdwlOn()?1:2)+"%')
unrep('out.push("version 17.12"); return;','out.push("version "+SDW.xeRel.split(".").slice(0,2).join(".")); return;')
for k in ['aciIsLeader','aciMembersOf','aciSelsOf','aciLacpOf','aciL3Mtu','aciSwVerOf','aciKvmWanted','aciReal','sdwl','SDW.train','SDW.xeRel','acilabnew','sdwlabnew','pnpcWin']:
    if k in t: raise SystemExit('LEFT: '+k)
open('net_orig.html','w',encoding='utf-8').write(t)
print('ok', len(t.encode()), 'bytes; removed', e0-s0+1, 'lines and', len(pairs)+5, 'patches')
