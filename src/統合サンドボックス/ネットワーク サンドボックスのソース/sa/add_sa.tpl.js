/* =====================================================================
   Sandbox V15 — お題 213 安全に変更を流す（お題 199 の完成形から）と、お題 214 障害対応 101（安全な自動化）
   SA_SNAP は sa/run_sa213.py が書く out/sa/snap213.json（お題 213 を解答例どおりに仕上げた状態）。
   gen_sa.py が埋め込む — do not edit add_sa.js by hand（sa/add_sa.tpl.js を直して python3 sa/gen_sa.py）
   ===================================================================== */
const SA_SNAP=__SNAP__;
const SA_PW="Vault#Pass1", SA_DIR="/root/netops", SA_SATO="Hanako Sato <hanako@minato.local>", SA_TARO="Taro Minato <taro@minato.local>";
function tsSaBase(B){ const S=JSON.parse(JSON.stringify(SA_SNAP)), D=B.net.data;
  S.devs.forEach(function(d){ D.devs.push(d); }); S.links.forEach(function(l){ D.links.push(l); });
  Object.keys(S).forEach(function(x){ if(x==="devs"||x==="links") return; if(x==="seq") D.seq=Math.max(D.seq||0,S.seq||0); else D[x]=S[x]; });
  saAge(B); B.net.recompute(); }
/* お題 213 の作業（コミットとバックアップ）を 3 日前の午後のことにする（障害のコミットより前になるように） */
function saAge(B){ const L=lxOf(B.net.dev("auto1")), R=L.git[SA_DIR], old={}; JSON.parse(JSON.stringify(AUTO_SNAP["199"])).devs.forEach(function(d){ const g=d.cfg&&d.cfg.lx&&d.cfg.lx.git&&d.cfg.lx.git[SA_DIR]; if(g) Object.keys(g.commits).forEach(function(k){ old[k]=1; }); });
  const nw=Object.keys(R.commits).filter(function(k){ return !old[k]; }).map(function(k){ return R.commits[k]; }).sort(function(a,b){ return a.t-b.t; }); if(!nw.length) return;
  const d=new Date(); d.setDate(d.getDate()-3); d.setHours(14,10,0,0); const last0=nw[nw.length-1].t;
  nw.forEach(function(c,i){ c.t=d.getTime()+i*26*60000+((i*17)%50+5)*1000; });
  const delta=nw[nw.length-1].t+12*60000-last0, pad=function(n){ return (n<10?"0":"")+n; };
  Object.keys(L.fs).forEach(function(p){ const m=/^(\/root\/netops\/backup\/\w+_config\.)(\d{4})-(\d\d)-(\d\d)@(\d\d):(\d\d):(\d\d)$/.exec(p); if(!m) return;
    const x=new Date(Date.UTC(+m[2],+m[3]-1,+m[4],+m[5],+m[6],+m[7])+delta), q=m[1]+x.getUTCFullYear()+"-"+pad(x.getUTCMonth()+1)+"-"+pad(x.getUTCDate())+"@"+pad(x.getUTCHours())+":"+pad(x.getUTCMinutes())+":"+pad(x.getUTCSeconds());
    if(q!==p){ L.fs[q]=L.fs[p]; delete L.fs[p]; } }); }
/* Git：ファイルを書きかえて、だれかのコミットにする（ago 日前の hh:mm） */
function saGit(B,files,msg,author,ago,hh,mm){ Object.keys(files).forEach(function(f){ tsWrite(B,"auto1",SA_DIR+"/"+f,files[f]); });
  B.lx("auto1",["cd "+SA_DIR,"git add -A","git commit -m '"+msg+"' --author='"+author+"'"]);
  const R=lxOf(B.net.dev("auto1")).git[SA_DIR]; const id=R.refs[R.head]; const d=new Date(); d.setDate(d.getDate()-ago); d.setHours(hh,mm,Math.floor(Math.random()*50)+5,0); R.commits[id].t=d.getTime(); }
