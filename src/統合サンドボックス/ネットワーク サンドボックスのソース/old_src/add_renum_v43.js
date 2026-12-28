/* ======================================================================
   12/24 お題の番号の振り直し（旧 → 新。お題集のタブの順に、構築 → 障害対応の順で 1〜243。12/24 に総合演習を 255 に移した）
   テンプレートの名前・説明・申告・キャンバスのメモを新しい番号にし、「新しく始める」の一覧を新しい番号の順に並べる。
   テンプレートの id（odaiN・dzN・tsN_k）は前のまま（保存した構成・障害の注入・試験は id で動く）。
   前の名前は T._oldName に残す（前に開いて保存した構成の名前でも、障害対応の案内が出るように）。
   ====================================================================== */
const RENUM_MAP={"1":1,"7":2,"8":3,"19":4,"28":5,"36":6,"63":7,"66":8,"14":9,"23":10,"26":11,"31":12,"41":13,"44":14,"51":15,"65":16,"2":17,"6":18,"20":19,"25":20,"29":21,"30":22,"35":23,"37":24,"39":25,"48":26,"54":27,"62":28,"15":29,"27":30,"32":31,"33":32,"40":33,"42":34,"45":35,"46":36,"47":37,"49":38,"50":39,"52":40,"53":41,"56":42,"64":43,"3":44,"67":45,"68":46,"69":47,"73":48,"75":49,"76":50,"77":51,"99":52,"100":53,"101":54,"102":55,"16":56,"70":57,"71":58,"72":59,"74":60,"78":61,"103":62,"104":63,"105":64,"106":65,"10":66,"21":67,"22":68,"79":69,"80":70,"81":71,"82":72,"24":73,"83":74,"84":75,"85":76,"86":77,"12":78,"13":79,"18":80,"5":81,"38":82,"55":83,"58":84,"59":85,"17":86,"34":87,"43":88,"57":89,"60":90,"61":91,"87":92,"88":93,"89":94,"90":95,"91":96,"92":97,"107":98,"121":99,"122":100,"123":101,"124":102,"125":103,"126":104,"127":105,"128":106,"129":107,"93":108,"94":109,"95":110,"96":111,"97":112,"98":113,"114":114,"130":115,"131":116,"132":117,"133":118,"134":119,"135":120,"136":121,"137":122,"138":123,"9":124,"108":125,"109":126,"110":127,"111":128,"112":129,"113":130,"115":131,"116":132,"117":133,"118":134,"119":135,"120":136,"4":137,"139":138,"140":139,"141":140,"142":141,"143":142,"144":143,"145":144,"146":145,"147":146,"148":147,"149":148,"150":149,"151":150,"152":151,"153":152,"154":153,"155":154,"156":155,"157":156,"158":157,"159":158,"160":159,"161":160,"162":161,"163":162,"164":163,"165":164,"166":165,"167":166,"168":167,"169":168,"170":169,"171":170,"172":171,"173":172,"174":173,"175":174,"176":175,"177":176,"178":177,"179":178,"180":179,"181":180,"182":181,"183":182,"184":183,"185":184,"186":185,"187":186,"188":187,"189":188,"190":189,"191":190,"192":191,"193":192,"194":193,"195":194,"196":195,"197":196,"198":197,"199":198,"200":199,"201":200,"202":201,"203":202,"204":203,"205":204,"206":205,"207":206,"208":207,"209":208,"210":209,"211":210,"212":211,"213":212,"214":213,"215":214,"216":215,"217":216,"218":217,"219":218,"220":219,"221":220,"222":221,"223":222,"224":223,"225":224,"226":225,"227":226,"228":227,"229":228,"230":229,"231":230,"232":231,"233":232,"234":233,"235":234,"236":235,"237":236,"238":237,"239":238,"240":239,"241":240,"242":241,"243":242,"11":255};
const RENUM_TK={"14":[1,2,3,4,5,6],"23":[1,2,3,4,5,6],"26":[1,2,3,4,5,6],"31":[1,2,3,4,5,6],"41":[1,2,3,4,5,6],"44":[1,2,3,4,5,6],"51":[1,2,3,4,5,6],"65":[1,2,3,4,5,6],"15":[1,2,3,4],"27":[1,2,3,4,5,6],"32":[1,2,3,4,5,6],"33":[1,2,3,4,5,6],"40":[1,2,3,4,5,6],"42":[1,2,3,4,5,6],"45":[1,2,3,4,5,6],"46":[1,2,3,4,5,6],"47":[1,2,3,4,5,6],"49":[1,2,3,4,5,6],"50":[1,2,3,4,5,6],"52":[1,2,3,4,5,6],"53":[1,2,3,4,5,6],"56":[1,2,3,4,5,6],"64":[1,2,3,4,5,6],"16":[1,2,3],"70":[1,2,3,4,5,6],"71":[1,2,3,4,5,6],"72":[1,2,3,4,5],"74":[1,2,3,4,5,6],"78":[1,2,3,4,5,6],"103":[1,2,3,4,5],"104":[1,2,3,4,5],"105":[1,2,3,4,5],"106":[1,2,3,4,5],"24":[1,2,3,4,5,6],"83":[1,2,3,4,5,6],"84":[1,2,3,4,5,6],"85":[1,2,3,4,5,6],"86":[1,2,3,4,5,6],"18":[1,2,3,4],"17":[1,2,3,4],"34":[1,2,3,4,5,6],"43":[1,2,3,4,5,6],"57":[1,2,3,4,5,6],"60":[1,2,3,4,5,6],"61":[1,2,3,4,5,6],"93":[1,2,3,4,5],"94":[1,2,3,4,5,6],"95":[1,2,3,4,5,6],"96":[1,2,3,4,5,6],"97":[1,2,3,4,5,6],"98":[1,2,3,4,5,6],"114":[1,2],"130":[1,2],"131":[1,2],"132":[1,2,3],"133":[1,2],"134":[1,2],"135":[1,2],"136":[1,2],"137":[1,2],"138":[1,2,3],"115":[1,2,3],"116":[1,2],"117":[1,2],"118":[1,2],"119":[1,2],"120":[1,2],"150":[1,2,3],"151":[1,2],"152":[1,2],"153":[1,2],"154":[1,2],"155":[1,2],"156":[1,2],"157":[1,2],"158":[1,2],"159":[1,2],"160":[1,2],"170":[1,2,3],"171":[1,2,3],"172":[1,2,3],"173":[1,2,3],"174":[1,2,3],"175":[1,2,3],"176":[1,2,3],"177":[1,2,3],"178":[1,2,3],"184":[1,2,3],"185":[1,2,3],"186":[1,2,3],"192":[1,2,3],"193":[1,2,3],"194":[1,2,3],"200":[1,2,3],"201":[1,2,3],"202":[1,2,3],"208":[1,2,3],"209":[1,2,3],"210":[1,2,3],"212":[1,2,3,4,5,6],"214":[1,2,3,4],"223":[1,2,3,4,5,6],"225":[1,2,3,4,5],"227":[1,2,3,4,5],"229":[1,2,3,4,5],"231":[1,2,3,4,5],"233":[1,2,3,4,5],"235":[1,2,3,4,5],"237":[1,2,3,4,5],"239":[1,2,3,4,5],"241":[1,2,3,4,5],"243":[1,2,3,4,5]};
const RENUM_CIRC="①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕㉖㉗㉘㉙㉚㉛㉜㉝㉞㉟㊱㊲㊳㊴㊵㊶㊷㊸㊹㊺㊻㊼㊽㊾㊿";
function renumM1(n){ return RENUM_MAP[n]!=null?RENUM_MAP[n]:n; }
function renumNums(ns){ ns=ns.filter(function(x,i){ return ns.indexOf(x)===i; }).sort(function(a,b){ return a-b; }); const out=[]; let i=0;
  while(i<ns.length){ let j=i; while(j+1<ns.length&&ns[j+1]===ns[j]+1) j++;
    if(j-i>=2) out.push(ns[i]+"〜"+ns[j]); else for(let k=i;k<=j;k++) out.push(String(ns[k])); i=j+1; }
  return out.join("・"); }
