import sys; sys.path.insert(0,'.')
from ftlib import *
h=H(); open_snap(h,'tsSv3Base','123')
for c in [['systemctl kill -s KILL minato-app','systemctl is-active minato-app'],['systemctl start minato-app'],['pkill -9 -f minato; sleep 1; systemctl is-active minato-app'],['systemctl start minato-app'],['kill -9 $(pgrep -f minato)','systemctl is-active minato-app']]:
    print(h.run('APP01',c))
h.done()
