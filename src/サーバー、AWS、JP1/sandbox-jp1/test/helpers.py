async def goals(pg):
    return await pg.evaluate("()=>[...document.querySelectorAll('.goals li')].map(l=>l.classList.contains('ok')?'o':(l.classList.contains('opt')?'-':'x')).join('')")
async def cmd(pg, c, wait=60):
    await pg.fill('#tcmd', c); await pg.press('#tcmd', 'Enter'); await pg.wait_for_timeout(wait)
async def act(pg, a, arg=None, n=0):
    q = f'[data-act="{a}"]' + (f'[data-arg="{arg}"]' if arg is not None else '')
    await pg.locator(q).nth(n).click(); await pg.wait_for_timeout(80)
async def fill(pg, f, v):
    loc = pg.locator(f'[data-f="{f}"]').first
    await loc.fill(v); await loc.dispatch_event('change'); await pg.wait_for_timeout(30)
async def selv(pg, f, v):
    await pg.select_option(f'[data-f="{f}"]', v); await pg.wait_for_timeout(80)
async def chk(pg, q, on=True):
    loc = pg.locator(q).first
    if on: await loc.check()
    else: await loc.uncheck()
    await pg.wait_for_timeout(60)
async def toast(pg):
    return await pg.evaluate("()=>{const t=document.querySelector('#toast');return t&&!t.hidden?t.textContent:''}")
async def term(pg, n=12):
    return await pg.evaluate(f"()=>[...document.querySelectorAll('#tout .l')].slice(-{n}).map(x=>x.textContent).join('\\n')")
async def solve(pg, m):
    await pg.evaluate(f"()=>{{const s=__sbx; s.prepare('{m}'); const ms=s.MI['{m}']; if(ms.brk&&!s.S.track['brk_{m}']){{s.doOp(()=>ms.brk()); s.S.track['brk_{m}']=true;}} const r=s.doOp(()=>ms.solve()); if(!r.ok) console.log('solve err', r.e);}}")
