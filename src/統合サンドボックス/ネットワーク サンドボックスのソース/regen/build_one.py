"""前の番号のお題（とテンプレート）の完成形をサンドボックスで作り、パラメータシート・構成図の材料を書き出す（12/28）。
   python3 regen/build_one.py <old>|tpl:<テンプレートの id>
   出力：out/regen/{snap,init,topo,cfg}/<key>.json"""
import os, sys, json, subprocess, time
LAB = "/home/claude/lab"; sys.path.insert(0, LAB); sys.path.insert(0, LAB + "/shiken/ft")
from harness import H
from run_answers import TOPO_JS
O = LAB + "/out/regen"
for d in ("snap", "init", "topo", "cfg", "cfg_init"): os.makedirs(os.path.join(O, d), exist_ok=True)
TSB = {1: 'tsBase_campus', 7: 'tsBase_guest', 8: 'tsBase_core8', 19: 'tsBase_lc', 28: 'tsBase_stk', 36: 'tsBase_kob', 63: 'tsBase_acc5',
       5: 'tsBase_mon', 38: 'tsBase_prot', 55: 'tsBase_lic', 58: 'tsBase_vis', 59: 'tsBase_cap',
       3: 'tsBase_edge', 67: 'tsBase_asa67', 68: 'tsBase_lb68', 69: 'tsBase_dc69', 73: 'tsBase_fgt73', 75: 'tsBase_asa75', 76: 'tsBase_fgt76', 77: 'tsBase_ftd77',
       2: 'tsBase_wan', 6: 'tsBase_dmvpn', 20: 'tsBase_l3', 25: 'tsBase_vpn', 29: 'tsBase_igp', 30: 'tsBase_bgp', 35: 'tsBase_v6', 37: 'tsBase_mc', 39: 'tsBase_mpls',
       48: 'tsBase_qos', 54: 'tsBase_l3vpn', 62: 'tsBase_rf', 21: 'tsBase_aci1', 22: 'tsBase_aci2', 79: 'tsBase_aci79', 80: 'tsBase_aci80', 81: 'tsBase_aci81', 82: 'tsBase_aci82'}
FP = {99: 'ts103_5', 100: 'ts104_5', 101: 'ts105_4', 102: 'ts106_5'}
SNAPB = {4: 'build_odai4.py', 9: 'build_odai9.py', 10: 'build_odai10.py', 12: 'build_odai12.py', 13: 'build_odai13.py', 66: '/home/claude/lab/regen/build66.py'}
CFG_JS = r"""(function(){ const N=App.net, out={};
  N.data.devs.forEach(function(d){ if(!d.cfg) return; let t=null;
    try{ const L=runningConfig(N,d,d.cfg,true); t=Array.isArray(L)?L.join('\n'):String(L); }catch(e){ t='!ERR '+e; }
    out[d.label]=t; });
  return JSON.stringify(out); })()"""

def dump(h, key, kind):
    h.js("App.net.recompute(),1")
    d = json.loads(h.js("JSON.stringify(App.net.data)")); d.pop("notes", None)
    json.dump(d, open(os.path.join(O, kind, key + ".json"), "w"), ensure_ascii=False, separators=(",", ":"))
    if kind == "init":
        json.dump(json.loads(h.js(CFG_JS)), open(os.path.join(O, "cfg_init", key + ".json"), "w"), ensure_ascii=False, indent=1)
    if kind == "snap":
        json.dump(json.loads(h.js(TOPO_JS)), open(os.path.join(O, "topo", key + ".json"), "w"), ensure_ascii=False, indent=1)
        json.dump(json.loads(h.js(CFG_JS)), open(os.path.join(O, "cfg", key + ".json"), "w"), ensure_ascii=False, indent=1)

def main(arg):
    if arg.startswith("tpl:"):
        tid = arg[4:]; h = H(); h.tpl(tid); time.sleep(1); dump(h, "tpl_" + tid, "snap"); dump(h, "tpl_" + tid, "init"); h.done(); return
    if arg.startswith("init:"):
        key = arg[5:]; h = H(); h.tpl(key[4:] if key.startswith("tpl_") else key); dump(h, key, "init"); h.done(); return
    old = int(arg); key = "odai%d" % old
    h = H(); h.tpl(key); dump(h, key, "init")
    if old in SNAPB:
        os.chdir(LAB + "/shiken/ft")
        a = [sys.executable, SNAPB[old]] + ([str(old)] if SNAPB[old].endswith(('build_generic.py', 'build66.py')) else [])
        r = subprocess.run(a, capture_output=True, text=True, timeout=1500)
        print(r.stdout[-1500:], r.stderr[-1500:])
        from ftlib import open_json_snap
        open_json_snap(h, LAB + "/out/snap/odai%d.json" % old, "rg%d" % old)
    elif old == 11:
        h.tpl("odai255")
    elif old in TSB:
        h.js("TEMPLATES.push({id:'rg%d',name:'rg%d',saved:true,build:function(B){ %s(B,{}); B.net.recompute(); }}),1" % (old, old, TSB[old])); h.tpl("rg%d" % old)
    elif old in FP:
        from ftlib import open_tpl_build
        open_tpl_build(h, FP[old], "rg%d" % old)
    elif 87 <= old <= 92 or 107 <= old <= 113:
        from ftlib import open_snap
        open_snap(h, 'tsSvBase' if old <= 92 else 'tsSv2Base', str(old))
    else:
        raise SystemExit("recipe なし %d" % old)
    time.sleep(2); dump(h, key, "snap"); h.done(); print("ok", key)

if __name__ == "__main__":
    main(sys.argv[1])
