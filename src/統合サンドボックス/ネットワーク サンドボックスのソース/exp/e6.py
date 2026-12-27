import sys; sys.path.insert(0,'/home/claude/lab')
from harness import H
h=H()
h.tpl('odai3015')
print(h.run('WEB1',["python3 -c 'import sys; sys.exit(\"usage: x\")'; echo rc=$?","python3 -c 'import sys; print(\"a\", file=sys.stderr)'"]))
