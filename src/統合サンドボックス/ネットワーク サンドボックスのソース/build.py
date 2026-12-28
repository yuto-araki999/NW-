#!/usr/bin/env python3
"""Build sandbox.html from the frozen V38 build (base_v38.html) plus new modules.

The original module sources were lost with the old workspace (2026-11-15); V38 as
published is the base. New engine code goes in ENGINE (inserted before the guided-labs
GUI block), new GUI code in GUI (inserted before the boot block). PATCHES are exact
string replacements applied to the base (each must match exactly once).
"""
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = ["add_sv6.js", "add_sv7.js", "add_sv8.js", "add_sv8b.js", "add_sv8c.js", "add_sv9.js", "add_win3.js", "add_win4.js", "add_win5.js", "add_sv10.js", "add_sv11.js", "add_sv12.js", "add_sv13.js", "add_aws1.js", "add_aws2.js", "add_aws3.js", "add_aws4.js", "add_aws_cli.js", "add_aws_cli_ec2.js", "add_aws_elb.js", "add_aws_asg.js", "add_aws_cli_elb.js", "add_aws_rds.js", "add_aws_cli_rds.js", "add_aws_s3.js", "add_aws_cli_s3.js", "add_aws_r53.js", "add_aws_cw.js", "add_aws_cw2.js", "add_aws_cli_cw.js", "add_aws_ssm.js", "add_aws_cli_ssm.js", "add_aws_net.js", "add_aws_cli_net.js", "add_aws_acm.js", "add_aws_cli_acm.js", "add_aws_efs.js", "add_aws_cli_efs.js", "add_aws_cfn.js", "add_aws_cli_cfn.js", "add_jp1_base.js", "add_jp1_im.js", "add_jp1_ajs.js", "add_jp1_pfm.js", "add_wlc.js", "add_wlc_eng.js", "add_wlc_show.js", "add_f5.js", "add_f5_cli.js", "add_pan.js", "add_py.js", "add_py_rt.js", "add_py_ev.js", "add_py_bi.js", "add_py_lib.js", "add_py_sh.js", "add_py_net.js", "add_yang.js", "add_py_nc.js", "add_c9k_ver.js", "add_ans_res.js", "add_git.js", "add_az.js", "add_az_ops.js", "add_az_vm.js", "add_az_dns.js", "add_az_net.js", "add_az_pe.js", "add_az_cli.js","add_az_cli2.js", "add_lx_timeout.js", "add_mig.js", "add_xe.js", "add_rev.js", "add_ir.js", "add_rtx.js", "add_ix.js", "add_awp.js", "add_jun.js", "add_jun_net.js", "add_jun_cli.js", "add_nx.js", "add_nx_net.js", "add_nx_cli.js", "add_m365.js", "add_sse.js", "add_se.js", "add_esa.js", "add_wsa.js", "add_mk.js", "add_sna.js", "add_te.js", "add_apic_rest.js", "add_asa_ret.js", "add_asa_ttl.js", "add_mv.js", "add_mv_srx.js", "add_mv_fgt.js", "add_zbo.js", "add_aut.js"]
GUI = ["add_sv6_gui.js", "add_odai_tpl_p46.js", "add_tshoot_sv3.js", "add_p46_gui.js", "add_aws_gui.js", "add_aws_gui2.js", "add_aws_gui_elb.js", "add_aws_gui_rds.js", "add_aws_gui_s3.js", "add_aws_gui_r53.js", "add_aws_gui_cw.js", "add_aws_gui_ssm.js", "add_aws_gui_net.js", "add_aws_gui_acm.js", "add_aws_gui_efs.js", "add_aws_gui_cfn.js", "add_odai_tpl_aws.js", "add_tshoot_aws.js", "add_jp1_gui.js", "add_jp1_ajs_gui.js", "add_jp1_pfm_gui.js", "add_jp1_nnm2.js", "add_odai_tpl_jp1.js", "add_tshoot_jp1.js", "add_wlc_gui.js", "add_odai_tpl_wl.js", "add_tshoot_wl.js", "add_f5_gui.js", "add_pan_gui.js", "add_odai_tpl_lb.js", "add_tshoot_lb.js", "add_odai_tpl_auto.js", "add_tshoot_auto.js", "add_az_gui.js", "add_az_gui2.js", "add_odai_tpl_az.js", "add_tshoot_az.js", "add_v12_gui.js", "add_pcap2.js", "add_pa.js", "add_sa.js", "add_dz.js", "add_mig_tpl.js", "add_xe_tpl.js", "add_rev_tpl.js", "add_ir_tpl.js", "add_rtx_tpl.js", "add_ix_tpl.js", "add_awp_tpl.js", "add_jun_tpl.js", "add_nx_tpl.js", "add_m365_gui.js", "add_m365_tpl.js", "add_sse_gui.js", "add_sse_tpl.js", "add_se_gui.js", "add_se_tpl.js", "add_esa_gui.js", "add_esa_tpl.js", "add_wsa_gui.js", "add_wsa_tpl.js", "add_mk_gui.js", "add_mk_tpl.js", "add_sna_gui.js", "add_sna_tpl.js", "add_te_gui.js", "add_te_tpl.js", "add_acifw.js", "add_acifw_gui.js", "add_acifw_tpl.js", "add_swim.js", "add_swim_gui.js", "add_swim_tpl.js", "add_sdwfw.js", "add_sdwfw_gui.js", "add_sdwfw_tpl.js", "add_mkfw.js", "add_nxfw.js", "add_aci0_tpl.js", "add_sougou_cfg.js", "add_sougou_tpl.js", "add_flow.js", "add_flow_tpl.js", "add_tsmode.js", "add_mv_tpl.js", "add_dsg_tpl.js", "add_rnw_tpl.js", "add_cap_tpl.js", "add_zbo_gui.js", "add_ops_tpl.js", "add_aut_tpl.js", "add_renum.js"]
PATCHES = [  # (old, new)
    # 12/24 #240-1：UDP のやりとり（DNS など）で PAT が送信元のポートを変えたとき、戻りはその変えたポートあてにする（2 台の PC が同じ名前を引くと、2 台目が答えを受け取れなかった）
    ('const rv=this.walk(fw.end,{proto:"udp",src:fw.pkt.dst,dst:fw.pkt.src,sport:dport,dport:sp},{learn:true,ctx:ctx});', 'const rv=this.walk(fw.end,{proto:"udp",src:fw.pkt.dst,dst:fw.pkt.src,sport:dport,dport:fw.pkt&&fw.pkt.sport!=null?fw.pkt.sport:sp},{learn:true,ctx:ctx});'),
    # 12/24 お題の番号の振り直し：障害対応の案内は、前の名前（T._oldName。前に開いて保存した構成）でも見つける
    ('const cur=function(){ const n=App.cur&&App.cur.name; if(!n) return null; return TS_TPL.find(function(T){ return T.name===n||(n.length>=20&&T.name.indexOf(n)===0); })||null; };', 'const cur=function(){ const n=App.cur&&App.cur.name; if(!n) return null; return TS_TPL.find(function(T){ return T.name===n||T._oldName===n||(n.length>=20&&(T.name.indexOf(n)===0||(T._oldName||"").indexOf(n)===0)); })||null; };'),
    # V21: ヤマハ RTX830 のパレット（ルーターの次）
    ('<div class="tile" data-type="router" draggable="true" title="ルーター IOSv をキャンバスへ"><svg viewBox="0 0 64 64" id="tileRouter"></svg><b>ルーター</b><span>IOSv</span></div>',
     '<div class="tile" data-type="router" draggable="true" title="ルーター IOSv をキャンバスへ"><svg viewBox="0 0 64 64" id="tileRouter"></svg><b>ルーター</b><span>IOSv</span></div>\n      <div class="tile" data-type="rtx830" draggable="true" title="ヤマハ RTX830（PPPoE・IP フィルター・IP マスカレード・IPsec。コマンドはすぐ動き、save で保存）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileRtx"></svg><b>ヤマハ</b><span>RTX830</span></div>'),
    # V22: NEC IX2215 のパレット（ヤマハ RTX830 の次）
    ('<svg viewBox="0 0 64 64" id="tileRtx"></svg><b>ヤマハ</b><span>RTX830</span></div>',
     '<svg viewBox="0 0 64 64" id="tileRtx"></svg><b>ヤマハ</b><span>RTX830</span></div>\n      <div class="tile" data-type="ix2215" draggable="true" title="NEC UNIVERGE IX2215（PPPoE・NAPT・フィルター・IPsec。コマンドはすぐ動き、write memory で保存）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileIx"></svg><b>NEC</b><span>IX2215</span></div>'),
    # V23: アライドテレシス x230 のパレット（NEC IX2215 の次）
    ('<svg viewBox="0 0 64 64" id="tileIx"></svg><b>NEC</b><span>IX2215</span></div>',
     '<svg viewBox="0 0 64 64" id="tileIx"></svg><b>NEC</b><span>IX2215</span></div>\n      <div class="tile" data-type="x230" draggable="true" title="アライドテレシス CentreCOM x230（AlliedWare Plus の L2 スイッチ。VLAN・LACP。copy running-config startup-config で保存）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileAwp"></svg><b>アライド</b><span>x230</span></div>'),
    # V24: Juniper SRX300・EX2300 のパレット（アライドテレシス x230 の次）
    ('<svg viewBox="0 0 64 64" id="tileAwp"></svg><b>アライド</b><span>x230</span></div>',
     '<svg viewBox="0 0 64 64" id="tileAwp"></svg><b>アライド</b><span>x230</span></div>\n      <div class="tile" data-type="srx300" draggable="true" title="Juniper SRX300（Junos。ゾーン・ポリシー・NAT。commit するまで動かない）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileSrx"></svg><b>Juniper</b><span>SRX300</span></div>\n      <div class="tile" data-type="ex2300" draggable="true" title="Juniper EX2300（Junos の L2 スイッチ。vlans・interface-range。commit するまで動かない）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileEx"></svg><b>Juniper</b><span>EX2300</span></div>'),
    # V25: Cisco Nexus 9000 のパレット（Juniper EX2300 の次）
    ('<svg viewBox="0 0 64 64" id="tileEx"></svg><b>Juniper</b><span>EX2300</span></div>',
     '<svg viewBox="0 0 64 64" id="tileEx"></svg><b>Juniper</b><span>EX2300</span></div>\n      <div class="tile" data-type="n9k" draggable="true" title="Cisco Nexus 9000（NX-OS。vPC・VXLAN EVPN。ポートは工場出荷でレイヤー 3。copy running-config startup-config で保存）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileNx"></svg><b>Nexus</b><span>9000</span></div>'),
    ('<svg viewBox="0 0 64 64" id="tileInet"></svg><b>Internet</b><span>自動</span></div>', '<svg viewBox="0 0 64 64" id="tileInet"></svg><b>Internet</b><span>自動</span></div>\n      <div class="tile" data-type="m365" draggable="true" title="Microsoft 365 のテナント（Microsoft Entra ID。管理センターの画面でドメイン・ユーザー・条件付きアクセス。PC のブラウザーでサインイン）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileM365"></svg><b>M365</b><span>Entra ID</span></div>\n      <div class="tile" data-type="sse" draggable="true" title="Cisco Secure Access のデータセンター（SASE・SSE。ダッシュボードでネットワーク トンネル グループと Internet Access のルール。支店のルーターから IKEv2 のトンネル）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileSse"></svg><b>Secure Access</b><span>SASE</span></div>\n      <div class="tile" data-type="secep" draggable="true" title="Cisco Secure Endpoint のクラウド（APJC のコンソール。ポリシー・グループ・Outbreak Control・分離・Secure Malware Analytics のファイル解析。PC にコネクターを入れる）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileSecep"></svg><b>Secure Endpoint</b><span>EDR</span></div>\n      <div class="tile" data-type="esa" draggable="true" title="Cisco Secure Email Gateway（メールのセキュリティ。HAT と Talos の評価・RAT・SMTP Routes・アンチスパム・AMP・Message Tracking・Commit Changes。CLI は mail_logs）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileEsa"></svg><b>Secure Email</b><span>ESA</span></div>\n      <div class="tile" data-type="wsa" draggable="true" title="Cisco Secure Web Appliance（Web のセキュリティ。明示プロキシ・Identification Profile・Access Policy・URL カテゴリーと Talos の WBRS・AMP・Web Tracking・Commit Changes。CLI は accesslogs）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileWsa"></svg><b>Secure Web</b><span>WSA</span></div>\n      <div class="tile" data-type="mkmx" draggable="true" title="Cisco Meraki MX（クラウドで管理するセキュリティ アプライアンス。ダッシュボードで VLAN・Firewall・Auto VPN。置くと Meraki のクラウドも置く）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileMkmx"></svg><b>Meraki MX</b><span>SD-WAN</span></div>\n      <div class="tile" data-type="mkms" draggable="true" title="Cisco Meraki MS（クラウドで管理するスイッチ。ダッシュボードの Switch ports で設定）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileMkms"></svg><b>Meraki MS</b><span>スイッチ</span></div>\n      <div class="tile" data-type="sna" draggable="true" title="Cisco Secure Network Analytics（NetFlow のフローを集めて分析。Host Groups・アラーム・Flow Search・Custom Security Events）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileSna"></svg><b>Secure NA</b><span>NetFlow</span></div>\n      <div class="tile" data-type="tecloud" draggable="true" title="Cisco ThousandEyes（Enterprise Agent を Linux に入れ、HTTP Server・Agent to Server のテストで SaaS への届き方と経路を測る。アラート）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileTe"></svg><b>ThousandEyes</b><span>見える化</span></div>'),
    # 項目 10：Microsoft 365 のテナントには、サーバーのサービス（Syslog・SNMP・DNS・TFTP など）の欄を出さない
    ('if(dv.type==="server"&&!dv.lx&&!dv.win){', 'if(dv.type==="server"&&!dv.lx&&!dv.win&&!dv.m365&&!dv.secep&&!dv.esa&&!dv.wsa&&!dv.wsaweb&&!dv.mkcloud&&!dv.sna&&!dv.tecloud&&!dv.teweb){'),
    # 項目 11（SASE）：IKEv2 のメール形式の ID（identity local email・match identity remote email）。ネゴシエーション・running-config・show crypto ikev2 profile
    ("    var rn=ik2ProfMatch(cB,B.peer!=null?B.peer:A.src), PB=rn?cB.ikev2.profs[rn]:null;\n    // identity of A as seen by B: address unless A signs with a certificate and keeps the default DN identity\n    var idA=PA.idLocal||(PA.authL===\"rsa-sig\"?\"dn\":\"address\");\n    if(PB&&!PB.matchAny&&idA!==\"address\") PB=null;", "    // identity of A as seen by B: address unless A signs with a certificate and keeps the default DN identity（項目 11：email はトンネル ID で相手のプロファイルを選ぶ）\n    var idA=PA.idLocal||(PA.authL===\"rsa-sig\"?\"dn\":\"address\");\n    var rn=idA===\"email\"&&typeof ik2ProfMatchEmail===\"function\"?ik2ProfMatchEmail(cB,PA.idLocalEmail):ik2ProfMatch(cB,B.peer!=null?B.peer:A.src), PB=rn?cB.ikev2.profs[rn]:null;\n    if(PB&&!PB.matchAny&&idA!==\"address\"&&idA!==\"email\") PB=null;"),
    ("if(P.idLocal) L.push(\" identity local \"+(P.idLocal===\"address\"?\"address \"+P.idLocalIp:\"dn\"));", "(P.matchEmail||[]).forEach(function(x){ L.push(\" match identity remote email \"+x); }); if(P.idLocal) L.push(\" identity local \"+(P.idLocal===\"address\"?\"address \"+P.idLocalIp:P.idLocal===\"email\"?\"email \"+P.idLocalEmail:\"dn\"));"),
    ("\" Local identity: \"+(P.idLocal===\"address\"?\"address \"+P.idLocalIp:P.idLocal===\"dn\"?\"DN\":\"none\")", "\" Local identity: \"+(P.idLocal===\"address\"?\"address \"+P.idLocalIp:P.idLocal===\"email\"?\"email \"+P.idLocalEmail:P.idLocal===\"dn\"?\"DN\":\"none\")"),
    # 項目 11（SASE）：IPsec の transform-set に esp-gcm（esp-gcm 256。Secure Access の手順のとおり）
    ("const ESP_ENC=[\"esp-aes\",\"esp-3des\",\"esp-des\",\"esp-null\"]", "const ESP_ENC=[\"esp-aes\",\"esp-gcm\",\"esp-3des\",\"esp-des\",\"esp-null\"]"),
    ("if(w===\"esp-aes\"&&/^(128|192|256)$/.test(t[i+1]||\"\")){ if(t[i+1]!==\"128\") enc=\"esp-aes \"+t[i+1]; i++; } continue; }", "if((w===\"esp-aes\"||w===\"esp-gcm\")&&/^(128|192|256)$/.test(t[i+1]||\"\")){ if(t[i+1]!==\"128\") enc=w+\" \"+t[i+1]; i++; } continue; }"),
    # 項目 11（SASE）：AES-GCM の IKEv2 SA は Hash: None
    ("\", Hash: \"+ik2IntTxt(p.integ||\"sha256\")", "\", Hash: \"+(/gcm/.test(p.enc)?\"None\":ik2IntTxt(p.integ||\"sha256\"))"),
    # 項目 11（SASE）：IKEv2 の proposal の prf を running-config に
    ("if(P.integ.length) L.push(\" integrity \"+P.integ.join(\" \")); if(P.group.length) L.push(\" group \"+P.group.join(\" \")); L.push(\"!\"); });", "if(P.integ.length) L.push(\" integrity \"+P.integ.join(\" \")); if(P.prf&&P.prf.length) L.push(\" prf \"+P.prf.join(\" \")); if(P.group.length) L.push(\" group \"+P.group.join(\" \")); L.push(\"!\"); });"),
    # 12/13: setgid（g+s）のディレクトリの中に作ったファイルは、ディレクトリのグループになる（中に作ったディレクトリにも g+s が付く）
    ('function svNewMeta(sh,p,mode){ const u=sh?svEff(sh):"root", L=sh?sh.L:null; if(!L) return; const U=svUser(L,u); svSetMeta(L,p,{o:u,g:U?svGidName(L,U.gid):"root",m:mode}); }',
     'function svNewMeta(sh,p,mode){ const u=sh?svEff(sh):"root", L=sh?sh.L:null; if(!L) return; const U=svUser(L,u); let g=U?svGidName(L,U.gid):"root", m=mode; const PM=svMeta(L,lxParent(p),true); if(PM&&(parseInt(PM.m,8)&1024)){ g=PM.g; if(m&&(L.dirs||[]).indexOf(p)>=0) m=(parseInt(m,8)|1024).toString(8); } svSetMeta(L,p,{o:u,g:g,m:m}); }'),
    # 12/13: keepalived の nopreempt：FAULT（チェックスクリプトの失敗）から戻ったときも BACKUP から始まるので、いまの MASTER から取り返さない
    ('if(st==="MASTER"&&m.I.nopre&&prev&&prev.st==="BACKUP"&&heard.some(', 'if(st==="MASTER"&&m.I.nopre&&prev&&(prev.st==="BACKUP"||prev.st==="FAULT")&&heard.some('),
    # 12/13: nopreempt で一番の相手が BACKUP のままのとき、BACKUP は広告を出さないので、いまの MASTER はそのまま VIP を持ち続ける
    ('    m.state=st; m.hb=better[0]||null; });\n  /* nopreempt peers: the one still MASTER keeps the VIP; the others follow */',
     '    m.state=st; m.hb=better[0]||null; });\n  Object.keys(G).forEach(function(g){ const L=G[g]; if(L.some(function(m){ return m.state==="MASTER"; })) return; const keep=L.filter(function(m){ const q=self.kadPrev[m.key]; return q&&q.st==="MASTER"; })[0]; if(keep&&L.some(function(m){ return m.I.nopre; })){ keep.state="MASTER"; keep.hb=null; } });\n  /* nopreempt peers: the one still MASTER keeps the VIP; the others follow */'),
    # 12/13: FAULT から戻って BACKUP になるときも Entering BACKUP STATE を出す
    ('svKaLog(self,m.d,"("+m.I.name+") Entering BACKUP STATE"); } } }', 'svKaLog(self,m.d,"("+m.I.name+") Entering BACKUP STATE"); } else if(prev&&prev.st==="FAULT") svKaLog(self,m.d,"("+m.I.name+") Entering BACKUP STATE"); } }'),
    # Phase 52: nginx on Ubuntu answers as nginx/1.24.0 (Ubuntu)
    ('SV_HTTP.nginx=function(net,dv,port,req){ const C=svNgxRun(dv), L=lxOf(dv), srv="nginx/1.20.1";', 'SV_HTTP.nginx=function(net,dv,port,req){ const C=svNgxRun(dv), L=lxOf(dv), srv=L&&L.distro==="ubuntu"?"nginx/1.24.0 (Ubuntu)":"nginx/1.20.1";'),
    # Phase 52: Azure devices (dv.az) take part in the walk like AWS (azIn / azOut)
    ("if(dv&&(dv.fw||dv.aws||dv.aci||", "if(dv&&(dv.fw||dv.aws||dv.az||dv.aci||"),
    (":dv.aws?this.awsIn(cur,inIf,pkt,ctx,opt,hits):this.fwIn(", ":dv.az?this.azIn(cur,inIf,pkt,ctx,opt,hits):dv.aws?this.awsIn(cur,inIf,pkt,ctx,opt,hits):this.fwIn("),
    ("if(t>0&&dv&&(dv.fw||dv.aws)){ var fy=dv.aws?this.awsOut(", "if(t>0&&dv&&(dv.fw||dv.aws||dv.az)){ var fy=dv.az?this.azOut(cur,inIf,f.ifn,pkt,ctx,opt,hits):dv.aws?this.awsOut("),
    # Phase 51: ./script.py with #!/usr/bin/env python3 (or #!/usr/bin/python3) runs with python3
    ("    if(sb&&!/^\\/(usr\\/)?bin\\/(env|bash|sh)$/.test(sb.path)){", "    if(sb&&(/\\/python3?(\\.\\d+)?$/.test(sb.path)||/\\/env$/.test(sb.path)&&/^python3?(\\.\\d+)?$/.test(sb.args))&&LX_CMDS.python3){ if(!svCanRead(sh,p)){ io.err(\"python3: can't open file '\"+p+\"': [Errno 13] Permission denied\"); return 2; } return LX_CMDS.python3(sh,[name].concat(a),io,\"python3\"); }\n    if(sb&&!/^\\/(usr\\/)?bin\\/(env|bash|sh)$/.test(sb.path)){"),
    # Phase 51: Jinja2 keyword arguments in filters (map(attribute='id'), selectattr is not used)
    (r"const op=/^(==|!=|<=|>=|\*\*|\/\/|[()\[\]{}.,|~+\-*/<>:%])/.exec(s.slice(i));", r"const op=/^(==|!=|<=|>=|\*\*|\/\/|[()\[\]{}.,|~+\-*/<>:%=])/.exec(s.slice(i));"),
    ('const f=nx().v, args=[]; if(pk("(")){ nx(); if(!pk(")")) for(;;){ args.push(or());', 'const f=nx().v, args=[]; if(pk("(")){ nx(); if(!pk(")")) for(;;){ if(T[p]&&T[p].t==="w"&&T[p+1]&&T[p+1].v==="="){ args.push(T[p].v); p+=2; } args.push(or());'),
    # Phase 51: Python's jinja2 renders an undefined variable as "" (Ansible raises); ANS_PY_UNDEF is set only while Python renders
    ('const r=ansEval(e,VV); if(r===ANS_UNDEF) throw AnsErr("\'"+e.trim()+"\' is undefined"); return ansStr(r);', 'const r=ansEval(e,VV); if(r===ANS_UNDEF){ if(typeof ANS_PY_UNDEF==="string"&&ANS_PY_UNDEF!==null) return ANS_PY_UNDEF; throw AnsErr("\'"+e.trim()+"\' is undefined"); } return ansStr(r);'),
    ('let L=ansEval(m[3],V); if(L===ANS_UNDEF) throw AnsErr("\'"+m[3]+"\' is undefined");', 'let L=ansEval(m[3],V); if(L===ANS_UNDEF){ if(typeof ANS_PY_UNDEF==="string") L=[]; else throw AnsErr("\'"+m[3]+"\' is undefined"); }'),
    # JP1 (Phase 48): log file traps are polled by the new JP1/Base engine (no trap on the rsyslog path)
    ('if(jpProd(dv)!=="im") return r0.apply(this,arguments); const J=jp1Db(lxOf(dv)), rt=lxRt(this,d), act=J.lt.filter(function(x){ return x.on; });',
     'if(jpProd(dv)!=="im"||typeof JBS_NEW!=="undefined") return r0.apply(this,arguments); const J=jp1Db(lxOf(dv)), rt=lxRt(this,d), act=J.lt.filter(function(x){ return x.on; });'),
    # grep -m N / --max-count=N
    ('if(/^-[ivncErlowh]+$/.test(x)){ x.slice(1).split("").forEach(function(c){ o[c]=true; }); continue; } if(/^--color/.test(x)) continue;',
     'const mm=/^-m(\\d*)$/.exec(x)||/^--max-count=(\\d+)$/.exec(x); if(mm){ o.m=+(mm[1]||a[++i]||0); continue; } if(/^-[ivncErlowh]+$/.test(x)){ x.slice(1).split("").forEach(function(c){ o[c]=true; }); continue; } if(/^--color/.test(x)) continue;'),
    ('lines.forEach(function(l,i){ const m=re.test(l); if(m!==o.v){ c++; hit++; if(!o.c&&!o.l)',
     'lines.forEach(function(l,i){ if(o.m!=null&&c>=o.m) return; const m=re.test(l); if(m!==o.v){ c++; hit++; if(!o.c&&!o.l)'),
    # shell: unquoted expansions split on tabs and newlines too (aws --output text separates with tabs)
    ('    if(ch===" "){ push(); i++; continue; }\n    if(ch==="#"&&cur==null){ break; }', '    if(ch===" "||ch==="\\t"||ch==="\\n"){ push(); i++; continue; }\n    if(ch==="#"&&cur==null){ break; }'),
    # shell: stderr of a command inside a bash script goes to the script's stderr (not its stdout)
    ('buf.push(l); }); return; } self.print(x); }};', 'buf.push(l); }); return; } if(self.printErr) self.printErr(x); else self.print(x); }};'),
    ('async function bashDelegate(C,line,stdin){ const sh=C.sh, keep=sh.print; let inP=false;', 'async function bashDelegate(C,line,stdin){ const sh=C.sh, keep=sh.print, keepE=sh.printErr; let inP=false, inE=false; if(C.err) sh.printErr=function(x){ if(inE) return keepE?keepE.call(sh,x):keep.call(sh,x); inE=true; try{ C.err(Array.isArray(x)?x:String(x).split("\\n")); } finally{ inE=false; } };'),
    ('let toks; try{ toks=lxTokens(line,sh); }catch(e){ bashErrOut(C,"-bash: syntax error: "+e.message); return 2; }\n    let r=sh.pipeline(toks,stdin); if(r&&typeof r.then==="function") r=await r; return r||0; }\n  finally{ sh.print=keep; } }', 'let toks; try{ toks=lxTokens(line,sh); }catch(e){ bashErrOut(C,"-bash: syntax error: "+e.message); return 2; }\n    let r=sh.pipeline(toks,stdin); if(r&&typeof r.then==="function") r=await r; return r||0; }\n  finally{ sh.print=keep; sh.printErr=keepE; } }'),
    # shell: 2> file writes stderr to the file (simple engine)
    ('const buf=[], io={stdin:input,live:!cap,', 'const buf=[], ebuf=[], io={stdin:input,live:!cap,'),
    ('err:function(x){ if(o.err==="/dev/null") return; if(o.both&&cap)', 'err:function(x){ if(o.err==="/dev/null") return; if(o.err){ (Array.isArray(x)?x:String(x).split("\\n")).forEach(function(l){ ebuf.push(l); }); return; } if(o.both&&cap)'),
    ('const finish=function(o,lines){ if(o.out){', 'const finish=function(o,lines,el){ if(o.err&&o.err!=="/dev/null"&&el){ const ep=lxNorm(o.err,self.cwd); if(!lxIsDir(self.net,self.dv,ep)) lxWrite(self.net,self.dv,ep,el.length?el.join("\\n")+"\\n":""); } if(o.out){'),
    ('return r.then(function(c){ finish(o,buf); input=', 'return r.then(function(c){ finish(o,buf,ebuf); input='),
    ('code=r||0; finish(o,buf); input=', 'code=r||0; finish(o,buf,ebuf); input='),
    # shell: 2> file / 2>> file in the bash engine
    ('let inp=null, outF=null, app=false, both=false;\n  for(const r of n.redir){', 'let inp=null, outF=null, app=false, both=false, errF=null, errApp=false;\n  for(const r of n.redir){'),
    ('else if(/^2>/.test(r.op)){ /* stderr to a file: ignore */ }', 'else if(/^2>/.test(r.op)){ errF=sh.path(await bashExpandPlain(C,r.f)); errApp=/>>/.test(r.op); }'),
    ('const buf=[]; const C2=Object.assign({},C,inp!=null?{stdin:bashIn(inp)}:{},', 'const buf=[], ebuf=[]; const C2=Object.assign({},C,errF?{err:function(L){ if(errF==="/dev/null") return; L.forEach(function(l){ ebuf.push(l); }); }}:{},inp!=null?{stdin:bashIn(inp)}:{},'),
    ('const code=await fn(C2); if(outF&&outF!=="/dev/null"){', 'const code=await fn(C2); if(errF&&errF!=="/dev/null"){ const pe=errApp?(lxRead(sh.net,sh.dv,errF)||""):""; lxWrite(sh.net,sh.dv,errF,pe+(ebuf.length?ebuf.join("\\n")+"\\n":"")); } if(outF&&outF!=="/dev/null"){'),
    # curl (generic path): a timeout exits 28, and -m/--max-time shortens the wait and the message
    ('"curl: (28) Failed to connect to "+m[2]+" port "+port+" after 129436 ms: Couldn\'t connect to server"); return 7; }',
     '(function(){ const mt=+(svCurlArgs(a).m||svCurlArgs(a)["max-time"]||0); return mt?"curl: (28) Connection timed out after "+(mt*1000+1)+" milliseconds":"curl: (28) Failed to connect to "+m[2]+" port "+port+" after 129436 ms: Couldn\'t connect to server"; })()); return f.why==="acl"||f.why==="refused"?7:28; }'),
    ('    if(!f.ok){ io.err(f.why==="acl"?"curl: (7) Failed to connect to "+m[2]',
     '    if(!f.ok){ const so=svCurlArgs(a); if(so.s&&!so.S) io={out:io.out,err:function(){}}; io.err(f.why==="acl"?"curl: (7) Failed to connect to "+m[2]'),
    # sudoers: group names like %linux-admins@minato.local (SSSD with fully qualified names)
    ('const m=/^(%?[A-Za-z_][\\w.-]*)\\s+(\\S+?)\\s*=', 'const m=/^(%?[A-Za-z_][\\w.@-]*)\\s+(\\S+?)\\s*='),
    # ssh user@domain@host: the host is after the last @
    ('if(w.indexOf("@")>0){ user=w.split("@")[0]; host=w.split("@")[1]; continue; }', 'if(w.indexOf("@")>0){ user=w.slice(0,w.lastIndexOf("@")); host=w.slice(w.lastIndexOf("@")+1); continue; }'),
    # PowerShell: a bareword with = inside (CN=www.minato.local, KEY=VALUE) is one word; = is an operator only after a variable or with spaces
    ('if(c==="="&&s[i+1]!=="="){ T.push({k:"eq"}); i++; continue; }', 'if(c==="="&&s[i+1]!=="="){ const pv=T[T.length-1]; if(pv&&pv.k==="word"&&i>0&&!/\\s/.test(s[i-1])&&i+1<n&&!/[\\s;|]/.test(s[i+1])){ const m2=/^=[^\\s|;,(){}\'"]*/.exec(s.slice(i)); pv.v+=m2[0]; i+=m2[0].length; continue; } T.push({k:"eq"}); i++; continue; }'),
    # Apache ProxyPass: keep the method (POST stays POST)
    ('hostHdr:req.host,from:n2ip(lxIp(dv)||0),xff:req.from,depth:(req.depth||0)+1});', 'hostHdr:req.host,from:n2ip(lxIp(dv)||0),xff:req.from,method:req.method,depth:(req.depth||0)+1});'),
    # bash: VAR=value command puts VAR into the command's environment too (PGPASSWORD=... psql, LANG=C ...)
    ('const saved={}; Object.keys(tmp).forEach(function(k){ saved[k]=sh.vars[k]; sh.vars[k]=tmp[k]; }); try{ return await bashCmd(C,Object.assign({},n,{words:words})); } finally{ Object.keys(saved).forEach(function(k){ if(saved[k]===undefined) delete sh.vars[k]; else sh.vars[k]=saved[k]; }); } }',
     'const saved={}, E=sh.L.env||(sh.L.env={}), savedE={}; Object.keys(tmp).forEach(function(k){ saved[k]=sh.vars[k]; sh.vars[k]=tmp[k]; savedE[k]=Object.prototype.hasOwnProperty.call(E,k)?E[k]:undefined; E[k]=tmp[k]; }); try{ return await bashCmd(C,Object.assign({},n,{words:words})); } finally{ Object.keys(saved).forEach(function(k){ if(saved[k]===undefined) delete sh.vars[k]; else sh.vars[k]=saved[k]; if(savedE[k]===undefined) delete E[k]; else E[k]=savedE[k]; }); } }'),
    # scp: the remote path ~ / ~/dir is the user's home (the remote shell expands it)
    ('const home=U?U.home:"/", rp=R.path[0]==="/"?R.path:(R.path==="."?home:home+"/"+R.path);', 'const home=U?U.home:"/", rp0=R.path.replace(/^~(\\/|$)/,"").replace(/\\/$/,""), rp=R.path[0]==="/"?R.path:(rp0===""||rp0==="."?home:home+"/"+rp0);'),
    # bash: a here-document with an unquoted delimiter (<<EOF) expands $VAR and $(...) -> the bash parser handles it
    ('||/^(read|source|\\.|local|set)\\s/.test(t); }', '||/^(read|source|\\.|local|set)\\s/.test(t)||/<<-?\\s*[A-Za-z_]\\w*/.test(t); }'),
    # bash: a here-document without its end line yet is incomplete (the prompt shows > and waits)
    ('if(ll===H.end) break; body.push(H.tabs?l.replace(/^\\t+/,""):l); } H.tok.here=', 'if(ll===H.end){ H.ok=1; break; } body.push(H.tabs?l.replace(/^\\t+/,""):l); } if(!H.ok) throw new BashErr("here-document delimited by end-of-file (wanted `"+H.end+"\')",line,true); H.tok.here='),
    ('push(); if(here.length) here.forEach(function(H){ H.tok.here={text:"",quoted:H.quoted}; });', 'push(); if(here.length) throw new BashErr("here-document delimited by end-of-file",line,true);'),
    # mysql client: an RDS node shows its engine's version and MySQL [db]> for MySQL
    ('"Server version: 10.5.22-MariaDB MariaDB Server"', '"Server version: "+(TL.rdsBanner||"10.5.22-MariaDB MariaDB Server")'),
    ('sh.ask(buf?"    -> ":"MariaDB ["+(ctx.db||"(none)")+"]> "', 'sh.ask(buf?"    -> ":(TL.rdsEngine==="mysql"?"MySQL [":"MariaDB [")+(ctx.db||"(none)")+"]> "'),
    # dnf -y does not print the "Is this ok" line (the old dnf for install/remove)
    ('if(yes){ io.out("Is this ok [y/N]: y"); go(); return 0; }', 'if(yes){ go(); return 0; }'),
    ('if(yes){ io.out("Is this ok [y/N]: y"); go2(); return 0; }', 'if(yes){ go2(); return 0; }'),
    # bash: in a here-document a backslash is special only before $ ` \\ and newline (\\" stays \\")
    ('bashExpand(C,\'"\'+n.here.text.replace(/"/g,\'\\\\"\')+\'"\')', 'bashExpand(C,\'"\'+bashHereEsc(n.here.text)+\'"\')'),
    # cloudSync: a stopped instance (link down / device off) keeps its ENI (ID, SGs, Elastic IP); only an unlinked port loses it
    ('if(!pr){ delete A.enis[p]; setIf(c,p,null,null); return; }', 'if(!pr){ if(!self.linkAt(dv.id,p)) delete A.enis[p]; setIf(c,p,null,null); return; }'),
    # cloudSync: AWS devices that are not gateways (NAT gateway, service nodes) keep their own addresses
    ('this.data.devs.forEach(function(dv){ const k=awsOf(dv); if(!k||k==="vpc") return; const A=dv.aws, c=dv.cfg; c.cdp=false;', 'this.data.devs.forEach(function(dv){ const k=awsOf(dv); if(!k||k==="vpc"||(typeof AWS_NOSYNC==="object"&&AWS_NOSYNC[k])) return; const A=dv.aws, c=dv.cfg; c.cdp=false;'),
    # curl: -A / -H User-Agent, the other -H headers and -d body reach the server (WAF looks at them)
    ('ua:pc?"curl/8.4.0":"curl/7.76.1"});', 'ua:svCurlUa(o,pc),hdrs:o.H,body:o.d!=null?String(o.d):null});'),
    ('"> User-Agent: "+(pc?"curl/8.4.0":"curl/7.76.1")', '"> User-Agent: "+svCurlUa(o,pc)'),
    # 無線 LAN (Phase 49): palette tiles, wireless hosts are up when associated, re-evaluate radio after a drag, ping times from the radio
    ('<p class="note">ドラッグかクリックで追加</p>',
     '<h2>無線 LAN</h2>\n      <div class="tile" data-type="wlc9800" draggable="true" title="ワイヤレス コントローラー Catalyst 9800-40（WLAN・ポリシー・タグ・AP の管理）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileWlc"></svg><b>WLC</b><span>C9800</span></div>\n      <div class="tile" data-type="ap9120" draggable="true" title="アクセスポイント Catalyst 9120AX（CAPWAP で WLC に登録・ローカル／FlexConnect）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileAp"></svg><b>AP</b><span>C9120AX</span></div>\n      <div class="tile" data-type="wifipc" draggable="true" title="Wi-Fi のノート PC（SSID を選んでつなぐ・動かすとローミング）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileWifi"></svg><b>ノート PC</b><span>Wi-Fi</span></div>\n      <p class="note">ドラッグかクリックで追加</p>'),
    ('if(isHost(dv.type)){ var p=self.peerOf(dv.id,"Ethernet0"); var up=!!p&&physUp(p.d,p.i); V.ifs[dv.id].Ethernet0={st:up?"up":"down",pr:up}; return; }',
     'if(isHost(dv.type)){ var p=self.peerOf(dv.id,"Ethernet0"); var up=!!p&&physUp(p.d,p.i); if(!p&&!self.linkAt(dv.id,"Ethernet0")&&self.wlUp&&self.wlUp(dv)) up=true; V.ifs[dv.id].Ethernet0={st:up?"up":"down",pr:up}; return; }'),
    ('if(D.moved){ scheduleSave(); return; }', 'if(D.moved){ scheduleSave(); if(typeof wlMoved==="function") wlMoved(D.id); return; }'),
    ('"time"+(r.self?"<1ms":"="+(1+(h32(i+"")%3))+"ms")', '"time"+(r.self?"<1ms":"="+(r.rtt?r.rtt[i]:(1+(h32(i+"")%3)))+"ms")'),
    ('if(ok) self.print(["Approximate round trip times in milli-seconds:","    Minimum = 0ms, Maximum = 3ms, Average = 1ms"]);',
     'if(ok){ const T=r.rtt?r.rtt.filter(function(x,j){ return !(r.lost&&r.lost[j]); }).slice(0,ok):null; self.print(["Approximate round trip times in milli-seconds:",T&&T.length?"    Minimum = "+Math.min.apply(null,T)+"ms, Maximum = "+Math.max.apply(null,T)+"ms, Average = "+Math.round(T.reduce(function(a,b){ return a+b; },0)/T.length)+"ms":"    Minimum = 0ms, Maximum = 3ms, Average = 1ms"]); }'),
    # F5 BIG-IP と Palo Alto (Phase 50): palette tiles in FW / LB
    ('<svg viewBox="0 0 64 64" id="tileFtd"></svg><b>Firepower</b><span>FTD</span></div>',
     '<svg viewBox="0 0 64 64" id="tileFtd"></svg><b>Firepower</b><span>FTD</span></div>\n      <div class="tile" data-type="bigip" draggable="true" title="F5 BIG-IP（LTM：仮想サーバー・プール・ヘルスモニター・SNAT・SSL オフロード・冗長化）をキャンバスへ"><svg viewBox="0 0 64 64" id="tileF5"></svg><b>BIG-IP</b><span>F5·LB</span></div>\n      <div class="tile" data-type="pavm" draggable="true" title="Palo Alto PA-VM（ゾーン・セキュリティポリシー・NAT・App-ID、設定は Commit で反映）をキャンバスへ"><svg viewBox="0 0 64 64" id="tilePan"></svg><b>Palo Alto</b><span>PA-VM</span></div>'),
    # httpd: LogFormat with %{X-Forwarded-For}i (BIG-IP / proxies insert X-Forwarded-For)
    ('svHttpLog(net,dv.id,"/var/log/httpd/access_log",req.from+" - - ["+svClf(L,Date.now())+"] \\""+(req.method||"GET")+" "+req.path+" HTTP/1.1\\" "+code+" "+(body.join("\\n").length||"-")+" \\"-\\" \\""+(req.ua||"curl/7.76.1")+"\\"");',
     'svHttpLog(net,dv.id,"/var/log/httpd/access_log",svHttpdLogLine(net,dv,req,code,body,L));'),
    # curl -b / --cookie and Cookie: headers reach the server (BIG-IP cookie persistence)
    ('"output":1,"header":1,"request":1,"data":1,"user":1,"cacert":1};', '"output":1,"header":1,"request":1,"data":1,"user":1,"cacert":1,"b":1,"cookie":1,"c":1,"cookie-jar":1};'),
    ('ua:svCurlUa(o,pc),hdrs:o.H,body:o.d!=null?String(o.d):null});', 'ua:svCurlUa(o,pc),hdrs:o.H,body:o.d!=null?String(o.d):null,cookie:svCurlCookie(o)});'),
    # 12/13: curl の古い経路（Web サーバーとして作っていない宛先）でつながらないとき、-w の %{http_code} は 000 を出す。タイムアウトの終了コードは 28
    (r'''Couldn't connect to server"; })()); return f.why==="acl"||f.why==="refused"?7:28; }''',
     r'''Couldn't connect to server"; })()); { const ow=typeof svCurlArgs==="function"?svCurlArgs(a).w:null; if(ow) io.out(String(ow).replace(/\\n/g,"\n").replace(/%\{http_code\}/g,"000").replace(/\n$/,"").split("\n")); } return f.why==="acl"||f.why==="refused"?7:28; }'''),
    # 12/13: kubectl get pods / deployments -o name（pod/NAME・deployment.apps/NAME だけを出す）
    ('''          if(fmt==="yaml"&&nm2){ const p=ps[0]; lines=lines.concat(lxText(ansToYaml({apiVersion:"v1",kind:"Pod",''',
     '''          if(fmt==="name"){ ps.forEach(function(p){ lines.push("pod/"+p.name); }); continue; }
          if(fmt==="yaml"&&nm2){ const p=ps[0]; lines=lines.concat(lxText(ansToYaml({apiVersion:"v1",kind:"Pod",'''),
    ('''          if(fmt==="yaml"&&nm2){ const d=ds[0]; lines=lines.concat(lxText(ansToYaml({apiVersion:"apps/v1",kind:"Deployment",''',
     '''          if(fmt==="name"){ ds.forEach(function(d){ lines.push("deployment.apps/"+d.metadata.name); }); continue; }
          if(fmt==="yaml"&&nm2){ const d=ds[0]; lines=lines.concat(lxText(ansToYaml({apiVersion:"apps/v1",kind:"Deployment",'''),
    # 12/13: kubectl exec pod/NAME（TYPE/NAME の形。get -o name の出力をそのまま渡せる）
    ('case "exec": { const di=a.indexOf("--"), name=w[1], cmd=',
     'case "exec": { const di=a.indexOf("--"), name=String(w[1]||"").replace(/^pods?\\//,""), cmd='),
    # 12/13: Pod の環境変数は起動したときの ConfigMap・Secret の値（あとで ConfigMap を変えても、動いている Pod の printenv は古いまま。rollout restart で新しい値）
    ('function k8sReconcile(net,dv){ const L=lxOf(dv), K=L.k8s; if(!K) return; const now=Date.now();',
     'function k8sReconcile(net,dv){ const L=lxOf(dv), K=L.k8s; if(!K) return; const now=Date.now(); (K.pods||[]).forEach(function(p){ if(!p.env0&&p.st==="Running"&&p.tmpl&&K.objs[p.ns]){ try{ p.env0=k8sEnv(K,p.ns,k8sCtrs(p.tmpl)[0]); }catch(e){} } });'),
    ('  /* Service */ Object.keys(K.objs).forEach(function(ns){ Object.keys(K.objs[ns].Service).forEach(function(n){ const S=K.objs[ns].Service[n]; S._ep=',
     '  (K.pods||[]).forEach(function(p){ if(!p.env0&&p.st==="Running"&&p.tmpl&&K.objs[p.ns]){ try{ p.env0=k8sEnv(K,p.ns,k8sCtrs(p.tmpl)[0]); }catch(e){} } });\n  /* Service */ Object.keys(K.objs).forEach(function(ns){ Object.keys(K.objs[ns].Service).forEach(function(n){ const S=K.objs[ns].Service[n]; S._ep='),
    ('KUBERNETES_SERVICE_PORT:"443"},k8sEnv(K,p.ns,c));',
     'KUBERNETES_SERVICE_PORT:"443"},(p.env0||k8sEnv(K,p.ns,c)));'),
    # 12/13: ip -br addr show eth0 は eth0 の行だけ。-4 なら lo の ::1 を出さない
    ('if(o.br){ io.out([padR("lo",17)+padR("UNKNOWN",15)+"127.0.0.1/8 ::1/128",padR("eth0",17)+padR(up?"UP":"DOWN",15)+(c.ip?c.ip+"/"+len+" ":"")]); return 0; }',
     'if(o.br){ const lo=padR("lo",17)+padR("UNKNOWN",15)+(f6?"::1/128":f4?"127.0.0.1/8 ":"127.0.0.1/8 ::1/128"), e0=padR("eth0",17)+padR(up?"UP":"DOWN",15)+(c.ip&&!f6?c.ip+"/"+len+" ":""); io.out(devF==="lo"?[lo]:devF?[e0]:[lo,e0]); return 0; }'),
    # 12/13: docker ps --filter name=X（名前に X を含むコンテナだけ）
    ('return all||args.indexOf("-aq")>=0||args.indexOf("-qa")>=0||c.state==="running"; }).sort(function(x,y){ return y.created-x.created; });',
     'return all||args.indexOf("-aq")>=0||args.indexOf("-qa")>=0||c.state==="running"; }).sort(function(x,y){ return y.created-x.created; }); { const fl=[]; args.forEach(function(x,i){ if((x==="--filter"||x==="-f")&&args[i+1]) fl.push(args[i+1]); else if(/^--filter=/.test(x)) fl.push(x.slice(9)); }); fl.forEach(function(f){ const m=/^name=(.*)$/.exec(f); if(!m) return; let re=null; try{ re=new RegExp(m[1]); }catch(e){} for(let i=cs.length-1;i>=0;i--){ if(!(re?re.test(cs[i].name):cs[i].name.indexOf(m[1])>=0)) cs.splice(i,1); } }); }'),
    # 12/13: FortiGate の show system sdwan などは、その config のかたまりだけを出す（それまでは全部の設定を出していた）
    ('  if(/^show( full-configuration)?$/.test(join)||/^show system/.test(join)||/^show firewall/.test(join)||/^show router/.test(join)) return fgtRunCfg(self.dev(d));',
     '  if(/^show( full-configuration)?$/.test(join)) return fgtRunCfg(self.dev(d));\n  if(/^show (system|firewall|router)( |$)/.test(join)){ var all=fgtRunCfg(self.dev(d)), rest=join.replace(/^show\\s+/,"").trim(), want="config "+rest, one=rest.indexOf(" ")<0, out=[], on=false; all.forEach(function(l){ var t=String(l).toLowerCase(); if(!on&&(t===want||(one&&t.indexOf(want+" ")===0))) on=true; if(on){ out.push(l); if(l==="end") on=false; } }); return out; }'),
    # 12/13: curl の古い経路（https など）でも -o /dev/null は本文を出さず、-w の %{http_code} は 200
    ('    io.out(zbx?["<!DOCTYPE html>"',
     '    (function(L){ const so=typeof svCurlArgs==="function"?svCurlArgs(a):{}; if(so.o!=="/dev/null") io.out(L); if(so.w) io.out(String(so.w).replace(/\\\\n/g,"\\n").replace(/%\\{http_code\\}/g,"200").replace(/\\n$/,"").split("\\n")); })(zbx?["<!DOCTYPE html>"'),
    # 12/13: mod_ssl を入れた httpd は 443 でも待ち受ける（ss に出す。ssl.conf の Listen 443 https）
    ('SV_TCP.httpd=function(dv){ const C=svHttpdRun(dv); return C?C.listen.filter(function(p){ return p!==443; }):[]; };',
     'SV_TCP.httpd=function(dv){ const C=svHttpdRun(dv); return C?C.listen.filter(function(p){ return p!==443; }).concat(lxHas(lxOf(dv),"mod_ssl")?[443]:[]):[]; };'),
    # 12/13 V12: SD-WAN エッジの commit。interface Tunnel（tunnel mode sdwan）は、tunnel source の sdwan interface（tunnel-interface）と組でないと commit できない
    #   （シスコの文書 218137 のメッセージ。物理 IF と既定ルートを先に commit し、Tunnel と sdwan を一緒に commit する順番）
    ('function sdwCommit(s){ if(!s.tx) s.tx={base:clone(s.c)}; if(cfgSig(s.tx.base)===cfgSig(s.c)) return ["% No modifications to commit."];',
     'function sdwTunPair(s){ const c=s.c, T=(c.sdw&&c.sdw.tifs)||{}; let bad=null; Object.keys(c.ifs||{}).sort(ifCmp).forEach(function(n){ const f=c.ifs[n]; if(bad||ifKind(n)!=="tun"||sdwPseudo(n)||!f||!f.tun||f.tun.mode!=="sdwan"||!f.tun.src||ip2n(f.tun.src)!=null) return;\n'
     '    if(!(T[f.tun.src]&&T[f.tun.src].on)) bad="Tunnel interface doesn\'t have corresponding sdwan "+f.tun.src+" interface."; }); return bad; }\n'
     'function sdwCommit(s){ if(!s.tx) s.tx={base:clone(s.c)}; if(cfgSig(s.tx.base)===cfgSig(s.c)) return ["% No modifications to commit."]; { const tp=sdwTunPair(s); if(tp) return [tp]; }'),
    ('<li>エッジ（C8300）：<code>config-transaction</code> → <code>system</code>・<code>interface Tunnel</code>（tunnel mode sdwan）・<code>sdwan</code>（tunnel-interface・color）・<code>vrf definition</code> → <code>commit</code></li>',
     '<li>エッジ（C8300）：<code>config-transaction</code> → <code>system</code>・WAN 側のインターフェースと既定ルート → <code>commit</code> → <code>interface Tunnel</code>（tunnel mode sdwan）と <code>sdwan</code>（tunnel-interface・color）を一緒に → <code>commit</code> → <code>vrf definition</code>・LAN 側 → <code>commit</code>（Tunnel と sdwan の tunnel-interface は組で、片方だけでは commit できません）</li>'),
    ('③ エッジ：config-transaction\\n　system・Tunnel・sdwan・vrf 10\\n　→ commit',
     '③ エッジ：config-transaction\\n　system・WAN の IF・既定ルート\\n　→ commit\\n　Tunnel と sdwan → commit\\n　vrf 10・LAN → commit'),
    ('"③ エッジ 4 台：config-transaction","　→ commit"',
     '"③ エッジ 4 台：config-transaction","　WAN の IF・既定ルート → commit","　Tunnel と sdwan → commit","　LAN・OSPF → commit"'),
    ('エッジ（IOS XE コントローラーモード）：config-transaction → system（system-ip・site-id・organization-name・vbond）→ interface TunnelN',
     'エッジ（IOS XE コントローラーモード）：config-transaction → system（system-ip・site-id・organization-name・vbond）→ WAN 側のインターフェースと既定ルート → commit → interface TunnelN'),
    # 12/13 V12: ISE の pxGrid（Deployment のノードのペルソナ）。無効なら TCP 8910・5222 を待ち受けず、Catalyst Center との連携が FAILED。
    #   保存データに pxOff は無いので、今までどおり有効のまま
    ('if(port===443||port===22||port===8910) return "ok"; if(port===9060) return dv.sda.ise.ers?"ok":"refused"; return "refused"; }; })();',
     'if(port===443||port===22) return "ok"; if(port===8910||port===5222) return dv.sda.ise.pxOff?"refused":"ok"; if(port===9060) return dv.sda.ise.ers?"ok":"refused"; return "refused"; }; })();'),
    ('  const pn=sdaPxName(C); let px=(S.px||[]).find(function(p){ return p.name===pn; });',
     '  const g=this.flow(cid,ip,8910,false); if(!g.ok) return {st:"FAILED",msg:"pxGrid（TCP 8910）に接続できません。ISE の Administration → System → Deployment でノードの pxGrid を有効にします"};\n'
     '  const pn=sdaPxName(C); let px=(S.px||[]).find(function(p){ return p.name===pn; });'),
    ('apHint("このノードで動かすサービス。機器ログインの TACACS+（TCP 49）は Device Admin Service を有効にしたときだけ待ち受けます。")+',
     'apHint("このノードで動かすサービス（ペルソナ）。機器ログインの TACACS+（TCP 49）は Device Admin Service を、Catalyst Center などとの連携に使う pxGrid（TCP 8910・5222）は pxGrid を有効にしたときだけ待ち受けます。")+'
     '\'<div class="ap-form"><label class="ap-chk"><input type="checkbox" data-c="pxOn"\'+(S.pxOff?"":" checked")+\'> pxGrid</label></div>\'+'),
    ('if(t.dataset.c==="tacOn"){',
     'if(t.dataset.c==="pxOn"){ const dv=iseDev(); dv.sda.ise.pxOff=!t.checked; scheduleSave(); App.net.recompute(); sdaRender(); renderDevPane(); toast(t.checked?"pxGrid を有効にしました（TCP 8910・5222）":"pxGrid を無効にしました"); return; } if(t.dataset.c==="tacOn"){'),
    # 12/13 V12: Catalyst Center の ISE の登録画面のメニューの場所（System → Settings → External Services → Authentication and Policy Servers）と前提
    ('["System","Settings","Authentication and Policy Servers"]', '["System","Settings","External Services","Authentication and Policy Servers"]'),
    ('h+=apHint("ISE を登録します。共有シークレットは機器と ISE の RADIUS のキー、ユーザー名・パスワードは ISE の管理者（ERS API）。登録すると ISE の pxGrid に Catalyst Center のクライアントができるので、ISE 側で承認すると ACTIVE になります。");',
     'h+=apHint("ISE を登録します。共有シークレットは機器と ISE の RADIUS のキー、ユーザー名・パスワードは ISE の管理者（Super Admin のグループのユーザー。ERS API で使います）。先に ISE で ERS と pxGrid を有効にしておきます。Catalyst Center と ISE のあいだは TCP 443（HTTPS）・9060（ERS）・8910 と 5222（pxGrid）を通します。登録すると ISE の pxGrid に Catalyst Center のクライアントができるので、ISE 側で承認すると ACTIVE になります。実機ではさらに、ISE の証明書（SAN に ISE の IP アドレスか FQDN）と ISE の FQDN の入力が要ります（サンドボックスでは省略）。");'),
    ('は System → Settings → Authentication and Policy Servers に登録されていません', 'は System → Settings → External Services → Authentication and Policy Servers に登録されていません'),
    ('ISE は先に System → Authentication and Policy Servers で登録します。', 'ISE は先に System → Settings → External Services → Authentication and Policy Servers で登録します。'),
    ('（System → Authentication and Policy Servers：', '（System → Settings → External Services → Authentication and Policy Servers：'),
    ('ISE：Administration → System（ERS を有効）', 'ISE：Administration → System（Deployment で pxGrid が有効か確かめ、ERS を有効）'),
    # 12/19 V14: tcpdump のフィルターに arp（ARP だけ）。ip は ARP を含めない
    ('    if(k==="icmp"||k==="tcp"||k==="udp"){ i++; return function(f){ return (f.pkt||{}).proto===k; }; }',
     '    if(k==="arp"){ i++; return function(f){ return !!f.arp; }; }\n    if(k==="icmp"||k==="tcp"||k==="udp"){ i++; return function(f){ return (f.pkt||{}).proto===k; }; }'),
    ('} return function(){ return true; }; }\n    if(k==="vlan")', '} return function(f){ return !f.arp; }; }\n    if(k==="vlan")'),
    # 12/19 V14: PC の arp -d（arp -d *）で ARP の表を消す（Windows と同じく何も表示しない）
    ('  if(cmd==="arp"){\n    const rt=net.r(this.id), ks=Object.keys(rt.arp);',
     '  if(cmd==="arp"){\n    if(/^-d$/i.test(t[1]||"")){ net.r(this.id).arp={}; this.print([""]); return; }\n    const rt=net.r(this.id), ks=Object.keys(rt.arp);'),
    # 12/19 V15: Ansible の画面表示を本物（ansible-core 2.14 の default コールバック）に合わせる
    #  -v は 1 行の JSON（-vvv と debug・assert は字下げ）、結果から failed・skipped を出さない、no_log の伏せ字は changed を残す
    ('function ansPretty(r){ const o={}; Object.keys(r).forEach(function(k){ if(k[0]!=="_"&&!(r._show&&k==="changed")) o[k]=r[k]; });',
     'function ansPretty(r){ const o={}; Object.keys(r).forEach(function(k){ if(k[0]!=="_"&&k!=="failed"&&k!=="skipped"&&!(r._show&&k==="changed")) o[k]=r[k]; });'),
    ('function ansOneLine(r){ const o={}; Object.keys(r).forEach(function(k){ if(k[0]!=="_") o[k]=r[k]; });',
     'function ansOneLine(r){ const o={}; Object.keys(r).forEach(function(k){ if(k[0]!=="_"&&k!=="failed"&&k!=="skipped") o[k]=r[k]; });'),
    ('      if(r.failed){ ctx.out((items?"failed: ["+h+"]"+lbl+" => ":"fatal: ["+h+"]: FAILED! => ")+ansOneLine(NL?{censored:CEN}:r));',
     '      const DJ=function(x){ return (x._show||x._vb||o.verbose>2)?ansPretty(x):ansOneLine(x); };\n      if(r.failed){ ctx.out((items?"failed: ["+h+"]"+lbl+" => ":"fatal: ["+h+"]: FAILED! => ")+(NL?ansOneLine({censored:CEN,changed:!!r.changed}):DJ(r)));'),
    ('      const st=r.changed?"changed":"ok", show=r._show||o.verbose>0||(o.diff&&r.changed&&r.updates);\n      if(show) ctx.out(st+": ["+h+"]"+lbl+" => "+(NL?ansPretty({censored:CEN,changed:r.changed}):o.verbose>0||r._show?ansPretty(r):ansPretty({changed:r.changed,updates:r.updates})));',
     '      const st=r.changed?"changed":"ok", show=r._show||r._vb||o.verbose>0||(o.diff&&r.diff);\n      if(show) ctx.out(st+": ["+h+"]"+lbl+" => "+(NL?DJ({censored:CEN,changed:r.changed}):DJ(r)));'),
    ('    if(fin.skipped){ if(!items) ctx.out("skipping: ["+h+"]"); R[h].skipped++; continue; }',
     '    if(fin.skipped){ if(!items) ctx.out("skipping: ["+h+"]"+(o.verbose>0?" => "+(o.verbose>2?ansPretty:ansOneLine)({changed:false,skip_reason:fin.skip_reason||"Conditional result was False"}):"")); R[h].skipped++; continue; }'),
    #  assert は quiet でなければいつも結果を表示する（成功は All assertions passed、失敗は字下げした JSON）
    ('if(!ok) return {failed:true,changed:false,assertion:that[i],evaluated_to:false,msg:A.fail_msg||A.msg||"Assertion failed"}; } return {changed:false,msg:A.success_msg||"All assertions passed",_show:!!A.success_msg}; }',
     'if(!ok) return {failed:true,changed:false,assertion:that[i],evaluated_to:false,msg:A.fail_msg||A.msg||"Assertion failed",_vb:!ansTruthy(A.quiet)}; } return {changed:false,msg:A.success_msg||"All assertions passed",_vb:!ansTruthy(A.quiet)}; }'),
    #  PLAY RECAP は流れたホストだけを名前の順に（serial で止まって流れなかったホストは出ない）
    ('Object.keys(R).forEach(function(h){ io.out(ansRecapLine(h,R[h])); if(R[h].failed) code=code||2; if(R[h].unreachable) code=code||4; });',
     'Object.keys(R).filter(function(h){ const x=R[h]; return x.ok+x.failed+x.unreachable+x.skipped+x.ignored>0; }).sort().forEach(function(h){ io.out(ansRecapLine(h,R[h])); if(R[h].failed) code=code||2; if(R[h].unreachable) code=code||4; });'),
    #  ios_config の backup のファイル名は <ホスト>_config.<年-月-日@時:分:秒>（ansible.netcommon と同じ）
    ('if(A&&A.backup&&!check){ const d=lxIsoTs(ctx.L).replace(/[-:]/g,"").replace(" ","@"), p=ansPath(ctx,"backup/"+h+"_config."+d.slice(0,8)+"@"+d.slice(9)); lxWrite(net,ctx.sh.dv,p,ansRunCfg(net,td,td.cfg).join("\\n")+"\\n"); r.backup_path=p; }',
     'if(A&&A.backup){ const ts=lxIsoTs(ctx.L), sn=ansPath(ctx,"backup/"+h+"_config"), p=sn+"."+ts.replace(" ","@"); lxWrite(net,ctx.sh.dv,p,ansRunCfg(net,td,td.cfg).join("\\n")+"\\n"); r.backup_path=p; r.filename=h+"_config."+ts.replace(" ","@"); r.shortname=sn; r.date=ts.slice(0,10); r.time=ts.slice(11); r.changed=true; }'),
    #  （バックアップは --check でも書き、書いたら changed になる：ansible.netcommon の network アクションと同じ）
    #  -v を付けると最初に使う ansible.cfg を表示する
    ('lxCmd("ansible-playbook",function(sh,a,io){ if(!ansNeed(sh,io,"ansible-playbook")) return 127; const o=ansParseOpts(a); if(!o.rest.length){',
     'function ansUsing(sh,o,io){ if(o.verbose>0){ const c=ansCfg(sh); io.out(c.path?"Using "+c.path+" as config file":"No config file found; using defaults"); } }\nlxCmd("ansible-playbook",function(sh,a,io){ if(!ansNeed(sh,io,"ansible-playbook")) return 127; const o=ansParseOpts(a); if(o.rest.length) ansUsing(sh,o,io); if(!o.rest.length){'),
    ('  const o=ansParseOpts(a); return ansAsk(sh,o,function(){ return ansAdhoc(sh,o,io); }); });',
     '  const o=ansParseOpts(a); if(o.rest.length) ansUsing(sh,o,io); return ansAsk(sh,o,function(){ return ansAdhoc(sh,o,io); }); });'),
    #  Jinja のフィルター：min・max・difference・intersect・union、select・reject・selectattr・rejectattr の比べ方（gt・ge・lt・le など）
    ('    case "selectattr": return v.filter(function(x){ return a.length<3?ansTruthy(x[a[0]]):a[1]==="equalto"||a[1]==="=="?x[a[0]]===a[2]:x[a[0]]!==a[2]; });',
     '    case "select": case "reject": case "selectattr": case "rejectattr": { const at=f.slice(-4)==="attr", t=at?a[1]:a[0], arg=at?a[2]:a[1], neg=f[0]==="r"; return v.filter(function(x){ const y=at?x[a[0]]:x; const ok=t==null?ansTruthy(y):ansJTest(y,t,arg); return neg?!ok:ok; }); }\n'
     '    case "min": case "max": { if(!v.length) return ANS_UNDEF; return v.reduce(function(m,x){ return (f==="max"?x>m:x<m)?x:m; }); }\n'
     '    case "difference": return v.filter(function(x,i){ return !ansHas(a[0],x)&&ansIdx(v,x)===i; }); case "intersect": return v.filter(function(x,i){ return ansHas(a[0],x)&&ansIdx(v,x)===i; });\n'
     '    case "union": return v.concat(a[0]||[]).filter(function(x,i,all){ return ansIdx(all,x)===i; });'),
    ('function ansFilter(f,v,a,nm){ const U=v===ANS_UNDEF;',
     'function ansEq(x,y){ return x===y||(x!=null&&y!=null&&typeof x==="object"&&typeof y==="object"&&JSON.stringify(arSortX(x))===JSON.stringify(arSortX(y))); }\n'
     'function arSortX(x){ if(Array.isArray(x)) return x.map(arSortX); if(x&&typeof x==="object"){ const o={}; Object.keys(x).sort().forEach(function(k){ o[k]=arSortX(x[k]); }); return o; } return x; }\n'
     'function ansIdx(l,x){ for(let i=0;i<(l||[]).length;i++){ if(ansEq(l[i],x)) return i; } return -1; }\n'
     'function ansHas(l,x){ return ansIdx(l,x)>=0; }\n'
     'function ansJTest(y,t,arg){ switch(t){ case "equalto": case "eq": case "==": case "sameas": return ansEq(y,arg); case "ne": case "!=": return !ansEq(y,arg);\n'
     '  case "gt": case ">": return y>arg; case "ge": case ">=": return y>=arg; case "lt": case "<": return y<arg; case "le": case "<=": return y<=arg;\n'
     '  case "in": return Array.isArray(arg)?ansHas(arg,y):typeof arg==="string"?arg.indexOf(y)>=0:!!(arg&&Object.prototype.hasOwnProperty.call(arg,y));\n'
     '  case "defined": return y!==ANS_UNDEF&&y!==undefined; case "undefined": return y===ANS_UNDEF||y===undefined; case "none": return y==null; case "number": return typeof y==="number"; case "string": return typeof y==="string";\n'
     '  case "even": return y%2===0; case "odd": return y%2===1; case "divisibleby": return y%arg===0; }\n'
     '  throw AnsErr("template error: no test named \'"+t+"\'"); }\n'
     'function ansFilter(f,v,a,nm){ const U=v===ANS_UNDEF;'),
    #  ansible-vault edit・create：vi で開き、保存すると暗号化して書く（edit は同じパスワードで暗号化し直す）
    ('  if(sub==="create"||sub==="edit"||sub==="encrypt_string"){ io.err("ERROR! このシミュレーターでは ansible-vault "+sub+" を省略しています（vi で平文のファイルを書いてから ansible-vault encrypt します）"); return 1; }',
     '  if(sub==="encrypt_string"){ io.err("ERROR! このシミュレーターでは ansible-vault encrypt_string を省略しています（ファイルごと暗号化します）"); return 1; }\n'
     '  if((sub==="edit"||sub==="create")&&files.length){ const p0=lxNorm(files[0],sh.cwd), t0=lxRead(sh.net,sh.dv,p0), tmp="/root/.ansible/tmp/ansible-local-"+(1000+(h32(p0)%9000))+"a"+hex(h32(p0+"t"),6)+"/tmp"+hex(h32(p0+"f"),8).slice(0,8)+(/\\.ya?ml$/.test(p0)?p0.slice(p0.lastIndexOf(".")):"");\n'
     '    if(sub==="create"&&t0!=null){ io.err("ERROR! "+files[0]+" exists, please use \'edit\' instead"); return 1; }\n'
     '    if(sub==="edit"&&t0==null){ io.err("ERROR! [Errno 2] No such file or directory: \'"+files[0]+"\'"); return 1; }\n'
     '    if(sub==="edit"&&!vaultIs(t0)){ io.err("ERROR! input is not vault encrypted data. "+files[0]+" is not a vault encrypted file for "+files[0]); return 1; }\n'
     '    return new Promise(function(res){ const fin=function(c){ if(sh.net.onChange) sh.net.onChange(sh.id); res(c); };\n'
     '      const open=function(pw,text){ lxEdit(sh,tmp,text,function(saved){ if(saved!=null&&(sub==="create"||saved!==text)) lxWrite(sh.net,sh.dv,p0,vaultEnc(saved,pw)); fin(0); }); };\n'
     '      const getPw=function(fn){ if(pwFile){ const t=lxRead(sh.net,sh.dv,lxNorm(pwFile,sh.cwd)); if(t==null){ sh.print("ERROR! The vault password file "+lxNorm(pwFile,sh.cwd)+" was not found"); fin(1); return; } fn(String(t).split("\\n")[0].trim()); return; }\n'
     '        if(sub==="create"){ sh.ask("New Vault password: ",function(p1){ sh.ask("Confirm New Vault password: ",function(p2){ if(p1!==p2){ sh.print("ERROR! Passwords do not match"); fin(1); return; } if(!p1){ sh.print("ERROR! A password is required to use Ansible\'s Vault"); fin(1); return; } fn(p1); },true); sh.pend.cancel=function(){ fin(130); }; },true); sh.pend.cancel=function(){ fin(130); }; return; }\n'
     '        sh.ask("Vault password: ",function(p){ fn(p); },true); sh.pend.cancel=function(){ fin(130); }; };\n'
     '      getPw(function(pw){ if(sub==="create"){ open(pw,""); return; } const d=vaultDec(t0,pw); if(d==null){ sh.print("ERROR! Decryption failed (no vault secrets were found that could decrypt) on "+files[0]+" for "+files[0]); fin(1); return; } open(pw,d); }); }); }'),
    #  変数の中の {{ }} は使うときに展開する（タスクの vars: want: "{{ ... }}" など。Ansible の遅延評価）
    ('lastName=t.v; return Object.prototype.hasOwnProperty.call(V,t.v)?V[t.v]:ANS_UNDEF; }',
     'lastName=t.v; return Object.prototype.hasOwnProperty.call(V,t.v)?ansLazy(V[t.v],V):ANS_UNDEF; }'),
    ('function ansFilter(f,v,a,nm){ const U=v===ANS_UNDEF;',
     'function ansLazy(x,V){ const need=typeof x==="string"?x.indexOf("{{")>=0:(x&&typeof x==="object"&&JSON.stringify(x).indexOf("{{")>=0); if(!need) return x; ansLazy.d=(ansLazy.d||0)+1; try{ return ansLazy.d>20?x:ansT(x,V); } finally{ ansLazy.d--; } }\n'
     'function ansFilter(f,v,a,nm){ const U=v===ANS_UNDEF;'),
    #  ios_config の結果に saved のキーはない。banners は送るコマンドがあるときだけ（変わらないときは changed だけ）
    ('const r={changed:changed,banners:{}}; if(cmds.length){ r.commands=cmds; r.updates=cmds; } if(saved) r.saved=true;', 'const r={changed:changed}; if(cmds.length){ r.banners={}; r.commands=cmds; r.updates=cmds; }'),
    #  テンプレートを作るときの B.lx では cron を回さない（cron の見回りでシェルが待ちになり、git add・git commit が流れないことがあった：お題 201-2）
    ('Builder.prototype.lx=function(id,lines){ const s=new LxShell(this.net,id,{remote:true}); s.silent=true; s.noHist=true; lines.forEach(function(l){ s.submit(l); let g=0; while(s.pend&&g++<3) s.submit("y"); }); };',
     'Builder.prototype.lx=function(id,lines){ const s=new LxShell(this.net,id,{remote:true}); s.silent=true; s.noHist=true; const ct=lxCronTick; lxCronTick=function(){ return []; }; try{ lines.forEach(function(l){ s.submit(l); let g=0; while(s.pend&&g++<3) s.submit("y"); }); } finally{ lxCronTick=ct; } };'),
    #  Linux の ping：ACL で落とされたとき（ICMP の到達不能 code 13）は Packet filtered（iputils と同じ）
    ('      else if(!r.ok&&r.unreach){ io.out("From "+n2ip(r.unreachFrom||0)+" icmp_seq="+(i+1)+" Destination Net Unreachable"); } }',
     '      else if(!r.ok&&r.unreach){ io.out("From "+n2ip(r.unreachFrom||0)+" icmp_seq="+(i+1)+" "+(r.fw&&r.fw.why==="acl"?"Packet filtered":"Destination Net Unreachable")); } }'),
    #  サブモード（config-if など）で打ったコマンドが上のモードでも受け付けられなかったとき（Invalid input など）は、モードを変えない（本物の IOS と同じ。
    #  これまでは config に落ちていたので、まちがった interface のあとの行が config で打たれていた。本物では前の interface のまま続く）
    ('    if(useMode!==mode&&!forceMode&&!(XMODES[mode]&&XMODES[mode].keep&&XMODES[mode].keep.indexOf(useMode)>=0)){ if(useMode==="PM"||useMode==="K2KR"||useMode==="VRFD"){ this.mode=useMode; this.pcls=null; } else if(XMODES[useMode]){ this.mode=useMode; } else { this.mode="G"; this.ifs=[]; this.pid=null; } }',
     '    const prevSt={mode:this.mode,ifs:this.ifs,pid:this.pid,pcls:this.pcls};\n    if(useMode!==mode&&!forceMode&&!(XMODES[mode]&&XMODES[mode].keep&&XMODES[mode].keep.indexOf(useMode)>=0)){ if(useMode==="PM"||useMode==="K2KR"||useMode==="VRFD"){ this.mode=useMode; this.pcls=null; } else if(XMODES[useMode]){ this.mode=useMode; } else { this.mode="G"; this.ifs=[]; this.pid=null; } }'),
    ('    if(out!=null){ const L=Array.isArray(out)?out:String(out).split("\\n"); this.print(filt?applyFilter(L,filt):L); }\n    return;\n  }\n  if(res.st==="amb")',
     '    if(out!=null){ const L=Array.isArray(out)?out:String(out).split("\\n"); if(useMode!==mode&&!forceMode&&L.some(function(x){ return /^% (Invalid input detected|Incomplete command|Ambiguous command)/.test(String(x)); })) Object.assign(this,prevSt); this.print(filt?applyFilter(L,filt):L); }\n    return;\n  }\n  if(res.st==="amb")'),
    # 12/23 V17: ARP の古い情報（機器を入れ替えたあと、FW の NAT・VIP のアドレスに前の MAC が残る）と、ARP 要求での書きかえ（RFC 826）
    ('    var rt=this.r(cur), ak=f.ifn+"|"+n2ip(f.nh);\n    if(!rt.arp[ak]||rt.arp[ak].mac!==tgt.mac){ miss=true; if(opt.learn){ rt.arp[ak]={mac:tgt.mac,t:Date.now(),ip:f.nh,ifn:f.ifn};',
     '    var rt=this.r(cur), ak=f.ifn+"|"+n2ip(f.nh);\n    if(this.arpStale){ var sx=this.arpStale(cur,f.ifn,f.nh,tgt,rt,ak); if(sx){ anim.push({a:cur,b:null}); return R({ok:false,why:"arpstale",at:cur,staleMac:sx.mac}); } }\n    if(!rt.arp[ak]||rt.arp[ak].mac!==tgt.mac){ miss=true; if(opt.learn){ if(this.arpMerge&&e.ip!=null) this.arpMerge(e.seg,e.ip,macOf(cur,f.ifn.split(".")[0]),cur); rt.arp[ak]={mac:tgt.mac,t:Date.now(),ip:f.nh,ifn:f.ifn};'),
    ('arp:"ARP が解決できない",down:"インターフェースがダウン","noroute-src"', 'arp:"ARP が解決できない",arpstale:"ARP テーブルに入れ替える前の機器の MAC が残っている",down:"インターフェースがダウン","noroute-src"'),
    # 12/23 V17: ルーターのサブインターフェース（Gi0/1.20）は物理ポートのケーブルを通る。ルーター オン ア スティックの出口の区間も記録する（アニメーション、iperf・QoS のリンク速度）
    ('  var V=this.view, self=this, first=this.linkAt(from,fromIf), last=this.linkAt(to,toIf);\n  if(!first){',
     '  var V=this.view, self=this, first=this.linkAt(from,fromIf), last=this.linkAt(to,toIf);\n  if(!first&&fromIf&&fromIf.indexOf(".")>0) first=this.linkAt(from,fromIf.split(".")[0]);\n  if(!last&&toIf&&toIf.indexOf(".")>0) last=this.linkAt(to,toIf.split(".")[0]);\n  if(!first){'),
    # 12/23 V17: Web サーバーのアクセスログの送信元は、サーバーに届いたときのアドレス（途中の NAT のあと）
    ('from:q.from||(self?"127.0.0.1":n2ip(me||0))', 'from:q.from||(self?"127.0.0.1":n2ip(f&&f.seenSrc!=null?f.seenSrc:(me||0)))'),
    # 12/23 V17: FortiOS 7.4.4 のビルド番号は 2662（リリースノート）。get system status の 1 行目の形も本物に合わせる
    ('"Version: FortiGate-100F v7.4.4,build2573"', '"Version: FortiGate-100F v7.4.4,build2662,240514 (GA.F)"'),
    # 12/23 V17: FortiGate の static ルートは set dst がなければ 0.0.0.0/0（本物の初期値）
    ('if(!r.dst||!r.gateway) return;\n    c.routes.push({net:n2ip(band(ip2n(r.dst.ip),ip2n(r.dst.mask))),mask:r.dst.mask,',
     'if(!r.gateway) return; var dst0=r.dst||{ip:"0.0.0.0",mask:"0.0.0.0"};\n    c.routes.push({net:n2ip(band(ip2n(dst0.ip),ip2n(dst0.mask))),mask:dst0.mask,'),
    # 12/23 V19: vlistStr があとの機能で上書きされ、null（全部）が空・[]（none）も空になっていた → trunk の表示と設定の行
    ('T.forEach(function(n){ const o=V.oper[s.id+"|"+n]; L.push(padR(shortIf(n),12)+vlistStr(o.allow)); });',
     'T.forEach(function(n){ const o=V.oper[s.id+"|"+n]; L.push(padR(shortIf(n),12)+(o.allow==null?"1-4094":o.allow.length?vlistStr(o.allow):"none")); });'),
    ('if(f.sw.allow!=null) L.push(" switchport trunk allowed vlan "+vlistStr(f.sw.allow));',
     'if(f.sw.allow!=null) L.push(" switchport trunk allowed vlan "+(f.sw.allow.length?vlistStr(f.sw.allow):"none"));'),
    # V39 ①：その通信で ARP の表になかった次ホップに印（シミュレーションモードで ARP の要求と応答を出す）
    ('if(!rt.arp[ak]||rt.arp[ak].mac!==tgt.mac){ miss=true; if(opt.learn){', 'var arpNew=false; if(!rt.arp[ak]||rt.arp[ak].mac!==tgt.mac){ miss=true; arpNew=true; if(opt.learn){'),
    ('hops.push({d:tgt.d,inIf:tgt.n,inIp:tgt.ip,from:cur,outIf:f.ifn,nh:f.nh,pkt:cpk(pkt)});', 'hops.push({d:tgt.d,inIf:tgt.n,inIp:tgt.ip,from:cur,outIf:f.ifn,nh:f.nh,pkt:cpk(pkt),arpNew:arpNew});'),
    # 12/27 ASA・FTD は TTL を既定で減らさない（add_asa_ttl.js の asaTtlKeep）
    ('const K={"conn-max":"max","embryonic-conn-max":"emb","per-client-max":"pcmax","per-client-embryonic-max":"pcemb"};', 'const K={"conn-max":"max","embryonic-conn-max":"emb","per-client-max":"pcmax","per-client-embryonic-max":"pcemb"};\n  if(t.length===1&&t[0]==="decrement-ttl"){ if(neg) delete X.decttl; else X.decttl=true; if(!Object.keys(X).length) delete C.set; changed(s); return; }'),
    ('w.push("per-client-embryonic-max "+X.pcemb); L.push("  set connection "+w.join(" ")); }', 'w.push("per-client-embryonic-max "+X.pcemb); if(w.length) L.push("  set connection "+w.join(" ")); if(X.decttl) L.push("  set connection decrement-ttl"); }'),
    ('L.push("      Set connection policy: "+w.join(" "),', 'if(w.length) L.push("      Set connection policy: "+w.join(" "),'),
    ('for(var j=1;j<h;j++){ if(self.isRouter(self.dev(H[j].d))) t--; } return t; };', 'for(var j=1;j<h;j++){ if(self.isRouter(self.dev(H[j].d))&&!(typeof asaTtlKeep==="function"&&asaTtlKeep(self,H[j].d,H[j].pkt))) t--; } return t; };'),
    ('ttl:(isHost(end.type)?128:255)-Math.max(0,rv.hops.length-2)};', 'ttl:(isHost(end.type)?128:255)-(typeof asaTtlHops==="function"?asaTtlHops(this,rv):Math.max(0,rv.hops.length-2))};'),
    ('ttl:64-Math.max(0,rv.hops.length-2)};', 'ttl:64-(typeof asaTtlHops==="function"?asaTtlHops(this,rv,true):Math.max(0,rv.hops.length-2))};'),
    ('if(hp.mpls&&!(fw.ok&&i===fw.hops.length-1)){ var by=this.dev(hp.mpls.by); if(by&&by.cfg.mplsNoTtl) continue; }', 'if(!(fw.ok&&i===fw.hops.length-1)&&typeof asaTtlKeep==="function"&&asaTtlKeep(this,h.d,hp)) continue;\n    if(hp.mpls&&!(fw.ok&&i===fw.hops.length-1)){ var by=this.dev(hp.mpls.by); if(by&&by.cfg.mplsNoTtl) continue; }'),
    # 12/27 V42 IOS のゾーンベース FW（add_mv.js の zbfCheck）：出口を決めたあと、NAT の前
    ('      if(t>0&&this.natIf(cur,f.ifn,"outside")&&this.natIf(cur,inIf,"inside")) pkt=this.natOut(cur,pkt,f.ifn,ctx,opt.learn);',
     '      if(t>0&&this.zbfCheck){ var zq=this.zbfCheck(cur,inIf,f.ifn,pkt,ctx,opt,hits); if(zq){ if(zq.notes&&zq.notes.length){ var h3=hops[hops.length-1]; h3.fwn=(h3.fwn||[]).concat(zq.notes); } if(zq.drop) return R({ok:false,why:"fw",at:cur,fwmsg:zq.msg}); } }\n      if(t>0&&this.natIf(cur,f.ifn,"outside")&&this.natIf(cur,inIf,"inside")) pkt=this.natOut(cur,pkt,f.ifn,ctx,opt.learn);'),
    ('for(var i=1;i<fw.hops.length;i++){ var h=fw.hops[i], last=fw.ok&&i===fw.hops.length-1, rep=last?dst:h.inIp;', 'for(var i=1;i<fw.hops.length;i++){ var h=fw.hops[i], last=fw.ok&&i===fw.hops.length-1, rep=last?dst:h.inIp; if(!last&&typeof asaTtlKeep==="function"&&asaTtlKeep(this,h.d,null,true)) continue;'),
]

