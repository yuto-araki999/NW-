import re, json, sys, os, importlib
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import xlgen

RX = re.compile(r"(PS-[A-Z0-9]+-)(\d+)(?:〜(\d+))?")

def number_steps(phases):
    for ph in phases:
        k = 0
        for st in ph["steps"]:
            if isinstance(st, str): continue
            k += 1; st["no"] = f"{ph['id']}-{k:02d}"

def expand(ref):
    out = []
    for m in RX.finditer(ref or ""):
        p, a, b = m.group(1), int(m.group(2)), m.group(3)
        w = len(m.group(2))
        for n in range(a, (int(b) if b else a) + 1): out.append(f"{p}{n:0{w}d}")
    return out

def link_params(proc, param):
    used = {}
    for ph in proc["phases"]:
        for st in ph["steps"]:
            if isinstance(st, str): continue
            for pid in expand(st.get("ref", "")): used.setdefault(pid, []).append(st["no"])
    allids = set()
    for sh in param["sheets"]:
        hdr = sh["cols"]
        col = None
        for i, h in enumerate(hdr):
            if h.startswith("手順書"): col = i
        for row in sh["rows"]:
            if isinstance(row, str): continue
            allids.add(row[0])
            if col is not None:
                while len(row) <= col: row.append("")
                row[col] = "、".join(used.get(row[0], [])) or "－"
    missing = sorted(set(used) - allids)
    unused = sorted(allids - set(used))
    return missing, unused

def export_tests(proc, path):
    out = []
    for ph in proc["phases"]:
        for st in ph["steps"]:
            if isinstance(st, str) or st.get("notest") or not st.get("run"): continue
            cmds = [l for l in st["op"].split("\n") if l.strip() and not l.startswith("（")]
            out.append({"no": st["no"], "hosts": st["run"], "cmds": cmds, "inp": st.get("inp", [])})
    json.dump(out, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return len(out)

def build(modname, proc_out, param_out, test_out=None):
    mod = importlib.import_module(modname)
    proc, param = mod.PROC_SPEC, mod.PARAM_SPEC
    number_steps(proc["phases"])
    missing, unused = link_params(proc, param)
    print(modname, "missing param ids referenced:", missing)
    print(modname, "params not referenced by any step:", unused)
    if test_out: print("tests exported:", export_tests(proc, test_out))
    xlgen.param_book(param, param_out)
    xlgen.proc_book(proc, proc_out)
    for ph in proc["phases"]:
        print(ph["id"], ph["sheet"], [ (st["no"], st["item"]) for st in ph["steps"] if not isinstance(st, str)])

if __name__ == "__main__":
    which = sys.argv[1]
    O = os.environ.get("OUT_DIR", os.path.join(HERE, "..", "out")) + os.sep
    os.makedirs(O, exist_ok=True)
    if which == "jp1": build("jp1_spec", O + "JP1編_構築手順書.xlsx", O + "JP1編_パラメータシート.xlsx", os.path.join(HERE, "jp1_tests.json"))
    if which == "aws": build("aws_spec", O + "AWS編_構築手順書.xlsx", O + "AWS編_パラメータシート.xlsx", None)
    if which == "srv": build("srv_spec", O + "サーバー編_構築手順書.xlsx", O + "サーバー編_パラメータシート.xlsx", os.path.join(HERE, "srv_tests.json"))
