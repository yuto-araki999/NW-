/* =====================================================================
   Sandbox — 障害対応のお題（Azure 編：208〜210）：お題 204・205・206＋207 を解答例どおりに仕上げた状態に、問い合わせ 1 件分の障害を入れたテンプレート
   ===================================================================== */
function ftAzBase(B,key){ azOdaiBase(B); const N=B.net; ({"203":azDone203,"204":azDone204,"205":azDone205,"206":azDone206,"207":azDone207})[String(key)](N,B); N.recompute(); }
function tsAzBase(B,no){ azOdaiBase(B); const N=B.net; if(no===204) azDone204(N); else if(no===205) azDone205(N); else azDone207(N,B); N.recompute(); }
const AZ_TS=[
{id:"ts208_1",name:"お題 208-1 ロード バランサーの IP に届かない（障害あり）",tag:"障害対応",tsNo:"208-1",saved:true,tsLive:[],
  tsTicket:"社内（ADMIN）からロード バランサー lb-web のパブリック IP（pip-lb）に curl するとタイムアウトする。ssh -p 50001 では vm-web1 に入れて、vm-web1 の中で curl -s localhost すると「vm-web1」が返る。作業記録：昨夜、不審なアクセスがあったので、ネットワーク セキュリティ グループに一時的な遮断の規則を入れた（いまはもう要らない）。その際、ほかの規則の優先度も入れ替えた。",
  build:function(B){ const N=B.net; tsAzBase(B,204);
    azChk(AZOP.ruleSet(N,{rg:"rg-odai204",nsg:"nsg-web",name:"Allow-HTTP",pri:300}));
    azChk(AZOP.ruleSet(N,{rg:"rg-odai204",nsg:"nsg-web",name:"Deny-Internet-Temp",pri:200,dir:"Inbound",acc:"Deny",proto:"*",src:["Internet"],sport:["*"],dst:["*"],dport:["*"],desc:"一時的な遮断"})); N.recompute(); },
  notes:odaiNote(-330,40,["お題 208-1 ロード バランサーの IP に届かない","障害対応：お題集の「お題 208-1」","","curl http://<pip-lb>/ → タイムアウト","","ポータル：Network Watcher → IP フローの確認","  （vm-web1・受信・TCP 80・リモート 198.51.100.2）","ポータル：nsg-web → 受信セキュリティ規則（優先度の順）","→ どの規則で拒否されている？"])},
{id:"ts208_2",name:"お題 208-2 Web だけ全部つながらない（障害あり）",tag:"障害対応",tsNo:"208-2",saved:true,tsLive:[],
  tsTicket:"社内からロード バランサー lb-web のパブリック IP に curl するとタイムアウトする（どちらの VM にも振り分けられない）。ssh -p 50001・50002 ではどちらの VM にも入れて、nginx は動いている（systemctl status nginx は active）。作業記録：昨日、正常性プローブの設定を見直した。",
  build:function(B){ const N=B.net; tsAzBase(B,204); azChk(AZOP.lbProbe(N,{rg:"rg-odai204",lb:"lb-web",name:"hp-http",proto:"Http",port:8080,path:"/",interval:5})); N.recompute(); },
  notes:odaiNote(-330,40,["お題 208-2 Web だけ全部つながらない","障害対応：お題集の「お題 208-2」","","curl → タイムアウト、ssh -p 50001・50002 は OK","","ポータル：lb-web → 分析情報（バックエンドの正常性）","ポータル：lb-web → 正常性プローブ（プロトコル・ポート・パス）","VM：curl -s -o /dev/null -w '%{http_code}' localhost:<ポート>"])},
{id:"ts208_3",name:"お題 208-3 VM から apt update ができない（障害あり）",tag:"障害対応",tsNo:"208-3",saved:true,tsLive:[],
  tsTicket:"vm-web1 で apt update が失敗する（Could not connect to azure.archive.ubuntu.com:80 … connection timed out）。ロード バランサー経由の Web はふつうに見える。作業記録：先週、コスト見直しのため NAT ゲートウェイの設定を変えた。",
  build:function(B){ const N=B.net; tsAzBase(B,204); azChk(AZOP.subnetUpdate(N,{rg:"rg-odai204",vnet:"vnet-odai204",name:"snet-web",nat:null})); N.recompute(); },
  notes:odaiNote(-330,40,["お題 208-3 VM から apt update ができない","障害対応：お題集の「お題 208-3」","","vm-web1：apt update → connection timed out","","ポータル：vnet-odai204 → サブネット（NAT ゲートウェイ・プライベート サブネット）","ポータル：natgw-odai204 → サブネット","VM：curl -s ifconfig.me（どの IP で出ている？）"])},
{id:"ts209_1",name:"お題 209-1 スポーク間の ping が通らない（障害あり）",tag:"障害対応",tsNo:"209-1",saved:true,tsLive:[],
  tsTicket:"vm-spoke1 から vm-spoke2（10.225.1.4）に ping が通らない（以前は通った）。ファイアウォールのログ（AZFWNetworkRule）には vm-spoke1 → vm-spoke2 の ICMP が許可（Allow）で出ている。作業記録：vnet-spoke2 のサブネットの設定を見直した。",
  build:function(B){ const N=B.net; tsAzBase(B,205); azChk(AZOP.subnetUpdate(N,{rg:"rg-odai205",vnet:"vnet-spoke2",name:"snet-app",rt:null})); N.recompute(); },
  notes:odaiNote(-330,40,["お題 209-1 スポーク間の ping が通らない","障害対応：お題集の「お題 209-1」","","vm-spoke1 → vm-spoke2：ping NG（FW のログは Allow）","","ポータル：vm-spoke2 → ネットワーク設定 → 有効なルート","  （10.215.1.4 への戻りは、どのルートで送られる？）","ポータル：rt-spoke → サブネット"])},
{id:"ts209_2",name:"お題 209-2 スポークから外にも隣にも出られない（障害あり）",tag:"障害対応",tsNo:"209-2",saved:true,tsLive:[],
  tsTicket:"両方のスポークの VM で apt update が失敗し、VM 同士の ping も通らなくなった。ファイアウォールのログには、そのころから何も出ていない。作業記録：昨日、ルート テーブル rt-spoke のルートを入れ直した。",
  build:function(B){ const N=B.net; tsAzBase(B,205); azChk(AZOP.routeSet(N,{rg:"rg-odai205",rt:"rt-spoke",name:"default-to-fw",prefix:"0.0.0.0/0",type:"VirtualAppliance",nh:"10.205.1.5"})); N.recompute(); },
  notes:odaiNote(-330,40,["お題 209-2 スポークから外にも隣にも出られない","障害対応：お題集の「お題 209-2」","","apt update・スポーク間 ping が NG、FW のログなし","","ポータル：Network Watcher → 次ホップ（vm-spoke1 → 8.8.8.8）","ポータル：rt-spoke → ルート（ネクスト ホップ アドレス）","ポータル：fw-odai205 → 概要（プライベート IP）"])},
{id:"ts209_3",name:"お題 209-3 vm-spoke2 だけ apt が 470（障害あり）",tag:"障害対応",tsNo:"209-3",saved:true,tsLive:[],
  tsTicket:"vm-spoke2 で apt update すると「470  status code 470」で失敗する（vm-spoke1 はできる）。作業記録：先週、ファイアウォール ポリシーのアプリケーション規則を整理した。",
  build:function(B){ const N=B.net; tsAzBase(B,205); azChk(AZOP.fwRuleSet(N,{rg:"rg-odai205",policy:"fwp-odai205",rcg:"DefaultApplicationRuleCollectionGroup",coll:"app-web",name:"allow-ubuntu",src:["10.215.0.0/16"],protos:["Http:80","Https:443"],fqdns:["*.ubuntu.com","ifconfig.me"]})); N.recompute(); },
  notes:odaiNote(-330,40,["お題 209-3 vm-spoke2 だけ apt が 470","障害対応：お題集の「お題 209-3」","","vm-spoke2：apt update → 470","","VM：curl -s http://azure.archive.ubuntu.com/（本文を読む）","ポータル：fw-odai205 → ログ（AZFWApplicationRule）","ポータル：fwp-odai205 → アプリケーション規則（送信元）"])},
{id:"ts210_1",name:"お題 210-1 社内から Azure に届かない（障害あり）",tag:"障害対応",tsNo:"210-1",saved:true,tsLive:[],
  tsTicket:"社内（ADMIN）から vm-app1（10.206.1.4）に ping が通らない。ポータルで接続 cn-office の状態を見ると「接続済み」ではない。R1 の設定は変えていない。作業記録：昨日、セキュリティ点検で接続の共有キーを変えた。",
  build:function(B){ const N=B.net; tsAzBase(B,207); azChk(AZOP.connUpdate(N,{rg:"rg-odai206",name:"cn-office",psk:"MinatoVpnKey2027"})); const C=azFind(N,"conn","cn-office","rg-odai206"); if(C) C.p.t0=0; N.recompute(); },
  notes:odaiNote(-330,40,["お題 210-1 社内から Azure に届かない","障害対応：お題集の「お題 210-1」","","ADMIN → vm-app1：ping NG、接続 cn-office が未接続","","R1：show crypto ikev2 sa・show ip bgp summary","ポータル：cn-office → 共有キー","R1：show running-config | section keyring"])},
{id:"ts210_2",name:"お題 210-2 社内からスポークにだけ届かない（障害あり）",tag:"障害対応",tsNo:"210-2",saved:true,tsLive:[],
  tsTicket:"社内（ADMIN）から vm-spoke1（10.216.1.4）にだけ ping が通らない（vm-app1 10.206.1.4 には通る）。作業記録：昨日、スポーク側のピアリングを作り直した。",
  build:function(B){ const N=B.net; tsAzBase(B,207); azChk(AZOP.peeringUpdate(N,{rg:"rg-odai206",vnet:"vnet-odai206-spoke",name:"peer-spoke-hub",useRemote:false})); N.recompute(); },
  notes:odaiNote(-330,40,["お題 210-2 社内からスポークにだけ届かない","障害対応：お題集の「お題 210-2」","","ADMIN → vm-spoke1 NG、vm-app1 OK","","R1：show ip bgp（10.216.0.0/16 は来ている？）","ポータル：vgw-odai206 → BGP ピア（学習したルート）","ポータル：vnet-odai206-spoke → ピアリング（リモート ゲートウェイ）","ポータル：vm-spoke1 → 有効なルート"])},
{id:"ts210_3",name:"お題 210-3 ストレージに AuthorizationFailure（障害あり）",tag:"障害対応",tsNo:"210-3",saved:true,tsLive:[],
  tsTicket:"社内の ADMIN で az storage blob list --account-name "+AZ_ST207+" -c docs --auth-mode key を実行すると「This request is not authorized to perform this operation.（AuthorizationFailure）」になる。先週はできた。VPN（接続 cn-office）は接続済み。作業記録：昨日、使っていないプライベート DNS ゾーンのリンクを整理した。",
  build:function(B){ const N=B.net; tsAzBase(B,207); azChk(AZOP.pdzUnlink(N,{rg:"rg-odai207",zone:"privatelink.blob.core.windows.net",name:"link-vnet-odai206"})); N.recompute(); },
  notes:odaiNote(-330,40,["お題 210-3 ストレージに AuthorizationFailure","障害対応：お題集の「お題 210-3」","","ADMIN：az storage blob list … → AuthorizationFailure","","ADMIN：nslookup "+AZ_ST207+".blob.core.windows.net","  （プライベート IP 10.206.2.4 になっている？）","ポータル：privatelink.blob.core.windows.net → 仮想ネットワーク リンク","ポータル："+AZ_ST207+" → ネットワーク"])}
];
AZ_TS.forEach(function(t){ t.desc="お題集のお題 "+t.tsNo+"。"+t.tsTicket+"［お題 "+({"208":"204（Load Balancer と NAT ゲートウェイ）","209":"205（ハブ＆スポークと Azure Firewall）","210":"206・207（VPN ゲートウェイ・プライベート DNS とプライベート エンドポイント）"})[t.tsNo.slice(0,3)]+" の完成形に、この申告の原因となる障害を入れてあります］"; });
TS_TPL.push.apply(TS_TPL,AZ_TS); TEMPLATES.push.apply(TEMPLATES,AZ_TS);
(function(){ const cur=function(){ const n=App.cur&&App.cur.name; if(!n) return null; return AZ_TS.find(function(T){ return T.name===n||T._oldName===n||(n.length>=20&&(T.name.indexOf(n)===0||(T._oldName||"").indexOf(n)===0)); })||null; };
  GUIDES.unshift({k:"tsaz",t:"障害対応（Azure）",has:function(){ return !!cur(); },
    get h(){ const T=cur(); if(!T) return ""; return '<p><b>お題 '+esc(T.tsNo)+' の申告</b></p><p>'+esc(T.tsTicket)+'</p><ol class="steps"><li>まず再現：申告と同じ操作（curl・ping・apt・az コマンド）をして、エラーの文を読む（タイムアウト＝途中で捨てられている、拒否・403・470＝相手まで届いて断られている）</li><li>ポータルの Network Watcher：IP フローの確認（NSG のどの規則か）・次ホップ（どのルートか）。VM の「有効なルート」「有効なセキュリティ規則」</li><li>経路の部品を順に見る：NSG → ルート テーブル → ピアリング → ファイアウォールのログ → ロード バランサーの正常性 → VPN の接続と BGP → DNS（nslookup）</li><li>アクティビティ ログで最近の変更（作業記録の操作）を探す</li><li>直したら、申告と同じ操作をもう一度して確かめる</li></ol>'; }}); })();
