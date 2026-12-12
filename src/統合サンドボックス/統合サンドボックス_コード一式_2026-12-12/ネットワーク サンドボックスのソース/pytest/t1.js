const fs=require('fs'); eval(fs.readFileSync('../add_py.js','utf8')+';globalThis.PY=PY;');
const src=`
import json
from netmiko import ConnectHandler, NetmikoTimeoutException as NTE
devices = [{"host": "10.1.1.1", "port": 22}, {'host': '10.1.1.2'}]
def collect(dev, *, verbose=False, **kw):
    """doc"""
    try:
        with ConnectHandler(**dev) as c:
            out = c.send_command("show version", use_textfsm=True)
    except (NTE, KeyError) as e:
        print(f"{dev['host']:<15} NG {e!r} {x=}")
        return None
    else:
        return out[0]["hostname"] if out else None
    finally:
        pass
rows = [d["host"] for d in devices if d.get("port", 22) == 22]
x = {k: v for k, v in zip("ab", range(2))}
a, *b = 1, 2, 3
x += 1; y = -2 ** 2
s = 'a' "b" f"c{1+2:>{5}}"
lam = lambda a, b=2: a + b
class Foo(Base):
    def __init__(self, n):
        self.n = n
print(*rows, sep=",", end="")
z = data[1:3], data[::2], data[k]
if a is not None and not b in c: pass
elif x: pass
else:
    pass
while True:
    break
`;
const ast=PY.parse(src); console.log(ast.length, ast.map(s=>s.t).join(' '));
for (const bad of ["def f(:\n  pass","if x\n  pass","x = (1,\n","  x=1","for i in range(3):\nprint(i)","f(a=1, 2)","1 = x","s = 'abc"]) { try{ PY.parse(bad); console.log('NOERR',bad);}catch(e){ console.log(e.kind, e.message, e.line); } }
