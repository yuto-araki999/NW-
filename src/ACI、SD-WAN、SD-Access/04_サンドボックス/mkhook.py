import sys
src,dst=sys.argv[1],sys.argv[2]
t=open(src,encoding='utf-8').read()
tail='if(HOT&&typeof HOT.ready==="function") HOT.ready(start); else start((HOT&&HOT.data)||{});'
assert t.count(tail)==1
hook='try{ window.__SB=function(f){ return f({App:App,TEMPLATES:TEMPLATES,openTemplate:openTemplate,sdmOpen:sdmOpen,sdmRender:sdmRender,openConsole:openConsole,sess:sess,renderDevPane:renderDevPane,sdwRt:sdwRt,SDW:SDW,apicOpen:apicOpen,aciRt:(typeof aciRt!=="undefined"?aciRt:null)}); }; }catch(e){ window.__SBerr=String(e); }\n'
open(dst,'w',encoding='utf-8').write(t.replace(tail,hook+tail))
