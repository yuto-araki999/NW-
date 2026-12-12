import sys
files=sys.argv[1:]
t=open('/home/claude/sb/net_df3d.html',encoding='utf-8').read()
mark='/* ---------------- boot ---------------- */'
assert t.count(mark)==1
code='\n'.join(open(f,encoding='utf-8').read() for f in files)
t=t.replace(mark, code+'\n'+mark)
tail='if(HOT&&typeof HOT.ready==="function") HOT.ready(start); else start((HOT&&HOT.data)||{});'
assert t.count(tail)==1
hook='try{ window.__E=function(s){ return eval(s); }; window.__SB=function(f){ return f({App:App,TEMPLATES:TEMPLATES,openTemplate:openTemplate,openConsole:openConsole,sess:sess,renderDevPane:renderDevPane}); }; }catch(e){ window.__SBerr=String(e); }\n'
t=t.replace(tail,hook+tail)
open('test/sda_test.html','w',encoding='utf-8').write(t)
print('ok', len(t))