function renumTick(s){ if(s.indexOf("-")>=0){ const p=s.split("-"), a=+p[0], b=p[1]; if(RENUM_TK[a]&&RENUM_TK[a].indexOf(+b)>=0) return RENUM_MAP[a]+"-"+b; return renumM1(a)+"-"+b; } return String(renumM1(+s)); }
function renumList(s){ const all=s.match(/(?<![-\d])\d{1,3}/g)||[]; if(!all.every(function(x){ return +x>=1&&+x<=243; })) return null;
  if(s.indexOf("-")>=0) return s.replace(/\d{1,3}(?:-\d{1,2})?/g,function(m){ return renumTick(m); });
  const ns=[]; const parts=s.split("・");
  for(let i=0;i<parts.length;i++){ const part=parts[i];
    if(part.indexOf("〜")>=0){ const ab=part.split("〜"), a=+ab[0], b=+ab[1]; if(b<a) return null; for(let x=a;x<=b;x++) ns.push(renumM1(x)); }
    else ns.push(renumM1(+part)); }
  return renumNums(ns); }
function renumDropSeq(s){ return s.replace(new RegExp("((?:お題 \\d{1,3}|^\\| \\d{1,3}|^\\d{1,3}) 障害対応 )(?:["+RENUM_CIRC+"]|\\d{1,3}) ","gmu"),"$1"); }
const RENUM_ITEM="\\d{1,3}(?:-\\d{1,2})?", RENUM_LIST=RENUM_ITEM+"(?:[〜・]"+RENUM_ITEM+")*";
function renumText(s){ if(typeof s!=="string"||!s) return s; s=renumDropSeq(s);
  const re=new RegExp("(お題[ （]|構築 |障害対応 |設計の比較 )("+RENUM_LIST+")|(?<![\\d.\\-/:A-Za-z_\\\\])(\\d{1,3})-(\\d{1,2})(?![\\d.\\-/:])","g");
  return s.replace(re,function(m,pre,list,a,b){ if(pre){ const r=renumList(list); return pre+(r!=null?r:list); }
    a=+a; b=+b; if(RENUM_TK[a]&&RENUM_TK[a].indexOf(b)>=0) return RENUM_MAP[a]+"-"+b; return m; }); }
