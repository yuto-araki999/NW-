/* =====================================================================
   Sandbox V21 — ヤマハ RTX830（Rev.15.02）：エンジンとコンソール
     設定は c.rtx.run（いま動いている設定）と c.rtx.saved（save で不揮発性メモリに書いたもの）。
     コマンドは入れたとたんに反映（実機と同じ）。再起動すると saved に戻る。
     lan1・lan2・pp（PPPoE：ISP 側の BAS とつながって認証が通ると IPCP でアドレスをもらう）・tunnel（IPsec）。
     受信：NAT（IP マスカレードの静的・動的）→ IP フィルター（secure filter in）
     送信：IP フィルター（secure filter out・動的フィルター）→ NAT（フィルターはいつも内側のアドレスで見る）
     IPsec はシミュレーターの IKE の仕組みにつなぐ（相手は Cisco の VTI でも RTX でもよい）。
   ===================================================================== */
var RTX_PORTS=["lan1","lan2"], RTX_REV="Rev.15.02.29", RTX_REVD="Mon Mar 13 13:54:41 2023";
FWK.rtx={label:"ルーター（ヤマハ RTX）",model:"RTX830",kind:"ヤマハ RTX830（"+RTX_REV+"）",pfx:"RTX",host:"RTX830",ports:RTX_PORTS};
(function(){ const n0=newFwp; newFwp=function(k){ if(k==="rtx") return {}; return n0.apply(this,arguments); }; })();
(function(){ const k0=ifKind; ifKind=function(n){ return /^lan\d$/.test(n)?"phys":k0(n); }; })();
function rtxDev(dv){ return fwOf(dv)==="rtx"; }
var RTX_FACTORY=["ip lan1 address 192.168.100.1/24","telnetd host lan","dhcp service server","dhcp server rfc2131 compliant except remain-silent","dhcp scope 1 192.168.100.2-192.168.100.191/24","dashboard accumulate traffic on"];
var RTXE={name:"エラー: コマンド名を確認してください",npar:"エラー: パラメータの数が不適当です",int:"エラー: パラメータは整数で指定してください",sel:"エラー: このコマンドは相手を選択してから実行してください",adm:"エラー: このコマンドは管理レベルでのみ使用できます",dom:"エラー: ドメイン名がみつかりません"};
function rtxSim(t){ return "% （シミュレータ）"+t; }
function rtxClone(o){ return JSON.parse(JSON.stringify(o)); }
function RTXC(c){ if(!c.rtx){ c.rtx={run:{},saved:null,seq:0,pw:{}}; rtxLoadLines(c.rtx,RTX_FACTORY); c.rtx.saved=rtxClone(c.rtx.run); c.rtx.savedPw={}; } if(!c.rtx.pw) c.rtx.pw={}; return c.rtx; }
(function(){ const n0=fwNorm; fwNorm=function(c,k){ const r=n0.apply(this,arguments); if(k==="rtx"){ RTXC(c); Object.keys(c.ifs).forEach(function(n){ if(/^lan\d$/.test(n)) c.ifs[n].shut=false; }); } return r; }; })();
function rtxCanon(run){ return JSON.stringify(Object.keys(run).sort().map(function(k){ return [k,run[k].t]; })); }
function rtxDirty(c){ const R=RTXC(c); return rtxCanon(R.run)!==rtxCanon(R.saved||{})||JSON.stringify(R.pw||{})!==JSON.stringify(R.savedPw||{}); }

/* ---------- 値の読み方 ---------- */
var RTX_PORTN={www:80,http:80,https:443,ftp:21,ftpdata:20,domain:53,smtp:25,pop3:110,ntp:123,ident:113,nntp:119,telnet:23,submission:587,netbios_ns:137,netbios_dgm:138,netbios_ssn:139,snmp:161,snmptrap:162,syslog:514,imap:143,bootps:67,bootpc:68,tftp:69,ssh:22,ike:500,"isakmp":500,"ipsec-nat-t":4500,ldap:389,rdp:3389,sip:5060};
function rtxPortOne(t){ if(/^\d+$/.test(t)) return +t; return RTX_PORTN[t]!=null?RTX_PORTN[t]:null; }
/* ポートの指定（* ・番号・名前・a-b・カンマ区切り）が port を含むか */
function rtxPortHit(spec,port){ if(spec==null||spec==="*") return true; if(port==null) return false; return String(spec).split(",").some(function(x){ const m=/^([^-]+)-([^-]+)$/.exec(x); if(m){ const a=rtxPortOne(m[1]), b=rtxPortOne(m[2]); return a!=null&&b!=null&&port>=a&&port<=b; } return rtxPortOne(x)===port; }); }
function rtxPortOk(spec){ if(spec==="*") return true; return String(spec).split(",").every(function(x){ const m=/^([^-]+)-([^-]+)$/.exec(x); if(m) return rtxPortOne(m[1])!=null&&rtxPortOne(m[2])!=null; return rtxPortOne(x)!=null; }); }
function rtxCidr(s){ const m=/^(\d+\.\d+\.\d+\.\d+)(?:\/(\d+))?$/.exec(String(s||"")); if(!m) return null; const ip=ip2n(m[1]); if(ip==null) return null; const len=m[2]!=null?+m[2]:32; if(len>32) return null; return {ip:ip,len:len,net:band(ip,len2mask(len))}; }
function rtxAddrOne(x,ip){ let m=/^(\d+\.\d+\.\d+\.\d+)-(\d+\.\d+\.\d+\.\d+)$/.exec(x); if(m) return ip>=ip2n(m[1])&&ip<=ip2n(m[2]); const c=rtxCidr(x); return !!c&&inNet(ip,c.net,c.len); }
function rtxAddrHit(spec,ip){ if(spec==null||spec==="*") return true; if(ip==null) return false; return String(spec).split(",").some(function(x){ return rtxAddrOne(x,ip); }); }
function rtxAddrOk(spec){ if(spec==="*") return true; return String(spec).split(",").every(function(x){ return /^(\d+\.\d+\.\d+\.\d+)-(\d+\.\d+\.\d+\.\d+)$/.test(x)||!!rtxCidr(x); }); }
var RTX_PROTOS=["tcp","udp","icmp","esp","ah","gre","established","tcpfin","tcprst","tcpsyn","icmp-error","icmp-info","tcpflag"];
function rtxProtoOk(spec){ if(spec==="*") return true; return String(spec).split(",").every(function(x){ return RTX_PROTOS.indexOf(x)>=0||/^\d+$/.test(x); }); }
var RTX_PNUM={icmp:1,tcp:6,udp:17,gre:47,esp:50,ah:51,ospf:89};
function rtxProtoHit(spec,p){ if(spec==null||spec==="*") return true; return String(spec).split(",").some(function(x){
  if(x==="established") return p.proto==="tcp"&&!(p.syn&&!p.ack); if(x==="tcpsyn") return p.proto==="tcp"&&!!p.syn&&!p.ack; if(x==="tcpfin"||x==="tcprst"||x==="tcpflag") return false;
  if(x==="icmp-error") return p.proto==="icmp"&&(p.itype===3||p.itype===11); if(x==="icmp-info") return p.proto==="icmp"&&!(p.itype===3||p.itype===11);
  if(/^\d+$/.test(x)) return RTX_PNUM[p.proto]===+x; return p.proto===x; }); }
function rtxFHit(F,p){ if(!rtxAddrHit(F.src,p.src)||!rtxAddrHit(F.dst,p.dst)||!rtxProtoHit(F.proto,p)) return false;
  if(p.proto==="tcp"||p.proto==="udp"){ if(!rtxPortHit(F.sport,p.sport)||!rtxPortHit(F.dport,p.dport)) return false; } return true; }
var RTX_DYN={ftp:[["tcp",21]],domain:[["udp",53],["tcp",53]],www:[["tcp",80]],smtp:[["tcp",25]],pop3:[["tcp",110]],submission:[["tcp",587]],telnet:[["tcp",23]],tftp:[["udp",69]],tcp:[["tcp",null]],udp:[["udp",null]]};
function rtxDynHit(D,p){ if(!rtxAddrHit(D.src,p.src)||!rtxAddrHit(D.dst,p.dst)) return false; const A=RTX_DYN[D.proto]; if(!A) return false; return A.some(function(x){ return x[0]===p.proto&&(x[1]==null||x[1]===p.dport); }); }
var RTX_IKEENC={"aes-cbc":"aes","aes256-cbc":"aes 256","3des-cbc":"3des","des-cbc":"des"}, RTX_GRP={modp768:1,modp1024:2,modp1536:5,modp2048:14};
var RTX_ESPENC={"aes-cbc":"esp-aes","aes256-cbc":"esp-aes 256","3des-cbc":"esp-3des","des-cbc":"esp-des"}, RTX_ESPH={"sha-hmac":"esp-sha-hmac","sha256-hmac":"esp-sha256-hmac","md5-hmac":"esp-md5-hmac"};
function rtxInt(s){ return /^\d+$/.test(String(s)); }
function rtxPPn(n){ return "PP["+p2(+n)+"]"; }
function rtxTs(t){ const d=new Date(t); return d.getFullYear()+"/"+p2(d.getMonth()+1)+"/"+p2(d.getDate())+" "+p2(d.getHours())+":"+p2(d.getMinutes())+":"+p2(d.getSeconds()); }
function rtxDur(ms){ let s=Math.max(0,Math.floor(ms/1000)); const h=Math.floor(s/3600), m=Math.floor(s%3600/60); s=s%60; return (h?h+"時間":"")+(h||m?m+"分":"")+s+"秒"; }

/* =====================================================================
   コマンドの表：[決まった語（前方一致で「パラメータの数」を判断）, 正規表現, 文脈 g/pp/tun, キー, 値のチェック]
   キーが同じものは上書き（実機と同じく、同じ設定を入れ直すと置きかわる）
   ===================================================================== */
