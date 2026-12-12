/* ===================================================================================================
   Python 3.9 subset for the Linux servers (Phase 51 automation).
   Part 1: tokenizer and parser. Everything lives in the PY namespace (no new top-level names besides PY).
   =================================================================================================== */
var PY=(function(){
const P={};
class PySyntaxError extends Error{ constructor(msg,line,col,text,kind){ super(msg); this.line=line; this.col=col; this.text=text; this.kind=kind||"SyntaxError"; } }
P.SyntaxErr=PySyntaxError;
const OPS=["**=","//=",">>=","<<=","...","->","**","//","<<",">>","<=",">=","==","!=","+=","-=","*=","/=","%=","&=","|=","^=","@=",":=","(",")","[","]","{","}",",",":",".",";","@","=","+","-","*","/","%","&","|","^","~","<",">"];
const KW=new Set(["False","None","True","and","as","assert","async","await","break","class","continue","def","del","elif","else","except","finally","for","from","global","if","import","in","is","lambda","nonlocal","not","or","pass","raise","return","try","while","with","yield"]);
P.KW=KW;
function decodeEsc(s,raw){ if(raw) return s; let o=""; for(let i=0;i<s.length;i++){ const c=s[i]; if(c!=="\\"||i===s.length-1){ o+=c; continue; } const n=s[++i];
    switch(n){ case "n": o+="\n"; break; case "t": o+="\t"; break; case "r": o+="\r"; break; case "\\": o+="\\"; break; case "'": o+="'"; break; case '"': o+='"'; break; case "0": o+="\0"; break; case "a": o+="\x07"; break; case "b": o+="\b"; break; case "f": o+="\f"; break; case "v": o+="\v"; break; case "\n": break;
      case "x": o+=String.fromCharCode(parseInt(s.substr(i+1,2),16)); i+=2; break; case "u": o+=String.fromCharCode(parseInt(s.substr(i+1,4),16)); i+=4; break; case "U": o+=String.fromCodePoint(parseInt(s.substr(i+1,8),16)); i+=8; break;
      default: o+="\\"+n; } } return o; }
function tokenize(src){ src=String(src).replace(/\r\n?/g,"\n"); if(!src.endsWith("\n")) src+="\n";
  const T=[], ind=[0], lines=src.split("\n"); let i=0, line=1, col=0, depth=0, bol=true; const n=src.length;
  const push=function(t,v,extra){ const o={t:t,v:v,line:line,col:col}; if(extra) Object.assign(o,extra); T.push(o); return o; };
  const err=function(msg,kind,l,c){ throw new PySyntaxError(msg,l||line,c==null?col:c,lines[(l||line)-1]||"",kind); };
  while(i<n){
    if(bol&&depth===0){ let w=0, j=i; while(j<n&&(src[j]===" "||src[j]==="\t"||src[j]==="\f")){ w+=src[j]==="\t"?8-(w%8):1; j++; }
      if(src[j]==="\n"||src[j]==="#"){ while(j<n&&src[j]!=="\n") j++; i=j+1; line++; continue; }
      if(src[j]==="\\"&&src[j+1]==="\n"){ i=j+2; line++; continue; }
      col=w; i=j; bol=false;
      if(w>ind[ind.length-1]){ if(T.length&&T[T.length-1].t!=="NEWLINE") err("unexpected indent","IndentationError"); if(!T.length) err("unexpected indent","IndentationError"); ind.push(w); push("INDENT",w); }
      else if(w<ind[ind.length-1]){ while(w<ind[ind.length-1]){ ind.pop(); push("DEDENT",w); } if(w!==ind[ind.length-1]) err("unindent does not match any outer indentation level","IndentationError"); }
      continue; }
    const c=src[i]; col=i-src.lastIndexOf("\n",i-1)-1;
    if(c===" "||c==="\t"||c==="\f"){ i++; continue; }
    if(c==="\\"&&src[i+1]==="\n"){ i+=2; line++; continue; }
    if(c==="#"){ while(i<n&&src[i]!=="\n") i++; continue; }
    if(c==="\n"){ if(depth===0){ if(T.length&&T[T.length-1].t!=="NEWLINE"&&T[T.length-1].t!=="INDENT"&&T[T.length-1].t!=="DEDENT") push("NEWLINE"); bol=true; } i++; line++; continue; }
    const pm=/^([rRbBfFuU]{1,2})?(['"])/.exec(src.substr(i,4));
    if(pm&&(pm[1]==null||/^(r|b|f|u|rb|br|fr|rf)$/i.test(pm[1]))){ const pre=(pm[1]||"").toLowerCase(), q=pm[2]; let j=i+(pm[1]||"").length; const tri=src.substr(j,3)===q+q+q; j+=tri?3:1; const sl=line, sc=col; let body="";
      while(true){ if(j>=n) err(tri?"EOF while scanning triple-quoted string literal":"EOL while scanning string literal","SyntaxError",sl,sc);
        const ch=src[j]; if(ch==="\\"){ body+=ch+(src[j+1]||""); if(src[j+1]==="\n") line++; j+=2; continue; }
        if(ch==="\n"){ if(!tri) err("EOL while scanning string literal","SyntaxError",sl,sc); line++; body+=ch; j++; continue; }
        if(tri&&src.substr(j,3)===q+q+q){ j+=3; break; } if(!tri&&ch===q){ j++; break; } body+=ch; j++; }
      const raw=pre.indexOf("r")>=0, isF=pre.indexOf("f")>=0, isB=pre.indexOf("b")>=0;
      const tok={t:"STRING",line:sl,col:sc,raw:raw,f:isF,b:isB}; if(isF) tok.parts=fparts(body,raw,sl,lines); else tok.v=decodeEsc(body,raw); T.push(tok); i=j; continue; }
    if(/[A-Za-z_\u0080-\uffff]/.test(c)){ let j=i+1; while(j<n&&/[\w\u0080-\uffff]/.test(src[j])) j++; const w=src.slice(i,j); push(KW.has(w)?"KW":"NAME",w); i=j; continue; }
    if(/[0-9]/.test(c)||(c==="."&&/[0-9]/.test(src[i+1]))){ const m=/^(0[xX][0-9a-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|(?:[0-9][0-9_]*)?\.?[0-9_]*(?:[eE][+-]?[0-9_]+)?)[jJ]?/.exec(src.slice(i)); let s=m[0].replace(/_/g,"");
      let v, fl=false; if(/^0[xX]/.test(s)) v=parseInt(s.slice(2),16); else if(/^0[oO]/.test(s)) v=parseInt(s.slice(2),8); else if(/^0[bB]/.test(s)) v=parseInt(s.slice(2),2); else { fl=/[.eE]/.test(s); v=Number(s); }
      push("NUMBER",v,{fl:fl}); i+=m[0].length; continue; }
    let op=null; for(let k=0;k<OPS.length;k++){ if(src.substr(i,OPS[k].length)===OPS[k]){ op=OPS[k]; break; } }
    if(!op){ err("invalid character '"+c+"' (U+"+c.charCodeAt(0).toString(16).toUpperCase().padStart(4,"0")+")"); }
    if(op==="("||op==="["||op==="{") depth++; if(op===")"||op==="]"||op==="}"){ depth--; if(depth<0){ err("unmatched '"+op+"'"); } }
    push("OP",op); i+=op.length; }
  if(depth>0) err("unexpected EOF while parsing");
  if(T.length&&T[T.length-1].t!=="NEWLINE"&&T[T.length-1].t!=="DEDENT") push("NEWLINE");
  while(ind.length>1){ ind.pop(); push("DEDENT",0); }
  push("EOF"); return T; }
/* f-string body → [{s:literal}|{e:exprSource, conv, spec:[parts], dbg}] */
function fparts(body,raw,line,lines){ const out=[]; let lit="", i=0;
  const flush=function(){ if(lit){ out.push({s:decodeEsc(lit,raw)}); lit=""; } };
  while(i<body.length){ const c=body[i];
    if(c==="{"&&body[i+1]==="{"){ lit+="{"; i+=2; continue; } if(c==="}"&&body[i+1]==="}"){ lit+="}"; i+=2; continue; }
    if(c==="}") throw new PySyntaxError("f-string: single '}' is not allowed",line,0,lines[line-1]||"");
    if(c!=="{"){ lit+=c; i++; continue; }
    flush(); let j=i+1, d=0, q=null; let e="", conv=null, spec=null, dbg=false;
    while(j<body.length){ const ch=body[j]; if(q){ e+=ch; if(ch===q) q=null; j++; continue; } if(ch==="'"||ch==='"'){ q=ch; e+=ch; j++; continue; }
      if("([{".indexOf(ch)>=0){ d++; e+=ch; j++; continue; } if(")]}".indexOf(ch)>=0&&d>0){ d--; e+=ch; j++; continue; }
      if(d===0&&ch==="!"&&body[j+1]!=="="){ conv=body[j+1]; j+=2; continue; }
      if(d===0&&ch===":"){ let k=j+1, dd=0, sp=""; while(k<body.length){ if(body[k]==="{") dd++; if(body[k]==="}"){ if(dd===0) break; dd--; } sp+=body[k]; k++; } spec=fparts(sp,raw,line,lines); j=k; continue; }
      if(d===0&&ch==="}") break; e+=ch; j++; }
    if(j>=body.length) throw new PySyntaxError("f-string: expecting '}'",line,0,lines[line-1]||"");
    if(/=\s*$/.test(e)&&!/[=!<>]=\s*$/.test(e)){ dbg=true; out.push({s:e}); e=e.replace(/=\s*$/,""); if(conv==null&&spec==null) conv="r"; }
    if(!e.trim()) throw new PySyntaxError("f-string: empty expression not allowed",line,0,lines[line-1]||"");
    out.push({e:e,conv:conv,spec:spec,line:line}); i=j+1; }
  flush(); return out; }
P.tokenize=tokenize;

/* ---------------- parser ---------------- */
function Parser(toks,lines){ this.T=toks; this.p=0; this.lines=lines; }
Parser.prototype={
  pk:function(o){ return this.T[this.p+(o||0)]; },
  is:function(t,v,o){ const k=this.T[this.p+(o||0)]; return !!k&&k.t===t&&(v==null||k.v===v); },
  isOp:function(v,o){ return this.is("OP",v,o); }, isKw:function(v,o){ return this.is("KW",v,o); },
  nx:function(){ return this.T[this.p++]; },
  err:function(msg,tok){ tok=tok||this.pk(); throw new PySyntaxError(msg||"invalid syntax",tok.line,tok.col,this.lines[tok.line-1]||""); },
  eat:function(t,v){ if(this.is(t,v)) return this.nx(); this.err(); },
  eatOp:function(v){ return this.eat("OP",v); },
  opt:function(t,v){ if(this.is(t,v)){ return this.nx(); } return null; },
  file:function(){ const body=[]; while(!this.is("EOF")){ if(this.is("NEWLINE")){ this.nx(); continue; } if(this.is("INDENT")) this.err("unexpected indent"); body.push.apply(body,this.stmt()); } return body; },
  block:function(){ this.eatOp(":"); if(!this.is("NEWLINE")){ const s=this.simple(); return s; } this.nx(); if(!this.is("INDENT")){ const t=this.pk(); throw new PySyntaxError("expected an indented block",t.line,t.col,this.lines[t.line-1]||"","IndentationError"); } this.nx();
    const body=[]; while(!this.is("DEDENT")&&!this.is("EOF")){ if(this.is("NEWLINE")){ this.nx(); continue; } body.push.apply(body,this.stmt()); } this.opt("DEDENT"); return body; },
  stmt:function(){ const t=this.pk(), L=t.line;
    if(t.t==="OP"&&t.v==="@"){ const decs=[]; while(this.isOp("@")){ this.nx(); decs.push(this.expr()); this.eat("NEWLINE"); } const d=this.stmt(); d[0].decorators=decs; return d; }
    if(t.t==="KW"){ switch(t.v){
      case "if": { this.nx(); const test=this.namedExpr(); const body=this.block(); const n={t:"If",test:test,body:body,orelse:[],line:L}; let cur=n;
        while(this.isKw("elif")){ const l2=this.nx().line; const t2=this.namedExpr(); const b2=this.block(); const e={t:"If",test:t2,body:b2,orelse:[],line:l2}; cur.orelse=[e]; cur=e; }
        if(this.isKw("else")){ this.nx(); cur.orelse=this.block(); } return [n]; }
      case "while": { this.nx(); const test=this.namedExpr(); const body=this.block(); let orelse=[]; if(this.isKw("else")){ this.nx(); orelse=this.block(); } return [{t:"While",test:test,body:body,orelse:orelse,line:L}]; }
      case "for": { this.nx(); const target=this.targetList(); this.eat("KW","in"); const it=this.testList(); const body=this.block(); let orelse=[]; if(this.isKw("else")){ this.nx(); orelse=this.block(); } return [{t:"For",target:target,iter:it,body:body,orelse:orelse,line:L}]; }
      case "try": { this.nx(); const body=this.block(); const hs=[]; let orelse=[], fin=[];
        while(this.isKw("except")){ const hl=this.nx().line; let type=null, name=null; if(!this.isOp(":")){ type=this.test(); if(this.isOp(",")){ const el=[type]; while(this.opt("OP",",")){ if(this.isOp(":")||this.isKw("as")) break; el.push(this.test()); } type={t:"Tuple",elts:el,line:hl}; } if(this.opt("KW","as")) name=this.eat("NAME").v; } hs.push({type:type,name:name,body:this.block(),line:hl}); }
        if(this.isKw("else")){ this.nx(); orelse=this.block(); } if(this.isKw("finally")){ this.nx(); fin=this.block(); }
        if(!hs.length&&!fin.length) this.err(); return [{t:"Try",body:body,handlers:hs,orelse:orelse,finalbody:fin,line:L}]; }
      case "with": { this.nx(); const items=[]; do{ const e=this.test(); let v=null; if(this.opt("KW","as")) v=this.target(); items.push({expr:e,vars:v}); } while(this.opt("OP",",")); return [{t:"With",items:items,body:this.block(),line:L}]; }
      case "def": { this.nx(); const name=this.eat("NAME").v; this.eatOp("("); const args=this.params(")"); this.eatOp(")"); if(this.opt("OP","->")) this.test(); return [{t:"FunctionDef",name:name,args:args,body:this.block(),line:L}]; }
      case "class": { this.nx(); const name=this.eat("NAME").v; let bases=[]; if(this.opt("OP","(")){ while(!this.isOp(")")){ bases.push(this.test()); if(!this.opt("OP",",")) break; } this.eatOp(")"); } return [{t:"ClassDef",name:name,bases:bases,body:this.block(),line:L}]; }
      case "async": this.err();
    } }
    return this.simple(); },
  simple:function(){ const out=[]; while(true){ out.push(this.small()); if(this.opt("OP",";")){ if(this.is("NEWLINE")) break; continue; } break; } if(!this.is("EOF")) this.eat("NEWLINE"); return out; },
  small:function(){ const t=this.pk(), L=t.line;
    if(t.t==="KW"){ switch(t.v){
      case "pass": this.nx(); return {t:"Pass",line:L};
      case "break": this.nx(); return {t:"Break",line:L};
      case "continue": this.nx(); return {t:"Continue",line:L};
      case "return": this.nx(); return {t:"Return",value:this.is("NEWLINE")||this.isOp(";")?null:this.testListStar(),line:L};
      case "raise": { this.nx(); let exc=null, cause=null; if(!this.is("NEWLINE")&&!this.isOp(";")){ exc=this.test(); if(this.opt("KW","from")) cause=this.test(); } return {t:"Raise",exc:exc,cause:cause,line:L}; }
      case "global": case "nonlocal": { this.nx(); const names=[this.eat("NAME").v]; while(this.opt("OP",",")) names.push(this.eat("NAME").v); return {t:t.v==="global"?"Global":"Nonlocal",names:names,line:L}; }
      case "del": { this.nx(); const ts=[this.target()]; while(this.opt("OP",",")){ if(this.is("NEWLINE")) break; ts.push(this.target()); } return {t:"Delete",targets:ts,line:L}; }
      case "assert": { this.nx(); const test=this.test(); let msg=null; if(this.opt("OP",",")) msg=this.test(); return {t:"Assert",test:test,msg:msg,line:L}; }
      case "import": { this.nx(); const names=[]; do{ let nm=this.eat("NAME").v; while(this.opt("OP",".")) nm+="."+this.eat("NAME").v; let as=null; if(this.opt("KW","as")) as=this.eat("NAME").v; names.push({name:nm,asname:as}); } while(this.opt("OP",",")); return {t:"Import",names:names,line:L}; }
      case "from": { this.nx(); let lvl=0; while(this.isOp(".")||this.isOp("...")){ lvl+=this.nx().v.length; } let mod=""; if(this.is("NAME")){ mod=this.nx().v; while(this.opt("OP",".")) mod+="."+this.eat("NAME").v; } this.eat("KW","import"); const names=[];
        if(this.opt("OP","*")) names.push({name:"*",asname:null}); else { const par=!!this.opt("OP","("); do{ if(par&&this.isOp(")")) break; const nm=this.eat("NAME").v; let as=null; if(this.opt("KW","as")) as=this.eat("NAME").v; names.push({name:nm,asname:as}); } while(this.opt("OP",",")); if(par) this.eatOp(")"); }
        return {t:"ImportFrom",module:mod,names:names,level:lvl,line:L}; }
    } }
    const e=this.testListStar();
    if(this.isOp("=")){ const targets=[e]; let v; while(this.opt("OP","=")){ v=this.isKw("yield")?this.err():this.testListStar(); targets.push(v); } const val=targets.pop(); targets.forEach(function(x){ checkTarget(this,x); },this); return {t:"Assign",targets:targets,value:val,line:L}; }
    if(this.isOp(":")&&!this.isOp("=",1)){ this.nx(); this.test(); let v=null; if(this.opt("OP","=")) v=this.testListStar(); checkTarget(this,e); return v?{t:"Assign",targets:[e],value:v,line:L}:{t:"Pass",line:L}; }
    const ag=this.pk(); if(ag.t==="OP"&&/^(\+|-|\*|\/|\/\/|%|\*\*|>>|<<|&|\||\^|@)=$/.test(ag.v)){ this.nx(); checkTarget(this,e); return {t:"AugAssign",target:e,op:ag.v.slice(0,-1),value:this.testListStar(),line:L}; }
    return {t:"Expr",value:e,line:L}; },
  params:function(end){ const ps=[]; let kwonly=false; while(!this.isOp(end)){ if(this.opt("OP","**")){ ps.push({name:this.eat("NAME").v,kind:"kwarg"}); if(this.isOp(":")&&end===")"){ this.nx(); this.test(); } }
      else if(this.opt("OP","*")){ if(this.is("NAME")){ ps.push({name:this.nx().v,kind:"vararg"}); if(this.isOp(":")&&end===")"){ this.nx(); this.test(); } } kwonly=true; }
      else if(this.opt("OP","/")){ }
      else { const nm=this.eat("NAME").v; if(this.isOp(":")&&end===")"){ this.nx(); this.test(); } let d=null; if(this.opt("OP","=")) d=this.test(); ps.push({name:nm,def:d,kind:kwonly?"kwonly":"pos"}); }
      if(!this.opt("OP",",")) break; } return ps; },
  targetList:function(){ const t=this.target(); if(!this.isOp(",")) return t; const el=[t]; while(this.opt("OP",",")){ if(this.isKw("in")||this.isOp("=")) break; el.push(this.target()); } return {t:"Tuple",elts:el,line:t.line}; },
  target:function(){ if(this.isOp("*")){ const l=this.nx().line; return {t:"Starred",value:this.target(),line:l}; } const e=this.orExpr(); checkTarget(this,e); return e; },
  testListStar:function(){ const l=this.pk().line; const first=this.isOp("*")?this.starExpr():this.namedExpr(); if(!this.isOp(",")) return first; const el=[first]; while(this.opt("OP",",")){ if(this.endOfList()) break; el.push(this.isOp("*")?this.starExpr():this.test()); } return {t:"Tuple",elts:el,line:l}; },
  testList:function(){ const l=this.pk().line; const first=this.test(); if(!this.isOp(",")) return first; const el=[first]; while(this.opt("OP",",")){ if(this.endOfList()||this.isOp(":")) break; el.push(this.test()); } return {t:"Tuple",elts:el,line:l}; },
  endOfList:function(){ const t=this.pk(); return t.t==="NEWLINE"||t.t==="EOF"||(t.t==="OP"&&/^(\)|\]|\}|=|;|:)$/.test(t.v))||(t.t==="OP"&&/=$/.test(t.v)&&t.v.length>1&&!/^(==|<=|>=|!=)$/.test(t.v)); },
  starExpr:function(){ const l=this.eatOp("*").line; return {t:"Starred",value:this.orExpr(),line:l}; },
  namedExpr:function(){ if(this.is("NAME")&&this.isOp(":=",1)){ const n=this.nx(); this.nx(); return {t:"NamedExpr",target:{t:"Name",id:n.v,line:n.line},value:this.test(),line:n.line}; } return this.test(); },
  test:function(){ if(this.isKw("lambda")) return this.lambdef(); const l=this.pk().line; const e=this.orTest(); if(this.isKw("if")){ this.nx(); const c=this.orTest(); this.eat("KW","else"); return {t:"IfExp",test:c,body:e,orelse:this.test(),line:l}; } return e; },
  testNoCond:function(){ if(this.isKw("lambda")) return this.lambdef(); return this.orTest(); },
  lambdef:function(){ const l=this.nx().line; const args=this.params(":"); this.eatOp(":"); return {t:"Lambda",args:args,body:this.test(),line:l}; },
  orTest:function(){ let e=this.andTest(); if(!this.isKw("or")) return e; const vs=[e]; while(this.opt("KW","or")) vs.push(this.andTest()); return {t:"BoolOp",op:"or",values:vs,line:e.line}; },
  andTest:function(){ let e=this.notTest(); if(!this.isKw("and")) return e; const vs=[e]; while(this.opt("KW","and")) vs.push(this.notTest()); return {t:"BoolOp",op:"and",values:vs,line:e.line}; },
  notTest:function(){ if(this.isKw("not")){ const l=this.nx().line; return {t:"UnaryOp",op:"not",v:this.notTest(),line:l}; } return this.comparison(); },
  comparison:function(){ const left=this.orExpr(); const ops=[], cs=[];
    while(true){ const t=this.pk(); let op=null;
      if(t.t==="OP"&&/^(<|>|==|>=|<=|!=)$/.test(t.v)){ op=t.v; this.nx(); }
      else if(t.t==="KW"&&t.v==="in"){ op="in"; this.nx(); }
      else if(t.t==="KW"&&t.v==="not"&&this.isKw("in",1)){ op="not in"; this.nx(); this.nx(); }
      else if(t.t==="KW"&&t.v==="is"){ this.nx(); op=this.opt("KW","not")?"is not":"is"; }
      else break; ops.push(op); cs.push(this.orExpr()); }
    return ops.length?{t:"Compare",left:left,ops:ops,comparators:cs,line:left.line}:left; },
  bin:function(next,ops){ let e=next.call(this); while(true){ const t=this.pk(); if(t.t==="OP"&&ops.indexOf(t.v)>=0){ this.nx(); e={t:"BinOp",op:t.v,l:e,r:next.call(this),line:t.line}; } else return e; } },
  orExpr:function(){ return this.bin(this.xorExpr,["|"]); }, xorExpr:function(){ return this.bin(this.andExpr,["^"]); }, andExpr:function(){ return this.bin(this.shiftExpr,["&"]); },
  shiftExpr:function(){ return this.bin(this.arith,["<<",">>"]); }, arith:function(){ return this.bin(this.term,["+","-"]); }, term:function(){ return this.bin(this.factor,["*","/","//","%","@"]); },
  factor:function(){ const t=this.pk(); if(t.t==="OP"&&(t.v==="-"||t.v==="+"||t.v==="~")){ this.nx(); return {t:"UnaryOp",op:t.v,v:this.factor(),line:t.line}; } return this.power(); },
  power:function(){ let e=this.atomExpr(); if(this.isOp("**")){ const l=this.nx().line; return {t:"BinOp",op:"**",l:e,r:this.factor(),line:l}; } return e; },
  atomExpr:function(){ if(this.isKw("await")) this.err(); let e=this.atom();
    while(true){ const t=this.pk(); if(t.t!=="OP") break;
      if(t.v==="("){ this.nx(); e=this.callArgs(e); continue; }
      if(t.v==="["){ this.nx(); const s=this.subscript(); this.eatOp("]"); e={t:"Subscript",value:e,slice:s,line:t.line}; continue; }
      if(t.v==="."){ this.nx(); const nm=this.pk(); if(nm.t!=="NAME"&&nm.t!=="KW") this.err(); this.nx(); e={t:"Attribute",value:e,attr:nm.v,line:t.line}; continue; }
      break; } return e; },
  callArgs:function(f){ const args=[], kws=[]; const l=f.line;
    while(!this.isOp(")")){
      if(this.opt("OP","**")){ kws.push({arg:null,value:this.test()}); }
      else if(this.opt("OP","*")){ args.push({t:"Starred",value:this.test(),line:l}); }
      else if(this.is("NAME")&&this.isOp("=",1)){ const k=this.nx().v; this.nx(); kws.push({arg:k,value:this.test()}); }
      else { const e=this.namedExpr(); if(this.isKw("for")){ args.push({t:"GeneratorExp",elt:e,generators:this.compFor(),line:e.line}); } else { if(kws.length) this.err("positional argument follows keyword argument"); args.push(e); } }
      if(!this.opt("OP",",")) break; }
    this.eatOp(")"); return {t:"Call",func:f,args:args,keywords:kws,line:f.line}; },
  subscript:function(){ const one=function(self){ let lo=null, hi=null, st=null; if(!self.isOp(":")) { lo=self.test(); if(!self.isOp(":")) return lo; } self.eatOp(":"); if(!self.isOp(":")&&!self.isOp("]")&&!self.isOp(",")) hi=self.test(); if(self.opt("OP",":")){ if(!self.isOp("]")&&!self.isOp(",")) st=self.test(); } return {t:"Slice",lower:lo,upper:hi,step:st}; };
    const a=one(this); if(!this.isOp(",")) return a; const el=[a]; while(this.opt("OP",",")){ if(this.isOp("]")) break; el.push(one(this)); } return {t:"Tuple",elts:el}; },
  compFor:function(){ const gens=[]; while(this.isKw("for")){ this.nx(); const target=this.targetList(); this.eat("KW","in"); const it=this.orTest(); const ifs=[]; while(this.isKw("if")){ this.nx(); ifs.push(this.testNoCond()); } gens.push({target:target,iter:it,ifs:ifs}); } return gens; },
  atom:function(){ const t=this.pk();
    if(t.t==="NAME"){ this.nx(); return {t:"Name",id:t.v,line:t.line}; }
    if(t.t==="NUMBER"){ this.nx(); return {t:"Const",v:t.fl?new PyFloatC(t.v):t.v,line:t.line}; }
    if(t.t==="STRING"){ const parts=[]; let anyF=false, isB=t.b; while(this.is("STRING")){ const s=this.nx(); if(s.f){ anyF=true; s.parts.forEach(function(p){ parts.push(p); }); } else parts.push({s:s.v}); }
      if(!anyF){ return {t:"Const",v:isB?new PyBytesC(parts.map(function(p){ return p.s; }).join("")):parts.map(function(p){ return p.s; }).join(""),line:t.line}; }
      const self=this; return {t:"JoinedStr",parts:parts.map(function(p){ return p.e!=null?compileFPart(self,p):p; }),line:t.line}; }
    if(t.t==="KW"){ if(t.v==="None"){ this.nx(); return {t:"Const",v:null,line:t.line}; } if(t.v==="True"){ this.nx(); return {t:"Const",v:true,line:t.line}; } if(t.v==="False"){ this.nx(); return {t:"Const",v:false,line:t.line}; }
      if(t.v==="lambda") return this.lambdef(); this.err(); }
    if(t.t==="OP"){
      if(t.v==="..."){ this.nx(); return {t:"Const",v:PY_ELLIPSIS,line:t.line}; }
      if(t.v==="("){ this.nx(); if(this.opt("OP",")")) return {t:"Tuple",elts:[],line:t.line}; const e=this.isOp("*")?this.starExpr():this.namedExpr();
        if(this.isKw("for")){ const g=this.compFor(); this.eatOp(")"); return {t:"GeneratorExp",elt:e,generators:g,line:t.line}; }
        if(this.opt("OP",")")) return e.t==="Starred"?this.err():Object.assign({},e,{paren:true}); const el=[e]; while(this.opt("OP",",")){ if(this.isOp(")")) break; el.push(this.isOp("*")?this.starExpr():this.test()); } this.eatOp(")"); return {t:"Tuple",elts:el,line:t.line}; }
      if(t.v==="["){ this.nx(); if(this.opt("OP","]")) return {t:"List",elts:[],line:t.line}; const e=this.isOp("*")?this.starExpr():this.namedExpr();
        if(this.isKw("for")){ const g=this.compFor(); this.eatOp("]"); return {t:"ListComp",elt:e,generators:g,line:t.line}; }
        const el=[e]; while(this.opt("OP",",")){ if(this.isOp("]")) break; el.push(this.isOp("*")?this.starExpr():this.test()); } this.eatOp("]"); return {t:"List",elts:el,line:t.line}; }
      if(t.v==="{"){ this.nx(); if(this.opt("OP","}")) return {t:"Dict",keys:[],values:[],line:t.line};
        if(this.opt("OP","**")){ const ks=[null], vs=[this.orExpr()]; return this.dictRest(ks,vs,t.line); }
        const k=this.isOp("*")?this.starExpr():this.test();
        if(this.opt("OP",":")){ const v=this.test(); if(this.isKw("for")){ const g=this.compFor(); this.eatOp("}"); return {t:"DictComp",key:k,value:v,generators:g,line:t.line}; } return this.dictRest([k],[v],t.line); }
        if(this.isKw("for")){ const g=this.compFor(); this.eatOp("}"); return {t:"SetComp",elt:k,generators:g,line:t.line}; }
        const el=[k]; while(this.opt("OP",",")){ if(this.isOp("}")) break; el.push(this.test()); } this.eatOp("}"); return {t:"Set",elts:el,line:t.line}; }
    }
    if(t.t==="INDENT") throw new PySyntaxError("unexpected indent",t.line,t.col,this.lines[t.line-1]||"","IndentationError");
    this.err(); },
  dictRest:function(ks,vs,l){ while(this.opt("OP",",")){ if(this.isOp("}")) break; if(this.opt("OP","**")){ ks.push(null); vs.push(this.orExpr()); continue; } ks.push(this.test()); this.eatOp(":"); vs.push(this.test()); } this.eatOp("}"); return {t:"Dict",keys:ks,values:vs,line:l}; }
};
function checkTarget(p,e){ if(!e) return; if(e.t==="Name"||e.t==="Attribute"||e.t==="Subscript") return; if((e.t==="Tuple"||e.t==="List")){ e.elts.forEach(function(x){ checkTarget(p,x.t==="Starred"?x.value:x); }); return; } if(e.t==="Starred"){ checkTarget(p,e.value); return; }
  const what=e.t==="Call"?"function call":e.t==="Const"?"literal":"expression"; throw new PySyntaxError("cannot assign to "+what,e.line||0,0,p.lines[(e.line||1)-1]||""); }
function compileFPart(parser,p){ let toks; try{ toks=tokenize("("+p.e+")"); }catch(e){ throw new PySyntaxError("f-string: invalid syntax",p.line,0,parser.lines[p.line-1]||""); }
  toks.forEach(function(k){ k.line=p.line; }); const sub=new Parser(toks,parser.lines); let ex; try{ ex=sub.testListStar(); }catch(e){ throw new PySyntaxError("f-string: invalid syntax",p.line,0,parser.lines[p.line-1]||""); }
  const out={e:ex,conv:p.conv}; if(p.spec) out.spec=p.spec.map(function(q){ return q.e!=null?compileFPart(parser,q):q; }); return out; }
function parse(src){ const lines=String(src).replace(/\r\n?/g,"\n").split("\n"); const toks=tokenize(src); return new Parser(toks,lines).file(); }
P.parse=parse;
P.parseExpr=function(src){ const toks=tokenize(src); const p=new Parser(toks,[src]); const e=p.testListStar(); return e; };

/* value classes needed by the parser (defined fully in part 2) */
class PyFloatC{ constructor(v){ this.v=v; } }
class PyBytesC{ constructor(s){ this.s=s; } }
const PY_ELLIPSIS={toString:function(){ return "Ellipsis"; }};
P.Float=PyFloatC; P.Bytes=PyBytesC; P.ELLIPSIS=PY_ELLIPSIS;
return P; })();