function renumIsOdai(T){ return !!T&&/^(odai\d+|dz\d+|ts\d+_\d+)$/.test(T.id); }
function renumKey(T){ const m=/^お題 (\d+)(?:-(\d+))?/.exec(T.name||""); return m?[+m[1],m[2]?+m[2]:0]:[1e9,0]; }
function renumApply(){ let n=0;
  TEMPLATES.forEach(function(T){ if(T._renum||!renumIsOdai(T)) return; T._renum=1; n++;
    T._oldName=T.name; T.name=renumText(T.name);
    if(T.desc) T.desc=renumText(T.desc);
    if(T.tsNo) T.tsNo=renumTick(T.tsNo);
    if(T.tsTicket) T.tsTicket=renumText(T.tsTicket);
    if(Array.isArray(T.notes)) T.notes=T.notes.map(function(x){ const y={}; Object.keys(x).forEach(function(k){ y[k]=x[k]; }); y.text=renumText(x.text); return y; }); });
  if(!n) return;
  /* 並べ替え：お題でないものは前の順のまま先頭に、お題は新しい番号・枝番の順に */
  const rest=[], od=[]; TEMPLATES.forEach(function(T,i){ (renumIsOdai(T)?od:rest).push({T:T,i:i}); });
  od.sort(function(p,q){ const a=renumKey(p.T), b=renumKey(q.T); return a[0]-b[0]||a[1]-b[1]||p.i-q.i; });
  const all=rest.concat(od).map(function(x){ return x.T; }); TEMPLATES.length=0; Array.prototype.push.apply(TEMPLATES,all);
  if(typeof TS_TPL!=="undefined"&&Array.isArray(TS_TPL)) TS_TPL.sort(function(p,q){ const a=renumKey(p), b=renumKey(q); return a[0]-b[0]||a[1]-b[1]; }); }