function rtxChkAddr(a,dhcp){ if(dhcp&&a==="dhcp") return null; const c=rtxCidr(a); return c&&/\//.test(a)?null:rtxSim("アドレスは 192.168.230.1/24 の形で入れます"); }
function rtxChkList(s){ const t=String(s).trim().split(/\s+/); for(const x of t){ if(x!=="dynamic"&&!rtxInt(x)) return RTXE.int; } return null; }
var RTXP=[
 ["ip lan",/^ip (lan[12]) address (\S+)$/,"g",function(m){ return "ip "+m[1]+" address"; },function(m){ return rtxChkAddr(m[2],true); }],
 ["ip lan",/^ip (lan[12]) secure filter (in|out)((?: \S+)+)$/,"g",function(m){ return "ip "+m[1]+" secure filter "+m[2]; },function(m){ return rtxChkList(m[3]); }],
 ["ip lan",/^ip (lan[12]) nat descriptor (\d+(?: \d+)*)$/,"g",function(m){ return "ip "+m[1]+" nat descriptor"; }],
 ["ip lan",/^ip (lan[12]) proxyarp (on|off)$/,"g",function(m){ return "ip "+m[1]+" proxyarp"; }],
 ["ip lan",/^ip (lan[12]) mtu (\d+)$/,"g",function(m){ return "ip "+m[1]+" mtu"; }],
 ["ip lan",/^ip (lan[12]) intrusion detection (in|out)( .+)$/,"g",function(m){ return "ip "+m[1]+" intrusion detection "+m[2]+m[3].replace(/ (on|off)$/,""); }],
 ["description lan",/^description (lan[12]) (.+)$/,"g",function(m){ return "description "+m[1]; }],
 ["lan shutdown",/^lan shutdown (lan[12])$/,"g",function(m){ return "lan shutdown "+m[1]; }],
 ["ip route",/^ip route (\S+) gateway (\S+(?: \S+)*)$/,"g",function(m){ return "ip route "+m[1]; },function(m){ if(m[1]!=="default"&&!rtxCidr(m[1])) return rtxSim("宛先は default か 10.230.0.0/16 の形で入れます"); const g=m[2].split(" ");
   if(g[0]==="pp"||g[0]==="tunnel"){ if(!g[1]) return RTXE.npar; if(!rtxInt(g[1])) return RTXE.int; return null; } if(g[0]==="dhcp"){ return /^lan[12]$/.test(g[1]||"")?null:RTXE.npar; } if(ip2n(g[0])!=null) return null; return rtxSim("ゲートウェイは pp 1・tunnel 1・IP アドレスのどれかで入れます"); }],
 ["ip filter dynamic",/^ip filter dynamic (\S+) (\S+) (\S+) (\S+)(?: .+)?$/,"g",function(m){ return "ip filter dynamic "+m[1]; },function(m){ if(!rtxInt(m[1])) return RTXE.int; if(!rtxAddrOk(m[2])||!rtxAddrOk(m[3])) return rtxSim("アドレスの書き方を確かめてください"); return null; }],
 ["ip filter",/^ip filter (\S+) (pass|reject|restrict|pass-log|pass-nolog|reject-log|reject-nolog|restrict-log|restrict-nolog) (\S+)(?: (\S+))?(?: (\S+))?(?: (\S+))?(?: (\S+))?$/,"g",function(m){ return "ip filter "+m[1]; },function(m){ if(!rtxInt(m[1])) return RTXE.int;
   if(!rtxAddrOk(m[3])||(m[4]&&!rtxAddrOk(m[4]))) return rtxSim("アドレスの書き方を確かめてください（* ・10.0.0.0/8・a-b）"); if(m[5]&&!rtxProtoOk(m[5])) return rtxSim("プロトコルは tcp・udp・icmp・esp・tcp,udp などで入れます"); if((m[6]&&!rtxPortOk(m[6]))||(m[7]&&!rtxPortOk(m[7]))) return rtxSim("ポートの書き方を確かめてください（* ・500・www・netbios_ns-netbios_ssn）"); return null; }],
 ["nat descriptor type",/^nat descriptor type (\S+) (masquerade|nat|nat-masquerade|none)$/,"g",function(m){ return "nat descriptor type "+m[1]; },function(m){ return rtxInt(m[1])?null:RTXE.int; }],
 ["nat descriptor address outer",/^nat descriptor address outer (\S+) (\S+)$/,"g",function(m){ return "nat descriptor address outer "+m[1]; },function(m){ return rtxInt(m[1])?null:RTXE.int; }],
 ["nat descriptor address inner",/^nat descriptor address inner (\S+) (\S+)$/,"g",function(m){ return "nat descriptor address inner "+m[1]; },function(m){ return rtxInt(m[1])?null:RTXE.int; }],
 ["nat descriptor masquerade static",/^nat descriptor masquerade static (\S+) (\S+) (\d+\.\d+\.\d+\.\d+) (tcp|udp|esp|icmp|gre|ah)(?: (\S+))?$/,"g",function(m){ return "nat descriptor masquerade static "+m[1]+" "+m[2]; },function(m){ if(!rtxInt(m[1])||!rtxInt(m[2])) return RTXE.int;
   if((m[4]==="tcp"||m[4]==="udp")&&!m[5]) return RTXE.npar; if(m[5]&&!/^(\d+|[a-z_-]+)(=(\d+|[a-z_-]+))?$/.test(m[5])) return rtxSim("ポートの書き方を確かめてください"); return null; }],
 ["nat descriptor masquerade incoming",/^nat descriptor masquerade incoming (\S+) (\S+)(?: (\S+))?$/,"g",function(m){ return "nat descriptor masquerade incoming "+m[1]; }],
 ["nat descriptor log",/^nat descriptor log (on|off)$/,"g",function(){ return "nat descriptor log"; }],
 ["ipsec auto refresh",/^ipsec auto refresh(?: (\d+))? (on|off)$/,"g",function(m){ return "ipsec auto refresh"+(m[1]?" "+m[1]:""); }],
 ["ipsec ike",/^ipsec ike (encryption|group|hash|pre-shared-key|nat-traversal|pfs|local address|remote address|local id|remote id|local name|remote name|keepalive use|keepalive log|duration isakmp-sa|duration ipsec-sa|negotiate-strictly|version|log|restrict-dangling-sa) (\S+)(?: (.+))?$/,"g",function(m){ return "ipsec ike "+m[1]+" "+m[2]; },function(m){
   if(!rtxInt(m[2])) return RTXE.int; const v=(m[3]||"").split(" "); if(!m[3]) return RTXE.npar;
   if(m[1]==="encryption"&&!RTX_IKEENC[v[0]]) return rtxSim("aes-cbc・aes256-cbc・3des-cbc・des-cbc のどれかです"); if(m[1]==="group"&&!v.every(function(x){ return RTX_GRP[x]; })) return rtxSim("modp768・modp1024・modp1536・modp2048 のどれかです");
   if(m[1]==="hash"&&["md5","sha","sha256"].indexOf(v[0])<0) return rtxSim("md5・sha・sha256 のどれかです（RTX830 は sha384・sha512 を使えません）"); if(m[1]==="pre-shared-key"&&!(v[0]==="text"&&v[1])&&!/^0x[0-9a-fA-F]+$/.test(v[0])) return RTXE.npar;
   if((m[1]==="local address"||m[1]==="remote address")&&ip2n(v[0])==null&&!/^[a-z0-9.-]+$/i.test(v[0])) return rtxSim("アドレスを確かめてください"); return null; }],
 ["ipsec sa policy",/^ipsec sa policy (\S+) (\S+) (esp|ah)(?: (\S+))?(?: (\S+))?(?: .+)?$/,"g",function(m){ return "ipsec sa policy "+m[1]; },function(m){ if(!rtxInt(m[1])||!rtxInt(m[2])) return RTXE.int;
   if(m[3]==="esp"&&(!m[4]||!RTX_ESPENC[m[4]])) return rtxSim("暗号は aes-cbc・aes256-cbc・3des-cbc・des-cbc のどれかです"); if(m[5]&&!RTX_ESPH[m[5]]) return rtxSim("認証は sha-hmac・sha256-hmac・md5-hmac のどれかです"); return null; }],
 ["dhcp service",/^dhcp service (server|relay)$/,"g",function(){ return "dhcp service"; }],
 ["dhcp server rfc2131 compliant",/^dhcp server rfc2131 compliant (.+)$/,"g",function(){ return "dhcp server rfc2131 compliant"; }],
 ["dhcp scope option",/^dhcp scope option (\S+) (.+)$/,"g",function(m){ return "dhcp scope option "+m[1]; },function(m){ return rtxInt(m[1])?null:RTXE.int; }],
 ["dhcp scope bind",/^dhcp scope bind (\S+) (\S+)(?: .+)?$/,"g",function(m){ return "dhcp scope bind "+m[1]+" "+m[2]; }],
 ["dhcp scope",/^dhcp scope (\S+) (\S+)(?: (.+))?$/,"g",function(m){ return "dhcp scope "+m[1]; },function(m){ if(!rtxInt(m[1])) return RTXE.int; return /^\d+\.\d+\.\d+\.\d+-\d+\.\d+\.\d+\.\d+\/\d+$/.test(m[2])?null:rtxSim("範囲は 192.168.230.2-192.168.230.191/24 の形で入れます"); }],
 ["dns host",/^dns host (.+)$/,"g",function(){ return "dns host"; }],
 ["dns server select",/^dns server select (\S+) (.+)$/,"g",function(m){ return "dns server select "+m[1]; }],
 ["dns server",/^dns server (.+)$/,"g",function(){ return "dns server"; },function(m){ const v=m[1].split(" "); if(v[0]==="pp") return v[1]?(rtxInt(v[1])?null:RTXE.int):RTXE.npar; if(v[0]==="dhcp") return /^lan[12]$/.test(v[1]||"")?null:RTXE.npar; return v.every(function(x){ return ip2n(x)!=null; })?null:rtxSim("DNS サーバーのアドレスを確かめてください"); }],
 ["dns private address spoof",/^dns private address spoof (on|off)$/,"g",function(){ return "dns private address spoof"; }],
 ["dns service",/^dns service (recursive|off|fallback)$/,"g",function(){ return "dns service"; }],
 ["dns domain",/^dns domain (\S+)$/,"g",function(){ return "dns domain"; }],
 ["syslog host",/^syslog host (\S+)(?: .+)?$/,"g",function(m){ return "syslog host "+m[1]; }],
 ["syslog",/^syslog (debug|info|notice) (on|off)$/,"g",function(m){ return "syslog "+m[1]; }],
 ["syslog facility",/^syslog facility (\S+)$/,"g",function(){ return "syslog facility"; }],
 ["telnetd",/^telnetd (host|service) (.+)$/,"g",function(m){ return "telnetd "+m[1]; }],
 ["sshd",/^sshd (host|service) (.+)$/,"g",function(m){ return "sshd "+m[1]; }],
 ["httpd",/^httpd (host|service) (.+)$/,"g",function(m){ return "httpd "+m[1]; }],
 ["timezone",/^timezone (\S+)$/,"g",function(){ return "timezone"; }],
 ["console",/^console (character|prompt|lines|columns|info) (.+)$/,"g",function(m){ return "console "+m[1]; }],
 ["login timer",/^login timer (\S+)$/,"g",function(){ return "login timer"; }],
 ["login user",/^login user (\S+) (\S+)$/,"g",function(m){ return "login user "+m[1]; }],
 ["statistics",/^statistics (traffic|nat) (on|off)$/,"g",function(m){ return "statistics "+m[1]; }],
 ["dashboard accumulate traffic",/^dashboard accumulate traffic (on|off)$/,"g",function(){ return "dashboard accumulate traffic"; }],
 /* pp select の中 */
 ["pp keepalive interval",/^pp keepalive interval (\S+)(?: (.+))?$/,"pp",function(){ return "pp keepalive interval"; },function(m){ return rtxInt(m[1])?null:RTXE.int; }],
 ["pp keepalive use",/^pp keepalive use (.+)$/,"pp",function(){ return "pp keepalive use"; }],
 ["pp always-on",/^pp always-on (on|off)(?: \d+)?$/,"pp",function(){ return "pp always-on"; }],
 ["pppoe use",/^pppoe use (lan[12])$/,"pp",function(){ return "pppoe use"; }],
 ["pppoe auto",/^pppoe auto (connect|disconnect) (on|off)$/,"pp",function(m){ return "pppoe auto "+m[1]; }],
 ["pppoe disconnect time",/^pppoe disconnect time (\S+)$/,"pp",function(){ return "pppoe disconnect time"; }],
 ["pp auth accept",/^pp auth accept (.+)$/,"pp",function(){ return "pp auth accept"; },function(m){ return m[1].split(" ").every(function(x){ return ["pap","chap","mschap","mschap-v2"].indexOf(x)>=0; })?null:rtxSim("pap・chap・mschap・mschap-v2 の中から入れます"); }],
 ["pp auth request",/^pp auth request (.+)$/,"pp",function(){ return "pp auth request"; }],
 ["pp auth myname",/^pp auth myname (\S+) (\S+)$/,"pp",function(){ return "pp auth myname"; }],
 ["ppp lcp mru",/^ppp lcp mru (on|off)(?: (\d+))?$/,"pp",function(){ return "ppp lcp mru"; }],
 ["ppp ipcp ipaddress",/^ppp ipcp ipaddress (on|off)$/,"pp",function(){ return "ppp ipcp ipaddress"; }],
 ["ppp ipcp msext",/^ppp ipcp msext (on|off)$/,"pp",function(){ return "ppp ipcp msext"; }],
 ["ppp ccp type",/^ppp ccp type (\S+)$/,"pp",function(){ return "ppp ccp type"; }],
 ["ip pp address",/^ip pp address (\S+)$/,"pp",function(){ return "ip pp address"; }],
 ["ip pp mtu",/^ip pp mtu (\S+)$/,"pp",function(){ return "ip pp mtu"; }],
 ["ip pp secure filter",/^ip pp secure filter (in|out)((?: \S+)+)$/,"pp",function(m){ return "ip pp secure filter "+m[1]; },function(m){ return rtxChkList(m[2]); }],
 ["ip pp nat descriptor",/^ip pp nat descriptor (\S+(?: \S+)*)$/,"pp",function(){ return "ip pp nat descriptor"; },function(m){ return m[1].split(" ").every(rtxInt)?null:RTXE.int; }],
 ["ip pp intrusion detection",/^ip pp intrusion detection (in|out)( .+)$/,"pp",function(m){ return "ip pp intrusion detection "+m[1]+m[2].replace(/ (on|off)$/,""); }],
 ["ip pp tcp mss limit",/^ip pp tcp mss limit (\S+)$/,"pp",function(){ return "ip pp tcp mss limit"; }],
 ["netvolante-dns",/^netvolante-dns (\S+) (\S+)(?: .+)?$/,"pp",function(m){ return "netvolante-dns "+m[1]+" "+m[2]; }],
 /* tunnel select の中 */
 ["tunnel encapsulation",/^tunnel encapsulation (ipsec|l2tpv3|l2tp|pptp|ipip|map-e)$/,"tun",function(){ return "tunnel encapsulation"; }],
 ["ipsec tunnel",/^ipsec tunnel (\S+)$/,"tun",function(){ return "ipsec tunnel"; },function(m){ return rtxInt(m[1])?null:RTXE.int; }],
 ["ip tunnel tcp mss limit",/^ip tunnel tcp mss limit (auto|\d+)$/,"tun",function(){ return "ip tunnel tcp mss limit"; }],
 ["ip tunnel secure filter",/^ip tunnel secure filter (in|out)((?: \S+)+)$/,"tun",function(m){ return "ip tunnel secure filter "+m[1]; },function(m){ return rtxChkList(m[2]); }],
 ["ip tunnel address",/^ip tunnel address (\S+)$/,"tun",function(){ return "ip tunnel address"; }],
 ["ip tunnel nat descriptor",/^ip tunnel nat descriptor (\S+)$/,"tun",function(){ return "ip tunnel nat descriptor"; }]
];
var RTX_VOCAB=["ip","pp","ppp","pppoe","nat","ipsec","dhcp","dns","syslog","tunnel","lan","console","login","administrator","schedule","snmp","ntpdate","httpd","telnetd","sshd","sftpd","switch","description","timezone","statistics","dashboard","save","show","ping","traceroute","restart","quit","exit","help","clear","disconnect","connect","less","copy","cold","security","user","ipv6","l2tp","bridge","netvolante-dns","operation","external-memory","usbhost","provider","pptp","alarm","rtfs"];

/* 1 行を読む。返すもの：{err} ／ {sel:{k,n}} ／ {set:{x,k,t}} ／ {del:{t}} ／ {en:{k,n,on}} ／ {pw:"admin"|"login"} ／ {none} */
function rtxParse(ctx,line){ const t=String(line).trim().replace(/\s+/g," "); if(!t) return {none:true}; let m;
  if((m=/^pp select (\S+)$/.exec(t))){ if(m[1]==="none") return {sel:{k:"",n:null}}; if(!rtxInt(m[1])) return {err:[RTXE.int]}; return {sel:{k:"pp",n:+m[1]}}; }
  if((m=/^tunnel select (\S+)$/.exec(t))){ if(m[1]==="none") return {sel:{k:"",n:null}}; if(!rtxInt(m[1])) return {err:[RTXE.int]}; return {sel:{k:"tunnel",n:+m[1]}}; }
  if(/^(pp|tunnel) select$/.test(t)) return {err:[RTXE.npar]};
  if((m=/^(pp|tunnel) (enable|disable) (\S+)$/.exec(t))){ if(m[3]!=="all"&&!rtxInt(m[3])) return {err:[RTXE.int]}; return {en:{k:m[1],n:m[3],on:m[2]==="enable"}}; }
  if((m=/^no (pp|tunnel) enable (\S+)$/.exec(t))) return {en:{k:m[1],n:m[2],on:false}};
  if(t==="administrator password") return {pw:"admin"}; if(t==="login password") return {pw:"login"};
  if((m=/^no (.+)$/.exec(t))) return {del:{t:m[1]}};
  const inPp=/^pp\d+$/.test(ctx), inTun=/^tunnel\d+$/.test(ctx);
  if((m=/^description (.+)$/.exec(t))&&!/^description lan[12] /.test(t)){ if(inPp||inTun) return {set:{x:ctx,k:"description",t:t}}; return {err:[RTXE.npar]}; }
  for(const S of RTXP){ m=S[1].exec(t); if(!m) continue;
    if(S[2]==="pp"&&!inPp) return {err:[RTXE.sel]}; if(S[2]==="tun"&&!inTun) return {err:[rtxSim("先に tunnel select でトンネルを選びます")]};
    const e=S[4]?S[4](m):null; if(e) return {err:[e]}; return {set:{x:S[2]==="g"?"":ctx,k:S[3](m),t:t}}; }
  for(const S of RTXP){ if(t===S[0]||t.indexOf(S[0]+" ")===0||(S[0]==="ip lan"&&/^ip lan[12]( |$)/.test(t))) return {err:[S[2]==="pp"&&!inPp?RTXE.sel:RTXE.npar]}; }
  if(/^(pp |ppp |pppoe |ip pp )/.test(t)&&!inPp) return {err:[RTXE.sel]};
  if(RTX_VOCAB.indexOf(t.split(" ")[0])>=0) return {err:[rtxSim("このシミュレーターでは、このコマンド（またはこの形）は使えません")]};
  return {err:[RTXE.name]}; }

/* 設定に 1 行入れる（管理ユーザー・文脈つき）。sh={ctx} を書きかえる。返すもの：出力の行 */
function rtxExec(R,sh,line){ const P=rtxParse(sh.ctx||"",line);
  if(P.none) return []; if(P.err) return P.err;
  if(P.sel){ sh.ctx=P.sel.k?P.sel.k+P.sel.n:""; return []; }
  if(P.en){ const ks=P.en.n==="all"?Object.keys(R.run).filter(function(k){ return R.run[k].x.indexOf(P.en.k)===0&&R.run[k].x!==""; }).map(function(k){ return R.run[k].x; }):[P.en.k+P.en.n];
    ks.forEach(function(x){ const k=x+"|"+P.en.k+" enable"; if(P.en.on){ R.seq=(R.seq||0)+1; R.run[k]={x:x,t:P.en.k+" enable "+x.replace(/^\D+/,""),s:R.seq}; } else delete R.run[k]; }); return []; }
  if(P.set){ const k=P.set.x+"|"+P.set.k; R.seq=(R.seq||0)+1; R.run[k]={x:P.set.x,t:P.set.t,s:R.seq}; return []; }
  if(P.del){ const t=P.del.t; Object.keys(R.run).forEach(function(k){ const e=R.run[k]; if(e.x!==""&&e.x!==sh.ctx) return; const key=k.slice(k.indexOf("|")+1); if(t===key||t.indexOf(key+" ")===0) delete R.run[k]; });
    if(t==="administrator password") delete R.pw.admin; if(t==="login password") delete R.pw.login; return []; }
  return []; }
function rtxLoadLines(R,lines){ const sh={ctx:""}; const out=[]; lines.forEach(function(l){ l=String(l); if(/^\s*#/.test(l)||!l.trim()) return; const o=rtxExec(R,sh,l.trim()); if(o.length) out.push(l.trim()+" → "+o.join(" ")); }); return out; }

/* ---------- 設定 → 中身（モデル） ---------- */
function rtxModel(run){ const M={lan:{lan1:{},lan2:{}},pp:{},tun:{},sa:{},ike:{},filters:{},dyn:{},nat:{},routes:[],dhcp:{svc:null,scopes:{},opts:{}},dns:{host:null,servers:null,spoof:false},syslog:{hosts:[]},login:{},autoRefresh:false,telnet:null};
  const ent=Object.keys(run).map(function(k){ return run[k]; }).sort(function(a,b){ return (a.s||0)-(b.s||0); });
  ent.forEach(function(e){ const t=e.t; let m; const X=e.x;
    if(/^pp\d+$/.test(X)){ const n=X.slice(2), P=M.pp[n]||(M.pp[n]={n:+n});
      if((m=/^pp enable/.exec(t))) P.en=true; else if((m=/^pppoe use (\S+)/.exec(t))) P.use=m[1]; else if((m=/^pp auth myname (\S+) (\S+)/.exec(t))){ P.user=m[1]; P.pw=m[2]; } else if((m=/^pp auth accept (.+)/.exec(t))) P.accept=m[1];
      else if((m=/^ppp ipcp msext (on|off)/.exec(t))) P.msext=m[1]==="on"; else if((m=/^ppp ipcp ipaddress (on|off)/.exec(t))) P.ipcpAddr=m[1]==="on"; else if((m=/^pp always-on (on|off)/.exec(t))) P.always=m[1]==="on";
      else if((m=/^ip pp secure filter (in|out) (.+)/.exec(t))){ const L=m[2].split(" "), di=L.indexOf("dynamic"); if(m[1]==="in") P.secIn=L.filter(function(x){ return x!=="dynamic"; }).map(Number); else { P.secOut=(di>=0?L.slice(0,di):L).map(Number); P.dynOut=di>=0?L.slice(di+1).map(Number):[]; } }
      else if((m=/^ip pp nat descriptor (.+)/.exec(t))) P.nat=m[1].split(" ").map(Number); else if((m=/^description (.+)/.exec(t))) P.desc=m[1].replace(/^pp /,""); else if((m=/^ip pp address (\S+)/.exec(t))) P.addr=m[1];
      return; }
    if(/^tunnel\d+$/.test(X)){ const n=X.slice(6), T=M.tun[n]||(M.tun[n]={n:+n});
      if(/^tunnel enable/.test(t)) T.en=true; else if((m=/^ipsec tunnel (\d+)/.exec(t))) T.pol=+m[1]; else if((m=/^tunnel encapsulation (\S+)/.exec(t))) T.encap=m[1]; else if((m=/^description (.+)/.exec(t))) T.desc=m[1].replace(/^tunnel /,""); else if((m=/^ip tunnel tcp mss limit (\S+)/.exec(t))) T.mss=m[1];
      return; }
    if((m=/^ip (lan[12]) address (\S+)/.exec(t))) M.lan[m[1]].addr=m[2];
    else if((m=/^ip (lan[12]) secure filter (in|out) (.+)/.exec(t))){ const L=m[3].split(" "), di=L.indexOf("dynamic"), Q=M.lan[m[1]]; if(m[2]==="in") Q.secIn=L.filter(function(x){ return x!=="dynamic"; }).map(Number); else { Q.secOut=(di>=0?L.slice(0,di):L).map(Number); Q.dynOut=di>=0?L.slice(di+1).map(Number):[]; } }
    else if((m=/^ip (lan[12]) nat descriptor (.+)/.exec(t))) M.lan[m[1]].nat=m[2].split(" ").map(Number);
    else if((m=/^description (lan[12]) (.+)/.exec(t))) M.lan[m[1]].desc=m[2];
    else if((m=/^lan shutdown (lan[12])/.exec(t))) M.lan[m[1]].shut=true;
    else if((m=/^ip route (\S+) gateway (\S+)(?: (\S+))?/.exec(t))){ const g=m[2]==="pp"||m[2]==="tunnel"?{t:m[2],v:+m[3]}:m[2]==="dhcp"?{t:"dhcp",v:m[3]}:{t:"ip",v:m[2]}; M.routes.push({dst:m[1],gw:g,t:t}); }
    else if((m=/^ip filter dynamic (\d+) (\S+) (\S+) (\S+)/.exec(t))) M.dyn[m[1]]={n:+m[1],src:m[2],dst:m[3],proto:m[4]};
    else if((m=/^ip filter (\d+) (\S+) (\S+)(?: (\S+))?(?: (\S+))?(?: (\S+))?(?: (\S+))?/.exec(t))) M.filters[m[1]]={n:+m[1],act:m[2],src:m[3],dst:m[4]||"*",proto:m[5]||"*",sport:m[6]||"*",dport:m[7]||"*"};
    else if((m=/^nat descriptor type (\d+) (\S+)/.exec(t))){ const N=M.nat[m[1]]||(M.nat[m[1]]={n:+m[1],st:{}}); N.type=m[2]; }
    else if((m=/^nat descriptor address (outer|inner) (\d+) (\S+)/.exec(t))){ const N=M.nat[m[2]]||(M.nat[m[2]]={n:+m[2],st:{}}); N[m[1]]=m[3]; }
    else if((m=/^nat descriptor masquerade static (\d+) (\d+) (\S+) (\S+)(?: (\S+))?/.exec(t))){ const N=M.nat[m[1]]||(M.nat[m[1]]={n:+m[1],st:{}}); let op=null, ip=null; if(m[5]){ const q=m[5].split("="); op=rtxPortOne(q[0]); ip=q.length>1?rtxPortOne(q[1]):op; } N.st[m[2]]={id:+m[2],ip:m[3],proto:m[4],port:op,iport:ip}; }
    else if((m=/^ipsec sa policy (\d+) (\d+) (\S+)(?: (\S+))?(?: (\S+))?/.exec(t))) M.sa[m[1]]={p:+m[1],gw:+m[2],proto:m[3],enc:m[4]||null,hash:m[5]||null};
    else if((m=/^ipsec ike (encryption|group|hash|nat-traversal|pfs|local address|remote address|keepalive use|keepalive log|local id|remote id) (\d+) (.+)/.exec(t))){ const G=M.ike[m[2]]||(M.ike[m[2]]={}); const k={"local address":"local","remote address":"remote","keepalive use":"ka","nat-traversal":"natt","keepalive log":"kalog","local id":"lid","remote id":"rid"}[m[1]]||m[1]; G[k]=m[3].split(" ")[0]; }
    else if((m=/^ipsec ike pre-shared-key (\d+) (?:text )?(\S+)/.exec(t))){ const G=M.ike[m[1]]||(M.ike[m[1]]={}); G.psk=m[2]; }
    else if((m=/^ipsec auto refresh (on|off)$/.exec(t))) M.autoRefresh=m[1]==="on";
    else if((m=/^dhcp service (\S+)/.exec(t))) M.dhcp.svc=m[1];
    else if((m=/^dhcp scope option (\d+) (.+)/.exec(t))){ const o={}; m[2].split(" ").forEach(function(x){ const q=x.split("="); o[q[0]]=q[1]; }); M.dhcp.opts[m[1]]=o; }
    else if((m=/^dhcp scope (\d+) (\d+\.\d+\.\d+\.\d+)-(\d+\.\d+\.\d+\.\d+)\/(\d+)(?: (.+))?/.exec(t))){ const S={s:m[2],e:m[3],len:+m[4]}; const ex=(m[5]||"").split(" "); for(let i=0;i<ex.length;i++){ if(ex[i]==="gateway") S.gw=ex[i+1]; if(ex[i]==="expire") S.expire=ex[i+1]; } M.dhcp.scopes[m[1]]=S; }
    else if((m=/^dns host (.+)/.exec(t))) M.dns.host=m[1];
    else if((m=/^dns server (pp|dhcp) (\S+)/.exec(t))) M.dns.servers={t:m[1],v:m[2]};
    else if((m=/^dns server ([\d. ]+)$/.exec(t))) M.dns.servers={t:"ip",v:m[1].split(" ")};
    else if((m=/^dns private address spoof (on|off)/.exec(t))) M.dns.spoof=m[1]==="on";
    else if((m=/^syslog host (\S+)/.exec(t))) M.syslog.hosts.push(m[1]);
    else if((m=/^syslog (debug|info|notice) (on|off)/.exec(t))) M.syslog[m[1]]=m[2]==="on";
    else if((m=/^telnetd host (.+)/.exec(t))) M.telnet=m[1];
  });
  return M; }

/* ---------- show config（実機の並び） ---------- */
var RTX_GORD=[[/^login password/,0],[/^administrator password/,1],[/^login user/,2],[/^user attribute/,3],[/^login timer/,4],[/^timezone/,5],[/^console/,6],[/^ip route default/,7],[/^ip route/,8],
  [/^(description|ip|lan shutdown) lan1/,10],[/^(description|ip|lan shutdown) lan2/,11],[/^ip filter dynamic/,31],[/^ip filter/,30],[/^nat descriptor type/,40],[/^nat descriptor address/,41],[/^nat descriptor masquerade incoming/,42],[/^nat descriptor masquerade static/,43],[/^nat descriptor/,44],
  [/^ipsec auto refresh/,50],[/^ipsec/,51],[/^syslog/,60],[/^telnetd/,70],[/^sshd/,71],[/^httpd/,72],[/^dhcp service/,80],[/^dhcp server/,81],[/^dhcp scope bind/,83],[/^dhcp scope option/,84],[/^dhcp scope/,82],[/^dns host/,90],[/^dns service/,91],[/^dns server select/,93],[/^dns server/,92],[/^dns/,94],[/^statistics/,95],[/^dashboard/,96]];
var RTX_PPORD=["description","pp keepalive interval","pp keepalive use","pp always-on","pppoe use","pppoe auto connect","pppoe auto disconnect","pppoe disconnect time","pp auth accept","pp auth request","pp auth myname","ppp lcp mru","ppp ipcp ipaddress","ppp ipcp msext","ppp ccp type","ip pp address","ip pp mtu","ip pp secure filter in","ip pp secure filter out","ip pp intrusion detection","ip pp nat descriptor","ip pp tcp mss limit","netvolante-dns","pp enable"];
var RTX_TUORD=["description","tunnel encapsulation","ipsec tunnel","ip tunnel address","ip tunnel secure filter in","ip tunnel secure filter out","ip tunnel nat descriptor","ip tunnel tcp mss limit","tunnel enable"];
function rtxNumKey(t){ const n=(t.match(/\d+/g)||[]).map(Number); return n; }
function rtxCmpNum(a,b){ const x=rtxNumKey(a), y=rtxNumKey(b); for(let i=0;i<Math.max(x.length,y.length);i++){ const d=(x[i]||0)-(y[i]||0); if(d) return d; } return a<b?-1:a>b?1:0; }
function rtxShowLines(R){ const run=R.run, E=Object.keys(run).map(function(k){ return {k:k.slice(k.indexOf("|")+1),x:run[k].x,t:run[k].t,s:run[k].s||0}; });
  const disp=function(e){ if(e.k==="administrator password"||e.k==="login password") return e.k+" encrypted *"; return e.t; };
  const G=E.filter(function(e){ return e.x===""; }), out=[];
  const gOrd=function(t){ for(const g of RTX_GORD){ if(g[0].test(t)) return g[1]; } return 99; };
  /* ipsec の行のうち、トンネルの中に出すもの */
  const tuns=Object.keys(run).map(function(k){ return run[k].x; }).filter(function(x,i,a){ return /^tunnel\d+$/.test(x)&&a.indexOf(x)===i; }).sort(rtxCmpNum);
  const inTun={}; tuns.forEach(function(x){ const pe=E.filter(function(e){ return e.x===x&&e.k==="ipsec tunnel"; })[0]; if(!pe) return; const P=+pe.t.split(" ")[2]; const sp=G.filter(function(e){ return e.k==="ipsec sa policy "+P; })[0]; const gw=sp?sp.t.split(" ")[4]:null;
    inTun[x]={sp:sp,ike:gw?G.filter(function(e){ return /^ipsec ike /.test(e.k)&&e.k.split(" ").pop()===gw; }):[]}; });
  const used={}; Object.keys(inTun).forEach(function(x){ const T=inTun[x]; if(T.sp) used[T.sp.k]=1; T.ike.forEach(function(e){ used[e.k]=1; }); });
  if(R.pw&&R.pw.login) G.push({k:"login password",t:"login password",x:"",s:-2}); if(R.pw&&R.pw.admin) G.push({k:"administrator password",t:"administrator password",x:"",s:-1});
  const glob=G.filter(function(e){ return !used[e.k]; }).sort(function(a,b){ const d=gOrd(a.t)-gOrd(b.t); if(d) return d; if(/^ip route/.test(a.t)||/^ip filter|^nat descriptor|^dhcp scope/.test(a.t)) return rtxCmpNum(a.t,b.t); return a.s-b.s; });
  const before=glob.filter(function(e){ return gOrd(e.t)<20; }), after=glob.filter(function(e){ return gOrd(e.t)>=20; });
  before.forEach(function(e){ out.push(disp(e)); });
  const pps=Object.keys(run).map(function(k){ return run[k].x; }).filter(function(x,i,a){ return /^pp\d+$/.test(x)&&a.indexOf(x)===i; }).sort(rtxCmpNum);
  const ordOf=function(O,k){ const i=O.indexOf(k); if(i>=0) return i; const j=O.findIndex(function(o){ return k.indexOf(o)===0; }); return j<0?50:j; };
  pps.forEach(function(x){ const L=E.filter(function(e){ return e.x===x; }).sort(function(a,b){ return ordOf(RTX_PPORD,a.k)-ordOf(RTX_PPORD,b.k)||a.s-b.s; });
    out.push("pp select "+x.slice(2)); L.forEach(function(e){ out.push(" "+e.t); }); });
  tuns.forEach(function(x){ const L=E.filter(function(e){ return e.x===x; }).sort(function(a,b){ return ordOf(RTX_TUORD,a.k)-ordOf(RTX_TUORD,b.k)||a.s-b.s; });
    out.push("tunnel select "+x.slice(6)); L.forEach(function(e){ out.push(" "+e.t); if(e.k==="ipsec tunnel"&&inTun[x]){ const T=inTun[x]; if(T.sp) out.push("  "+T.sp.t); T.ike.slice().sort(function(a,b){ return a.k<b.k?-1:a.k>b.k?1:0; }).forEach(function(i){ out.push("  "+i.t); }); } }); });
  after.forEach(function(e){ out.push(disp(e)); });
  return out; }
function rtxMac(dv,i){ const h=h32(dv.id+"#rtxmac"); return "ac:44:f2:"+[(h>>>16)&255,(h>>>8)&255,(h+i)&255].map(function(v){ return ("0"+v.toString(16)).slice(-2); }).join(":"); }
function rtxSerial(dv){ return "M5B0"+String(h32(dv.id+"#sn")%100000).padStart(5,"0"); }
function rtxHeader(dv){ const d=new Date(), mo=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()];
  return ["# RTX830 "+RTX_REV+" ("+RTX_REVD+")","# MAC Address : "+rtxMac(dv,0)+", "+rtxMac(dv,1),"# Memory 256Mbytes, 2LAN","# main:  RTX830 ver=00 serial="+rtxSerial(dv)+" MAC-Address="+rtxMac(dv,0)+" MAC-Address="+rtxMac(dv,1),"# Reporting Date: "+mo+" "+d.getDate()+" "+p2(d.getHours())+":"+p2(d.getMinutes())+":"+p2(d.getSeconds())+" "+d.getFullYear()]; }
function rtxBanner(dv){ return ["","RTX830 "+RTX_REV+" ("+RTX_REVD+")","Copyright (c) 1994-2023 Yamaha Corporation. All Rights Reserved.","To display the software copyright statement, use 'show copyright' command.",rtxMac(dv,0)+", "+rtxMac(dv,1),"Memory 256Mbytes, 2LAN"]; }

/* =====================================================================
   PPPoE（ISP の BAS：dv.bas={port, users:{名前:{pw, ip, peer, dns}}}）
   ===================================================================== */
Net.prototype.rtxPpEval=function(dv,M){ const self=this, out={};
  Object.keys(M.pp).forEach(function(n){ const P=M.pp[n], st={n:+n,up:false,why:null};
    if(dv.off) st.why="off"; else if(!P.en) st.why="disabled"; else if(!P.use) st.why="nouse";
    else { const L=M.lan[P.use]||{}, peer=self.peerOf(dv.id,P.use), B=peer&&self.dev(peer.d), bf=B&&B.cfg&&B.cfg.ifs?B.cfg.ifs[peer.i]:null;
      if(L.shut||!peer) st.why="link";
      else if(!B||B.off||!B.bas||B.bas.port!==peer.i||(bf&&bf.shut)) st.why="nobas";
      else if(!P.accept||!/(^| )(chap|pap)( |$)/.test(P.accept)) st.why="accept";
      else { const U=B.bas.users[P.user]; if(!P.user||!U||U.pw!==P.pw) st.why="auth"; else { st.up=true; st.ip=U.ip; st.peer=U.peer; st.dns=P.msext?(U.dns||null):null; st.bas=B.id; st.lan=P.use; st.ipcp=P.ipcpAddr!==false; } } }
    st.user=P.user||null; st.pw=P.pw||null; out[n]=st; });
  return out; };
Net.prototype.rtxPpTrans=function(dv,st){ const rt=this.r(dv.id), first=!rt.ppSt, prev=rt.ppSt||{}, H=rt.ppH||(rt.ppH={}), self=this; let now=Date.now();
  /* 開いた（読みこんだ）ときにもうつながっているものは、起動のすこしあとからつながっていたことにする */
  if(first){ const b=rtxBootAt(this,dv.id); now=Math.max(b+40000,Date.now()-(6*3600000+(h32(dv.id+"#pp")%36000)*1000)); if(now>Date.now()) now=Date.now(); }
  Object.keys(st).forEach(function(n){ const a=prev[n], b=st[n], h=H[n]||(H[n]={});
    /* IPCP で決まった値（DNS など）は、つなぎ直すまで変わらない（disconnect・pp disable/enable でつなぎ直す） */
    const recon=!!h.recon; h.recon=false;
    if(b.up&&a&&a.up&&a.ip===b.ip&&!recon) b.dns=a.dns;
    if(recon&&b.up&&a&&a.up) h.last={s:h.t0,e:now,cause:null};
    if(b.up&&(!(a&&a.up)||recon)){ h.t0=now; h.rx=h.rx||0; h.tx=h.tx||0; self.rtxLog(dv.id,"PPPOE["+p2(+n)+"] PPPoE Connect",now); self.rtxLog(dv.id,rtxPPn(n)+" PPP/IPCP up  (Local: "+b.ip+", Remote: "+b.peer+")",now); }
    if(!b.up&&a&&a.up){ h.last={s:h.t0,e:now,cause:b.why==="auth"?"PPP: 認証失敗":null}; h.t0=null; }
    if(b.why==="auth"&&!(a&&a.why==="auth"&&a.user===b.user&&a.pw===b.pw)){ now=Date.now(); h.last={s:now,e:now+1000,cause:"PPP: 認証失敗"}; h.failAt=now; self.rtxLog(dv.id,"PPPOE["+p2(+n)+"] Disconnected, cause [PPP: Authentication failed]"); } }); };

/* ---------- 設定 → 機器の中身（IOS の形） ---------- */
Net.prototype.rtxCompile=function(dv,M){ const c=dv.cfg, rt=this.r(dv.id), PS=rt.ppSt||{}; c.host=dv.label; c.cdp=false; c.lookup=false;
  RTX_PORTS.forEach(function(n){ if(!c.ifs[n]) c.ifs[n]=newIf("router",n); const f=c.ifs[n], L=M.lan[n]||{}, a=L.addr&&L.addr!=="dhcp"?rtxCidr(L.addr):null; f.shut=!!L.shut; f.desc=L.desc||null; f.ip=a?n2ip(a.ip):null; f.mask=a?n2ip(len2mask(a.len)):null; f.cdp=false; delete f.acl; delete f.nat; });
  Object.keys(PS).forEach(function(n){ const s=PS[n]; if(s.up&&s.lan&&c.ifs[s.lan]){ c.ifs[s.lan].ip=s.ip; c.ifs[s.lan].mask="255.255.255.252"; } });
  const ppUp=Object.keys(PS).map(function(n){ return PS[n]; }).filter(function(s){ return s.up; })[0]||null;
  c.routes=[]; M.routes.forEach(function(r){ const d=r.dst==="default"?{net:0,len:0}:rtxCidr(r.dst); if(!d) return; const g=r.gw; let o=null;
    if(g.t==="pp"){ const s=PS[g.v]; if(s&&s.up) o={nh:s.peer,ifn:null}; } else if(g.t==="tunnel") o={nh:null,ifn:"Tunnel"+g.v}; else if(g.t==="ip") o={nh:g.v,ifn:null};
    if(o) c.routes.push({net:n2ip(d.net),mask:n2ip(len2mask(d.len)),nh:o.nh,ifn:o.ifn,ad:1}); });
  Object.keys(c.ifs).forEach(function(n){ const m=/^Tunnel(\d+)$/.exec(n); if(m&&!M.tun[m[1]]) delete c.ifs[n]; });
  const cr={pol:{},keys:[],ts:{},profs:{}}; let pi=100;
  Object.keys(M.tun).forEach(function(n){ const T=M.tun[n], P=T.pol!=null?M.sa[T.pol]:null, G=P?(M.ike[P.gw]||{}):null, ifn="Tunnel"+n;
    if(!c.ifs[ifn]) c.ifs[ifn]=newIf("router",ifn); const f=c.ifs[ifn]; f.ip=null; f.mask=null; f.desc=T.desc||null; f.shut=!T.en;
    const wire=ppUp?ppUp.ip:(c.ifs.lan2&&c.ifs.lan2.ip)||null; f.tun={src:wire,dst:G&&G.remote&&ip2n(G.remote)!=null?G.remote:null,mode:"ipsec",ka:null,prot:P&&G&&(T.encap==null||T.encap==="ipsec")?"RTXP"+n:null};
    if(P&&G){ cr.ts["RTXTS"+n]={enc:RTX_ESPENC[P.enc]||null,hash:RTX_ESPH[P.hash]||null,mode:"tunnel"}; cr.profs["RTXP"+n]={ts:["RTXTS"+n]}; if(G.psk&&G.remote&&ip2n(G.remote)!=null) cr.keys.push({addr:G.remote,mask:"255.255.255.255",key:G.psk});
      cr.pol[+n]={enc:RTX_IKEENC[G.encryption||"3des-cbc"],hash:G.hash||"sha",auth:"pre-share",group:RTX_GRP[G.group||"modp1024"],life:28800}; } });
  /* 応答側としては、サポートするどの組み合わせでも受ける（ipsec ike negotiate-strictly が off のとき。実機と同じ） */
  if(Object.keys(cr.pol).length){ ["aes","aes 256","3des","des"].forEach(function(e){ ["sha","sha256","md5"].forEach(function(h){ [1,2,5,14].forEach(function(g){ cr.pol[pi++]={enc:e,hash:h,auth:"pre-share",group:g,life:28800,any:true}; }); }); }); }
  c.crypto=cr;
  /* DHCP サーバー */
  const D={pools:{},excl:[],off:M.dhcp.svc!=="server"};
  if(M.dhcp.svc==="server") Object.keys(M.dhcp.scopes).forEach(function(n){ const S=M.dhcp.scopes[n], s=ip2n(S.s), e=ip2n(S.e); if(s==null||e==null) return; const net=band(s,len2mask(S.len)), bc=net+Math.pow(2,32-S.len)-1;
    let me=null; RTX_PORTS.forEach(function(p){ const f=c.ifs[p]; if(f.ip&&inNet(ip2n(f.ip),net,S.len)) me=f.ip; });
    const O=M.dhcp.opts[n]||{}, dns=O.dns?O.dns.split(","):(me?[me]:[]);
    D.pools["SCOPE"+n]={net:n2ip(net),mask:n2ip(len2mask(S.len)),gw:[S.gw||me].filter(Boolean),dns:dns,lease:[3,0,0]};
    if(s>net+1) D.excl.push({s:n2ip(net+1),e:n2ip(s-1)}); if(e<bc-1) D.excl.push({s:n2ip(e+1),e:n2ip(bc-1)}); });
  c.dhcp=D; };
(function(){ const rc=Net.prototype.recompute; Net.prototype.recompute=function(){ const self=this;
  try{ this.data.devs.forEach(function(dv){ if(!rtxDev(dv)) return; const rt=self.r(dv.id), M=rtxModel(RTXC(dv.cfg).run); rt.rtxM=M; const st=self.rtxPpEval(dv,M); self.rtxPpTrans(dv,st); rt.ppSt=st; self.rtxCompile(dv,M); }); }catch(e){ if(typeof console!=="undefined") console.error(e); }
  const V=rc.apply(this,arguments);
  try{ this.data.devs.forEach(function(dv){ if(rtxDev(dv)) self.rtxTunTrans(dv); }); }catch(e){ if(typeof console!=="undefined") console.error(e); }
  return V; }; })();
Net.prototype.rtxM=function(d){ const rt=this.r(d); if(!rt.rtxM) rt.rtxM=rtxModel(RTXC(this.dev(d).cfg).run); return rt.rtxM; };
/* トンネルが上がった／下がった：ログ */
Net.prototype.rtxTunInfo=function(d,n){ const V=this.view; return V&&V.tun?V.tun[d+"|Tunnel"+n]||null:null; };
Net.prototype.rtxTunTrans=function(dv){ const self=this, rt=this.r(dv.id), M=this.rtxM(dv.id), first=!rt.tunPrev, prev=rt.tunPrev||(rt.tunPrev={}); let now=Date.now();
  if(first){ const H=rt.ppH||{}, t=Object.keys(H).map(function(n){ return H[n].t0||0; }).filter(Boolean)[0]; if(t) now=Math.min(Date.now(),t+3000); }
  Object.keys(M.tun).forEach(function(n){ const I=self.rtxTunInfo(dv.id,n), up=!!(I&&I.pr&&I.peer), T=M.tun[n], P=T.pol!=null?M.sa[T.pol]:null, G=P?M.ike[P.gw]||{}:{}, gw=P?P.gw:n, h=prev[n]||(prev[n]={up:false});
    const loc=G.local||(I&&I.src!=null?n2ip(I.src):"-");
    if(up&&!h.up){ h.up=true; h.t0=now; rt.saSeq=(rt.saSeq||0)+1; const base=rt.saSeq*3-2; h.sa=[base,base+1,base+2];
      if(M.autoRefresh||G.ka==="on") self.rtxLog(dv.id,"[IKE] initiate ISAKMP phase to "+G.remote+" (local address "+loc+")",now); else self.rtxLog(dv.id,"[IKE] respond ISAKMP phase to "+G.remote,now);
      [["[IKE] add ISAKMP SA["+h.sa[0]+"] (gateway["+gw+"])"],["[IKE] setup IPsec SAs (gateway["+gw+"], ISAKMP SA["+h.sa[0]+"])"],["[IKE] add IPsec SA["+h.sa[1]+"]"],["[IKE] add IPsec SA["+h.sa[2]+"]"],["IP Tunnel["+n+"] Up"]].forEach(function(x){ self.rtxLog(dv.id,x[0],now); }); }
    else if(!up&&h.up){ h.up=false; h.t1=Date.now(); self.rtxLog(dv.id,"IP Tunnel["+n+"] Down"); }
    if(!up&&T.en&&G.remote&&I&&I.src!=null&&(M.autoRefresh||G.ka==="on")&&(!h.try||Date.now()-h.try>30000)){ if(first&&now<Date.now()-60000) self.rtxLog(dv.id,"[IKE] initiate ISAKMP phase to "+G.remote+" (local address "+loc+")",now); h.try=Date.now(); self.rtxLog(dv.id,"[IKE] initiate ISAKMP phase to "+G.remote+" (local address "+loc+")"); } }); };

/* ---------- ログ（IOS の形のログは出さない。RTX のログは show log で見る） ---------- */
(function(){ const lg0=Net.prototype.log; Net.prototype.log=function(d,msg,delay){ const dv=this.dev(d); if(rtxDev(dv)) return; return lg0.apply(this,arguments); }; })();
Net.prototype.rtxLog=function(d,msg,t){ const dv=this.dev(d); if(!dv||dv.off) return; const rt=this.r(d), L=rt.rtxlog||(rt.rtxlog=[]); L.push({t:t||Date.now(),m:msg}); L.sort(function(a,b){ return a.t-b.t; }); if(L.length>400) L.shift(); };

/* =====================================================================
   データ：受信（NAT → フィルター）と送信（フィルター → NAT）
   ===================================================================== */
Net.prototype.rtxLif=function(d,ifn){ const M=this.rtxM(d), rt=this.r(d), PS=rt.ppSt||{};
  let m=/^Tunnel(\d+)$/.exec(ifn||""); if(m){ return {k:"tun",n:+m[1],name:"TUNNEL["+m[1]+"]",fin:null,fout:null,dyn:null,nat:null}; }
  const pp=Object.keys(PS).map(function(n){ return PS[n]; }).filter(function(s){ return s.up&&s.lan===ifn; })[0];
  if(pp){ const P=M.pp[pp.n]||{}; return {k:"pp",n:pp.n,name:rtxPPn(pp.n),fin:P.secIn||null,fout:P.secOut||null,dyn:P.dynOut||null,nat:P.nat?P.nat[0]:null,outer:ip2n(pp.ip)}; }
  const L=M.lan[ifn]||{}, a=L.addr?rtxCidr(L.addr):null; return {k:"lan",n:ifn,name:String(ifn).toUpperCase(),fin:L.secIn||null,fout:L.secOut||null,dyn:L.dynOut||null,nat:L.nat?L.nat[0]:null,outer:a?a.ip:null}; };
function rtxFilt(M,list,p){ for(const n of list){ const F=M.filters[n]; if(!F) continue; if(rtxFHit(F,p)) return {pass:!/^reject/.test(F.act),n:n,F:F}; } return {pass:false,n:null}; }
function rtxDynFind(M,list,p){ for(const n of (list||[])){ const D=M.dyn[n]; if(D&&rtxDynHit(D,p)) return n; } return null; }
function rtxBag(net,d,ctx){ ctx.rtx=ctx.rtx||{}; return ctx.rtx[d]||(ctx.rtx[d]={m:[],s:[],own:[]}); }
function rtxAge(L,ms){ const now=Date.now(); return (L||[]).filter(function(e){ return e.st||now-e.t<ms; }); }
function rtxFind(net,d,ctx,kind,fn){ const b=rtxBag(net,d,ctx), rt=net.r(d), now=Date.now(); const A=b[kind].filter(fn); if(A.length) return A[A.length-1];
  const L=(rt["rtx_"+kind]||[]).filter(function(e){ return now-e.t<(e.proto==="icmp"?60000:900000)&&fn(e); }); return L.length?L[L.length-1]:null; }
function rtxPut(net,d,ctx,kind,e,learn){ e.t=Date.now(); rtxBag(net,d,ctx)[kind].push(e); if(learn){ const rt=net.r(d), L=rt["rtx_"+kind]||(rt["rtx_"+kind]=[]); const k=JSON.stringify([e.proto,e.li,e.lp,e.ri,e.rp,e.src,e.sport,e.dst,e.dport]); const ex=L.filter(function(x){ return x._k===k; })[0]; if(ex){ ex.t=e.t; return; } e._k=k; L.push(e); if(L.length>200) L.shift(); } }
function rtxRev(e,p){ if(p.proto!==e.proto||p.src!==e.dst||p.dst!==e.src) return false; if(p.proto==="tcp"||p.proto==="udp") return p.sport===e.dport&&p.dport===e.sport; if(p.proto==="icmp") return p.itype===0||p.itype===3||p.itype===11; return true; }
function rtxStatic(N,p,dir){ if(!N) return null; const L=Object.keys(N.st).map(function(k){ return N.st[k]; });
  for(const S of L){ if(S.proto!==p.proto) continue; const ip=ip2n(S.ip);
    if(dir==="out"){ if(p.src!==ip) continue; if((p.proto==="tcp"||p.proto==="udp")&&S.iport!=null&&p.sport!==S.iport) continue; return S; }
    else { if((p.proto==="tcp"||p.proto==="udp")&&S.port!=null&&p.dport!==S.port) continue; return S; } } return null; }
function rtxCount(net,d,L,dir,hits){ if(!hits||L.k!=="pp") return; const H=(net.r(d).ppH||{})[L.n]; if(!H) return; if(dir==="in") H.rx=(H.rx||0)+hits; else H.tx=(H.tx||0)+hits; }
Net.prototype.rtxIn=function(d,inIf,p,ctx,opt,hits){ const M=this.rtxM(d), L=this.rtxLif(d,inIf), notes=[], learn=!!(opt&&opt.learn), T=opt&&opt.trace;
  if(L.k==="tun") return {pkt:p,notes:["TUNNEL["+L.n+"] から受信（IPsec で守られた通信）"]};
  rtxCount(this,d,L,"in",hits);
  let np=cpk(p), own=false;
  /* ① NAT（外側のアドレスあて） */
  const N=L.nat!=null?M.nat[L.nat]:null;
  if(N&&N.type&&N.type!=="none"&&L.outer!=null&&p.dst===L.outer){
    const S=rtxStatic(N,p,"in");
    if(S){ np.dst=ip2n(S.ip); if(S.iport!=null&&S.port!=null&&S.iport!==S.port) np.dport=S.iport; notes.push("静的 IP マスカレード（NAT ディスクリプター "+L.nat+" の "+S.id+"）："+n2ip(p.dst)+" → "+S.ip); }
    else { const E=rtxFind(this,d,ctx,"m",function(e){ return e.proto===p.proto&&e.gp===p.dport&&e.ri===p.src&&(p.proto==="icmp"||e.rp===p.sport); });
      const X=!E&&p.proto==="icmp"&&(p.itype===3||p.itype===11)&&p.emb?rtxFind(this,d,ctx,"m",function(e){ return e.proto===p.emb.proto&&e.gp===p.emb.sport&&e.ri===p.emb.dst; }):null;
      if(E){ np.dst=E.li; np.dport=E.lp; if(p.proto==="icmp") np.sport=E.lp; notes.push("IP マスカレードの戻り："+n2ip(p.dst)+":"+p.dport+" → "+n2ip(E.li)+":"+E.lp); }
      else if(X){ np.dst=X.li; np.emb=Object.assign({},p.emb,{src:X.li,sport:X.lp}); notes.push("IP マスカレードの戻り（ICMP エラーの中の元のパケットから）："+n2ip(p.dst)+" → "+n2ip(X.li)); }
      else if(rtxFind(this,d,ctx,"own",function(e){ return rtxRev(e,p); })){ own=true; notes.push("ルーター自身の通信の戻り"); }
      else return fwDrop("fw",L.name+"：IP マスカレードの変換表にない（外から始まる通信）→ 破棄",T); } }
  else if(L.k==="pp"&&rtxFind(this,d,ctx,"own",function(e){ return rtxRev(e,p); })){ own=true; notes.push("ルーター自身の通信の戻り"); }
  /* ② IP フィルター（NAT のあとのアドレスで見る） */
  if(!own&&L.fin){ const ds=rtxFind(this,d,ctx,"s",function(e){ return rtxRev(e,np); });
    if(ds) notes.push("動的フィルター "+ds.dyn+" の戻り → 通す");
    else { const r=rtxFilt(M,L.fin,np); if(!r.pass) return fwDrop("fw",L.name+"：IP フィルター "+(r.n!=null?r.n+"（"+r.F.act+"）":"に一致なし（暗黙の reject）")+" → 破棄",T); notes.push(L.name+"：IP フィルター "+r.n+"（"+r.F.act+"）で通す"); } }
  return {pkt:np,notes:notes}; };
Net.prototype.rtxOut=function(d,inIf,outIf,p,ctx,opt,hits){ const M=this.rtxM(d), L=this.rtxLif(d,outIf), notes=[], learn=!!(opt&&opt.learn), T=opt&&opt.trace;
  if(L.k==="tun") return {pkt:p,notes:["TUNNEL["+L.n+"] へ送信（IPsec で暗号化）"]};
  /* 静的 NAT で入ってきた通信の戻り（内側のサーバー → 外）は、外への送信フィルターを通る */
  let dyn=null;
  if(L.fout){ const r=rtxFilt(M,L.fout,p); if(!r.pass) return fwDrop("fw",L.name+"：送信の IP フィルター "+(r.n!=null?r.n+"（"+r.F.act+"）":"に一致なし（暗黙の reject）")+" → 破棄",T); notes.push(L.name+"：送信の IP フィルター "+r.n+"（"+r.F.act+"）で通す");
    dyn=rtxDynFind(M,L.dyn,p); if(dyn!=null) notes.push("動的フィルター "+dyn+"（"+M.dyn[dyn].proto+"）：戻りの通信を通す"); }
  rtxCount(this,d,L,"out",hits);
  let np=cpk(p);
  const N=L.nat!=null?M.nat[L.nat]:null;
  if(N&&N.type&&N.type!=="none"&&L.outer!=null&&p.src!==L.outer){
    const S=rtxStatic(N,p,"out");
    if(S){ np.src=L.outer; if(S.iport!=null&&S.port!=null&&S.iport!==S.port) np.sport=S.port; notes.push("静的 IP マスカレード："+n2ip(p.src)+" → "+n2ip(L.outer)); }
    else { const E=rtxFind(this,d,ctx,"m",function(e){ return e.proto===p.proto&&e.li===p.src&&e.lp===p.sport&&e.ri===p.dst&&(p.proto==="icmp"||e.rp===p.dport); });
      let gp=E?E.gp:null; if(gp==null){ gp=60000+(h32(p.proto+"|"+p.src+"|"+p.sport+"|"+p.dst+"|"+p.dport)%4096); }
      np.src=L.outer; if(p.proto==="tcp"||p.proto==="udp") np.sport=gp; else if(p.proto==="icmp"){ np.sport=gp; np.dport=gp; }
      if(!E) rtxPut(this,d,ctx,"m",{proto:p.proto,li:p.src,lp:p.sport,gi:L.outer,gp:gp,ri:p.dst,rp:p.dport,nat:L.nat,lif:L.name},learn);
      notes.push("IP マスカレード（NAT ディスクリプター "+L.nat+"）："+n2ip(p.src)+":"+(p.sport||0)+" → "+n2ip(L.outer)+":"+gp); } }
  if(dyn!=null) rtxPut(this,d,ctx,"s",{proto:p.proto,src:p.src,sport:p.sport,dst:p.dst,dport:p.dport,dyn:dyn},learn);
  return {pkt:np,notes:notes}; };
(function(){ const fi=Net.prototype.fwIn; Net.prototype.fwIn=function(d,inIf,pkt,ctx,opt,hits){ const dv=this.dev(d); if(!rtxDev(dv)) return fi.apply(this,arguments); return this.rtxIn(d,inIf,cpk(pkt),ctx,opt,hits); }; })();
(function(){ const fo=Net.prototype.fwOut; Net.prototype.fwOut=function(d,inIf,outIf,pkt,ctx,opt,hits){ const dv=this.dev(d); if(!rtxDev(dv)) return fo.apply(this,arguments); return this.rtxOut(d,inIf,outIf,cpk(pkt),ctx,opt,hits); }; })();
/* ルーター自身が出す通信（ping・DNS の問い合わせ・IKE）を覚える（戻りを通すため） */
(function(){ const w0=Net.prototype.walk; Net.prototype.walk=function(src,pkt0,opt){ const dv=this.dev(src); if(dv&&rtxDev(dv)&&pkt0){ opt=opt||{}; if(!opt.ctx) opt=Object.assign({},opt,{ctx:{nat:{}}}); rtxPut(this,src,opt.ctx,"own",{proto:pkt0.proto,src:pkt0.src,sport:pkt0.sport,dst:pkt0.dst,dport:pkt0.dport},!!opt.learn); } return w0.call(this,src,pkt0,opt); }; })();
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d); if(!rtxDev(dv)) return l0.apply(this,arguments); const M=this.rtxM(d); if(port===23) return M.telnet&&M.telnet!=="none"?"ok":"refused"; if(port===80) return "ok"; return "refused"; }; })();