ENG_MARK = "/* =====================================================================\n   CCNP Lab — guided labs"
GUI_MARK = "/* ---------------- boot ---------------- */"


def rd(n):
    p = os.path.join(HERE, n)
    return open(p, encoding="utf8").read() if os.path.exists(p) else None


def build(out_name="sandbox.html"):
    base = rd("base_v38.html")
    for old, new in PATCHES:
        c = base.count(old)
        if c != 1:
            sys.exit("patch matched %d times: %r" % (c, old[:80]))
        base = base.replace(old, new)
    i = base.index(ENG_MARK)
    j = base.index(GUI_MARK)
    eng = [rd(n) for n in ENGINE]
    gui = [rd(n) for n in GUI]
    if os.environ.get("TEST"):
        gui.append(rd("test_hook.js"))
    eng = "\n".join(x for x in eng if x)
    gui = "\n".join(x for x in gui if x)
    out = base[:i] + eng + ("\n" if eng else "") + base[i:j] + gui + ("\n" if gui else "") + base[j:]
    open(os.path.join(HERE, out_name), "w", encoding="utf8").write(out)
    print(out_name, len(out.encode("utf8")), "bytes")


if __name__ == "__main__":
    build(os.environ.get("OUTHTML", "sandbox.html"))
    if not os.environ.get("NOTEST"):
        os.environ["TEST"] = "1"
        build("sandbox_test.html")