/* ======================================================================
   12/26 2 回目の振り直し：お題 225〜255 → 235〜265（ファームウェア更新のお題 225〜234 を、お題 223・224 の続きに入れたため）
   1 回目のあとの名前に当てる。新しく作ったファームウェア更新のテンプレート（_renum2:1）は当てない
   ====================================================================== */
const RENUM2_TK=[226,228,230,232,234,236,238,240,242,244,246,248,250,252,254];
function renum2N(n){ return n>=225&&n<=255?n+10:n; }
function renum2Tick(s){ const p=String(s).split("-"); if(p.length===2){ const a=+p[0], b=+p[1]; return (RENUM2_TK.indexOf(a)>=0&&b>=1&&b<=6?a+10:renum2N(a))+"-"+p[1]; } return String(renum2N(+s)); }
function renum2List(s){ const all=s.match(/(?<![-\d])\d{1,3}/g)||[]; if(!all.every(function(x){ return +x>=1&&+x<=255; })) return null;
  if(s.indexOf("-")>=0) return s.replace(/\d{1,3}(?:-\d{1,2})?/g,function(m){ return renum2Tick(m); });
  const ns=[]; const parts=s.split("・");
  for(let i=0;i<parts.length;i++){ const part=parts[i];
    if(part.indexOf("〜")>=0){ const ab=part.split("〜"), a=+ab[0], b=+ab[1]; if(b<a) return null; for(let x=a;x<=b;x++) ns.push(renum2N(x)); }
    else ns.push(renum2N(+part)); }
  return renumNums(ns); }
function renum2Text(s){ if(typeof s!=="string"||!s) return s;
  const re=new RegExp("(お題[ （]|構築 |障害対応 |設計の比較 )("+RENUM_LIST+")|(?<![\\d.\\-/:A-Za-z_\\\\])(\\d{1,3})-(\\d{1,2})(?![\\d.\\-/:])","g");
  return s.replace(re,function(m,pre,list,a,b){ if(pre){ const r=renum2List(list); return pre+(r!=null?r:list); }
    a=+a; b=+b; if(RENUM2_TK.indexOf(a)>=0&&b>=1&&b<=6) return (a+10)+"-"+b; return m; }); }
function renum2Apply(){ let n=0;
  TEMPLATES.forEach(function(T){ if(T._renum2||!renumIsOdai(T)) return; T._renum2=1; n++;
    if(!T._oldName) T._oldName=T.name; T._oldName2=T.name; T.name=renum2Text(T.name);
    if(T.desc) T.desc=renum2Text(T.desc);
    if(T.tsNo) T.tsNo=renum2Tick(T.tsNo);
    if(T.tsTicket) T.tsTicket=renum2Text(T.tsTicket);
    if(Array.isArray(T.notes)) T.notes=T.notes.map(function(x){ const y={}; Object.keys(x).forEach(function(k){ y[k]=x[k]; }); y.text=renum2Text(x.text); return y; }); });
  if(!n) return;
  const rest=[], od=[]; TEMPLATES.forEach(function(T,i){ (renumIsOdai(T)?od:rest).push({T:T,i:i}); });
  od.sort(function(p,q){ const a=renumKey(p.T), b=renumKey(q.T); return a[0]-b[0]||a[1]-b[1]||p.i-q.i; });
  const all=rest.concat(od).map(function(x){ return x.T; }); TEMPLATES.length=0; Array.prototype.push.apply(TEMPLATES,all);
  if(typeof TS_TPL!=="undefined"&&Array.isArray(TS_TPL)) TS_TPL.sort(function(p,q){ const a=renumKey(p), b=renumKey(q); return a[0]-b[0]||a[1]-b[1]; }); }
