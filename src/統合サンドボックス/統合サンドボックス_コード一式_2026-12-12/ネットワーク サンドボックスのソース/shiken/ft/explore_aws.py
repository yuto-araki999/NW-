import sys, json; sys.path.insert(0,'.')
from ftlib import *
which=sys.argv[1]
SN={'139':12,'140':6,'141':12,'142':10,'143':9,'144':30,'145':21,'146':26,'147':16,'148':16,'149':5}
h, ns = run_until('t%s.py'%which, SN[which])
P=lambda l,c,a=None,f=False: print(h.run(l,c,a,f))
print(h.js("App.net.data.devs.map(function(d){return d.label+':'+d.type}).join(', ')"))
exec(open('exp_%s.py'%which).read())
h.done()