function saRead(B,f){ return lxRead(B.net,B.net.dev("auto1"),SA_DIR+"/"+f); }
/* vault.yml の中身を書きかえて、同じパスワードで暗号化し直す */
function saVault(B,fn){ const p="group_vars/switches/vault.yml", t=saRead(B,p), d=vaultDec(t,SA_PW); tsWrite(B,"auto1",SA_DIR+"/"+p,vaultEnc(fn(d),SA_PW)); }
const SA_SNMP="---\n- name: SNMP（読み取り専用のコミュニティ）\n  hosts: switches\n  gather_facts: false\n  serial: 1\n  max_fail_percentage: 0\n  tasks:\n    - name: コミュニティを入れる（値は vault の vault_snmp_ro）\n      cisco.ios.ios_config:\n        lines:\n          - snmp-server community {{ vault_snmp_ro }} RO\n        save_when: modified\n";
const SA_TS=[
["1","safe_change.yml が acc1 で「接続先が違う」と止まる",
 "ACC1 の Gi1/0/4 に防犯カメラ 4（説明 CAMERA4・VLAN 50）をつなぐため、データを main に入れて ~/netops で ansible-playbook safe_change.yml --ask-vault-pass（vault のパスワードは Vault#Pass1）を流した。core は ok だったが、acc1 のところで fatal になって止まり、acc2 も流れなかった。カメラ 4 はまだ映らない。作業記録：きのう、佐藤さんがインベントリにコメントを足した。",
 function(B){ tsSaBase(B);
   saGit(B,{"inventory.ini":"[switches]\n# コア（1 階 サーバー室）\ncore ansible_host=10.199.99.1\n# アクセス（1 階）\nacc1 ansible_host=10.199.99.12\n# アクセス（2 階）\nacc2 ansible_host=10.199.99.12\n"},"インベントリに設置場所のコメントを追加",SA_SATO,1,17,40);
   saGit(B,{"host_vars/acc1.yml":saRead(B,"host_vars/acc1.yml").replace("access:\n","  - name: GigabitEthernet1/0/4\n    description: CAMERA4\naccess:\n")+"  - name: GigabitEthernet1/0/4\n    mode: access\n    access:\n      vlan: 50\n"},"ACC1 の Gi1/0/4 にカメラ 4",SA_TARO,0,9,5); },
 ["safe_change.yml が acc1 で止まる","（acc2 も流れない）","","fatal の msg を読む","AUTO1：ssh netadmin@10.199.99.12","cat inventory.ini・git log -p inventory.ini","→ 事前確認がなかったら？"]],
["2","毎朝の --check で acc2 だけ changed、カメラ 2 が映らない",
 "毎朝 9 時に、AUTO1 の ~/netops で ansible-playbook safe_change.yml --ask-vault-pass --check（Vault#Pass1）を流して、機器がデータどおりか確かめている（いつもは全台 changed=0）。今朝は acc2 だけ changed=1 だった。2 階の防犯カメラ（CAMERA2）が映らないという連絡も来ている。きのうから今日にかけて、変更作業の予定は入っていない。",
 function(B){ tsSaBase(B); tsAutoConf(B,"acc2","interface GigabitEthernet1/0/3\n switchport access vlan 10"); },
 ["--check で acc2 だけ changed","（カメラ 2 が映らない）","","--check の「送る予定のコマンド」を読む","ACC2：show interfaces status","AUTO1：git log（データは変わった？）","→ 直すのは機器？データ？"]],
["3","-v を付けて流したら SNMP のコミュニティ名が画面に出た",
 "きのうの定例会で、画面を共有しながら佐藤さんが新しいプレイブック snmp.yml を初めて流した（ansible-playbook snmp.yml --ask-vault-pass -v、Vault#Pass1）。あとで録画を見ると、画面に changed: [acc1] => {\"banners\": {}, \"changed\": true, \"commands\": [\"snmp-server community Cam#Ro2026 RO\"], …} のような行が出ていた。コミュニティ名は vault（group_vars/switches/vault.yml の vault_snmp_ro）で暗号化しているのに、なぜ見えたのか。直して、漏れた値は取りかえたい（新しい値は Cam#Ro2027）。",
 function(B){ tsSaBase(B);
   saVault(B,function(d){ return d.replace(/\n?$/,"\n")+"vault_snmp_ro: Cam#Ro2026\n"; });
   saGit(B,{"snmp.yml":SA_SNMP},"SNMP の設定を Ansible で入れる（snmp.yml）",SA_SATO,1,15,20);
   ["core","acc1","acc2"].forEach(function(d){ tsAutoConf(B,d,"snmp-server community Cam#Ro2026 RO"); }); },
 ["-v でコミュニティ名が見えた","","snmp.yml を読む（no_log は？）","vault が守るのはどこ？","→ no_log: true と","   漏れた値の取りかえ（ansible-vault edit）"]],
["4","acc1 で失敗したのに、core と acc2 は変わってしまった",
 "会議室用に VLAN 60（MEETING）を全スイッチに足すため、データを main に入れて ansible-playbook safe_change.yml --ask-vault-pass（Vault#Pass1）を流した。acc1 で fatal になったが、core と acc2 は changed になって VLAN 60 が入ってしまった（acc1 だけない、中途半端な状態）。前は 1 台で失敗したら残りには流れなかったはず。作業記録：先週、保守業者が ACC1 の点検作業をした。きのう、佐藤さんが safe_change.yml を「時間短縮」のために直した。",
 function(B){ tsSaBase(B);
   saGit(B,{"safe_change.yml":saRead(B,"safe_change.yml").replace("  serial: 1\n  max_fail_percentage: 0\n","")},"時間短縮のため 1 台ずつ流すのをやめる",SA_SATO,1,16,30);
   saGit(B,{"group_vars/switches/vars.yml":saRead(B,"group_vars/switches/vars.yml").replace("  - vlan_id: 99\n","  - vlan_id: 60\n    name: MEETING\n  - vlan_id: 99\n")},"会議室用の VLAN 60 MEETING を追加",SA_TARO,0,9,10);
   tsAutoConf(B,"acc1","vtp mode client"); },
 ["acc1 は fatal、core・acc2 は changed","","acc1 の fatal の msg を読む","ACC1：configure terminal → vlan 60 を手で","show vtp status","AUTO1：git log -p safe_change.yml","→ 原因は 2 つ"]]];