/* ---------- DNS リレー（PC は RTX に聞き、RTX が dns server に聞く） ---------- */
Net.prototype.rtxResolve=function(d,name){ const M=this.rtxM(d), rt=this.r(d), PS=rt.ppSt||{}; let ups=[];
  if(M.dns.servers&&M.dns.servers.t==="pp"){ const s=PS[M.dns.servers.v]; if(s&&s.up&&s.dns) ups=[s.dns]; } else if(M.dns.servers&&M.dns.servers.t==="ip") ups=M.dns.servers.v.slice();
  if(!ups.length) return {ok:false,why:"noserver"};
  let last=null; for(const u of ups){ const q=this.dnsQuery(d,ip2n(u),name); q.server=u; if(q.ok||q.why==="nxdomain") return q; last=q; } return last; };
(function(){ const q0=Net.prototype.dnsQuery; Net.prototype.dnsQuery=function(from,serverIp,name){ const self=this; let sd=null;
  this.data.devs.forEach(function(dv){ if(sd||!rtxDev(dv)||dv.off) return; RTX_PORTS.forEach(function(p){ const f=dv.cfg.ifs[p]; if(f&&f.ip&&ip2n(f.ip)===serverIp) sd=dv; }); });
  if(!sd||sd.id===from) return q0.apply(this,arguments);
  const x=this.udpExchange(from,serverIp,53,name); if(!x.ok) return {ok:false,why:x.why,fw:x.fw,rv:x.rv};
  const M=this.rtxM(sd.id); if(M.dns.host&&M.dns.host!=="any"&&M.dns.host!=="lan"){ const f=sd.cfg.ifs[M.dns.host], fip=f&&f.ip?ip2n(f.ip):null; if(fip==null||!inNet(x.src,band(fip,ip2n(f.mask)),maskLen(ip2n(f.mask)))) return {ok:false,why:"refused",srv:sd.id,fw:x.fw,rv:x.rv}; }
  const r=this.rtxResolve(sd.id,name); if(!r||!r.ok){ if(r&&r.why==="nxdomain") return {ok:false,why:"nxdomain",srv:sd.id,fw:x.fw,rv:x.rv}; return {ok:false,why:"timeout",fw:x.fw,rv:x.rv}; }
  return {ok:true,ip:r.ip,ip6:r.ip6||null,srv:sd.id,fw:x.fw,rv:x.rv}; }; })();