/* ======================================================================
   12/26 3 回目の振り直し：お題 66〜265 → 72〜271（ACI 入門の 6 題を 66〜71 に入れたため）
   2 回目のあとの名前に当てる。新しく作った ACI 入門のテンプレート（_renum3:1）は当てない
   ====================================================================== */
const RENUM3_TK=[73,74,75,76,77,80,86,87,88,89,90,91,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,131,132,133,134,135,136,149,150,151,152,153,154,155,156,157,158,159,169,170,171,172,173,174,175,176,177,183,184,185,191,192,193,199,200,201,207,208,209,211,213,222,224,226,228,230,232,234,236,238,240,242,244,246,248,250,252,254,256,258,260,262,264];
function renum3N(n){ return n>=66&&n<=265?n+6:n; }
function renum3Tick(s){ const p=String(s).split("-"); if(p.length===2){ const a=+p[0], b=+p[1]; return (RENUM3_TK.indexOf(a)>=0&&b>=1&&b<=9?a+6:renum3N(a))+"-"+p[1]; } return String(renum3N(+s)); }
function renum3List(s){ const all=s.match(/(?<![-\d])\d{1,3}/g)||[]; if(!all.every(function(x){ return +x>=1&&+x<=265; })) return null;
  if(s.indexOf("-")>=0) return s.replace(/\d{1,3}(?:-\d{1,2})?/g,function(m){ return renum3Tick(m); });
  const ns=[]; const parts=s.split("・");
  for(let i=0;i<parts.length;i++){ const part=parts[i];
    if(part.indexOf("〜")>=0){ const ab=part.split("〜"), a=+ab[0], b=+ab[1]; if(b<a) return null; for(let x=a;x<=b;x++) ns.push(renum3N(x)); }
    else ns.push(renum3N(+part)); }
  return renumNums(ns); }
function renum3Text(s){ if(typeof s!=="string"||!s) return s;
  const re=new RegExp("(お題[ （]|構築 |障害対応 |設計の比較 )("+RENUM_LIST+")|(?<![\\d.\\-/:A-Za-z_\\\\])(\\d{1,3})-(\\d{1,2})(?![\\d.\\-/:])","g");
  return s.replace(re,function(m,pre,list,a,b){ if(pre){ const r=renum3List(list); return pre+(r!=null?r:list); }
    a=+a; b=+b; if(RENUM3_TK.indexOf(a)>=0&&b>=1&&b<=9) return (a+6)+"-"+b; return m; }); }
function renum3Apply(){ let n=0;
  TEMPLATES.forEach(function(T){ if(T._renum3||!renumIsOdai(T)) return; T._renum3=1; n++;
    if(!T._oldName) T._oldName=T.name; T._oldName3=T.name; T.name=renum3Text(T.name);
    if(T.desc) T.desc=renum3Text(T.desc);
    if(T.tsNo) T.tsNo=renum3Tick(T.tsNo);
    if(T.tsTicket) T.tsTicket=renum3Text(T.tsTicket);
    if(Array.isArray(T.notes)) T.notes=T.notes.map(function(x){ const y={}; Object.keys(x).forEach(function(k){ y[k]=x[k]; }); y.text=renum3Text(x.text); return y; }); });
  if(!n) return;
  const rest=[], od=[]; TEMPLATES.forEach(function(T,i){ (renumIsOdai(T)?od:rest).push({T:T,i:i}); });
  od.sort(function(p,q){ const a=renumKey(p.T), b=renumKey(q.T); return a[0]-b[0]||a[1]-b[1]||p.i-q.i; });
  const all=rest.concat(od).map(function(x){ return x.T; }); TEMPLATES.length=0; Array.prototype.push.apply(TEMPLATES,all);
  if(typeof TS_TPL!=="undefined"&&Array.isArray(TS_TPL)) TS_TPL.sort(function(p,q){ const a=renumKey(p), b=renumKey(q); return a[0]-b[0]||a[1]-b[1]; }); }