const SA_TPL=[{id:"odai213",name:"お題 213 安全に変更を流す（お題 199 の完成形から）",tag:"お題",
  desc:"お題 199（Ansible のリソースモジュールと Git）を解答例どおりに仕上げた状態です。CORE・ACC1・ACC2・AUTO1（~/netops、vault のパスワードは Vault#Pass1）。事前確認・バックアップ・1 台ずつ・事後確認・保存をそなえた safe_change.yml を作り、防犯カメラ用の VLAN 50 とポートを安全に流します。",saved:true,
  build:function(B){ tsAutoBase(B,"199"); },
  notes:odaiNote(-330,40,["お題 213 安全に変更を流す","","① ブランチ add-camera：VLAN 50 と Gi1/0/3","② safe_change.yml を書く","   serial: 1・max_fail_percentage: 0","   事前確認 → backup → merged","   → 事後確認 → 保存","③ --check → --limit acc1 → 全台 → もう一度","④ 故障試験：VLAN 5000 で止まるか"])}];
SA_TS.forEach(function(x){ const no="214-"+x[0];
  SA_TPL.push({id:"ts214_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 213（安全に変更を流す）の完成形に、この申告の原因となる障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-330,40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,SA_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,SA_TPL);
/* 自動化の障害対応のガイド（申告・切り分けの手順）にも出す */
AUTO_TS.push.apply(AUTO_TS,SA_TPL.filter(function(T){ return /^ts/.test(T.id); }));