/* ---------- 機器の型・起動・保存 ---------- */
(function(){ const dm=devModel; devModel=function(d){ if(rtxDev(d)) return "RTX830"; return dm.apply(this,arguments); }; })();
(function(){ const b0=bootLines; bootLines=function(d){ if(rtxDev(d)) return []; return b0.apply(this,arguments); }; })();
(function(){ const rc=runningConfig; runningConfig=function(net,dv,c,header){ if(rtxDev(dv)&&c) return rtxShowLines(RTXC(c)); return rc.apply(this,arguments); }; })();
Net.prototype.rtxSave=function(d){ const dv=this.dev(d), R=RTXC(dv.cfg); R.saved=rtxClone(R.run); R.savedPw=rtxClone(R.pw||{}); dv.start=rtxClone(dv.cfg); dv.start.rtx.run=rtxClone(R.saved); };
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ const dv=this.dev(d); if(dv&&rtxDev(dv)){ const R=RTXC(dv.cfg); if(dv.start&&dv.start.rtx){ dv.start.rtx.run=rtxClone(R.saved||dv.start.rtx.run); dv.start.rtx.pw=rtxClone(R.savedPw||{}); dv.start.rtx.saved=rtxClone(dv.start.rtx.run); dv.start.rtx.savedPw=rtxClone(dv.start.rtx.pw); } }
  const r=r0.apply(this,arguments); try{ if(dv&&rtxDev(dv)){ const c=dv.cfg; RTXC(c); this.r(d).rtxlog=[]; dv.rtxBoot=Date.now(); this.recompute(); } }catch(e){} return r; }; })();