/* ======================================================================
   12/26 4 回目の振り直し：お題 71〜271 → 72〜272（ACI 入門 ⑥ APIC の REST API を 71 に入れたため）
   3 回目のあとの名前に当てる。ACI 入門のテンプレート（_renum4:1）は当てない
   ====================================================================== */
const RENUM4_TK=[71,79,80,81,82,83,86,92,93,94,95,96,97,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,137,138,139,140,141,142,155,156,157,158,159,160,161,162,163,164,165,175,176,177,178,179,180,181,182,183,189,190,191,197,198,199,205,206,207,213,214,215,217,219,228,230,232,234,236,238,240,242,244,246,248,250,252,254,256,258,260,262,264,266,268,270];
function renum4N(n){ return n>=71&&n<=271?n+1:n; }
function renum4Tick(s){ const p=String(s).split("-"); if(p.length===2){ const a=+p[0], b=+p[1]; return (RENUM4_TK.indexOf(a)>=0&&b>=1&&b<=9?a+1:renum4N(a))+"-"+p[1]; } return String(renum4N(+s)); }
function renum4List(s){ const all=s.match(/(?<![-\d])\d{1,3}/g)||[]; if(!all.every(function(x){ return +x>=1&&+x<=271; })) return null;
  if(s.indexOf("-")>=0) return s.replace(/\d{1,3}(?:-\d{1,2})?/g,function(m){ return renum4Tick(m); });
  const ns=[]; const parts=s.split("・");
  for(let i=0;i<parts.length;i++){ const part=parts[i];
    if(part.indexOf("〜")>=0){ const ab=part.split("〜"), a=+ab[0], b=+ab[1]; if(b<a) return null; for(let x=a;x<=b;x++) ns.push(renum4N(x)); }
    else ns.push(renum4N(+part)); }
  return renumNums(ns); }
function renum4Text(s){ if(typeof s!=="string"||!s) return s;
  const re=new RegExp("(お題[ （]|構築 |障害対応 |設計の比較 )("+RENUM_LIST+")|(?<![\\d.\\-/:A-Za-z_\\\\])(\\d{1,3})-(\\d{1,2})(?![\\d.\\-/:])","g");
  return s.replace(re,function(m,pre,list,a,b){ if(pre){ const r=renum4List(list); return pre+(r!=null?r:list); }
    a=+a; b=+b; if(RENUM4_TK.indexOf(a)>=0&&b>=1&&b<=9) return (a+1)+"-"+b; return m; }); }
function renum4Apply(){ let n=0;
  TEMPLATES.forEach(function(T){ if(T._renum4||!renumIsOdai(T)) return; T._renum4=1; n++;
    if(!T._oldName) T._oldName=T.name; T._oldName4=T.name; T.name=renum4Text(T.name);
    if(T.desc) T.desc=renum4Text(T.desc);
    if(T.tsNo) T.tsNo=renum4Tick(T.tsNo);
    if(T.tsTicket) T.tsTicket=renum4Text(T.tsTicket);
    if(Array.isArray(T.notes)) T.notes=T.notes.map(function(x){ const y={}; Object.keys(x).forEach(function(k){ y[k]=x[k]; }); y.text=renum4Text(x.text); return y; }); });
  if(!n) return;
  const rest=[], od=[]; TEMPLATES.forEach(function(T,i){ (renumIsOdai(T)?od:rest).push({T:T,i:i}); });
  od.sort(function(p,q){ const a=renumKey(p.T), b=renumKey(q.T); return a[0]-b[0]||a[1]-b[1]||p.i-q.i; });
  const all=rest.concat(od).map(function(x){ return x.T; }); TEMPLATES.length=0; Array.prototype.push.apply(TEMPLATES,all);
  if(typeof TS_TPL!=="undefined"&&Array.isArray(TS_TPL)) TS_TPL.sort(function(p,q){ const a=renumKey(p), b=renumKey(q); return a[0]-b[0]||a[1]-b[1]; }); }
