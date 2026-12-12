/* ===================================================================================================
   Python 3.9 subset, part 4: builtins and methods of str / list / dict / set / tuple / bytes / file.
   =================================================================================================== */
(function(P){
const EX=P.EX, T=P.T, PyTuple=P.Tuple, PyDict=P.Dict, PySet=P.Set, PyFloat=P.Float, PyFunction=P.Func, PyClass=P.Class, PyInst=P.Inst, PyModule=P.Module, PyBound=P.Bound, PyIter=P.Iter, PyRange=P.Range, PyBytes=P.Bytes;
const raise=P.raise, mkExc=P.mkExc, tn=P.tn, num=P.num, fl=P.fl, truthy=P.truthy, eq=P.eq, cmp=P.cmp, repr=P.repr, str=P.str, dget=P.dget, dset=P.dset, ddel=P.ddel, isinst=P.isinst, hkey=P.hkey, mkdict=P.mkdict, mkset=P.mkset;
const TE=function(m){ raise(EX.TypeError,m); }, VE=function(m){ raise(EX.ValueError,m); };
const isNum=function(v){ return typeof v==="number"||v instanceof PyFloat||typeof v==="boolean"; };
function nf(name,fn,o){ fn.pyName=name; if(o) Object.assign(fn,o); return fn; }
P.nf=nf;
function argN(args,n,name,min){ if(args.length>n) TE(name+"() takes at most "+n+" argument"+(n===1?"":"s")+" ("+args.length+" given)"); if(min!=null&&args.length<min) TE(name+"() takes at least "+min+" argument"+(min===1?"":"s")+" ("+args.length+" given)"); }
function kwv(kw,k,d){ return kw&&k in kw?kw[k]:d; }
P.kwv=kwv;
function seqLen(v,rt){ if(typeof v==="string") return Array.from(v).length; if(Array.isArray(v)) return v.length; if(v instanceof PyTuple) return v.a.length; if(v instanceof PyDict||v instanceof PySet) return v.m.size; if(v instanceof PyRange) return Math.max(0,Math.ceil((v.stop-v.start)/v.step)); if(v instanceof PyBytes) return v.s.length;
  if(v instanceof PyInst){ if(v.cls.nativeLen) return v.cls.nativeLen(v); } TE("object of type '"+tn(v)+"' has no len()"); }
P.len=seqLen;
async function sortList(rt,L,key,rev){ let keys=L; if(key!=null){ keys=[]; for(const x of L) keys.push(await rt.call(key,[x])); } const idx=L.map(function(_,i){ return i; }); idx.sort(function(a,b){ const c=cmp(keys[a],keys[b],"<"); return rev?-c||a-b:c||a-b; }); return idx.map(function(i){ return L[i]; }); }
P.sortList=sortList;
function toInt(v,base){ if(typeof v==="number") return v; if(typeof v==="boolean") return v?1:0; if(v instanceof PyFloat){ if(!isFinite(v.v)) raise(EX.OverflowError,"cannot convert float infinity to integer"); return Math.trunc(v.v); }
  if(typeof v==="string"){ const s=v.trim().replace(/_/g,""); const b=base==null?10:num(base); let ok; if(b===10) ok=/^[+-]?\d+$/.test(s); else if(b===16) ok=/^[+-]?(0[xX])?[0-9a-fA-F]+$/.test(s); else if(b===2) ok=/^[+-]?(0[bB])?[01]+$/.test(s); else if(b===8) ok=/^[+-]?(0[oO])?[0-7]+$/.test(s); else if(b===0) ok=/^[+-]?(0[xX][0-9a-fA-F]+|0[oO][0-7]+|0[bB][01]+|\d+)$/.test(s); else ok=true;
    if(!ok) VE("invalid literal for int() with base "+b+": "+P.strRepr(v)); if(b===0){ return Number(s); } return parseInt(s.replace(/^([+-]?)0[xXbBoO]/,"$1"),b); }
  if(v instanceof PyBytes) return toInt(v.s,base); if(v instanceof PyInst&&v.cls.nativeInt) return v.cls.nativeInt(v); TE("int() argument must be a string, a bytes-like object or a number, not '"+tn(v)+"'"); }
function toFloat(v){ if(isNum(v)) return fl(num(v)); if(typeof v==="string"){ const s=v.trim().toLowerCase(); if(s==="inf"||s==="+inf"||s==="infinity") return fl(Infinity); if(s==="-inf"||s==="-infinity") return fl(-Infinity); if(s==="nan") return fl(NaN); if(!/^[+-]?(\d[\d_]*\.?\d*|\.\d+)(e[+-]?\d+)?$/.test(s)) VE("could not convert string to float: "+P.strRepr(v)); return fl(Number(s.replace(/_/g,""))); } TE("float() argument must be a string or a number, not '"+tn(v)+"'"); }
P.toInt=toInt;
/* native constructors for the builtin types */
T.int.native=nf("int",function(a,kw){ if(!a.length) return 0; return toInt(a[0],a[1]!=null?a[1]:kwv(kw,"base",null)); });
T.float.native=nf("float",function(a){ return a.length?toFloat(a[0]):fl(0); });
T.bool.native=nf("bool",function(a,kw,rt){ return a.length?truthy(a[0],rt):false; });
T.str.native=nf("str",function(a,kw,rt){ if(!a.length) return ""; if(a[0] instanceof PyBytes&&(a[1]||kwv(kw,"encoding"))) return a[0].s; return str(a[0],rt); });
T.list.native=nf("list",function(a,kw,rt){ return a.length?rt.toList(a[0]):[]; });
T.tuple.native=nf("tuple",function(a,kw,rt){ return new PyTuple(a.length?rt.toList(a[0]):[]); });
T.set.native=nf("set",function(a,kw,rt){ return mkset(a.length?rt.toList(a[0]):[]); });
T.frozenset.native=nf("frozenset",function(a,kw,rt){ return mkset(a.length?rt.toList(a[0]):[],true); });
T.dict.native=nf("dict",function(a,kw,rt,cls){ const d=new PyDict(); if(cls&&cls!==T.dict) d.cls=cls; if(a.length) dictUpdate(rt,d,a[0]); if(kw) Object.keys(kw).forEach(function(k){ dset(d,k,kw[k]); }); return d; });
T.type.native=nf("type",function(a,kw,rt){ if(a.length===1) return P.typeOf(a[0]); TE("type() with 3 arguments is not supported"); });
T.object.native=nf("object",function(){ return new PyInst(T.object); });
T.range.native=nf("range",function(a){ if(!a.length) TE("range expected 1 argument, got 0"); a.forEach(function(x){ if(!(typeof x==="number"||typeof x==="boolean")) TE("'"+tn(x)+"' object cannot be interpreted as an integer"); }); const n=a.map(num); if(n.length===1) return new PyRange(0,n[0],1); if(n[2]===0) VE("range() arg 3 must not be zero"); return new PyRange(n[0],n[1],n.length>2?n[2]:1); });
T.bytes.native=nf("bytes",function(a){ if(!a.length) return new PyBytes(""); if(typeof a[0]==="string") return new PyBytes(unescape(encodeURIComponent(a[0]))); if(Array.isArray(a[0])) return new PyBytes(a[0].map(function(c){ return String.fromCharCode(c); }).join("")); if(typeof a[0]==="number") return new PyBytes("\0".repeat(a[0])); return a[0]; });
function dictUpdate(rt,d,src){ if(src instanceof PyDict){ src.m.forEach(function(e){ dset(d,e[0],e[1]); }); return; } const L=rt.toList(src); L.forEach(function(p,i){ const kv=rt.toList(p); if(kv.length!==2) VE("dictionary update sequence element #"+i+" has length "+kv.length+"; 2 is required"); dset(d,kv[0],kv[1]); }); }
P.dictUpdate=dictUpdate;
/* view objects (dict.keys / values / items) */
const VIEW={}; ["dict_keys","dict_values","dict_items"].forEach(function(n){ const c=T[n]; c.nativeIter=function(o){ return o.L()[Symbol.iterator](); }; c.nativeLen=function(o){ return o.d.m.size; }; c.nativeRepr=function(o){ return n+"("+repr(o.L())+")"; }; c.nativeContains=function(o,x){ return o.L().some(function(y){ return eq(x,y); }); }; c.nativeEq=function(a,b){ return b instanceof PyInst&&b.cls===a.cls&&eq(a.L(),b.L()); }; VIEW[n]=c; });
function view(d,kind){ const o=new PyInst(T["dict_"+kind]); o.d=d; o.L=function(){ return Array.from(d.m.values()).map(function(e){ return kind==="keys"?e[0]:kind==="values"?e[1]:new PyTuple([e[0],e[1]]); }); }; return o; }
/* ---------- builtins ---------- */
P.installBuiltins=function(rt){ const B=rt.builtins; const add=function(n,f){ B.set(n,typeof f==="function"?nf(n,f):f); };
  ["int","float","str","bool","list","tuple","dict","set","frozenset","type","object","range","bytes"].forEach(function(n){ B.set(n,T[n]); });
  Object.keys(EX).forEach(function(n){ B.set(n,EX[n]); });
  add("print",function(a,kw,rt){ const sep=kwv(kw,"sep"," "), end=kwv(kw,"end","\n"), file=kwv(kw,"file",null); const s=a.map(function(x){ return str(x,rt); }).join(sep==null?" ":sep)+(end==null?"\n":end);
    if(file&&file!==rt.stdout){ if(file===rt.stderr){ rt.write(s,true); return null; } return rt.call(rt.getAttr(file,"write"),[s]).then(function(){ return null; }); } rt.write(s); return null; });
  add("len",function(a){ argN(a,1,"len",1); return seqLen(a[0]); });
  add("repr",function(a,kw,rt){ return repr(a[0],rt); });
  add("abs",function(a){ const v=a[0]; if(v instanceof PyFloat) return fl(Math.abs(v.v)); if(isNum(v)) return Math.abs(num(v)); TE("bad operand type for abs(): '"+tn(v)+"'"); });
  add("round",function(a){ const x=num(a[0]), n=a.length>1&&a[1]!=null?num(a[1]):null; const r=function(v,d){ const m=Math.pow(10,d); const y=v*m; const f=Math.floor(y), diff=y-f; let q=diff>0.5?f+1:diff<0.5?f:(f%2===0?f:f+1); return q/m; }; if(n==null) return r(x,0); return a[0] instanceof PyFloat?fl(r(x,n)):r(x,n); });
  add("min",async function(a,kw,rt){ return minmax(rt,a,kw,-1,"min"); }); add("max",async function(a,kw,rt){ return minmax(rt,a,kw,1,"max"); });
  add("sum",function(a,kw,rt){ let s=a.length>1?a[1]:kwv(kw,"start",0); const L=rt.toList(a[0]); let f=s instanceof PyFloat; let t=num(s); L.forEach(function(x){ if(!isNum(x)) TE("unsupported operand type(s) for +: '"+tn(t)+"' and '"+tn(x)+"'"); if(x instanceof PyFloat) f=true; t+=num(x); }); return f?fl(t):t; });
  add("sorted",async function(a,kw,rt){ const L=rt.toList(a[0]); return sortList(rt,L,kwv(kw,"key",null),truthy(kwv(kw,"reverse",false),rt)); });
  add("reversed",function(a,kw,rt){ const L=rt.toList(a[0]).reverse(); const it=new PyIter(L[Symbol.iterator](),"list_reverseiterator"); return it; });
  add("enumerate",function(a,kw,rt){ const st=a.length>1?num(a[1]):num(kwv(kw,"start",0)); const L=rt.toList(a[0]); return new PyIter(L.map(function(x,i){ return new PyTuple([i+st,x]); })[Symbol.iterator](),"enumerate"); });
  add("zip",function(a,kw,rt){ const Ls=a.map(function(x){ return rt.toList(x); }); const n=Ls.length?Math.min.apply(null,Ls.map(function(l){ return l.length; })):0; const out=[]; for(let i=0;i<n;i++) out.push(new PyTuple(Ls.map(function(l){ return l[i]; }))); return new PyIter(out[Symbol.iterator](),"zip"); });
  add("map",async function(a,kw,rt){ const f=a[0]; const Ls=a.slice(1).map(function(x){ return rt.toList(x); }); const n=Ls.length?Math.min.apply(null,Ls.map(function(l){ return l.length; })):0; const out=[]; for(let i=0;i<n;i++) out.push(await rt.call(f,Ls.map(function(l){ return l[i]; }))); return new PyIter(out[Symbol.iterator](),"map"); });
  add("filter",async function(a,kw,rt){ const f=a[0], L=rt.toList(a[1]), out=[]; for(const x of L){ if(f==null?truthy(x,rt):truthy(await rt.call(f,[x]),rt)) out.push(x); } return new PyIter(out[Symbol.iterator](),"filter"); });
  add("any",function(a,kw,rt){ return rt.toList(a[0]).some(function(x){ return truthy(x,rt); }); }); add("all",function(a,kw,rt){ return rt.toList(a[0]).every(function(x){ return truthy(x,rt); }); });
  add("isinstance",function(a){ argN(a,2,"isinstance",2); if(!(a[1] instanceof PyClass||a[1] instanceof PyTuple)) TE("isinstance() arg 2 must be a type or tuple of types"); return isinst(a[0],a[1]); });
  add("issubclass",function(a){ const c=a[1]; return c instanceof PyTuple?c.a.some(function(x){ return P.isSub(a[0],x); }):P.isSub(a[0],c); });
  add("hasattr",function(a,kw,rt){ return rt.getAttrMaybe(a[0],a[1])!==undefined; }); add("getattr",function(a,kw,rt){ return rt.getAttr(a[0],a[1],a.length>2?a[2]:undefined); }); add("setattr",function(a,kw,rt){ rt.setAttr(a[0],a[1],a[2]); return null; });
  add("callable",function(a){ const v=a[0]; return typeof v==="function"||v instanceof PyFunction||v instanceof PyClass||v instanceof PyBound; });
  add("hex",function(a){ const n=num(a[0]); return (n<0?"-":"")+"0x"+Math.abs(n).toString(16); }); add("oct",function(a){ const n=num(a[0]); return (n<0?"-":"")+"0o"+Math.abs(n).toString(8); }); add("bin",function(a){ const n=num(a[0]); return (n<0?"-":"")+"0b"+Math.abs(n).toString(2); });
  add("ord",function(a){ if(typeof a[0]!=="string"||Array.from(a[0]).length!==1) TE("ord() expected a character, but string of length "+(typeof a[0]==="string"?a[0].length:0)+" found"); return a[0].codePointAt(0); }); add("chr",function(a){ return String.fromCodePoint(num(a[0])); });
  add("divmod",function(a){ const x=num(a[0]), y=num(a[1]); if(y===0) raise(EX.ZeroDivisionError,"integer division or modulo by zero"); const q=Math.floor(x/y); const f=a[0] instanceof PyFloat||a[1] instanceof PyFloat; return new PyTuple(f?[fl(q),fl(x-q*y)]:[q,x-q*y]); });
  add("pow",function(a){ const r=Math.pow(num(a[0]),num(a[1])); if(a.length>2) return r%num(a[2]); return a[0] instanceof PyFloat||a[1] instanceof PyFloat||num(a[1])<0?fl(r):r; });
  add("format",function(a,kw,rt){ return P.formatSpec(a[0],a.length>1?a[1]:"",rt); });
  add("hash",function(a){ const h=hkey(a[0]); let x=0; for(let i=0;i<h.length;i++) x=(x*31+h.charCodeAt(i))|0; return x; }); add("id",function(a){ return 139871234567890+(hkey(a[0]).length*16); });
  add("iter",function(a,kw,rt){ return new PyIter(rt.iter(a[0]),"iterator"); });
  add("next",function(a,kw,rt){ const it=a[0] instanceof PyIter?a[0].gen:null; if(!it) TE("'"+tn(a[0])+"' object is not an iterator"); const r=it.next(); if(r.done){ if(a.length>1) return a[1]; raise(EX.StopIteration); } return r.value; });
  add("input",function(a,kw,rt){ rt.flush(); return rt.host.input(a.length?str(a[0],rt):"",false).then(function(v){ if(v==null) raise(EX.EOFError,"EOF when reading a line"); return v; }); });
  add("open",function(a,kw,rt){ return P.openFile(rt,a[0],a.length>1?a[1]:kwv(kw,"mode","r"),kw); });
  add("exit",function(a){ raise(EX.SystemExit,a.length?a[0]:undefined); }); add("quit",function(a){ raise(EX.SystemExit,a.length?a[0]:undefined); });
  add("vars",function(a,kw,rt){ if(a[0] instanceof PyInst) return mkdict(a[0].d); return mkdict(rt.mainScope?rt.mainScope.v:new Map()); });
  add("dir",function(a,kw,rt){ const o=a[0]; let names=[]; if(o instanceof PyModule) names=Array.from(o.d.keys()); else if(o instanceof PyInst){ names=Array.from(o.d.keys()); o.cls.mro.forEach(function(c){ c.d.forEach(function(_,k){ names.push(k); }); }); } else { const M=P.METHODS[tn(o)]; if(M) names=Object.keys(M); } return Array.from(new Set(names)).sort(); });
  add("globals",function(a,kw,rt){ return mkdict(rt.mainScope.v); });
  B.set("super",P.SUPER=nf("super",function(){ TE("super() is only supported inside methods (no arguments)"); }));
  add("staticmethod",function(a){ const f=a[0]; f.isStatic=true; return f; }); add("classmethod",function(a){ const f=a[0]; f.isClassMethod=true; return f; });
  add("property",function(a){ return {isProperty:true,fget:a[0]}; });
  B.set("NotImplemented",null); B.set("Ellipsis",P.ELLIPSIS); B.set("__name__","__main__");
};
async function minmax(rt,a,kw,dir,name){ let L=a.length===1?rt.toList(a[0]):a.slice(); const key=kwv(kw,"key",null); if(!L.length){ if(kw&&"default" in kw) return kw["default"]; VE(name+"() arg is an empty sequence"); }
  let best=L[0], bk=key?await rt.call(key,[best]):best; for(let i=1;i<L.length;i++){ const k=key?await rt.call(key,[L[i]]):L[i]; if(cmp(k,bk,dir>0?">":"<")*dir>0){ best=L[i]; bk=k; } } return best; }
P.superOf=function(rt,owner,self){ if(!owner||self==null) raise(EX.RuntimeError,"super(): no arguments"); const cls=self instanceof PyInst?self.cls:self; const mro=cls.mro, i=mro.indexOf(owner);
  const proxy=new PyInst(new PyClass("super",[T.object],new Map())); proxy.cls.getattr=function(o,name){ for(let j=i+1;j<mro.length;j++){ const c=mro[j]; if(c.d.has(name)){ const v=c.d.get(name); return (v instanceof PyFunction||typeof v==="function")?new PyBound(self,v):v; } if(c.native&&name==="__init__") return nf("__init__",function(){ return null; }); } if(name==="__init__") return nf("__init__",function(){ return null; }); return undefined; }; return proxy; };
/* ---------- str.format ---------- */
async function strFormat(rt,fmt,args,kw){ let auto=0; let out=""; let i=0;
  while(i<fmt.length){ const c=fmt[i]; if(c==="{"&&fmt[i+1]==="{"){ out+="{"; i+=2; continue; } if(c==="}"&&fmt[i+1]==="}"){ out+="}"; i+=2; continue; }
    if(c==="}") VE("Single '}' encountered in format string"); if(c!=="{"){ out+=c; i++; continue; }
    let j=i+1, d=0; while(j<fmt.length&&!(fmt[j]==="}"&&d===0)){ if(fmt[j]==="{") d++; if(fmt[j]==="}") d--; j++; } if(j>=fmt.length) VE("Single '{' encountered in format string");
    const field=fmt.slice(i+1,j); i=j+1; let m=/^([^!:]*)(?:!([rsa]))?(?::(.*))?$/.exec(field); let fname=m[1], conv=m[2], spec=m[3]||"";
    if(spec.indexOf("{")>=0) spec=await strFormat(rt,spec,args,kw);
    const pm=/^([^.\[]*)(.*)$/.exec(fname); let first=pm[1], rest=pm[2], v;
    if(first===""){ if(auto>=args.length) raise(EX.IndexError,"Replacement index "+auto+" out of range for positional args tuple"); v=args[auto++]; } else if(/^\d+$/.test(first)){ if(+first>=args.length) raise(EX.IndexError,"Replacement index "+first+" out of range for positional args tuple"); v=args[+first]; } else { if(!kw||!(first in kw)) raise(EX.KeyError,first); v=kw[first]; }
    const re=/\.(\w+)|\[([^\]]*)\]/g; let r; while((r=re.exec(rest))){ if(r[1]!=null) v=rt.getAttr(v,r[1]); else v=await rt.getItem(v,/^\d+$/.test(r[2])?+r[2]:r[2]); }
    if(conv==="r"||conv==="a") v=repr(v,rt); else if(conv==="s") v=str(v,rt);
    out+=P.formatSpec(v,spec,rt); }
  return out; }
/* ---------- methods ---------- */
const M={}; P.METHODS=M;
const meth=function(ty,name,fn){ (M[ty]||(M[ty]={}))[name]=nf(name,fn); };
const S=function(x,what){ if(typeof x!=="string") TE((what||"argument")+" must be str, not "+tn(x)); return x; };
function wsSplit(s,max){ const out=[]; let i=0; const n=s.length; while(i<n){ while(i<n&&/\s/.test(s[i])) i++; if(i>=n) break; if(max>=0&&out.length===max){ out.push(s.slice(i).replace(/\s+$/,"")); return out; } let j=i; while(j<n&&!/\s/.test(s[j])) j++; out.push(s.slice(i,j)); i=j; } return out; }
function stripChars(s,chars,l,r){ if(chars==null){ if(l) s=s.replace(/^\s+/,""); if(r) s=s.replace(/\s+$/,""); return s; } const set=new Set(Array.from(chars)); let a=0, b=s.length; if(l) while(a<b&&set.has(s[a])) a++; if(r) while(b>a&&set.has(s[b-1])) b--; return s.slice(a,b); }
meth("str","split",function(a,kw){ const s=a[0], sep=a.length>1?a[1]:kwv(kw,"sep",null), max=num(a.length>2?a[2]:kwv(kw,"maxsplit",-1)); if(sep==null) return wsSplit(s,max); if(sep==="") VE("empty separator"); S(sep,"must be str or None"); const parts=s.split(sep); if(max>=0&&parts.length>max+1){ return parts.slice(0,max).concat([parts.slice(max).join(sep)]); } return parts; });
meth("str","rsplit",function(a,kw){ const s=a[0], sep=a.length>1?a[1]:kwv(kw,"sep",null), max=num(a.length>2?a[2]:kwv(kw,"maxsplit",-1)); if(sep==null){ const w=wsSplit(s,-1); if(max<0||w.length<=max+1) return w; const keep=w.slice(w.length-max); let rest=s.replace(/\s+$/,""); for(let k=keep.length-1;k>=0;k--){ rest=rest.slice(0,rest.lastIndexOf(keep[k])).replace(/\s+$/,""); } return [rest].concat(keep); }
  const parts=s.split(sep); if(max>=0&&parts.length>max+1){ return [parts.slice(0,parts.length-max).join(sep)].concat(parts.slice(parts.length-max)); } return parts; });
meth("str","splitlines",function(a,kw){ const keep=truthy(a.length>1?a[1]:kwv(kw,"keepends",false)); const s=a[0]; if(!s) return []; const re=/\r\n|\r|\n/g; const out=[]; let last=0, m; while((m=re.exec(s))){ out.push(s.slice(last,keep?m.index+m[0].length:m.index)); last=m.index+m[0].length; } if(last<s.length) out.push(s.slice(last)); return out; });
meth("str","strip",function(a){ return stripChars(a[0],a[1],true,true); }); meth("str","lstrip",function(a){ return stripChars(a[0],a[1],true,false); }); meth("str","rstrip",function(a){ return stripChars(a[0],a[1],false,true); });
meth("str","join",function(a,kw,rt){ const L=rt.toList(a[1]); L.forEach(function(x,i){ if(typeof x!=="string") TE("sequence item "+i+": expected str instance, "+tn(x)+" found"); }); return L.join(a[0]); });
meth("str","replace",function(a){ const s=a[0], o=S(a[1],"replace() argument 1"), n=S(a[2],"replace() argument 2"), c=a.length>3?num(a[3]):-1; if(c<0) return s.split(o).join(n); let out=s, k=0, idx=0, res=""; while(k<c){ const p=out.indexOf(o,idx); if(p<0) break; res+=out.slice(idx,p)+n; idx=p+o.length; k++; if(!o.length){ res+=out[idx]||""; idx++; } } return res+out.slice(idx); });
const findF=function(rev,err){ return function(a){ const s=a[0], sub=S(a[1]), st=a.length>2&&a[2]!=null?num(a[2]):0, en=a.length>3&&a[3]!=null?num(a[3]):s.length; const seg=s.slice(st<0?Math.max(0,s.length+st):st,en<0?s.length+en:en); const p=rev?seg.lastIndexOf(sub):seg.indexOf(sub); if(p<0){ if(err) VE("substring not found"); return -1; } return p+(st<0?Math.max(0,s.length+st):st); }; };
meth("str","find",findF(false,false)); meth("str","rfind",findF(true,false)); meth("str","index",findF(false,true)); meth("str","rindex",findF(true,true));
meth("str","count",function(a){ const s=a[0], sub=S(a[1]); if(!sub) return s.length+1; return s.split(sub).length-1; });
const swF=function(end){ return function(a){ const s=a[0]; const st=a.length>2&&a[2]!=null?num(a[2]):0; const seg=s.slice(st); const t=a[1]; const one=function(p){ S(p,(end?"endswith":"startswith")+" first arg"); return end?seg.endsWith(p):seg.startsWith(p); }; if(t instanceof PyTuple) return t.a.some(one); if(typeof t!=="string") TE((end?"endswith":"startswith")+" first arg must be str or a tuple of str, not "+tn(t)); return one(t); }; };
meth("str","startswith",swF(false)); meth("str","endswith",swF(true));
meth("str","upper",function(a){ return a[0].toUpperCase(); }); meth("str","lower",function(a){ return a[0].toLowerCase(); }); meth("str","casefold",function(a){ return a[0].toLowerCase(); }); meth("str","swapcase",function(a){ return Array.from(a[0]).map(function(c){ return c===c.toUpperCase()?c.toLowerCase():c.toUpperCase(); }).join(""); });
meth("str","title",function(a){ return a[0].toLowerCase().replace(/(^|[^A-Za-z])([a-z])/g,function(m,p,c){ return p+c.toUpperCase(); }); }); meth("str","capitalize",function(a){ const s=a[0]; return s?s[0].toUpperCase()+s.slice(1).toLowerCase():s; });
meth("str","isdigit",function(a){ return /^\d+$/.test(a[0]); }); meth("str","isnumeric",function(a){ return /^\d+$/.test(a[0]); }); meth("str","isdecimal",function(a){ return /^\d+$/.test(a[0]); }); meth("str","isalpha",function(a){ return /^[A-Za-zÀ-￿]+$/.test(a[0]); }); meth("str","isalnum",function(a){ return /^[A-Za-z0-9À-￿]+$/.test(a[0]); });
meth("str","isspace",function(a){ return /^\s+$/.test(a[0]); }); meth("str","isupper",function(a){ return /[A-Z]/.test(a[0])&&a[0]===a[0].toUpperCase(); }); meth("str","islower",function(a){ return /[a-z]/.test(a[0])&&a[0]===a[0].toLowerCase(); }); meth("str","isidentifier",function(a){ return /^[A-Za-z_]\w*$/.test(a[0]); }); meth("str","isascii",function(a){ return /^[\x00-\x7f]*$/.test(a[0]); });
meth("str","center",function(a){ const s=a[0], w=num(a[1]), f=a[2]||" "; const n=w-s.length; if(n<=0) return s; const l=Math.floor(n/2)+((n%2)&&(w%2)?1:0); return f.repeat(l)+s+f.repeat(n-l); });
meth("str","ljust",function(a){ return a[0].padEnd(num(a[1]),a[2]||" "); }); meth("str","rjust",function(a){ return a[0].padStart(num(a[1]),a[2]||" "); });
meth("str","zfill",function(a){ const s=a[0], w=num(a[1]); if(/^[+-]/.test(s)) return s[0]+s.slice(1).padStart(w-1,"0"); return s.padStart(w,"0"); });
meth("str","partition",function(a){ const s=a[0], p=s.indexOf(a[1]); return p<0?new PyTuple([s,"",""]):new PyTuple([s.slice(0,p),a[1],s.slice(p+a[1].length)]); }); meth("str","rpartition",function(a){ const s=a[0], p=s.lastIndexOf(a[1]); return p<0?new PyTuple(["","",s]):new PyTuple([s.slice(0,p),a[1],s.slice(p+a[1].length)]); });
meth("str","removeprefix",function(a){ return a[0].startsWith(a[1])?a[0].slice(a[1].length):a[0]; }); meth("str","removesuffix",function(a){ return a[1]&&a[0].endsWith(a[1])?a[0].slice(0,-a[1].length):a[0]; });
meth("str","encode",function(a){ return new PyBytes(unescape(encodeURIComponent(a[0]))); }); meth("str","expandtabs",function(a){ return a[0].replace(/\t/g," ".repeat(a.length>1?num(a[1]):8)); });
meth("str","format",function(a,kw,rt){ return strFormat(rt,a[0],a.slice(1),kw); }); meth("str","format_map",function(a,kw,rt){ const o={}; a[1].m.forEach(function(e){ o[e[0]]=e[1]; }); return strFormat(rt,a[0],[],o); });
meth("bytes","decode",function(a){ try{ return decodeURIComponent(escape(a[0].s)); }catch(e){ return a[0].s; } }); meth("bytes","hex",function(a){ return Array.from(a[0].s).map(function(c){ return c.charCodeAt(0).toString(16).padStart(2,"0"); }).join(""); });
meth("float","is_integer",function(a){ return Number.isInteger(a[0].v); }); meth("int","bit_length",function(a){ return Math.abs(num(a[0])).toString(2).replace(/^0$/,"").length; }); meth("bool","bit_length",M.int.bit_length);
/* list */
meth("list","append",function(a){ a[0].push(a[1]); return null; }); meth("list","extend",function(a,kw,rt){ a[0].push.apply(a[0],rt.toList(a[1])); return null; });
meth("list","insert",function(a){ const L=a[0]; let i=num(a[1]); if(i<0) i=Math.max(0,L.length+i); L.splice(Math.min(i,L.length),0,a[2]); return null; });
meth("list","pop",function(a){ const L=a[0]; if(!L.length) raise(EX.IndexError,"pop from empty list"); let i=a.length>1?num(a[1]):L.length-1; if(i<0) i+=L.length; if(i<0||i>=L.length) raise(EX.IndexError,"pop index out of range"); return L.splice(i,1)[0]; });
meth("list","remove",function(a){ const L=a[0]; const i=L.findIndex(function(x){ return eq(x,a[1]); }); if(i<0) VE("list.remove(x): x not in list"); L.splice(i,1); return null; });
meth("list","index",function(a,kw,rt){ const L=a[0]; const i=L.findIndex(function(x){ return eq(x,a[1]); }); if(i<0) VE(repr(a[1],rt)+" is not in list"); return i; });
meth("list","count",function(a){ return a[0].filter(function(x){ return eq(x,a[1]); }).length; });
meth("list","sort",async function(a,kw,rt){ const r=await sortList(rt,a[0],kwv(kw,"key",null),truthy(kwv(kw,"reverse",false),rt)); a[0].splice(0,a[0].length,...r); return null; });
meth("list","reverse",function(a){ a[0].reverse(); return null; }); meth("list","copy",function(a){ return a[0].slice(); }); meth("list","clear",function(a){ a[0].length=0; return null; });
meth("tuple","index",function(a,kw,rt){ const i=a[0].a.findIndex(function(x){ return eq(x,a[1]); }); if(i<0) VE("tuple.index(x): x not in tuple"); return i; }); meth("tuple","count",function(a){ return a[0].a.filter(function(x){ return eq(x,a[1]); }).length; });
/* dict */
meth("dict","keys",function(a){ return view(a[0],"keys"); }); meth("dict","values",function(a){ return view(a[0],"values"); }); meth("dict","items",function(a){ return view(a[0],"items"); });
meth("dict","get",function(a){ const v=dget(a[0],a[1]); return v===undefined?(a.length>2?a[2]:null):v; });
meth("dict","pop",function(a){ const v=dget(a[0],a[1]); if(v===undefined){ if(a.length>2) return a[2]; raise(EX.KeyError,a[1]); } ddel(a[0],a[1]); return v; });
meth("dict","popitem",function(a){ const d=a[0]; if(!d.m.size) raise(EX.KeyError,"popitem(): dictionary is empty"); const k=Array.from(d.m.keys()).pop(); const e=d.m.get(k); d.m.delete(k); return new PyTuple([e[0],e[1]]); });
meth("dict","setdefault",function(a){ const v=dget(a[0],a[1]); if(v!==undefined) return v; const d=a.length>2?a[2]:null; dset(a[0],a[1],d); return d; });
meth("dict","update",function(a,kw,rt){ if(a.length>1) dictUpdate(rt,a[0],a[1]); if(kw) Object.keys(kw).forEach(function(k){ dset(a[0],k,kw[k]); }); return null; });
meth("dict","copy",function(a){ const d=new PyDict(); a[0].m.forEach(function(e,h){ d.m.set(h,[e[0],e[1]]); }); if(a[0].cls) d.cls=a[0].cls; if(a[0].missing) d.missing=a[0].missing; return d; }); meth("dict","clear",function(a){ a[0].m.clear(); return null; });
T.dict.d.set("fromkeys",nf("fromkeys",function(a,kw,rt){ const d=new PyDict(); rt.toList(a[0]).forEach(function(k){ dset(d,k,a.length>1?a[1]:null); }); return d; },{staticm:true}));
/* set */
meth("set","add",function(a){ a[0].m.set(hkey(a[1]),a[1]); return null; }); meth("set","remove",function(a){ if(!a[0].m.delete(hkey(a[1]))) raise(EX.KeyError,a[1]); return null; }); meth("set","discard",function(a){ a[0].m.delete(hkey(a[1])); return null; });
meth("set","pop",function(a){ const k=a[0].m.keys().next(); if(k.done) raise(EX.KeyError,"pop from an empty set"); const v=a[0].m.get(k.value); a[0].m.delete(k.value); return v; }); meth("set","clear",function(a){ a[0].m.clear(); return null; });
meth("set","update",function(a,kw,rt){ a.slice(1).forEach(function(x){ rt.toList(x).forEach(function(v){ a[0].m.set(hkey(v),v); }); }); return null; });
meth("set","union",function(a,kw,rt){ const s=mkset(Array.from(a[0].m.values())); a.slice(1).forEach(function(x){ rt.toList(x).forEach(function(v){ s.m.set(hkey(v),v); }); }); return s; });
meth("set","intersection",function(a,kw,rt){ let s=mkset(Array.from(a[0].m.values())); a.slice(1).forEach(function(x){ const o=mkset(rt.toList(x)); const n=new PySet(); s.m.forEach(function(v,h){ if(o.m.has(h)) n.m.set(h,v); }); s=n; }); return s; });
meth("set","difference",function(a,kw,rt){ const s=mkset(Array.from(a[0].m.values())); a.slice(1).forEach(function(x){ rt.toList(x).forEach(function(v){ s.m.delete(hkey(v)); }); }); return s; });
meth("set","symmetric_difference",function(a,kw,rt){ const o=mkset(rt.toList(a[1])); const s=new PySet(); a[0].m.forEach(function(v,h){ if(!o.m.has(h)) s.m.set(h,v); }); o.m.forEach(function(v,h){ if(!a[0].m.has(h)) s.m.set(h,v); }); return s; });
meth("set","issubset",function(a,kw,rt){ const o=mkset(rt.toList(a[1])); return Array.from(a[0].m.keys()).every(function(h){ return o.m.has(h); }); }); meth("set","issuperset",function(a,kw,rt){ return rt.toList(a[1]).every(function(v){ return a[0].m.has(hkey(v)); }); });
meth("set","isdisjoint",function(a,kw,rt){ return rt.toList(a[1]).every(function(v){ return !a[0].m.has(hkey(v)); }); }); meth("set","copy",function(a){ return mkset(Array.from(a[0].m.values())); });
M.frozenset={union:M.set.union,intersection:M.set.intersection,difference:M.set.difference,issubset:M.set.issubset,issuperset:M.set.issuperset,copy:M.set.copy};
})(PY);