Builder.prototype.rtx=function(id,label,x,y){ const d=this.fw("rtx",id,label,x,y); RTXC(d.cfg); return d; };
/* 設定を流しこむ（管理ユーザーで 1 行ずつ）。save:true なら保存までした形 */
Builder.prototype.rtxConf=function(id,text,o){ o=o||{}; const dv=this.net.dev(id), R=RTXC(dv.cfg); if(o.reset){ R.run={}; } const bad=rtxLoadLines(R,String(text).split("\n")); if(bad.length&&typeof console!=="undefined") console.warn("rtxConf "+id+": "+bad.join(" / ")); if(o.pw){ Object.assign(R.pw,o.pw); }
  this.net.recompute(); if(o.save!==false) this.net.rtxSave(id); return bad; };
Builder.prototype.bas=function(id,port,users){ this.net.dev(id).bas={port:port,users:users}; return this; };

/* =====================================================================
   show コマンド
   ===================================================================== */
function rtxBootAt(net,d){ const rt=net.r(d), dv=net.dev(d); if(dv&&dv.rtxBoot) return dv.rtxBoot; if(!rt.rtxBoot) rt.rtxBoot=Date.now()-((h32(d+"#boot")%20)+8)*86400000-((h32(d+"#bt")%86400)*1000); return rt.rtxBoot; }
function rtxShowEnv(net,dv){ const now=Date.now(), b=rtxBootAt(net,dv.id), up=Math.floor((now-b)/1000), tz=function(t){ return rtxTs(t)+" +09:00"; };
  return ["RTX830 BootROM Ver. 1.01","RTX830 FlashROM Table Ver. 1.02","RTX830 "+RTX_REV+" ("+RTX_REVD+")","  main:  RTX830 ver=00 serial="+rtxSerial(dv)+" MAC-Address="+rtxMac(dv,0)+" MAC-Address="+rtxMac(dv,1),
    "CPU:   0%(5sec)   0%(1min)   0%(5min)    メモリ: 24% used","パケットバッファ:   0%(small)   0%(middle)   5%(large)   0%(huge) used","ファームウェア: internal","実行中設定ファイル: config0  デフォルト設定ファイル: config0",
    "起動時刻: "+tz(b),"現在の時刻: "+tz(now),"起動からの経過時間: "+Math.floor(up/86400)+"日 "+p2(Math.floor(up%86400/3600))+":"+p2(Math.floor(up%3600/60))+":"+p2(up%60),"セキュリティクラス レベル: 1, FORGET: ON, TELNET: OFF"]; }