/* ======================================================================
   12/27 5 回目の振り直し：総合演習 272 → 274（タブ 36「通信の流れと障害対応の進め方」のお題 272・273 を総合演習の前に入れたため）
   4 回目までのあとの名前に当てる。新しいお題 272・273 のテンプレート（_renum5:1）は当てない
   ====================================================================== */
function renum5Text(s){ if(typeof s!=="string"||!s) return s;
  return s.replace(/(お題[ （]|総合演習（お題 ?)272(?![\d\-])/g,"$1274").replace(/(お題[ （])272-(\d{1,2})(?![\d])/g,"$1274-$2"); }
function renum5Apply(){ let n=0;
  TEMPLATES.forEach(function(T){ if(T._renum5||!renumIsOdai(T)) return; T._renum5=1;
    const nm=renum5Text(T.name), ds=T.desc?renum5Text(T.desc):T.desc, nt=Array.isArray(T.notes)?T.notes.map(function(x){ return renum5Text(x.text); }):null;
    if(nm===T.name&&ds===T.desc&&!(nt&&nt.some(function(x,i){ return x!==T.notes[i].text; }))) return; n++;
    if(nm!==T.name){ if(!T._oldName) T._oldName=T.name; T._oldName5=T.name; T.name=nm; }
    T.desc=ds; if(T.tsNo) T.tsNo=String(T.tsNo).replace(/^272-/,"274-"); if(T.tsTicket) T.tsTicket=renum5Text(T.tsTicket);
    if(nt) T.notes=T.notes.map(function(x,i){ const y={}; Object.keys(x).forEach(function(k){ y[k]=x[k]; }); y.text=nt[i]; return y; }); });
  if(!n) return;
  const rest=[], od=[]; TEMPLATES.forEach(function(T,i){ (renumIsOdai(T)?od:rest).push({T:T,i:i}); });
  od.sort(function(p,q){ const a=renumKey(p.T), b=renumKey(q.T); return a[0]-b[0]||a[1]-b[1]||p.i-q.i; });
  const all=rest.concat(od).map(function(x){ return x.T; }); TEMPLATES.length=0; Array.prototype.push.apply(TEMPLATES,all);
  if(typeof TS_TPL!=="undefined"&&Array.isArray(TS_TPL)) TS_TPL.sort(function(p,q){ const a=renumKey(p), b=renumKey(q); return a[0]-b[0]||a[1]-b[1]; }); }
/* ======================================================================
   12/27 6 回目の振り直し：総合演習 274 → 279（タブ「設計・更改・性能」のお題 274〜278 を総合演習の前に入れたため）
   5 回目までのあとの名前に当てる。新しいお題 274〜278 のテンプレート（_renum6:1）は当てない
   ====================================================================== */
function renum6Text(s){ if(typeof s!=="string"||!s) return s;
  return s.replace(/(お題[ （]|総合演習（お題 ?)274(?![\d\-])/g,"$1279").replace(/(お題[ （])274-(\d{1,2})(?![\d])/g,"$1279-$2"); }
