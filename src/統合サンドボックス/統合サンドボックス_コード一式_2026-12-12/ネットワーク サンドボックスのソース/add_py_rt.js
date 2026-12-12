/* ===================================================================================================
   Python 3.9 subset, part 2: values, evaluator, builtins, str/list/dict methods, exceptions, traceback.
   =================================================================================================== */
(function(P){
const PyFloat=P.Float, PyBytes=P.Bytes;
class PyTuple{ constructor(a){ this.a=a||[]; } }
class PyDict{ constructor(){ this.m=new Map(); } get size(){ return this.m.size; } }
class PySet{ constructor(){ this.m=new Map(); } }
class PyRange{ constructor(a,b,c){ this.start=a; this.stop=b; this.step=c; } }
class PyFunction{ constructor(o){ Object.assign(this,o); } }
class PyClass{ constructor(name,bases,dict,o){ this.name=name; this.bases=bases||[]; this.d=dict||new Map(); this.mod=(o&&o.mod)||"builtins"; this.native=o&&o.native||null; this.mro=[this]; const self=this; this.bases.forEach(function(b){ b.mro.forEach(function(x){ if(self.mro.indexOf(x)<0) self.mro.push(x); }); }); } }
class PyInst{ constructor(cls){ this.cls=cls; this.d=new Map(); } }
class PyModule{ constructor(name,file){ this.name=name; this.file=file||null; this.d=new Map(); } }
class PyBound{ constructor(self,fn){ this.self=self; this.fn=fn; } }
class PyIter{ constructor(gen,name){ this.gen=gen; this.name=name||"iterator"; } }
class PyThrow{ constructor(inst){ this.inst=inst; this.tb=[]; } }
class Signal{ constructor(k,v){ this.k=k; this.v=v; } }
P.Tuple=PyTuple; P.Dict=PyDict; P.Set=PySet; P.Range=PyRange; P.Func=PyFunction; P.Class=PyClass; P.Inst=PyInst; P.Module=PyModule; P.Bound=PyBound; P.Iter=PyIter; P.Throw=PyThrow;
const fl=function(v){ return new PyFloat(v); };
const isNum=function(v){ return typeof v==="number"||v instanceof PyFloat||typeof v==="boolean"; };
const num=function(v){ return v instanceof PyFloat?v.v:typeof v==="boolean"?(v?1:0):v; };
const isInt=function(v){ return typeof v==="number"||typeof v==="boolean"; };
P.fl=fl; P.num=num;
let ADDR=0x7f3a1c2b4e10; const addrs=new WeakMap(); function addrOf(o){ if(o&&typeof o==="object"||typeof o==="function"){ if(!addrs.has(o)){ ADDR+=0x30; addrs.set(o,ADDR); } return "0x"+addrs.get(o).toString(16); } return "0x7f3a1c2b4e10"; }

/* ---------- builtin type objects ---------- */
const T={}; const nat=function(name,bases,ctor,mod){ const c=new PyClass(name,bases,new Map(),{native:ctor||true,mod:mod||"builtins"}); T[name]=c; return c; };
nat("object",[]); ["type","int","str","list","tuple","dict","set","frozenset","NoneType","function","builtin_function_or_method","module","range","bytes","method","generator","TextIOWrapper","ellipsis","zip","map","filter","enumerate","reversed","list_iterator","dict_keys","dict_values","dict_items"].forEach(function(n){ nat(n,[T.object]); });
nat("bool",[T.int]); nat("float",[T.object]);
/* exceptions */
const EX={}; const exc=function(name,base,mod){ const c=new PyClass(name,base?[base]:[T.object],new Map(),{mod:mod||"builtins"}); c.isExc=true; EX[name]=c; return c; };
exc("BaseException",null); exc("Exception",EX.BaseException); exc("SystemExit",EX.BaseException); exc("KeyboardInterrupt",EX.BaseException); exc("GeneratorExit",EX.BaseException);
[["ArithmeticError","Exception"],["ZeroDivisionError","ArithmeticError"],["OverflowError","ArithmeticError"],["AssertionError","Exception"],["AttributeError","Exception"],["EOFError","Exception"],["ImportError","Exception"],["ModuleNotFoundError","ImportError"],
 ["LookupError","Exception"],["IndexError","LookupError"],["KeyError","LookupError"],["NameError","Exception"],["UnboundLocalError","NameError"],["OSError","Exception"],["FileNotFoundError","OSError"],["FileExistsError","OSError"],["PermissionError","OSError"],["IsADirectoryError","OSError"],["NotADirectoryError","OSError"],
 ["ConnectionError","OSError"],["ConnectionRefusedError","ConnectionError"],["TimeoutError","OSError"],["RuntimeError","Exception"],["NotImplementedError","RuntimeError"],["RecursionError","RuntimeError"],["StopIteration","Exception"],["SyntaxError","Exception"],["IndentationError","SyntaxError"],
 ["TypeError","Exception"],["ValueError","Exception"],["UnicodeError","ValueError"],["UnicodeDecodeError","UnicodeError"],["Warning","Exception"],["UserWarning","Warning"],["DeprecationWarning","Warning"]].forEach(function(x){ exc(x[0],EX[x[1]]); });
EX.IOError=EX.OSError; EX.EnvironmentError=EX.OSError;
P.T=T; P.EX=EX; P.exc=exc;
function mkExc(cls,msg,extra){ const e=new PyInst(cls); e.d.set("args",new PyTuple(msg===undefined?[]:[msg])); if(extra) Object.keys(extra).forEach(function(k){ e.d.set(k,extra[k]); }); return e; }
function raise(cls,msg,extra){ throw new PyThrow(mkExc(cls,msg,extra)); }
P.mkExc=mkExc; P.raise=raise;
const TE=function(m){ raise(EX.TypeError,m); }, VE=function(m){ raise(EX.ValueError,m); };

/* ---------- type names, isinstance ---------- */
function typeOf(v){ if(v==null) return T.NoneType; if(v===true||v===false) return T.bool; if(typeof v==="number") return T.int; if(v instanceof PyFloat) return T.float; if(typeof v==="string") return T.str; if(Array.isArray(v)) return T.list;
  if(v instanceof PyTuple) return T.tuple; if(v instanceof PyDict) return v.cls||T.dict; if(v instanceof PySet) return v.frozen?T.frozenset:T.set; if(v instanceof PyInst) return v.cls; if(v instanceof PyClass) return v.meta||T.type; if(v instanceof PyModule) return T.module;
  if(v instanceof PyFunction) return T.function; if(v instanceof PyBound) return T.method; if(typeof v==="function") return T.builtin_function_or_method; if(v instanceof PyRange) return T.range; if(v instanceof PyBytes) return T.bytes; if(v instanceof PyIter) return v.cls||T.list_iterator; if(v===P.ELLIPSIS) return T.ellipsis; return T.object; }
function tn(v){ return typeOf(v).name; }
function isSub(c,base){ return !!c&&c.mro&&c.mro.indexOf(base)>=0; }
function isinst(v,c){ if(c instanceof PyTuple) return c.a.some(function(x){ return isinst(v,x); }); if(c===T.int&&(typeof v==="number"||typeof v==="boolean")) return true; if(c===T.object) return true; return isSub(typeOf(v),c); }
P.typeOf=typeOf; P.tn=tn; P.isinst=isinst; P.isSub=isSub;

/* ---------- repr / str ---------- */
function floatRepr(x){ if(x!==x) return "nan"; if(x===Infinity) return "inf"; if(x===-Infinity) return "-inf"; if(Number.isInteger(x)&&Math.abs(x)<1e16) return x.toFixed(1);
  let s=String(x); if(/e/.test(s)){ s=s.replace(/e([+-])(\d)$/,"e$10$2"); if(!/\./.test(s.split("e")[0])&&false) s=s; } return s; }
function strRepr(s){ let q="'"; if(s.indexOf("'")>=0&&s.indexOf('"')<0) q='"'; let o=q; for(const ch of s){ const c=ch.codePointAt(0);
    if(ch==="\\") o+="\\\\"; else if(ch===q) o+="\\"+q; else if(ch==="\n") o+="\\n"; else if(ch==="\r") o+="\\r"; else if(ch==="\t") o+="\\t"; else if(c<32||c===127) o+="\\x"+c.toString(16).padStart(2,"0"); else o+=ch; } return o+q; }
P.strRepr=strRepr;
function repr(v,rt,seen){ seen=seen||[];
  if(v==null) return "None"; if(v===true) return "True"; if(v===false) return "False"; if(typeof v==="number") return Number.isInteger(v)?String(v):floatRepr(v); if(v instanceof PyFloat) return floatRepr(v.v); if(typeof v==="string") return strRepr(v);
  if(v instanceof PyBytes) return "b"+strRepr(v.s);
  if(seen.indexOf(v)>=0) return Array.isArray(v)?"[...]":"{...}";
  if(Array.isArray(v)){ seen.push(v); const s="["+v.map(function(x){ return repr(x,rt,seen); }).join(", ")+"]"; seen.pop(); return s; }
  if(v instanceof PyTuple){ seen.push(v); const s=v.a.length===1?"("+repr(v.a[0],rt,seen)+",)":"("+v.a.map(function(x){ return repr(x,rt,seen); }).join(", ")+")"; seen.pop(); return s; }
  if(v instanceof PyDict){ seen.push(v); const parts=[]; v.m.forEach(function(e){ parts.push(repr(e[0],rt,seen)+": "+repr(e[1],rt,seen)); }); seen.pop(); const body="{"+parts.join(", ")+"}"; if(v.cls&&v.cls.reprName) return v.cls.reprName(v,body); return body; }
  if(v instanceof PySet){ if(!v.m.size) return v.frozen?"frozenset()":"set()"; const parts=[]; v.m.forEach(function(e){ parts.push(repr(e,rt,seen)); }); return v.frozen?"frozenset({"+parts.join(", ")+"})":"{"+parts.join(", ")+"}"; }
  if(v instanceof PyRange) return "range("+v.start+", "+v.stop+(v.step!==1?", "+v.step:"")+")";
  if(v instanceof PyClass) return "<class '"+(v.mod&&v.mod!=="builtins"?v.mod+".":"")+v.name+"'>";
  if(v instanceof PyModule) return "<module '"+v.name+"'"+(v.file?" from '"+v.file+"'":" (built-in)")+">";
  if(v instanceof PyFunction) return "<function "+(v.qual||v.name)+" at "+addrOf(v)+">";
  if(v instanceof PyBound) return "<bound method "+(v.fn.qual||v.fn.name||v.fn.pyName||"?")+" of "+repr(v.self,rt,seen)+">";
  if(typeof v==="function") return "<built-in function "+(v.pyName||v.name||"?")+">";
  if(v instanceof PyIter) return "<"+(v.name||"iterator")+" object at "+addrOf(v)+">";
  if(v===P.ELLIPSIS) return "Ellipsis";
  if(v instanceof PyInst){ const r=v.cls&&lookup(v.cls,"__repr__"); if(r&&rt&&!(typeof r==="function"&&r.dflt)) return rt.callSync?rt.callSync(r,[v]):"<object>";
    if(v.cls.isExc||isSub(v.cls,EX.BaseException)){ const a=v.d.get("args"); const nm=v.cls.name; return nm+"("+(a&&a.a.length?a.a.map(function(x){ return repr(x,rt,seen); }).join(", "):"")+")"; }
    if(v.cls.nativeRepr) return v.cls.nativeRepr(v); return "<"+(v.cls.mod&&v.cls.mod!=="__main__"?v.cls.mod+".":"__main__.")+v.cls.name+" object at "+addrOf(v)+">"; }
  return String(v); }
function str(v,rt){ if(typeof v==="string") return v; if(v instanceof PyInst){ const s=lookup(v.cls,"__str__"); if(s&&rt&&rt.callSync&&!(typeof s==="function"&&s.dflt)) return rt.callSync(s,[v]);
    if(isSub(v.cls,EX.BaseException)){ if(v.cls.strOf) return v.cls.strOf(v); const a=v.d.get("args"); if(!a||!a.a.length) return ""; if(a.a.length===1) return isSub(v.cls,EX.KeyError)?repr(a.a[0],rt):str(a.a[0],rt); return repr(a,rt); }
    if(v.cls.nativeStr) return v.cls.nativeStr(v); }
  if(v instanceof PyBytes) return "b"+strRepr(v.s); return repr(v,rt); }
P.repr=repr; P.str=str;

/* ---------- hashing / equality / ordering ---------- */
function hkey(k){ if(k==null) return "N"; if(k===true) return "n1"; if(k===false) return "n0"; if(typeof k==="number") return "n"+k; if(k instanceof PyFloat) return "n"+k.v; if(typeof k==="string") return "s"+k;
  if(k instanceof PyTuple) return "t("+k.a.map(hkey).join(",")+")"; if(k instanceof PyBytes) return "b"+k.s; if(Array.isArray(k)) raise(EX.TypeError,"unhashable type: 'list'"); if(k instanceof PyDict) raise(EX.TypeError,"unhashable type: 'dict'"); if(k instanceof PySet&&!k.frozen) raise(EX.TypeError,"unhashable type: 'set'");
  if(k instanceof PySet) return "f{"+Array.from(k.m.keys()).sort().join(",")+"}"; return "o"+addrOf(k); }
P.hkey=hkey;
function dget(d,k){ const e=d.m.get(hkey(k)); return e?e[1]:undefined; }
function dset(d,k,v){ const h=hkey(k); const e=d.m.get(h); if(e) e[1]=v; else d.m.set(h,[k,v]); }
function ddel(d,k){ return d.m.delete(hkey(k)); }
function mkdict(obj){ const d=new PyDict(); if(obj instanceof Map) obj.forEach(function(v,k){ dset(d,k,v); }); else if(obj) Object.keys(obj).forEach(function(k){ dset(d,k,obj[k]); }); return d; }
function mkset(arr,frozen){ const s=new PySet(); if(frozen) s.frozen=true; (arr||[]).forEach(function(x){ s.m.set(hkey(x),x); }); return s; }
P.dget=dget; P.dset=dset; P.ddel=ddel; P.mkdict=mkdict; P.mkset=mkset;
function eq(a,b){ if(a===b) return true; if(isNum(a)&&isNum(b)) return num(a)===num(b); if(typeof a==="string"||typeof b==="string") return false;
  if(Array.isArray(a)&&Array.isArray(b)) return a.length===b.length&&a.every(function(x,i){ return eq(x,b[i]); });
  if(a instanceof PyTuple&&b instanceof PyTuple) return a.a.length===b.a.length&&a.a.every(function(x,i){ return eq(x,b.a[i]); });
  if(a instanceof PyDict&&b instanceof PyDict){ if(a.m.size!==b.m.size) return false; for(const [h,e] of a.m){ const f=b.m.get(h); if(!f||!eq(e[1],f[1])) return false; } return true; }
  if(a instanceof PySet&&b instanceof PySet){ if(a.m.size!==b.m.size) return false; for(const h of a.m.keys()) if(!b.m.has(h)) return false; return true; }
  if(a instanceof PyRange&&b instanceof PyRange) return a.start===b.start&&a.stop===b.stop&&a.step===b.step;
  if(a instanceof PyBytes&&b instanceof PyBytes) return a.s===b.s;
  if(a instanceof PyInst&&a.cls.nativeEq) return a.cls.nativeEq(a,b);
  return false; }
function cmp(a,b,op){ if(isNum(a)&&isNum(b)){ const x=num(a), y=num(b); return x<y?-1:x>y?1:0; } if(typeof a==="string"&&typeof b==="string") return a<b?-1:a>b?1:0;
  if((Array.isArray(a)&&Array.isArray(b))||(a instanceof PyTuple&&b instanceof PyTuple)){ const A=Array.isArray(a)?a:a.a, B=Array.isArray(b)?b:b.a; for(let i=0;i<Math.min(A.length,B.length);i++){ if(!eq(A[i],B[i])) return cmp(A[i],B[i],op); } return A.length-B.length; }
  if(a instanceof PySet&&b instanceof PySet){ const sub=Array.from(a.m.keys()).every(function(h){ return b.m.has(h); }), sup=Array.from(b.m.keys()).every(function(h){ return a.m.has(h); }); return sub&&sup?0:sub?-1:sup?1:NaN; }
  if(a instanceof PyInst&&a.cls.nativeCmp) return a.cls.nativeCmp(a,b);
  TE("'"+op+"' not supported between instances of '"+tn(a)+"' and '"+tn(b)+"'"); }
P.eq=eq; P.cmp=cmp;
function truthy(v,rt){ if(v==null||v===false||v===0||v==="") return false; if(v instanceof PyFloat) return v.v!==0; if(Array.isArray(v)) return v.length>0; if(v instanceof PyTuple) return v.a.length>0; if(v instanceof PyDict||v instanceof PySet) return v.m.size>0;
  if(v instanceof PyRange) return rangeLen(v)>0; if(v instanceof PyBytes) return v.s.length>0; if(v instanceof PyInst){ if(v.cls.nativeBool) return v.cls.nativeBool(v); const b=lookup(v.cls,"__bool__")||lookup(v.cls,"__len__"); if(b&&rt&&rt.callSync){ const r=rt.callSync(b,[v]); return typeof r==="boolean"?r:num(r)!==0; } } return true; }
P.truthy=truthy;
function rangeLen(r){ const n=Math.ceil((r.stop-r.start)/r.step); return Math.max(0,n); }

/* ---------- class attribute lookup ---------- */
function lookup(cls,name){ for(const c of cls.mro){ if(c.d.has(name)) return c.d.get(name); } return undefined; }
P.lookup=lookup;

/* ---------- formatting (format spec mini-language, % operator) ---------- */
function groupDigits(s,sep){ const neg=s[0]==="-"; if(neg) s=s.slice(1); const parts=s.split("."); parts[0]=parts[0].replace(/\B(?=(\d{3})+(?!\d))/g,sep); return (neg?"-":"")+parts.join("."); }
function formatSpec(v,spec,rt){ if(v instanceof PyInst&&v.cls.nativeFormat) return v.cls.nativeFormat(v,spec); if(!spec) return str(v,rt);
  const m=/^(?:(.)?([<>=^]))?([+\- ])?(#)?(0)?(\d+)?([_,])?(?:\.(\d+))?([bcdeEfFgGnosxX%])?$/.exec(spec); if(!m) VE("Invalid format specifier");
  let fill=m[1]||" ", align=m[2], sign=m[3]||"-", zero=m[5], width=m[6]?+m[6]:0, grp=m[7], prec=m[8]!=null?+m[8]:null, ty=m[9]; let s;
  if(zero&&!m[2]){ fill="0"; align="="; }
  if(typeof v==="string"||(!isNum(v))){ if(ty&&ty!=="s"&&!isNum(v)) VE("Unknown format code '"+ty+"' for object of type '"+tn(v)+"'"); if(!isNum(v)){ s=str(v,rt); if(prec!=null) s=s.slice(0,prec); align=align||"<"; return pad(s,fill,align,width); } }
  const x=num(v), isF=v instanceof PyFloat;
  if(ty==="s") VE("Unknown format code 's' for object of type '"+tn(v)+"'");
  if(!ty) ty=isF?(prec!=null?"g":"r"):"d";
  if((ty==="d"||ty==="b"||ty==="o"||ty==="x"||ty==="X"||ty==="c")&&isF) VE("Unknown format code '"+ty+"' for object of type 'float'");
  const ax=Math.abs(x);
  switch(ty){ case "d": case "n": s=String(Math.trunc(ax)); break; case "b": s=Math.trunc(ax).toString(2); break; case "o": s=Math.trunc(ax).toString(8); break; case "x": s=Math.trunc(ax).toString(16); break; case "X": s=Math.trunc(ax).toString(16).toUpperCase(); break; case "c": s=String.fromCharCode(ax); break;
    case "f": case "F": s=ax.toFixed(prec==null?6:prec); break; case "e": case "E": s=ax.toExponential(prec==null?6:prec).replace(/e([+-])(\d)$/,"e$10$2"); if(ty==="E") s=s.toUpperCase(); break;
    case "%": s=(ax*100).toFixed(prec==null?6:prec)+"%"; break; case "g": case "G": { const p=prec==null?6:(prec||1); s=Number(ax.toPrecision(p)).toString(); if(/e/.test(s)) s=s.replace(/e([+-])(\d)$/,"e$10$2"); break; }
    case "r": s=floatRepr(ax); break; }
  if(grp&&/[dfFn%gr]/.test(ty)) s=groupDigits(s,grp);
  const sg=x<0||(Object.is(x,-0))?"-":sign==="+"?"+":sign===" "?" ":"";
  align=align||">";
  if(align==="="){ return sg+pad(s,fill,">",width-sg.length); }
  return pad(sg+s,fill,align,width); }
function pad(s,fill,align,w){ const n=w-s.length; if(n<=0) return s; if(align==="<") return s+fill.repeat(n); if(align===">") return fill.repeat(n)+s; if(align==="^"){ const l=Math.floor(n/2); return fill.repeat(l)+s+fill.repeat(n-l); } return fill.repeat(n)+s; }
P.formatSpec=formatSpec;
P.percentFormat=percentFormat;
function percentFormat(fmt,args,rt){ let A=args instanceof PyTuple?args.a.slice():[args], ai=0; const isMap=args instanceof PyDict;
  return fmt.replace(/%(\(([^)]*)\))?([#0\- +]*)(\*|\d+)?(?:\.(\d+))?([sdifrxXoeEgGc%])/g,function(all,_k,key,flags,w,prec,ty){ if(ty==="%") return "%"; let v;
    if(key!=null){ v=dget(args,key); if(v===undefined) raise(EX.KeyError,key); } else { if(ai>=A.length) TE("not enough arguments for format string"); v=A[ai++]; }
    let width=w==="*"?num(A[ai++]):w?+w:0; let s;
    if(ty==="s") s=str(v,rt); else if(ty==="r") s=repr(v,rt); else { if(!isNum(v)) TE("%"+ty+" format: a number is required, not "+tn(v)); const x=num(v);
      if(ty==="d"||ty==="i") s=String(Math.trunc(x)); else if(ty==="f") s=x.toFixed(prec==null?6:+prec); else if(ty==="x") s=Math.trunc(x).toString(16); else if(ty==="X") s=Math.trunc(x).toString(16).toUpperCase(); else if(ty==="o") s=Math.trunc(x).toString(8); else if(ty==="e"||ty==="E"){ s=x.toExponential(prec==null?6:+prec).replace(/e([+-])(\d)$/,"e$10$2"); if(ty==="E") s=s.toUpperCase(); } else if(ty==="c") s=String.fromCharCode(x); else s=String(x);
      if(flags.indexOf("+")>=0&&x>=0) s="+"+s; }
    if(prec!=null&&ty==="s") s=s.slice(0,+prec);
    if(flags.indexOf("-")>=0) return s.padEnd(width); if(flags.indexOf("0")>=0&&ty!=="s") return s.padStart(width,"0"); return s.padStart(width); });
}

/* ---------- runtime ---------- */
function Runtime(host){ this.host=host; this.mods=new Map(); this.frames=[]; this.outBuf=""; this.errBuf=""; this.builtins=new Map(); this.calls=0; this.steps=0; P.installBuiltins(this); if(P.afterBuiltins) P.afterBuiltins(this); }
P.Runtime=Runtime;
const RT=Runtime.prototype;
RT.write=function(s,err){ if(err){ this.errBuf+=s; const L=this.errBuf.split("\n"); this.errBuf=L.pop(); if(L.length) this.host.eprint(L); return; } this.outBuf+=s; const L=this.outBuf.split("\n"); this.outBuf=L.pop(); if(L.length) this.host.print(L); };
RT.flush=function(){ if(this.outBuf){ this.host.print([this.outBuf]); this.outBuf=""; } if(this.errBuf){ this.host.eprint([this.errBuf]); this.errBuf=""; } };
/* scopes */
function Scope(parent,glob,kind){ this.v=new Map(); this.parent=parent; this.glob=glob||this; this.kind=kind||"module"; this.gl=null; this.nl=null; }
P.Scope=Scope;
RT.lookupName=function(sc,name){ let s=sc; while(s){ if(s.v.has(name)) return s.v.get(name); s=s.parent; } if(sc.glob.v.has(name)) return sc.glob.v.get(name); if(this.builtins.has(name)) return this.builtins.get(name);
  raise(EX.NameError,"name '"+name+"' is not defined"); };
RT.setName=function(sc,name,v){ if(sc.gl&&sc.gl.has(name)){ sc.glob.v.set(name,v); return; } if(sc.nl&&sc.nl.has(name)){ let s=sc.parent; while(s&&s!==sc.glob){ if(s.v.has(name)){ s.v.set(name,v); return; } s=s.parent; } } sc.v.set(name,v); };
RT.delName=function(sc,name){ if(sc.v.has(name)){ sc.v.delete(name); return; } raise(EX.NameError,"name '"+name+"' is not defined"); };
/* errors raised from JS land → Python exceptions */
RT.wrapJs=function(e){ if(e instanceof PyThrow||e instanceof Signal) return e; if(e instanceof P.SyntaxErr) return new PyThrow(mkExc(EX[e.kind]||EX.SyntaxError,e.message)); if(e&&e.pyExc) return new PyThrow(e.pyExc);
  if(e instanceof RangeError&&/call stack/.test(e.message)) return new PyThrow(mkExc(EX.RecursionError,"maximum recursion depth exceeded")); const t=new PyThrow(mkExc(EX.RuntimeError,"internal error: "+(e&&e.message||e))); t.js=e; return t; };
/* ---------- calling ---------- */
RT.call=async function(f,args,kw){ args=args||[]; kw=kw||null;
  if(f instanceof PyBound){ return this.call(f.fn,[f.self].concat(args),kw); }
  if(f instanceof PyFunction) return this.callFunc(f,args,kw);
  if(typeof f==="function"){ const r=f.call(this,args,kw||{},this); return r&&typeof r.then==="function"?await r:r; }
  if(f instanceof PyClass) return this.instantiate(f,args,kw);
  if(f instanceof PyInst){ const c=lookup(f.cls,"__call__"); if(c) return this.call(c,[f].concat(args),kw); }
  TE("'"+tn(f)+"' object is not callable"); };
RT.callSync=function(f,args){ /* only for natives / simple __repr__ functions (best effort) */ if(typeof f==="function") return f.call(this,args||[],{},this); if(f instanceof PyFunction&&f.syncBody) return f.syncBody(args); return "<object>"; };
RT.instantiate=async function(cls,args,kw){ if(cls.native&&typeof cls.native==="function") return cls.native.call(this,args,kw||{},this,cls);
  if(isSub(cls,EX.BaseException)){ const o=new PyInst(cls); o.d.set("args",new PyTuple(args.slice())); const init=lookup(cls,"__init__"); if(init&&!(typeof init==="function")) await this.call(init,[o].concat(args),kw); return o; }
  for(const c of cls.mro){ if(c.native&&typeof c.native==="function"&&c!==cls){ const o=await c.native.call(this,args,kw||{},this,cls); if(o instanceof PyInst){ o.cls=cls; const init=lookup(cls,"__init__"); if(init&&!(typeof init==="function")&&cls.d.has("__init__")) await this.call(init,[o].concat(args),kw); } return o; } }
  const o=new PyInst(cls); const init=lookup(cls,"__init__"); if(init) { const r=await this.call(init,[o].concat(args),kw); if(r!=null) TE("__init__() should return None, not '"+tn(r)+"'"); } else if(args.length) TE(cls.name+"() takes no arguments"); return o; };
RT.bindArgs=function(f,args,kw,sc){ const ps=f.params, name=f.name; let ai=0; const used=new Set(); let varargs=null, kwargs=null;
  for(const p of ps){ if(p.kind==="pos"){ if(ai<args.length){ sc.v.set(p.name,args[ai++]); used.add(p.name); } }
    else if(p.kind==="vararg"){ varargs=p.name; sc.v.set(p.name,new PyTuple(args.slice(ai))); ai=args.length; } else if(p.kind==="kwarg") kwargs=p.name; }
  if(ai<args.length){ const npos=ps.filter(function(p){ return p.kind==="pos"; }).length; TE(name+"() takes "+npos+" positional argument"+(npos===1?"":"s")+" but "+args.length+" "+(args.length===1?"was":"were")+" given"); }
  const extra=new PyDict();
  if(kw) Object.keys(kw).forEach(function(k){ const p=ps.find(function(q){ return q.name===k&&(q.kind==="pos"||q.kind==="kwonly"); }); if(p){ if(used.has(k)) TE(name+"() got multiple values for argument '"+k+"'"); sc.v.set(k,kw[k]); used.add(k); } else if(kwargs) dset(extra,k,kw[k]); else TE(name+"() got an unexpected keyword argument '"+k+"'"); });
  if(kwargs) sc.v.set(kwargs,extra);
  const missing=[]; ps.forEach(function(p,i){ if((p.kind==="pos"||p.kind==="kwonly")&&!sc.v.has(p.name)){ if(f.defaults.has(p.name)) sc.v.set(p.name,f.defaults.get(p.name)); else missing.push(p.name); } });
  if(missing.length) TE(name+"() missing "+missing.length+" required positional argument"+(missing.length>1?"s":"")+": "+missing.map(function(m){ return "'"+m+"'"; }).join(missing.length===2?" and ":", ")); };
RT.callFunc=async function(f,args,kw){ if(++this.calls>900){ this.calls--; raise(EX.RecursionError,"maximum recursion depth exceeded"); }
  const sc=new Scope(f.closure,f.glob,"function"); this.bindArgs(f,args,kw,sc);
  const fr={file:f.file,name:f.name,line:f.line,lines:f.srcLines,owner:f.owner||null,selfArg:args[0]}; this.frames.push(fr);
  try{ if(f.lambda){ return await this.eval(f.body,sc); }
    const r=await this.execBlock(f.body,sc); if(r instanceof Signal&&r.k==="return") return r.v; return null; }
  catch(e){ const t=this.wrapJs(e); if(t instanceof PyThrow&&!t.seen?.has?.(fr)){ (t.seen||(t.seen=new Set())).add(fr); t.tb.unshift({file:fr.file,name:fr.name,line:fr.line,lines:fr.lines}); } throw t; }
  finally{ this.frames.pop(); this.calls--; } };
/* ---------- attributes ---------- */
RT.getAttr=function(o,name,dflt){ const v=this.getAttrMaybe(o,name); if(v!==undefined) return v; if(dflt!==undefined) return dflt;
  if(o instanceof PyModule) raise(EX.AttributeError,"module '"+o.name+"' has no attribute '"+name+"'");
  if(o instanceof PyClass) raise(EX.AttributeError,"type object '"+o.name+"' has no attribute '"+name+"'");
  raise(EX.AttributeError,"'"+tn(o)+"' object has no attribute '"+name+"'"); };
RT.getAttrMaybe=function(o,name){
  if(o instanceof PyModule){ if(o.d.has(name)) return o.d.get(name); if(o.getattr){ const v=o.getattr(name); if(v!==undefined) return v; } if(name==="__name__") return o.name; if(name==="__file__") return o.file; return undefined; }
  if(o instanceof PyInst){ if(o.d.has(name)) return o.d.get(name); if(o.cls.getattr){ const v=o.cls.getattr(o,name,this); if(v!==undefined) return v; } const v=lookup(o.cls,name); if(v!==undefined){ if(v instanceof PyFunction||(typeof v==="function"&&!v.staticm)) return v.isClassMethod?new PyBound(o.cls,v):new PyBound(o,v); if(v&&v.isProperty) return this.callSync(v.fget,[o]); return v; }
    if(name==="__class__") return o.cls; if(name==="__dict__") return mkdict(o.d); if(name==="args"&&isSub(o.cls,EX.BaseException)) return new PyTuple([]); return undefined; }
  if(o instanceof PyClass){ const v=lookup(o,name); if(v!==undefined){ if(typeof v==="function"&&v.isClassMethod) return new PyBound(o,v); return v; } if(name==="__name__"||name==="__qualname__") return o.name; if(name==="__module__") return (o.opts&&o.opts.mod)||o.mod||"builtins"; if(name==="__mro__") return new PyTuple(o.mro); return undefined; }
  if(o instanceof PyFunction){ if(name==="__name__") return o.name; if(name==="__doc__") return o.doc||null; return undefined; }
  const ty=typeOf(o); const M=P.METHODS[ty.name]||(o instanceof PyDict?P.METHODS.dict:null); if(M&&M[name]){ return new PyBound(o,M[name]); }
  if(o instanceof PyFloat){ if(name==="real") return o; if(name==="imag") return fl(0); }
  if(name==="__class__") return ty; if(name==="__name__"&&typeof o==="function") return o.pyName;
  return undefined; };
RT.setAttr=function(o,name,v){ if(o instanceof PyInst||o instanceof PyModule||o instanceof PyClass){ if(o instanceof PyInst&&o.cls.setattr&&o.cls.setattr(o,name,v,this)) return; o.d.set(name,v); return; } if(o instanceof PyFunction){ o[name]=v; return; } raise(EX.AttributeError,"'"+tn(o)+"' object has no attribute '"+name+"'"); };
/* ---------- iteration ---------- */
RT.iter=function(v){ const self=this;
  if(Array.isArray(v)){ let i=0; return {next:function(){ return i<v.length?{value:v[i++]}:{done:true}; }}; }
  if(v instanceof PyTuple) return v.a[Symbol.iterator]();
  if(typeof v==="string") return Array.from(v)[Symbol.iterator]();
  if(v instanceof PyDict) return Array.from(v.m.values()).map(function(e){ return e[0]; })[Symbol.iterator]();
  if(v instanceof PySet) return Array.from(v.m.values())[Symbol.iterator]();
  if(v instanceof PyRange){ let x=v.start; return {next:function(){ if(v.step>0?x<v.stop:x>v.stop){ const r=x; x+=v.step; return {value:r}; } return {done:true}; }}; }
  if(v instanceof PyIter) return v.gen;
  if(v instanceof PyBytes) return Array.from(v.s).map(function(c){ return c.charCodeAt(0); })[Symbol.iterator]();
  if(v instanceof PyInst){ if(v.cls.nativeIter) return v.cls.nativeIter(v); const it=lookup(v.cls,"__iter__"); if(it) TE("custom __iter__ is not supported in this simulator"); }
  TE("'"+tn(v)+"' object is not iterable"); };
RT.toList=function(v){ if(Array.isArray(v)) return v.slice(); if(v instanceof PyTuple) return v.a.slice(); const it=this.iter(v), out=[]; let r; while(!(r=it.next()).done){ out.push(r.value); if(out.length>5e6) raise(EX.MemoryError||EX.RuntimeError,"too many items"); } return out; };
P.Signal=Signal;
})(PY);