function rtxShowPp(net,dv,n){ const M=net.rtxM(dv.id), P=M.pp[n], rt=net.r(dv.id), s=(rt.ppSt||{})[n], H=(rt.ppH||{})[n]||{}, now=Date.now();
  if(!P) return [rtxPPn(n)+":","説明:","PPPoEセッションは接続されていません"];
  const L=[rtxPPn(n)+":","説明: "+(P.desc||"")];
  const base=Math.floor((now-(H.t0||now))/30000)*2;
  if(s&&s.up){ const rx=(H.rx||0)+base+12, tx=(H.tx||0)+base+13;
    L.push("PPPoEセッションは接続されています","接続相手: ","通信時間: "+rtxDur(now-H.t0),"受信: "+rx+" パケット ["+(rx*412)+" オクテット]  負荷: 0.0%","送信: "+tx+" パケット ["+(tx*318)+" オクテット]  負荷: 0.0%","PPPオプション",
      "    LCP Local: Magic-Number MRU, Remote: CHAP Magic-Number MRU","    IPCP Local: IP-Address"+(s.dns?" Primary-DNS("+s.dns+")":"")+", Remote: IP-Address","    PP IP Address Local: "+s.ip+", Remote: "+s.peer,"    CCP: None"); return L; }
  L.push("PPPoEセッションは接続されていません");
  if(H.last){ L.push("直前のPPPoEセッションの状態:","接続相手: ","開始: "+rtxTs(H.last.s)+"  終了: "+rtxTs(H.last.e),"通信時間: "+rtxDur(H.last.e-H.last.s)); if(H.last.cause) L.push("切断理由: "+H.last.cause); L.push("受信: 6 パケット [212 オクテット]","送信: 7 パケット [260 オクテット]"); }
  if(s&&s.why==="accept") L.push(rtxSim("pp auth accept がないため、相手（BAS）の認証の求めに応じられず、PPP がつながりません"));
  if(s&&s.why==="nobas") L.push(rtxSim("pppoe use の LAN の先に、PPPoE の相手（プロバイダーの BAS）が見つかりません"));
  if(s&&s.why==="disabled") L.push(rtxSim("pp enable "+n+" がないため、この相手は使われていません"));
  return L; }