function renum6Apply(){ let n=0;
  TEMPLATES.forEach(function(T){ if(T._renum6||!renumIsOdai(T)) return; T._renum6=1;
    const nm=renum6Text(T.name), ds=T.desc?renum6Text(T.desc):T.desc, nt=Array.isArray(T.notes)?T.notes.map(function(x){ return renum6Text(x.text); }):null;
    if(nm===T.name&&ds===T.desc&&!(nt&&nt.some(function(x,i){ return x!==T.notes[i].text; }))) return; n++;
    if(nm!==T.name){ if(!T._oldName) T._oldName=T.name; T._oldName6=T.name; T.name=nm; }
    T.desc=ds; if(T.tsNo) T.tsNo=String(T.tsNo).replace(/^274-/,"279-"); if(T.tsTicket) T.tsTicket=renum6Text(T.tsTicket);
    if(nt) T.notes=T.notes.map(function(x,i){ const y={}; Object.keys(x).forEach(function(k){ y[k]=x[k]; }); y.text=nt[i]; return y; }); });
  if(!n) return;
  const rest=[], od=[]; TEMPLATES.forEach(function(T,i){ (renumIsOdai(T)?od:rest).push({T:T,i:i}); });
  od.sort(function(p,q){ const a=renumKey(p.T), b=renumKey(q.T); return a[0]-b[0]||a[1]-b[1]||p.i-q.i; });
  const all=rest.concat(od).map(function(x){ return x.T; }); TEMPLATES.length=0; Array.prototype.push.apply(TEMPLATES,all);
  if(typeof TS_TPL!=="undefined"&&Array.isArray(TS_TPL)) TS_TPL.sort(function(p,q){ const a=renumKey(p), b=renumKey(q); return a[0]-b[0]||a[1]-b[1]; }); }
/* ======================================================================
   12/29 7 回目の振り直し：総合演習 279 → 289（タブ「運用で起きること」279〜284 と「構成をコードにする」285〜288 を総合演習の前に入れたため）
   6 回目までのあとの名前に当てる。新しいお題 279〜288 のテンプレート（_renum7:1）は当てない
   ====================================================================== */
function renum7Text(s){ if(typeof s!=="string"||!s) return s;
  return s.replace(/(お題[ （]|総合演習（お題 ?)279(?![\d\-])/g,"$1289").replace(/(お題[ （])279-(\d{1,2})(?![\d])/g,"$1289-$2"); }
function renum7Apply(){ let n=0;
  TEMPLATES.forEach(function(T){ if(T._renum7||!renumIsOdai(T)) return; T._renum7=1;
    const nm=renum7Text(T.name), ds=T.desc?renum7Text(T.desc):T.desc, nt=Array.isArray(T.notes)?T.notes.map(function(x){ return renum7Text(x.text); }):null;
    if(nm===T.name&&ds===T.desc&&!(nt&&nt.some(function(x,i){ return x!==T.notes[i].text; }))) return; n++;
    if(nm!==T.name){ if(!T._oldName) T._oldName=T.name; T._oldName7=T.name; T.name=nm; }
    T.desc=ds; if(T.tsNo) T.tsNo=String(T.tsNo).replace(/^279-/,"289-"); if(T.tsTicket) T.tsTicket=renum7Text(T.tsTicket);
    if(nt) T.notes=T.notes.map(function(x,i){ const y={}; Object.keys(x).forEach(function(k){ y[k]=x[k]; }); y.text=nt[i]; return y; }); });
  if(!n) return;
  const rest=[], od=[]; TEMPLATES.forEach(function(T,i){ (renumIsOdai(T)?od:rest).push({T:T,i:i}); });
  od.sort(function(p,q){ const a=renumKey(p.T), b=renumKey(q.T); return a[0]-b[0]||a[1]-b[1]||p.i-q.i; });
  const all=rest.concat(od).map(function(x){ return x.T; }); TEMPLATES.length=0; Array.prototype.push.apply(TEMPLATES,all);
  if(typeof TS_TPL!=="undefined"&&Array.isArray(TS_TPL)) TS_TPL.sort(function(p,q){ const a=renumKey(p), b=renumKey(q); return a[0]-b[0]||a[1]-b[1]; }); }
renumApply(); renum2Apply(); renum3Apply(); renum4Apply(); renum5Apply(); renum6Apply(); renum7Apply();
/* あとから足されたテンプレート（統合サンドボックスなど）も、一覧を開くときに振り直す */
(function(){ const r0=renderCfgDlg; renderCfgDlg=function(){ renumApply(); renum2Apply(); renum3Apply(); renum4Apply(); renum5Apply(); renum6Apply(); renum7Apply(); return r0.apply(this,arguments); }; })();
