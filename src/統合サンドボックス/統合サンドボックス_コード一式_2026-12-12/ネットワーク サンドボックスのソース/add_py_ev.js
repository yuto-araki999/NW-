/* ===================================================================================================
   Python 3.9 subset, part 3: statements and expressions (async tree walk), modules, traceback.
   =================================================================================================== */
(function(P){
const RT=P.Runtime.prototype, EX=P.EX, T=P.T, Signal=P.Signal, PyThrow=P.Throw, PyTuple=P.Tuple, PyDict=P.Dict, PySet=P.Set, PyFloat=P.Float, PyFunction=P.Func, PyClass=P.Class, PyInst=P.Inst, PyModule=P.Module, PyBound=P.Bound, PyIter=P.Iter, PyRange=P.Range, PyBytes=P.Bytes;
const raise=P.raise, mkExc=P.mkExc, tn=P.tn, num=P.num, fl=P.fl, truthy=P.truthy, eq=P.eq, cmp=P.cmp, repr=P.repr, str=P.str, dget=P.dget, dset=P.dset, ddel=P.ddel, isinst=P.isinst, lookup=P.lookup, hkey=P.hkey;
const TE=function(m){ raise(EX.TypeError,m); };
const isNum=function(v){ return typeof v==="number"||v instanceof PyFloat||typeof v==="boolean"; };
const isF=function(v){ return v instanceof PyFloat; };
const BRK=new Signal("break"), CNT=new Signal("continue");

RT.tick=async function(){ if(++this.steps%400===0){ if(this.host.aborted&&this.host.aborted()) raise(EX.KeyboardInterrupt); if(this.steps%4000===0) await new Promise(function(r){ setTimeout(r,0); }); } };
RT.execBlock=async function(body,sc){ for(let i=0;i<body.length;i++){ const s=body[i]; const fr=this.frames[this.frames.length-1]; if(fr) fr.line=s.line; await this.tick(); const r=await this.exec(s,sc); if(r instanceof Signal) return r; } return null; };
RT.exec=async function(s,sc){ const self=this;
  switch(s.t){
    case "Expr": await this.eval(s.value,sc); return null;
    case "Assign": { const v=await this.eval(s.value,sc); for(const t of s.targets) await this.assign(t,v,sc); return null; }
    case "AugAssign": { const t=s.target; let obj, key, cur;
      if(t.t==="Name"){ cur=this.lookupName(sc,t.id); } else if(t.t==="Attribute"){ obj=await this.eval(t.value,sc); cur=this.getAttr(obj,t.attr); } else if(t.t==="Subscript"){ obj=await this.eval(t.value,sc); key=await this.evalSlice(t.slice,sc); cur=await this.getItem(obj,key); } else TE("illegal expression for augmented assignment");
      const v=await this.eval(s.value,sc); let nv;
      if(s.op==="+"&&Array.isArray(cur)){ cur.push.apply(cur,this.toList(v)); nv=cur; } else nv=await this.binop(s.op,cur,v);
      if(t.t==="Name") this.setName(sc,t.id,nv); else if(t.t==="Attribute") this.setAttr(obj,t.attr,nv); else await this.setItem(obj,key,nv); return null; }
    case "If": { if(truthy(await this.eval(s.test,sc),this)) return this.execBlock(s.body,sc); if(s.orelse.length) return this.execBlock(s.orelse,sc); return null; }
    case "While": { while(truthy(await this.eval(s.test,sc),this)){ await this.tick(); const r=await this.execBlock(s.body,sc); if(r===BRK||(r&&r.k==="break")) return null; if(r&&r.k==="return") return r; }
      if(s.orelse.length) return this.execBlock(s.orelse,sc); return null; }
    case "For": { const it=this.iter(await this.eval(s.iter,sc)); let n;
      while(!(n=it.next()).done){ await this.assign(s.target,n.value,sc); const r=await this.execBlock(s.body,sc); if(r&&r.k==="break") return null; if(r&&r.k==="return") return r; }
      if(s.orelse.length) return this.execBlock(s.orelse,sc); return null; }
    case "Break": return BRK; case "Continue": return CNT; case "Pass": return null;
    case "Return": return new Signal("return",s.value?await this.eval(s.value,sc):null);
    case "FunctionDef": { let f=await this.makeFunc(s,sc); if(s.decorators){ for(let i=s.decorators.length-1;i>=0;i--){ const d=await this.eval(s.decorators[i],sc); f=await this.call(d,[f]); } } this.setName(sc,s.name,f); return null; }
    case "ClassDef": { const bases=[]; for(const b of s.bases) bases.push(await this.eval(b,sc)); bases.forEach(function(b){ if(!(b instanceof PyClass)) TE("bases must be types"); });
      const cs=new P.Scope(sc,sc.glob,"class"); await this.execBlock(s.body,cs);
      const d=new Map(); const cls=new PyClass(s.name,bases.length?bases:[T.object],d,{mod:"__main__"}); if(bases.some(function(b){ return P.isSub(b,EX.BaseException); })) cls.isExc=true;
      cs.v.forEach(function(v,k){ if(v instanceof PyFunction){ if(v.closure===cs) v.closure=sc.kind==="module"?null:sc; v.owner=cls; v.qual=s.name+"."+v.name; } d.set(k,v); });
      this.setName(sc,s.name,cls); return null; }
    case "Import": for(const n of s.names){ const m=await this.importModule(n.name,s); if(n.asname) this.setName(sc,n.asname,m); else this.setName(sc,n.name.split(".")[0],await this.importModule(n.name.split(".")[0],s)); } return null;
    case "ImportFrom": { const m=await this.importModule(s.module,s);
      for(const n of s.names){ if(n.name==="*"){ m.d.forEach(function(v,k){ if(k[0]!=="_") self.setName(sc,k,v); }); continue; }
        let v=this.getAttrMaybe(m,n.name); if(v===undefined){ try{ v=await this.importModule(s.module+"."+n.name,s); }catch(e){ v=undefined; } }
        if(v===undefined) raise(EX.ImportError,"cannot import name '"+n.name+"' from '"+s.module+"' ("+(m.file||"unknown location")+")");
        this.setName(sc,n.asname||n.name,v); } return null; }
    case "Try": return this.execTry(s,sc);
    case "Raise": { if(!s.exc){ const cur=(this.handling||[])[(this.handling||[]).length-1]; if(!cur) raise(EX.RuntimeError,"No active exception to reraise"); throw cur; }
      let e=await this.eval(s.exc,sc); if(e instanceof PyClass) e=await this.call(e,[]); if(!(e instanceof PyInst)||!P.isSub(e.cls,EX.BaseException)) TE("exceptions must derive from BaseException");
      const t=new PyThrow(e); if(s.cause){ t.cause=await this.eval(s.cause,sc); } else if(this.handling&&this.handling.length) t.context=this.handling[this.handling.length-1]; throw t; }
    case "With": return this.execWith(s,0,sc);
    case "Global": sc.gl=sc.gl||new Set(); s.names.forEach(function(n){ sc.gl.add(n); }); return null;
    case "Nonlocal": sc.nl=sc.nl||new Set(); s.names.forEach(function(n){ sc.nl.add(n); }); return null;
    case "Delete": for(const t of s.targets){ if(t.t==="Name") this.delName(sc,t.id); else if(t.t==="Subscript"){ const o=await this.eval(t.value,sc), k=await this.evalSlice(t.slice,sc); await this.delItem(o,k); } else if(t.t==="Attribute"){ const o=await this.eval(t.value,sc); if(o instanceof PyInst) o.d.delete(t.attr); } } return null;
    case "Assert": if(!truthy(await this.eval(s.test,sc),this)) raise(EX.AssertionError,s.msg?await this.eval(s.msg,sc):undefined); return null;
  }
  TE("statement "+s.t+" is not supported"); };
RT.handling=null;
RT.execTry=async function(s,sc){ if(!this.handling) this.handling=[]; let r=null, pending=null;
  try{ r=await this.execBlock(s.body,sc); if(!(r instanceof Signal)&&s.orelse.length) r=await this.execBlock(s.orelse,sc); }
  catch(e0){ const t=this.wrapJs(e0); if(!(t instanceof PyThrow)) throw e0; let h=null;
    for(const hd of s.handlers){ if(!hd.type){ h=hd; break; } const ty=await this.eval(hd.type,sc); const match=function(c){ return c instanceof PyTuple?c.a.some(match):(c instanceof PyClass&&P.isSub(t.inst.cls,c)); }; if(match(ty)){ h=hd; break; } }
    if(!h){ pending=t; }
    else { if(h.name) this.setName(sc,h.name,t.inst); this.handling.push(t);
      try{ r=await this.execBlock(h.body,sc); }catch(e2){ pending=this.wrapJs(e2); if(pending instanceof PyThrow&&pending!==t&&!pending.context) pending.context=t; }
      finally{ this.handling.pop(); if(h.name&&sc.v.has(h.name)) sc.v.delete(h.name); } } }
  if(s.finalbody.length){ const fr=await this.execBlock(s.finalbody,sc); if(fr instanceof Signal) return fr; }
  if(pending) throw pending; return r; };
RT.execWith=async function(s,i,sc){ if(i>=s.items.length) return this.execBlock(s.body,sc); const it=s.items[i]; const cm=await this.eval(it.expr,sc);
  const enter=this.getAttrMaybe(cm,"__enter__"), exit=this.getAttrMaybe(cm,"__exit__"); if(enter===undefined||exit===undefined) raise(EX.AttributeError,"__enter__");
  const v=await this.call(enter,[]); if(it.vars) await this.assign(it.vars,v,sc); let r;
  try{ r=await this.execWith(s,i+1,sc); }catch(e0){ const t=this.wrapJs(e0); if(!(t instanceof PyThrow)) throw e0; const sup=await this.call(exit,[t.inst.cls,t.inst,null]); if(truthy(sup,this)) return null; throw t; }
  await this.call(exit,[null,null,null]); return r; };
RT.makeFunc=async function(s,sc,lambda){ const defaults=new Map(); for(const p of s.args){ if(p.def) defaults.set(p.name,await this.eval(p.def,sc)); }
  const fr=this.frames[this.frames.length-1]||{};
  let doc=null; if(!lambda&&s.body[0]&&s.body[0].t==="Expr"&&s.body[0].value.t==="Const"&&typeof s.body[0].value.v==="string") doc=s.body[0].value.v;
  return new PyFunction({name:lambda?"<lambda>":s.name,params:s.args,defaults:defaults,body:lambda?s.body:s.body,lambda:!!lambda,closure:sc.kind==="module"?null:sc,glob:sc.glob,file:fr.file||this.mainFile,srcLines:fr.lines||this.mainLines,line:s.line,doc:doc}); };
/* assignment targets */
RT.assign=async function(t,v,sc){
  switch(t.t){
    case "Name": this.setName(sc,t.id,v); return;
    case "Attribute": this.setAttr(await this.eval(t.value,sc),t.attr,v); return;
    case "Subscript": { const o=await this.eval(t.value,sc), k=await this.evalSlice(t.slice,sc); await this.setItem(o,k,v); return; }
    case "Tuple": case "List": { const vals=this.toList(v); const star=t.elts.findIndex(function(e){ return e.t==="Starred"; });
      if(star<0){ if(vals.length!==t.elts.length){ if(vals.length>t.elts.length) raise(EX.ValueError,"too many values to unpack (expected "+t.elts.length+")"); raise(EX.ValueError,"not enough values to unpack (expected "+t.elts.length+", got "+vals.length+")"); }
        for(let i=0;i<t.elts.length;i++) await this.assign(t.elts[i],vals[i],sc); return; }
      const before=star, after=t.elts.length-star-1; if(vals.length<before+after) raise(EX.ValueError,"not enough values to unpack (expected at least "+(before+after)+", got "+vals.length+")");
      for(let i=0;i<before;i++) await this.assign(t.elts[i],vals[i],sc); await this.assign(t.elts[star].value,vals.slice(before,vals.length-after),sc); for(let i=0;i<after;i++) await this.assign(t.elts[star+1+i],vals[vals.length-after+i],sc); return; }
    case "Starred": await this.assign(t.value,this.toList(v),sc); return;
  }
  raise(EX.SyntaxError,"cannot assign"); };
/* ---------- expressions ---------- */
RT.eval=async function(e,sc){
  switch(e.t){
    case "Const": return e.v;
    case "Name": return this.lookupName(sc,e.id);
    case "JoinedStr": { let out=""; for(const p of e.parts){ if(p.s!=null){ out+=p.s; continue; } let v=await this.eval(p.e,sc); if(p.conv==="r"||p.conv==="a") v=await this.reprA(v); else if(p.conv==="s") v=await this.strA(v);
        let spec=""; if(p.spec){ for(const q of p.spec){ if(q.s!=null) spec+=q.s; else spec+=str(await this.eval(q.e,sc),this); } } out+=(!spec&&typeof v!=="string")?await this.strA(v):P.formatSpec(v,spec,this); } return out; }
    case "BinOp": { const a=await this.eval(e.l,sc), b=await this.eval(e.r,sc); return this.binop(e.op,a,b); }
    case "UnaryOp": { const v=await this.eval(e.v,sc); if(e.op==="not") return !truthy(v,this);
      if(e.op==="-"){ if(typeof v==="number"||typeof v==="boolean") return -num(v); if(isF(v)) return fl(-v.v); if(v instanceof PyInst&&v.cls.nativeNeg) return v.cls.nativeNeg(v); TE("bad operand type for unary -: '"+tn(v)+"'"); }
      if(e.op==="+"){ if(isNum(v)) return isF(v)?v:num(v); TE("bad operand type for unary +: '"+tn(v)+"'"); }
      if(e.op==="~"){ if(typeof v==="number"||typeof v==="boolean") return ~num(v); TE("bad operand type for unary ~: '"+tn(v)+"'"); } break; }
    case "BoolOp": { let v; if(e.op==="and"){ for(const x of e.values){ v=await this.eval(x,sc); if(!truthy(v,this)) return v; } return v; } for(const x of e.values){ v=await this.eval(x,sc); if(truthy(v,this)) return v; } return v; }
    case "Compare": { let a=await this.eval(e.left,sc); for(let i=0;i<e.ops.length;i++){ const b=await this.eval(e.comparators[i],sc); if(!(await this.compare(e.ops[i],a,b))) return false; a=b; } return true; }
    case "Call": return this.evalCall(e,sc);
    case "IfExp": return truthy(await this.eval(e.test,sc),this)?this.eval(e.body,sc):this.eval(e.orelse,sc);
    case "Lambda": return this.makeFunc(e,sc,true);
    case "Attribute": { const o=await this.eval(e.value,sc); return this.getAttr(o,e.attr); }
    case "Subscript": { const o=await this.eval(e.value,sc); const k=await this.evalSlice(e.slice,sc); return this.getItem(o,k); }
    case "List": return this.evalElts(e.elts,sc);
    case "Tuple": return new PyTuple(await this.evalElts(e.elts,sc));
    case "Set": return P.mkset(await this.evalElts(e.elts,sc));
    case "Dict": { const d=new PyDict(); for(let i=0;i<e.keys.length;i++){ if(e.keys[i]==null){ const o=await this.eval(e.values[i],sc); if(!(o instanceof PyDict)) TE("'"+tn(o)+"' object is not a mapping"); o.m.forEach(function(x){ dset(d,x[0],x[1]); }); continue; } const k=await this.eval(e.keys[i],sc); dset(d,k,await this.eval(e.values[i],sc)); } return d; }
    case "ListComp": { const out=[]; await this.comp(e.generators,0,new P.Scope(sc,sc.glob,"function"),async (s2)=>{ out.push(await this.eval(e.elt,s2)); }); return out; }
    case "SetComp": { const out=[]; await this.comp(e.generators,0,new P.Scope(sc,sc.glob,"function"),async (s2)=>{ out.push(await this.eval(e.elt,s2)); }); return P.mkset(out); }
    case "DictComp": { const d=new PyDict(); await this.comp(e.generators,0,new P.Scope(sc,sc.glob,"function"),async (s2)=>{ const k=await this.eval(e.key,s2); dset(d,k,await this.eval(e.value,s2)); }); return d; }
    case "GeneratorExp": { const out=[]; await this.comp(e.generators,0,new P.Scope(sc,sc.glob,"function"),async (s2)=>{ out.push(await this.eval(e.elt,s2)); }); return new PyIter(out[Symbol.iterator](),"generator"); }
    case "NamedExpr": { const v=await this.eval(e.value,sc); this.setName(sc,e.target.id,v); return v; }
    case "Starred": raise(EX.SyntaxError,"can't use starred expression here");
    case "Slice": return this.evalSlice(e,sc);
  }
  TE("expression "+e.t+" is not supported"); };
RT.evalElts=async function(elts,sc){ const out=[]; for(const x of elts){ if(x.t==="Starred"){ out.push.apply(out,this.toList(await this.eval(x.value,sc))); } else out.push(await this.eval(x,sc)); } return out; };
RT.comp=async function(gens,i,sc,fn){ if(i>=gens.length){ await fn(sc); return; } const g=gens[i]; const it=this.iter(await this.eval(g.iter,i===0?sc.parent:sc)); let n;
  while(!(n=it.next()).done){ await this.assign(g.target,n.value,sc); let ok=true; for(const c of g.ifs){ if(!truthy(await this.eval(c,sc),this)){ ok=false; break; } } if(ok) await this.comp(gens,i+1,sc,fn); await this.tick(); } };
RT.evalSlice=async function(s,sc){ if(s.t==="Slice") return {__slice:true,lo:s.lower?await this.eval(s.lower,sc):null,hi:s.upper?await this.eval(s.upper,sc):null,st:s.step?await this.eval(s.step,sc):null};
  if(s.t==="Tuple"&&s.elts.some(function(x){ return x.t==="Slice"; })) TE("multi-dimensional slicing is not supported"); return this.eval(s,sc); };
RT.evalCall=async function(e,sc){ let f; if(e.func.t==="Attribute"){ const o=await this.eval(e.func.value,sc); f=this.getAttr(o,e.func.attr); } else f=await this.eval(e.func,sc);
  const args=[]; for(const a of e.args){ if(a.t==="Starred") args.push.apply(args,this.toList(await this.eval(a.value,sc))); else args.push(await this.eval(a,sc)); }
  let kw=null; for(const k of e.keywords){ kw=kw||{}; if(k.arg==null){ const d=await this.eval(k.value,sc); if(!(d instanceof PyDict)) TE("argument after ** must be a mapping, not "+tn(d)); d.m.forEach(function(x){ if(typeof x[0]!=="string") TE("keywords must be strings"); if(x[0] in kw) TE("got multiple values for keyword argument '"+x[0]+"'"); kw[x[0]]=x[1]; }); } else kw[k.arg]=await this.eval(k.value,sc); }
  if(f===P.SUPER&&!args.length){ const fr=this.frames[this.frames.length-1]; return P.superOf(this,fr&&fr.owner,fr&&fr.selfArg); }
  return this.call(f,args,kw); };
/* operators */
RT.binop=async function(op,a,b){
  if(a instanceof PyInst){ const nm={"+":"__add__","-":"__sub__","*":"__mul__","/":"__truediv__","%":"__mod__","==":"__eq__"}[op]; if(a.cls.nativeBin){ const r=a.cls.nativeBin(op,a,b,this); if(r!==undefined) return r; } const m=nm&&lookup(a.cls,nm); if(m&&!(typeof m==="function")) return this.call(m,[a,b]); }
  if(b instanceof PyInst&&b.cls.nativeRBin){ const r=b.cls.nativeRBin(op,a,b,this); if(r!==undefined) return r; }
  const bothNum=isNum(a)&&isNum(b), anyF=isF(a)||isF(b);
  switch(op){
    case "+": if(bothNum) return anyF?fl(num(a)+num(b)):num(a)+num(b); if(typeof a==="string"){ if(typeof b==="string") return a+b; TE('can only concatenate str (not "'+tn(b)+'") to str'); }
      if(Array.isArray(a)){ if(Array.isArray(b)) return a.concat(b); TE('can only concatenate list (not "'+tn(b)+'") to list'); } if(a instanceof PyTuple){ if(b instanceof PyTuple) return new PyTuple(a.a.concat(b.a)); TE('can only concatenate tuple (not "'+tn(b)+'") to tuple'); }
      if(a instanceof PyBytes&&b instanceof PyBytes) return new PyBytes(a.s+b.s); break;
    case "-": if(bothNum) return anyF?fl(num(a)-num(b)):num(a)-num(b); if(a instanceof PySet&&b instanceof PySet){ const s=new PySet(); a.m.forEach(function(v,h){ if(!b.m.has(h)) s.m.set(h,v); }); return s; } break;
    case "*": if(bothNum) return anyF?fl(num(a)*num(b)):num(a)*num(b);
      if(typeof a==="string"&&(typeof b==="number"||typeof b==="boolean")) return num(b)>0?a.repeat(num(b)):""; if(typeof b==="string"&&(typeof a==="number"||typeof a==="boolean")) return num(a)>0?b.repeat(num(a)):"";
      if(Array.isArray(a)&&typeof b==="number"){ let o=[]; for(let i=0;i<b;i++) o=o.concat(a); return o; } if(Array.isArray(b)&&typeof a==="number"){ let o=[]; for(let i=0;i<a;i++) o=o.concat(b); return o; }
      if(a instanceof PyTuple&&typeof b==="number"){ let o=[]; for(let i=0;i<b;i++) o=o.concat(a.a); return new PyTuple(o); } if(typeof a==="string"||typeof b==="string") TE("can't multiply sequence by non-int of type '"+tn(typeof a==="string"?b:a)+"'"); break;
    case "/": if(bothNum){ if(num(b)===0) raise(EX.ZeroDivisionError,anyF?"float division by zero":"division by zero"); return fl(num(a)/num(b)); } break;
    case "//": if(bothNum){ if(num(b)===0) raise(EX.ZeroDivisionError,anyF?"float divmod()":"integer division or modulo by zero"); const r=Math.floor(num(a)/num(b)); return anyF?fl(r):r; } break;
    case "%": if(typeof a==="string") return P.percentFormat(a,b,this); if(bothNum){ if(num(b)===0) raise(EX.ZeroDivisionError,anyF?"float modulo":"integer division or modulo by zero"); const x=num(a), y=num(b); const r=((x%y)+y)%y; return anyF?fl(r):r; } break;
    case "**": if(bothNum){ const r=Math.pow(num(a),num(b)); return (anyF||num(b)<0)?fl(r):r; } break;
    case "<<": if(typeof a==="number"&&typeof b==="number") return a*Math.pow(2,b); break;
    case ">>": if(typeof a==="number"&&typeof b==="number") return Math.floor(a/Math.pow(2,b)); break;
    case "&": if(isNum(a)&&isNum(b)&&!anyF) return num(a)&num(b); if(a instanceof PySet&&b instanceof PySet){ const s=new PySet(); a.m.forEach(function(v,h){ if(b.m.has(h)) s.m.set(h,v); }); return s; } break;
    case "|": if(isNum(a)&&isNum(b)&&!anyF) return num(a)|num(b); if(a instanceof PySet&&b instanceof PySet){ const s=new PySet(); a.m.forEach(function(v,h){ s.m.set(h,v); }); b.m.forEach(function(v,h){ s.m.set(h,v); }); return s; }
      if(a instanceof PyDict&&b instanceof PyDict){ const d=new PyDict(); a.m.forEach(function(x){ dset(d,x[0],x[1]); }); b.m.forEach(function(x){ dset(d,x[0],x[1]); }); return d; } break;
    case "^": if(isNum(a)&&isNum(b)&&!anyF) return num(a)^num(b); if(a instanceof PySet&&b instanceof PySet){ const s=new PySet(); a.m.forEach(function(v,h){ if(!b.m.has(h)) s.m.set(h,v); }); b.m.forEach(function(v,h){ if(!a.m.has(h)) s.m.set(h,v); }); return s; } break;
  }
  TE("unsupported operand type(s) for "+op+": '"+tn(a)+"' and '"+tn(b)+"'"); };
RT.contains=function(c,x){ if(typeof c==="string"){ if(typeof x!=="string") TE("'in <string>' requires string as left operand, not "+tn(x)); return c.indexOf(x)>=0; }
  if(Array.isArray(c)) return c.some(function(y){ return eq(x,y); }); if(c instanceof PyTuple) return c.a.some(function(y){ return eq(x,y); });
  if(c instanceof PyDict||c instanceof PySet) return c.m.has(hkey(x)); if(c instanceof PyRange){ const n=num(x); return Number.isInteger(n)&&(c.step>0?n>=c.start&&n<c.stop:n<=c.start&&n>c.stop)&&((n-c.start)%c.step===0); }
  if(c instanceof PyInst&&c.cls.nativeContains) return c.cls.nativeContains(c,x,this); if(c instanceof PyBytes) return c.s.indexOf(x instanceof PyBytes?x.s:String.fromCharCode(x))>=0;
  const it=this.iter(c); let n; while(!(n=it.next()).done) if(eq(n.value,x)) return true; return false; };
RT.compare=async function(op,a,b){ switch(op){ case "==": if(a instanceof PyInst&&!a.cls.nativeEq){ const m=lookup(a.cls,"__eq__"); if(m&&!(typeof m==="function")) return truthy(await this.call(m,[a,b]),this); } return eq(a,b); case "!=": return !(await this.compare("==",a,b));
    case "<": return cmp(a,b,op)<0; case ">": return cmp(a,b,op)>0; case "<=": return cmp(a,b,op)<=0; case ">=": return cmp(a,b,op)>=0;
    case "in": return this.contains(b,a); case "not in": return !this.contains(b,a); case "is": return a===b||(a==null&&b==null)||(isF(a)&&isF(b)&&a.v===b.v&&false); case "is not": return !(a===b||(a==null&&b==null)); } };
/* subscripts */
function normIdx(i,n,what){ if(typeof i==="boolean") i=i?1:0; if(typeof i!=="number"||!Number.isInteger(i)) TE(what+" indices must be integers or slices, not "+tn(i)); if(i<0) i+=n; return i; }
function sliceIdx(s,n){ let st=s.st==null?1:num(s.st); if(st===0) raise(EX.ValueError,"slice step cannot be zero");
  let lo, hi; if(st>0){ lo=s.lo==null?0:num(s.lo); hi=s.hi==null?n:num(s.hi); if(lo<0) lo=Math.max(0,lo+n); if(hi<0) hi=Math.max(0,hi+n); lo=Math.min(lo,n); hi=Math.min(hi,n); }
  else { lo=s.lo==null?n-1:num(s.lo); hi=s.hi==null?-1:num(s.hi); if(lo<0) lo+=n; if(s.hi!=null&&hi<0) hi+=n; if(s.hi!=null&&hi<0) hi=-1; lo=Math.min(lo,n-1); }
  const out=[]; if(st>0) for(let i=lo;i<hi;i+=st) out.push(i); else for(let i=lo;i>hi;i+=st) out.push(i); return out; }
P.sliceIdx=sliceIdx;
RT.getItem=async function(o,k){
  if(k&&k.__slice){ if(typeof o==="string"){ const a=Array.from(o); return sliceIdx(k,a.length).map(function(i){ return a[i]; }).join(""); } if(Array.isArray(o)) return sliceIdx(k,o.length).map(function(i){ return o[i]; }); if(o instanceof PyTuple) return new PyTuple(sliceIdx(k,o.a.length).map(function(i){ return o.a[i]; })); if(o instanceof PyBytes) return new PyBytes(sliceIdx(k,o.s.length).map(function(i){ return o.s[i]; }).join("")); if(o instanceof PyRange){ const L=this.toList(o); return sliceIdx(k,L.length).map(function(i){ return L[i]; }); } TE("'"+tn(o)+"' object is not subscriptable"); }
  if(Array.isArray(o)){ const i=normIdx(k,o.length,"list"); if(i<0||i>=o.length) raise(EX.IndexError,"list index out of range"); return o[i]; }
  if(o instanceof PyTuple){ const i=normIdx(k,o.a.length,"tuple"); if(i<0||i>=o.a.length) raise(EX.IndexError,"tuple index out of range"); return o.a[i]; }
  if(typeof o==="string"){ const a=Array.from(o); const i=normIdx(k,a.length,"string"); if(i<0||i>=a.length) raise(EX.IndexError,"string index out of range"); return a[i]; }
  if(o instanceof PyDict){ const v=dget(o,k); if(v!==undefined) return v; if(o.missing) return o.missing(o,k,this); raise(EX.KeyError,k); }
  if(o instanceof PyRange){ const n=Math.max(0,Math.ceil((o.stop-o.start)/o.step)); const i=normIdx(k,n,"range object"); if(i<0||i>=n) raise(EX.IndexError,"range object index out of range"); return o.start+i*o.step; }
  if(o instanceof PyBytes){ const i=normIdx(k,o.s.length,"byte"); if(i<0||i>=o.s.length) raise(EX.IndexError,"index out of range"); return o.s.charCodeAt(i); }
  if(o instanceof PyInst){ if(o.cls.nativeGetItem) return o.cls.nativeGetItem(o,k,this); const m=lookup(o.cls,"__getitem__"); if(m) return this.call(m,[o,k]); }
  if(o instanceof PyClass&&(o===T.list||o===T.dict||o===T.tuple||o===T.set)) return o;
  TE("'"+tn(o)+"' object is not subscriptable"); };
RT.setItem=async function(o,k,v){ if(Array.isArray(o)){ if(k&&k.__slice){ const idx=sliceIdx(k,o.length); const vals=this.toList(v); if((k.st==null||num(k.st)===1)){ const lo=idx.length?idx[0]:Math.min(k.lo==null?0:num(k.lo)<0?Math.max(0,num(k.lo)+o.length):num(k.lo),o.length); o.splice(lo,idx.length,...vals); return; } if(vals.length!==idx.length) raise(EX.ValueError,"attempt to assign sequence of size "+vals.length+" to extended slice of size "+idx.length); idx.forEach(function(i,j){ o[i]=vals[j]; }); return; }
    const i=normIdx(k,o.length,"list"); if(i<0||i>=o.length) raise(EX.IndexError,"list assignment index out of range"); o[i]=v; return; }
  if(o instanceof PyDict){ dset(o,k,v); return; }
  if(o instanceof PyInst){ if(o.cls.nativeSetItem) return o.cls.nativeSetItem(o,k,v,this); const m=lookup(o.cls,"__setitem__"); if(m){ await this.call(m,[o,k,v]); return; } }
  TE("'"+tn(o)+"' object does not support item assignment"); };
RT.delItem=async function(o,k){ if(Array.isArray(o)){ if(k&&k.__slice){ const idx=sliceIdx(k,o.length).sort(function(a,b){ return b-a; }); idx.forEach(function(i){ o.splice(i,1); }); return; } const i=normIdx(k,o.length,"list"); if(i<0||i>=o.length) raise(EX.IndexError,"list assignment index out of range"); o.splice(i,1); return; }
  if(o instanceof PyDict){ if(!ddel(o,k)) raise(EX.KeyError,k); return; } TE("'"+tn(o)+"' object doesn't support item deletion"); };

/* ---------- modules ---------- */
P.MODS={}; P.PKG_OF={};
RT.importModule=async function(name,stmt){ if(this.mods.has(name)) return this.mods.get(name);
  const f=P.MODS[name]; if(!f){ const top=name.split(".")[0]; if(this.host.findLocalModule){ const src=this.host.findLocalModule(top); if(src&&top===name) return this.importLocal(name,src); }
    raise(EX.ModuleNotFoundError,"No module named '"+name+"'"); }
  const pkg=P.PKG_OF[name.split(".")[0]]; if(pkg&&this.host.hasPkg&&!this.host.hasPkg(pkg)){ raise(EX.ModuleNotFoundError,"No module named '"+name.split(".")[0]+"'"); }
  const m=await f(this); this.mods.set(name,m); if(name.indexOf(".")>0){ const parent=await this.importModule(name.slice(0,name.lastIndexOf(".")),stmt); if(!parent.d.has(name.slice(name.lastIndexOf(".")+1))) parent.d.set(name.slice(name.lastIndexOf(".")+1),m); } return m; };
RT.importLocal=async function(name,src){ const m=new PyModule(name,src.path); this.mods.set(name,m); const sc=new P.Scope(null,null,"module"); sc.v=m.d; sc.v.set("__name__",name); sc.v.set("__file__",src.path);
  let body; try{ body=P.parse(src.text); }catch(e){ if(e instanceof P.SyntaxErr){ const t=new PyThrow(mkExc(EX[e.kind]||EX.SyntaxError,e.message)); t.synErr={file:src.path,e:e}; throw t; } throw e; }
  const fr={file:src.path,name:"<module>",line:1,lines:String(src.text).split("\n")}; this.frames.push(fr);
  try{ await this.execBlock(body,sc); }catch(e){ const t=this.wrapJs(e); if(t instanceof PyThrow){ (t.seen||(t.seen=new Set())).add(fr); t.tb.unshift({file:fr.file,name:"<module>",line:fr.line,lines:fr.lines}); } throw t; } finally{ this.frames.pop(); } return m; };
P.mod=function(name,file,attrs){ const m=new PyModule(name,file); if(attrs) Object.keys(attrs).forEach(function(k){ m.d.set(k,attrs[k]); }); return m; };

/* ---------- running a program ---------- */
P.fmtSyntax=function(file,e){ const L=[]; L.push('  File "'+file+'", line '+e.line); const src=(e.text||"").replace(/\t/g," "); const lead=src.length-src.trimStart().length; if(src.trim()){ L.push("    "+src.trim()); L.push("    "+" ".repeat(Math.max(0,(e.col||0)-lead))+"^"); } L.push((e.kind||"SyntaxError")+": "+e.message); return L; };
RT.excName=function(inst){ const c=inst.cls; return (c.mod&&c.mod!=="builtins"&&c.mod!=="__main__"?c.mod+".":"")+c.name; };
RT.formatTb=function(t){ const L=[]; const self=this;
  const one=function(t){ const out=[]; if(t.tb.length){ out.push("Traceback (most recent call last):"); t.tb.forEach(function(f){ out.push('  File "'+f.file+'", line '+f.line+", in "+f.name); const src=!/^<(string|stdin)>$/.test(f.file)&&f.lines&&f.lines[f.line-1]; if(src&&src.trim()) out.push("    "+src.trim()); }); }
    if(t.synErr) return out.concat(P.fmtSyntax(t.synErr.file,t.synErr.e));
    const msg=str(t.inst,self); out.push(self.excName(t.inst)+(msg!==""?": "+msg:"")); return out; };
  if(t.cause instanceof PyInst){ L.push.apply(L,one({tb:[],inst:t.cause})); L.push("","The above exception was the direct cause of the following exception:",""); }
  else if(t.context instanceof PyThrow){ L.push.apply(L,one(t.context)); L.push("","During handling of the above exception, another exception occurred:",""); }
  return L.concat(one(t)); };
RT.runMain=async function(src,file,argv){ this.mainFile=file; this.mainLines=String(src).replace(/\r\n?/g,"\n").split("\n"); this.argv=argv||[file];
  let body; try{ body=P.parse(src); }catch(e){ if(e instanceof P.SyntaxErr){ this.flush(); this.host.eprint(P.fmtSyntax(file,e)); return 1; } throw e; }
  const sc=new P.Scope(null,null,"module"); sc.v.set("__name__","__main__"); sc.v.set("__file__",file); sc.v.set("__doc__",null); this.mainScope=sc;
  const fr={file:file,name:"<module>",line:1,lines:this.mainLines}; this.frames=[fr];
  try{ await this.execBlock(body,sc); this.flush(); return 0; }
  catch(e){ const t=this.wrapJs(e); this.flush(); if(!(t instanceof PyThrow)){ this.host.eprint(["SyntaxError: 'return' outside function"]); return 1; }
    if(P.isSub(t.inst.cls,EX.SystemExit)){ const a=t.inst.d.get("args"); const c=a&&a.a.length?a.a[0]:null; if(c==null) return 0; if(typeof c==="number") return c; this.host.eprint([str(c,this)]); return 1; }
    if(!t.seen||!t.seen.has(fr)) t.tb.unshift({file:file,name:"<module>",line:fr.line,lines:this.mainLines});
    if(t.js&&typeof console!=="undefined") console.error(t.js);
    this.host.eprint(this.formatTb(t)); return 1; } };
})(PY);
/* async str()/repr() so that user classes with __str__/__repr__ print correctly */
(function(P){ const RT=P.Runtime.prototype, PyInst=P.Inst, PyFunction=P.Func, PyTuple=P.Tuple, PyDict=P.Dict, PySet=P.Set;
  function userObj(v,seen){ seen=seen||new Set(); if(v instanceof PyInst) return v.cls.mro.some(function(c){ return c.d.get("__repr__") instanceof PyFunction||c.d.get("__str__") instanceof PyFunction; });
    if(seen.has(v)) return false; if(Array.isArray(v)){ seen.add(v); return v.some(function(x){ return userObj(x,seen); }); } if(v instanceof PyTuple){ seen.add(v); return v.a.some(function(x){ return userObj(x,seen); }); }
    if(v instanceof PyDict){ seen.add(v); for(const e of v.m.values()) if(userObj(e[0],seen)||userObj(e[1],seen)) return true; return false; } if(v instanceof PySet){ for(const e of v.m.values()) if(userObj(e,seen)) return true; } return false; }
  RT.reprA=async function(v){ if(!userObj(v)) return P.repr(v,this);
    if(v instanceof PyInst){ const r=P.lookup(v.cls,"__repr__"); if(r instanceof PyFunction) return P.str(await this.call(r,[v]),this); return P.repr(v,this); }
    if(Array.isArray(v)){ const p=[]; for(const x of v) p.push(await this.reprA(x)); return "["+p.join(", ")+"]"; }
    if(v instanceof PyTuple){ const p=[]; for(const x of v.a) p.push(await this.reprA(x)); return p.length===1?"("+p[0]+",)":"("+p.join(", ")+")"; }
    if(v instanceof PyDict){ const p=[]; for(const e of v.m.values()) p.push((await this.reprA(e[0]))+": "+(await this.reprA(e[1]))); return "{"+p.join(", ")+"}"; }
    if(v instanceof PySet){ const p=[]; for(const e of v.m.values()) p.push(await this.reprA(e)); return "{"+p.join(", ")+"}"; } return P.repr(v,this); };
  RT.strA=async function(v){ if(v instanceof PyInst){ const s=P.lookup(v.cls,"__str__"); if(s instanceof PyFunction){ const r=await this.call(s,[v]); if(typeof r!=="string") P.raise(P.EX.TypeError,"__str__ returned non-string (type "+P.tn(r)+")"); return r; } const r=P.lookup(v.cls,"__repr__"); if(r instanceof PyFunction) return this.reprA(v); return P.str(v,this); }
    if(typeof v==="string") return v; return userObj(v)?this.reprA(v):P.str(v,this); };
  P.afterBuiltins=function(rt){ const B=rt.builtins; const T=P.T; if(!T.str.native.async_) { T.str.native=P.nf("str",async function(a,kw,rt){ if(!a.length) return ""; if(a[0] instanceof P.Bytes&&(a[1]||P.kwv(kw,"encoding"))) return a[0].s; return rt.strA(a[0]); }); T.str.native.async_=true; }
    B.set("print",P.nf("print",async function(a,kw,rt){ const sep=P.kwv(kw,"sep"," "), end=P.kwv(kw,"end","\n"), file=P.kwv(kw,"file",null); const parts=[]; for(const x of a) parts.push(await rt.strA(x)); const s=parts.join(sep==null?" ":sep)+(end==null?"\n":end);
      if(file&&file!==rt.stdout){ if(file===rt.stderr){ rt.write(s,true); return null; } await rt.call(rt.getAttr(file,"write"),[s]); return null; } rt.write(s); return null; }));
    B.set("repr",P.nf("repr",function(a,kw,rt){ return rt.reprA(a[0]); })); };
})(PY);