function rtxShowTun(net,dv,n){ const M=net.rtxM(dv.id), T=M.tun[n], I=net.rtxTunInfo(dv.id,n), rt=net.r(dv.id), h=(rt.tunPrev||{})[n]||{}, now=Date.now(), up=!!(I&&I.pr&&I.peer);
  const L=["TUNNEL["+n+"]:","説明: "+((T&&T.desc)||"")]; if(!T) return L.concat(["  トンネルインタフェースは接続されていません"]);
  L.push("  インタフェースの種類: "+(T.encap==="l2tpv3"?"L2TPv3":"IPsec"));
  if(up){ const C=(rt.tunCnt||{})["Tunnel"+n]||{out:0,inn:0}, k=Math.floor((now-(h.t0||now))/10000);
    L.push("  トンネルインタフェースは接続されています","  開始: "+rtxTs(h.t0||now),"  通信時間: "+rtxDur(now-(h.t0||now)),"  受信: (IPv4) "+(C.inn+k)+" パケット ["+((C.inn+k)*104)+" オクテット]","        (IPv6) 0 パケット [0 オクテット]","  送信: (IPv4) "+(C.out+k+Math.floor(k/7))+" パケット ["+((C.out+k+Math.floor(k/7))*96)+" オクテット]","        (IPv6) 0 パケット [0 オクテット]"); }
  else L.push("  トンネルインタフェースは接続されていません");
  return L; }
function rtxShowSa(net,dv){ const M=net.rtxM(dv.id), rt=net.r(dv.id), now=Date.now(), rows=[]; let ni=0, ns=0, nr=0;
  Object.keys(M.tun).forEach(function(n){ const I=net.rtxTunInfo(dv.id,n), h=(rt.tunPrev||{})[n]||{}; if(!(I&&I.pr&&I.peer)||!h.sa) return; const T=M.tun[n], P=M.sa[T.pol]||{}, G=M.ike[P.gw]||{}, el=Math.floor((now-(h.t0||now))/1000), k=Math.floor(el/28000), life=28797-(el%28000), rid=G.remote||"-", sa=h.sa.map(function(x){ return x+3*k; });
    const row=function(a,b,c,d,e,f){ return String(a).padEnd(6)+String(b).padEnd(5)+String(c).padEnd(5)+String(d).padEnd(13)+String(e).padEnd(5)+String(f).padEnd(8)+rid; };
    rows.push(row(sa[0],P.gw,"-","isakmp","-",life)); rows.push(row(sa[1],P.gw,sa[0],"tun["+String(n).padStart(3,"0")+"]esp","send",life+2)); rows.push(row(sa[2],P.gw,sa[0],"tun["+String(n).padStart(3,"0")+"]esp","recv",life+2)); ni++; ns++; nr++; });
  return ["Total: isakmp:"+ni+" send:"+ns+" recv:"+nr,"","sa   sgw isakmp connection   dir  life[s] remote-id","-----------------------------------------------------------------------------"].concat(rows); }
function rtxShowRoute(net,dv){ net.view||net.recompute(); const M=net.rtxM(dv.id), rt=net.r(dv.id), PS=rt.ppSt||{}, ppLan={}; Object.keys(PS).forEach(function(n){ if(PS[n].up) ppLan[PS[n].lan]=+n; });
  const L=["宛先ネットワーク    ゲートウェイ     インタフェース  種別  付加情報"], rows=[];
  (net.view.rib[dv.id]||[]).forEach(function(r){ if(r.code!=="C"&&r.code!=="S") return; const p=r.paths[0]||{}; let ifn=p.ifn, gw="-";
    if(r.code==="S"){ const f=ifn&&/^Tunnel/.test(ifn)?{ifn:ifn}:net.fwd(dv.id,p.nh); ifn=f?f.ifn:ifn; if(!/^Tunnel/.test(ifn||"")&&ppLan[ifn]==null&&p.nh!=null) gw=n2ip(p.nh); }
    if(r.code==="C"&&ppLan[ifn]!=null) return;
    const nm=/^Tunnel(\d+)$/.test(ifn||"")?"TUNNEL["+ifn.slice(6)+"]":ppLan[ifn]!=null?rtxPPn(ppLan[ifn]):String(ifn||"").toUpperCase();
    if(r.code==="C"){ const f=dv.cfg.ifs[ifn]; gw=f&&f.ip?f.ip:"-"; }
    const dst=r.k==="0.0.0.0/0"?"default":r.k; rows.push({k:r.net==null?0:r.net,len:r.len||0,t:dst.padEnd(21)+gw.padEnd(15)+nm.padStart(12)+(r.code==="C"?"implicit":"static").padStart(10)});
  });
  rows.sort(function(a,b){ return a.len===0?-1:b.len===0?1:(a.k-b.k)||(a.len-b.len); }).forEach(function(x){ L.push(x.t); }); return L; }
function rtxShowNat(net,dv){ const M=net.rtxM(dv.id), rt=net.r(dv.id), now=Date.now(), L=[]; let cnt=0;
  const lifs=[]; Object.keys(M.pp).forEach(function(n){ const P=M.pp[n], s=(rt.ppSt||{})[n]; if(P.nat&&s&&s.up) lifs.push({nat:P.nat[0],name:rtxPPn(n)+"(1)",outer:"ipcp/"+s.ip,lname:rtxPPn(n)}); });
  RTX_PORTS.forEach(function(p){ const Q=M.lan[p]; if(Q.nat&&Q.addr) lifs.push({nat:Q.nat[0],name:p.toUpperCase(),outer:"primary/"+String(Q.addr).split("/")[0],lname:p.toUpperCase()}); });
  lifs.forEach(function(x){ const N=M.nat[x.nat]; if(!N||!N.type||N.type==="none") return; cnt++;
    const st=Object.keys(N.st).map(function(k){ return N.st[k]; }).sort(function(a,b){ return a.id-b.id; }), dyn=(rt.rtx_m||[]).filter(function(e){ return e.nat===x.nat&&now-e.t<(e.proto==="icmp"?60000:900000); });
    L.push("NAT/IPマスカレード 動作タイプ : "+(N.type==="masquerade"?2:N.type==="nat"?1:4),"参照NATディスクリプタ : "+x.nat+", 適用インタフェース : "+x.name,"Masqueradeテーブル","    外側アドレス: "+(N.outer&&N.outer!=="ipcp"&&N.outer!=="primary"?N.outer:x.outer),"    ポート範囲: 60000-64095, 49152-59999, 44096-49151   "+(st.length+dyn.length)+" セッション",
      "    プロトコル      内側アドレス                  宛先   マスカレード    種別");
    st.forEach(function(S){ L.push("    "+S.proto.toUpperCase().padEnd(9)+(S.ip+(S.iport!=null?"."+S.iport:"")).padEnd(24)+"*.*".padStart(18)+String(S.port!=null?S.port:"*").padStart(12)+"  static"); });
    dyn.forEach(function(e){ L.push("    "+e.proto.toUpperCase().padEnd(9)+(n2ip(e.li)+"."+e.lp).padEnd(24)+(n2ip(e.ri)+"."+(e.rp==null?"*":e.rp)).padStart(18)+String(e.gp).padStart(12)+"  dynamic"); });
    L.push("---------------------"); });
  if(!cnt) return [rtxSim("動いている NAT ディスクリプターはありません（PP がつながっていない・ip pp nat descriptor がない など）")];
  L.push("有効なNATディスクリプタテーブルが"+cnt+"個ありました"); return L; }
