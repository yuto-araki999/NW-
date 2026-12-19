"""パケット解析のお題のテスト用：tcpdump を動かしたまま別の機器で操作し、Ctrl-C で止めて出力を取る"""
import time


def cap_start(h, lbl, cmd):
    h.js("(function(){ const s=__T.shell(%r); s.__st=s.buf.length; s.submit(%r); return 1; })()" % (lbl, cmd))
    time.sleep(0.5)


def cap_stop(h, lbl, wait=0.8):
    time.sleep(wait)
    h.js("(function(){ const s=__T.shell(%r); let x=s; while(x.remote) x=x.remote; x.abort=true; return 1; })()" % lbl)
    time.sleep(0.8)
    return h.js("(function(){ const s=__T.shell(%r); const o=s.buf.slice(s.__st||0).join('\\n'); let x=s; while(x.remote) x=x.remote; x.abort=false; return o; })()" % lbl)
