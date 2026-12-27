/* =====================================================================
   V42 GUI — お題 277 性能とキャパシティの設計（拠点の WAN の帯域と QoS）
     閉域網の契約は 20 Mbps（CARRIER が BR-RTR からの通信を 20 Mbps で police する。実際の回線の契約速度のかわり）。
     BR-RTR の WAN（Gi0/0）は 1 Gbps のまま。QoS はまだない → 混むと CARRIER で捨てられ、音声も落ちる。
     本社：HQ-RTR・HQ-SV（10.20.0.10、iperf3 のサーバー・Web）・HQ-PHONE（10.20.0.21、ソフトフォン）
     拠点：BR-RTR・BR-PC1（10.21.10.11、ソフトフォン）・BR-BULK（10.21.10.50、夜のバックアップ＝iperf3）
     数字（スループット・損失・ジッター・MOS）は、このサンドボックスの計算のモデル。実機の値ではない
   ===================================================================== */
function capBase(B,o){ o=o||{}; const N=B.net;
  B.dev("router","hq","HQ-RTR",200,0); B.dev("router","car","CARRIER",470,-60); B.dev("router","br","BR-RTR",740,0);
  B.dev("switch","hsw","HQ-SW",200,170); B.dev("switch","bsw","BR-SW",740,170);
  B.linux("hqsv","HQ-SV",60,330,"10.20.0.10","255.255.255.0","10.20.0.1"); B.dev("pc","hqph","HQ-PHONE",320,330);
  B.dev("pc","pc1","BR-PC1",640,330); B.linux("bulk","BR-BULK",860,330,"10.21.10.50","255.255.255.0","10.21.10.1");
  B.link("hq","GigabitEthernet0/0","car","GigabitEthernet0/0"); B.link("car","GigabitEthernet0/1","br","GigabitEthernet0/0");
  B.link("hq","GigabitEthernet0/1","hsw","GigabitEthernet0/1"); B.link("br","GigabitEthernet0/1","bsw","GigabitEthernet0/1");
  B.link("hsw","FastEthernet0/1","hqsv","Ethernet0"); B.link("hsw","FastEthernet0/2","hqph","Ethernet0"); B.link("bsw","FastEthernet0/1","pc1","Ethernet0"); B.link("bsw","FastEthernet0/2","bulk","Ethernet0");
  B.pc("hqph","10.20.0.21","255.255.255.0","10.20.0.1"); B.pc("pc1","10.21.10.11","255.255.255.0","10.21.10.1");
  B.conf("hq","hostname HQ-RTR\nno ip domain-lookup\nenable secret Minato#En4ble\ninterface GigabitEthernet0/0\n description to CARRIER\n ip address 172.16.0.1 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description HQ-LAN\n ip address 10.20.0.1 255.255.255.0\n no shutdown\nip route 10.21.10.0 255.255.255.0 172.16.0.2");
  B.conf("car","hostname CARRIER\nno ip domain-lookup\nenable secret Minato#En4ble\npolicy-map CONTRACT-20M\n class class-default\n  police 20000000 conform-action transmit exceed-action drop\ninterface GigabitEthernet0/0\n description to HQ-RTR\n ip address 172.16.0.2 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description to BR-RTR (contract 20M)\n ip address 172.16.0.5 255.255.255.252\n service-policy input CONTRACT-20M\n no shutdown\nip route 10.20.0.0 255.255.255.0 172.16.0.1\nip route 10.21.10.0 255.255.255.0 172.16.0.6");
  B.conf("br","hostname BR-RTR\nno ip domain-lookup\nenable secret Minato#En4ble\ninterface GigabitEthernet0/0\n description WAN (contract 20M)\n ip address 172.16.0.6 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description BR-LAN\n ip address 10.21.10.1 255.255.255.0\n no shutdown\nip route 0.0.0.0 0.0.0.0 172.16.0.5"+(o.qos?"\n"+capQos():""));
  B.conf("hsw","hostname HQ-SW\nno ip domain-lookup"); B.conf("bsw","hostname BR-SW\nno ip domain-lookup");
  N.recompute(); B.lxPkgs("hqsv",["iperf3","httpd"]); B.lx("hqsv",["iperf3 -s -D","firewall-cmd --add-port=5201/tcp --permanent","echo 'HQ-SV（本社の業務サーバー）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  B.lxPkgs("bulk",["iperf3"]);
  ["hq","car","br","hsw","bsw"].forEach(function(id){ B.cli(id,["enable","write memory"],"Minato#En4ble"); });
  N.recompute(); }
/* 解答例の QoS（親で 19 Mbps に整形し、子で音声を優先） */
function capQos(){ return ["class-map match-any VOICE"," match dscp ef","class-map match-any SIGNAL"," match dscp cs3",
  "policy-map WAN-CHILD"," class VOICE","  priority 1000"," class SIGNAL","  bandwidth 64"," class class-default","  fair-queue",
  "policy-map WAN-SHAPE"," class class-default","  shape average 19000000","  service-policy WAN-CHILD","interface GigabitEthernet0/0"," service-policy output WAN-SHAPE"].join("\n"); }
const CAP_TPL=[{id:"odai277",name:"お題 277 性能とキャパシティの設計（拠点の WAN の帯域と QoS）（QoS の前）",tag:"お題",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,_renum6:1,
  desc:"お題集のお題 277。拠点（BR-RTR）と本社（HQ-RTR）は閉域網（CARRIER）でつながり、契約は 20 Mbps（CARRIER が 20 Mbps で police しています）。BR-RTR には QoS がありません。① 帯域を見積もる（計算シート）→ ② BR-BULK の iperf3 で、今どれだけ出るかを測る → ③ バックアップ（iperf3 -P 4 を & で裏で動かす）のあいだに BR-PC1 から call 10.20.0.21 → ④ QoS（整形＋音声の優先）を設計して入れる → ⑤ もう一度測って、show policy-map interface のカウンターを見る。数字はこのサンドボックスの計算のモデルです。",
  build:function(B){ capBase(B,{}); },
  notes:odaiNote(-320,100,["お題 277 性能とキャパシティの設計","","① 計算シートで帯域を見積もる","② BR-BULK：iperf3 -c 10.20.0.10 -t 5","③ BR-BULK：iperf3 -c 10.20.0.10 -t 60 -P 4 &","   → BR-PC1：call 10.20.0.21","④ BR-RTR に QoS（shape＋priority）","⑤ もう一度 ③、show policy-map interface","（数字は計算のモデル）"])}];
TEMPLATES.push.apply(TEMPLATES,CAP_TPL);