function rtxShowLan(net,dv,p){ const M=net.rtxM(dv.id), Q=M.lan[p]||{}, e=net.view&&net.view.ifs&&net.view.ifs[dv.id]&&net.view.ifs[dv.id][p], up=!!(e&&e.st==="up"), L=[p.toUpperCase(),"説明: "+(Q.desc||"")];
  if(Q.addr) L.push("IPアドレス:                     "+(Q.addr==="dhcp"?"(DHCP)":Q.addr));
  L.push("イーサネットアドレス:           "+rtxMac(dv,p==="lan1"?0:1),"動作モード設定:                 Auto Negotiation"+(up?" (1000BASE-T Full Duplex)":""),"最大パケット長(MTU):            1500 オクテット");
  if(!up) L.push(rtxSim(p.toUpperCase()+" のケーブルの先がつながっていません（リンクダウン）")); return L; }
function rtxShowLog(net,dv,rev){ const L=(net.r(dv.id).rtxlog||[]).map(function(e){ return rtxTs(e.t)+": "+e.m; }); return rev?L.reverse():L; }
function rtxShow(sh,t){ const net=sh.net, dv=net.dev(sh.id); let m;
  if(t==="show config"||t==="show config all") return rtxHeader(dv).concat(rtxShowLines(RTXC(dv.cfg)));
  if(t==="show environment") return rtxShowEnv(net,dv);
  if((m=/^show status pp (\d+)$/.exec(t))) return rtxShowPp(net,dv,m[1]);
  if((m=/^show status tunnel (\d+)$/.exec(t))) return rtxShowTun(net,dv,m[1]);
  if((m=/^show status (lan[12])$/.exec(t))) return rtxShowLan(net,dv,m[1]);
  if(t==="show ip route") return rtxShowRoute(net,dv);
  if(/^show ipsec sa( gateway \d+)?$/.test(t)) return rtxShowSa(net,dv);
  if(/^show nat descriptor address( \d+)?$/.test(t)) return rtxShowNat(net,dv);
  if(t==="show log"||t==="show log reverse") return rtxShowLog(net,dv,t==="show log reverse");
  if(/^show (status pp|status tunnel)$/.test(t)) return [RTXE.npar];
  return [rtxSim("このシミュレーターで使える show は：show config・show environment・show status pp N・show status tunnel N・show status lan1/lan2・show ip route・show ipsec sa・show nat descriptor address・show log")]; }

/* ping（-c 回数・-sa 送信元） */
function rtxPing(sh,w){ const net=sh.net, dv=net.dev(sh.id); let cnt=null, src=null, host=null;
  for(let i=1;i<w.length;i++){ if(w[i]==="-c"){ if(!rtxInt(w[i+1]||"")) return [RTXE.int]; cnt=+w[++i]; } else if(w[i]==="-sa"){ src=w[++i]; } else if(w[i]==="-s"||w[i]==="-i"||w[i]==="-w"){ i++; } else host=w[i]; }
  if(!host) return [RTXE.npar];
  const L=[]; if(cnt==null){ cnt=3; L.push(rtxSim("実機の ping は -c を付けないと Ctrl+C で止めるまで続きます。ここでは 3 回で止めます")); }
  net.recompute(); let dst=ip2n(host);
  if(dst==null){ const r=net.rtxResolve(dv.id,host); if(!r||!r.ok||r.ip==null) return L.concat([RTXE.dom]); dst=r.ip; }
  const r=net.ping(dv.id,dst,src?ip2n(src):null,true,cnt); if(net.onPing) net.onPing(dv.id,r);
  const hops=r.ok?Math.max(1,(r.fw.hops||[]).length-1):0, T=[];
  for(let i=0;i<cnt;i++){ if(!r.ok) continue; const ms=(hops*1.7+0.35+((h32(host+"#"+i)%900)/1000)); T.push(ms); L.push(n2ip(dst)+"から受信: シーケンス番号="+i+" ttl="+(r.ttl||64)+" 時間="+ms.toFixed(3)+"ミリ秒"); }
  L.push("",cnt+"個のパケットを送信し、"+T.length+"個のパケットを受信しました。"+(((cnt-T.length)/cnt)*100).toFixed(1)+"%パケットロス");
  if(T.length) L.push("往復遅延 最低/平均/最大 = "+Math.min.apply(null,T).toFixed(3)+"/"+(T.reduce(function(a,b){ return a+b; },0)/T.length).toFixed(3)+"/"+Math.max.apply(null,T).toFixed(3)+" ミリ秒");
  return L; }

/* =====================================================================
   コンソール（> 一般ユーザー、# 管理ユーザー、pp1# / tunnel1# は相手を選んだところ）
   ===================================================================== */
function RtxShell(net,id){ this.net=net; this.id=id; this.buf=[]; this.hist=[]; this.busy=false; this.abort=false; this.onUpdate=null; this.pend=null; this.queue=[]; this.mode="rtx"; this.lv=0; this.ctx="";
  this.login(); }
RtxShell.prototype=Object.create(PcShell.prototype);
RtxShell.prototype.login=function(){ const self=this, dv=this.net.dev(this.id); this.lv=0; this.ctx="";
  this.pend={prompt:"Password: ",hide:true,fn:function(raw){ const R=RTXC(dv.cfg); if(R.pw&&R.pw.login&&raw!==R.pw.login){ self.login(); return; } self.lv=1; self.print(rtxBanner(dv)); }}; };
RtxShell.prototype.prompt=function(){ if(this.pend) return this.pend.prompt; if(this.lv<2) return "> "; return (this.ctx||"")+"# "; };
var RTX_CMDS1=["administrator","help","ping","quit","exit","show"], RTX_CMDS2=["administrator","clear","connect","console","disconnect","description","dhcp","dns","help","ip","ipsec","lan","login","nat","no","ping","pp","ppp","pppoe","quit","exit","restart","save","show","sshd","statistics","syslog","telnetd","timezone","tunnel"];
RtxShell.prototype.help=function(input){ this.print(this.prompt()+input+"?"); const ws=this.lv<2?RTX_CMDS1:RTX_CMDS2, w=String(input).trim();
  if(!w) this.print([ws.join(" ")]); else if(!/\s/.test(input)) this.print([ws.filter(function(x){ return x.indexOf(w)===0; }).join(" ")||RTXE.name]); else this.print([rtxSim("このシミュレーターでは、2 語目からの ? の候補は出しません。お題集の機器ガイドを見てください")]);
  return input; };
RtxShell.prototype.complete=function(input){ if(/\s/.test(input)) return input; const ws=this.lv<2?RTX_CMDS1:RTX_CMDS2, w=ws.filter(function(x){ return x.indexOf(input)===0; }); return w.length===1?w[0]+" ":input; };
RtxShell.prototype.submit=function(raw){ if(this.busy) return; if(this.pend){ const p=this.pend; this.pend=null; this.print(p.prompt+(p.hide?"":raw)); p.fn(raw); this.emit(); return; }
  const dv=this.net.dev(this.id); if(dv.off){ this.print("") ; this.emit(); return; }
  this.print(this.prompt()+raw); const line=String(raw).trim(); if(!line){ this.emit(); return; } if(this.hist[this.hist.length-1]!==raw) this.hist.push(raw);
  const out=this.run(line); if(out&&out.length) this.print(out); this.emit(); };
RtxShell.prototype.changed=function(){ const net=this.net; net.recompute(); if(net.onChange) net.onChange(this.id); if(typeof scheduleSave==="function") scheduleSave(); if(typeof scheduleUpdate==="function") scheduleUpdate(); };
RtxShell.prototype.leaveAdmin=function(save){ const net=this.net; if(save){ net.rtxSave(this.id); this.print("セーブ中... CONFIG0 終了"); } this.lv=1; this.ctx=""; if(typeof scheduleSave==="function") scheduleSave(); };
RtxShell.prototype.run=function(line){ let m; const net=this.net, dv=net.dev(this.id), self=this, t=String(line).trim().replace(/\s+/g," "), w=t.split(" "), R=RTXC(dv.cfg);
  if(dv.off) return [];
  if(t==="help") return ["1) \"?\"を入力すると、コマンド名称が確定していない場合にはその時点で入力可能なキ","   ーワードの候補の一覧を表示します。",rtxSim("このシミュレーターの help はここまでです。使えるコマンドはお題集の機器ガイドにまとめてあります")];
  if(w[0]==="show") return rtxShow(this,t);
  if(w[0]==="ping") return rtxPing(this,w);
  if(t==="administrator"){ if(this.lv>=2) return []; this.pend={prompt:"Password: ",hide:true,fn:function(raw){ if(R.pw&&R.pw.admin&&raw!==R.pw.admin){ return; } self.lv=2; self.ctx=""; if(rtxDirty(dv.cfg)) self.print("不揮発性メモリに保存されていない設定変更があります"); }}; return []; }
  if(t==="quit"||t==="exit"||t==="quit save"||t==="exit save"){
    if(this.lv<2){ this.print(""); this.login(); return []; }
    if(/ save$/.test(t)){ this.leaveAdmin(true); return []; }
    if(rtxDirty(dv.cfg)){ this.pend={prompt:"新しい設定を保存しますか? (Y/N)",fn:function(raw){ self.leaveAdmin(/^y/i.test(String(raw).trim())); }}; return []; }
    this.leaveAdmin(false); return []; }
  if(this.lv<2) return [RTXE.adm];
  if(t==="save"||/^save \d$/.test(t)){ net.rtxSave(this.id); if(typeof scheduleSave==="function") scheduleSave(); return ["セーブ中... CONFIG0 終了"]; }
  if(t==="restart"){ net.reloadDev(this.id); if(net.onChange) net.onChange(this.id); this.print(["",rtxSim("再起動しました（起動のメッセージは省略）。保存した設定（save したもの）で動いています")]); this.login(); return []; }
  if(/^cold start/.test(t)) return [rtxSim("このシミュレーターでは cold start（工場出荷の状態に戻す）は使いません")];
  if(/^clear log$/.test(t)){ net.r(this.id).rtxlog=[]; return []; }
  if((m=/^disconnect (\d+)$/.exec(t))){ const H=net.r(this.id).ppH||{}, s=(net.r(this.id).ppSt||{})[m[1]]; if(s&&s.up){ (H[m[1]]||(H[m[1]]={})).recon=true; this.changed(); return [rtxSim("いったん切りました。pp always-on on なので、すぐにつなぎ直しています")]; } return []; }
  if(/^connect \d+$/.test(t)) return [];
  const P=rtxParse(this.ctx,t);
  if(P.pw){ const key=P.pw, cur=R.pw[key]||""; let n1=null;
    this.pend={prompt:"Old_Password: ",hide:true,fn:function(o){ if(o!==cur){ self.print(rtxSim("いまのパスワードが違います")); return; }
      self.pend={prompt:"New_Password: ",hide:true,fn:function(a){ n1=a; self.pend={prompt:"New_Password: ",hide:true,fn:function(b){ if(a!==b){ self.print(rtxSim("2 回入れた新しいパスワードが同じではありません")); return; } if(a) R.pw[key]=a; else delete R.pw[key]; self.changed(); }}; }}; }}; return []; }
  const out=rtxExec(R,this,t); if(!out.length&&!P.err) this.changed(); return out; };
