window.createReviewWorldControls = function ({post, toggle, select, selectedId}) {
  const $ = id => document.getElementById(id);
  const overlay = $('world-overlay'), image = $('main-image');
  let active = false, mainId = null, nav = 'orbit', drag = null, pending = null, raf = 0;
  const send = (action, args = {}) => post('worldCamera', {action, ...args});
  function flush() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (pending && active) send(pending.action, {dx:pending.dx, dy:pending.dy});
    pending = null;
  }
  function queue(action, dx, dy) {
    if (pending?.action !== action) flush();
    pending ||= {action, dx:0, dy:0};
    pending.dx += dx;
    pending.dy += dy;
    if (!raf) raf = requestAnimationFrame(flush);
  }
  function stopDrag() {
    if (drag && overlay.hasPointerCapture(drag.id)) overlay.releasePointerCapture(drag.id);
    drag = null;
  }
  function update(state) {
    active = !!state.active;
    overlay.hidden = $('world-tools').hidden = $('main-preview').hidden = !active;
    $('world-toggle').setAttribute('aria-pressed', String(active));
    if (!active) {
      stopDrag(); flush(); mainId = null; image.removeAttribute('src'); return;
    }
    mainId = state.id;
    $('edit-main-camera').title = '编辑项目主相机 · ' + state.name;
    if (state.image) image.src = state.image;
    overlay.width = overlay.clientWidth;
    overlay.height = overlay.clientHeight;
    const ctx = overlay.getContext('2d');
    ctx.strokeStyle = '#ffe5a0';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    for (const [a,b] of state.lines || []) { ctx.moveTo(...a); ctx.lineTo(...b); }
    ctx.stroke();
  }
  $('world-toggle').onclick = () => toggle(active ? 'close' : 'open');
  $('edit-main-camera').onclick = () => { if (mainId) select(mainId); };
  $('world-reset').onclick = () => send('reset');
  $('world-focus').onclick = () => send('focus', {id:selectedId()});
  $('world-nearer').onclick = () => send('zoom', {dy:-0.22});
  $('world-farther').onclick = () => send('zoom', {dy:0.22});
  const modes = [...document.querySelectorAll('[data-nav]')];
  for (const button of modes) button.onclick = () => {
    nav = button.dataset.nav;
    for (const b of modes) b.setAttribute('aria-pressed', String(b === button));
  };
  overlay.onpointerdown = e => {
    if (!active || drag || !e.isPrimary) return;
    e.preventDefault();
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, action:e.shiftKey || e.button === 1 || e.button === 2 ? 'pan' : nav};
    overlay.setPointerCapture(e.pointerId);
  };
  overlay.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const h = Math.max(1, overlay.clientHeight);
    queue(drag.action, (e.clientX - drag.x)/h, (e.clientY - drag.y)/h);
    drag.x = e.clientX; drag.y = e.clientY;
  };
  overlay.onpointerup = overlay.onpointercancel = overlay.onlostpointercapture = () => { stopDrag(); flush(); };
  overlay.oncontextmenu = e => e.preventDefault();
  overlay.addEventListener('wheel', e => {
    e.preventDefault();
    queue('zoom', 0, e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? overlay.clientHeight : 1) * 0.0015);
  }, {passive:false});
  return {update, sync(enabled, busy, picking) {
    $('world-toggle').disabled = !enabled || busy;
    $('world-toggle').title = enabled ? '切换独立观察视角' : '需要 Cocos 3D 场景';
    overlay.style.pointerEvents = picking || busy ? 'none' : '';
    $('world-focus').disabled = !selectedId() || busy;
    $('edit-main-camera').disabled = busy;
  }};
};
