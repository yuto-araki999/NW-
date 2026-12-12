const {run}=require('./host.js');
(async()=>{
const r=await run(`
import json, re, csv, os, sys
from datetime import datetime
from collections import defaultdict, Counter
x = [1, 2, 3]
d = {"a": 1, 'b': [1, 2.5, None, True], "c": {"d": "e"}}
print(x, d, (1,), (), {1, 2}, set(), 1/2, 4/2, 7//2, -7//2, 7 % 3, -7 % 3, 2**10, 2**-1)
print(f"{'host':<10}|{3.14159:.2f}|{42:>5}|{1234567:,}|{x!r}|{d['a']=}")
print("%s has %d items (%.1f%%)" % ("list", len(x), 50.0))
print("{} {name} {0}".format("a", name="n"))
s = "  GigabitEthernet1/0/1   10.1.1.1  YES manual up   up  "
print(s.split(), s.strip().split(None, 1), "a,b,,c".split(","), " x ".strip(), "abc".upper(), ",".join(["a","b"]))
print([i*i for i in range(5) if i % 2 == 0], {k: v for k, v in zip("ab", [1,2])}, sum(i for i in range(4)))
def f(a, b=2, *args, c=3, **kw):
    return a + b + c + sum(args) + len(kw)
print(f(1), f(1, 2, 3, 4, c=10, z=1))
try:
    {}["missing"]
except KeyError as e:
    print("KeyError", e, repr(e))
try:
    int("abc")
except ValueError as e:
    print("ValueError:", e)
finally:
    print("finally")
class Dev:
    count = 0
    def __init__(self, name, ip="0.0.0.0"):
        self.name = name; self.ip = ip
        Dev.count += 1
    def __repr__(self):
        return f"Dev({self.name!r})"
    def label(self):
        return f"{self.name} ({self.ip})"
class Sw(Dev):
    def __init__(self, name):
        super().__init__(name, "10.0.0.1")
devs = [Dev("R1"), Sw("SW1")]
print(devs, devs[1].label(), Dev.count, isinstance(devs[1], Dev))
print(json.dumps(d), json.dumps(d, indent=2, sort_keys=True))
print(json.loads('{"x": [1, 2.0, "s", null, true]}'))
m = re.search(r"(?P<intf>\\S+)\\s+(?P<ip>\\d+\\.\\d+\\.\\d+\\.\\d+)", s)
print(m.group("intf"), m.groupdict(), re.findall(r"\\d+", "a1b22c333"), re.sub(r"(\\d+)", r"<\\1>", "a1b2"))
dd = defaultdict(list); dd["x"].append(1); print(dd, Counter("abca").most_common(1))
with open("out.csv", "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=["host", "ver"]); w.writeheader(); w.writerow({"host": "R1", "ver": "15.9"})
with open("out.csv") as fh:
    for row in csv.DictReader(fh):
        print(row)
os.makedirs("backup", exist_ok=True)
print(os.listdir("."), os.path.join("backup", "r1.cfg"), os.path.exists("out.csv"))
a, *b = [1, 2, 3]; print(a, b)
print(sorted(devs, key=lambda d: d.name, reverse=True), max([3, 1, 2]), min("bca"))
print(str(None), str(True), repr("it's"), repr('say "hi"'), 1 == 1.0, [1, 2] == [1, 2], "ab" * 3)
print(datetime(2026, 12, 6, 9, 5, 3).strftime("%Y%m%d-%H%M%S"))
for i, v in enumerate(["a", "b"], 1):
    print(i, v, end=" ")
print()
x = 5
while x > 0:
    x -= 2
    if x == 1:
        break
else:
    print("no break")
print("x", x, "ok" if x else "zero")
`);
console.log(r.out.join('\n')); console.log('ERR', r.err.join('\n'), 'rc', r.rc); console.log(r.FS['/root/out.csv']);
const r2=await run(`
def g(n):
    return h(n)
def h(n):
    return 10 / n
print("start")
g(0)
`); console.log(r2.out, r2.err.join('\n'), r2.rc);
const r3=await run(`for i in range(3)\n    print(i)\n`); console.log(r3.err.join('\n'));
const r4=await run(`import netmikox\n`); console.log(r4.err.join('\n'));
const r5=await run(`x = {"a": 1}\nprint(x["b"])\n`); console.log(r5.err.join('\n'));
const r6=await run(`import sys\nprint(sys.argv)\nsys.exit(3)\n`,{},['/root/t.py','--dry-run']); console.log(r6.out, r6.rc);
})();
