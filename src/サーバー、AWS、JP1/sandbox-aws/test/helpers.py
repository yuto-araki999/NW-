async def goals(pg):
    return await pg.evaluate("()=>[...document.querySelectorAll('.goals li')].map(l=>l.classList.contains('ok')?'o':(l.classList.contains('opt')?'-':'x')).join('')")
async def sel(pg, id, val):
    await pg.select_option('#'+id, val); await pg.wait_for_timeout(60)
async def typ(pg, id, val):
    await pg.fill('#'+id, val); await pg.dispatch_event('#'+id, 'input'); await pg.wait_for_timeout(20)
async def chk(pg, sel_):
    await pg.check(sel_); await pg.wait_for_timeout(60)
async def cmd(pg, c):
    await pg.fill('#tcmd', c); await pg.press('#tcmd', 'Enter'); await pg.wait_for_timeout(60)
async def act(pg, a, arg=None):
    q = f'[data-act="{a}"]' + (f'[data-arg="{arg}"]' if arg is not None else '')
    await pg.click(q); await pg.wait_for_timeout(80)
async def flash(pg):
    return await pg.evaluate("()=>{const t=document.querySelector('#toast');return t&&!t.hidden?t.textContent:''}")
