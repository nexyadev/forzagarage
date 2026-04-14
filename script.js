/* ═══════════════════════════════════════
   CURSOR
═══════════════════════════════════════ */
const C = document.getElementById('cur'), D = document.getElementById('cdot');
let mx = 0, my = 0, cx = 0, cy = 0;
document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    D.style.left = mx + 'px'; D.style.top = my + 'px';
});
document.addEventListener('mousedown', () => C.classList.add('c'));
document.addEventListener('mouseup', () => C.classList.remove('c'));
(function a() { cx += (mx - cx) * .1; cy += (my - cy) * .1; C.style.left = cx + 'px'; C.style.top = cy + 'px'; requestAnimationFrame(a) })();

/* ═══════════════════════════════════════
   CART STATE
═══════════════════════════════════════ */
const cart = {};

function cartTotal() {
    return Object.values(cart).reduce((s, i) => s + i.price, 0);
}

function renderCart() {
    const body = document.getElementById('cartbody');
    const empty = document.getElementById('cartempty');
    const total = document.getElementById('carttotal');
    const cnt = document.getElementById('cartcount');
    const btn = document.getElementById('ctabtn');
    const items = Object.values(cart);

    // Remove old items (keep empty placeholder)
    body.querySelectorAll('.citem').forEach(x => x.remove());

    if (items.length === 0) {
        empty.style.display = 'flex';
        total.textContent = 'R$ 0';
        cnt.textContent = '0';
        btn.disabled = true;
        return;
    }

    empty.style.display = 'none';
    items.forEach(item => {
        const div = document.createElement('div');
        div.className = 'citem';
        div.innerHTML = `
      <div class="citem-name">${item.name}</div>
      ${item.detail ? `<div class="citem-detail">${item.detail}</div>` : ''}
      <div class="citem-price">A partir de R$ ${item.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
      <button class="cremove" onclick="removeItem('${item.id}')">✕</button>
    `;
        body.appendChild(div);
    });

    const t = cartTotal();
    total.textContent = 'R$ ' + t.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
    cnt.textContent = items.length;
    btn.disabled = false;
}

function removeItem(id) {
    delete cart[id];
    // deselect UI
    document.querySelectorAll(`[data-id="${id}"]`).forEach(el => el.classList.remove('sel'));
    // deselect optcards / ai / selbtn
    const map = {
        'vulcano': 'btn-vulcano', 'horizon': 'btn-horizon',
        'pol-tecnico': null, 'pol-comercial': null, 'overcoating': null, 'enceramento': null,
        'vitri-5h': null, 'vitri-7h': null, 'vitri-10h': null,
    };
    // reset optcards
    document.querySelectorAll('.optcard').forEach(oc => {
        if (oc.dataset.cartid === id) { oc.classList.remove('sel'); delete oc.dataset.cartid }
    });
    // reset ai
    document.querySelectorAll('.ai').forEach(ai => {
        if (ai.dataset.cartid === id) { ai.classList.remove('sel'); delete ai.dataset.cartid }
    });
    // reset selbtn states
    const sb = document.getElementById('btn-vulcano');
    if (id === 'vulcano' && sb) { sb.textContent = '+ ADICIONAR AO PEDIDO'; sb.classList.remove('added') }
    const sh = document.getElementById('btn-horizon');
    if (id === 'horizon' && sh) { sh.textContent = '+ ADICIONAR AO PEDIDO'; sh.classList.remove('added') }

    // sizes
    ['baja', 'canyon', 'elite'].forEach(s => {
        if (id === s) {
            sizeState[s] = {};
            document.querySelectorAll(`#pg-${s} .pc`).forEach(pc => pc.classList.remove('sel'));
            const b = document.getElementById('btn-' + s);
            if (b) { b.textContent = '+ ADICIONAR AO PEDIDO'; b.classList.remove('added') }
        }
    });

    renderCart();
}

function openCart() { document.getElementById('cartpanel').classList.add('open'); document.getElementById('overlay').classList.add('on') }
function closeCart() { document.getElementById('cartpanel').classList.remove('open'); document.getElementById('overlay').classList.remove('on') }

/* ═══════════════════════════════════════
   SIZE SELECTORS
═══════════════════════════════════════ */
const sizeState = { baja: {}, canyon: {}, elite: {} };

function selSize(svc, size, price) {
    const pg = document.getElementById('pg-' + svc);
    pg.querySelectorAll('.pc').forEach(pc => pc.classList.remove('sel'));
    const el = document.querySelector(`[data-id="${svc}-${size}"]`);
    if (el) el.classList.add('sel');
    sizeState[svc] = { size, price };
}

function addService(svc) {
    const s = sizeState[svc];
    if (!s.size) {
        alert('Selecione o porte do veículo antes de adicionar!');
        return;
    }
    const names = { baja: 'BAJA SAND', canyon: 'CANYON STREET', elite: 'FESTIVAL ELITE' };
    cart[svc] = { id: svc, name: names[svc], detail: 'Porte ' + s.size, price: s.price };
    const btn = document.getElementById('btn-' + svc);
    if (btn) { btn.textContent = '✓ ADICIONADO'; btn.classList.add('added') }
    renderCart();
    flashCart();
}

function addServiceFixed(id, name, detail, price) {
    cart[id] = { id, name, detail, price };
    const btn = document.getElementById('btn-' + id);
    if (btn) { btn.textContent = '✓ ADICIONADO'; btn.classList.add('added') }
    renderCart();
    flashCart();
}

/* ═══════════════════════════════════════
   OPTION CARDS (polimentos, vitrificação)
═══════════════════════════════════════ */
function toggleOpt(el, id, name, price) {
    if (el.classList.contains('sel')) {
        el.classList.remove('sel');
        delete el.dataset.cartid;
        delete cart[id];
    } else {
        el.classList.add('sel');
        el.dataset.cartid = id;
        cart[id] = { id, name, detail: '', price };
        flashCart();
    }
    renderCart();
}

/* ═══════════════════════════════════════
   ADICIONAIS
═══════════════════════════════════════ */
let adCnt = 0;
function toggleAd(el, name, price) {
    if (el.classList.contains('sel')) {
        el.classList.remove('sel');
        const id = el.dataset.cartid;
        if (id) delete cart[id];
        delete el.dataset.cartid;
    } else {
        const id = 'ad-' + (adCnt++);
        el.dataset.cartid = id;
        el.classList.add('sel');
        cart[id] = { id, name, detail: 'Adicional', price };
        flashCart();
    }
    renderCart();
}

function flashCart() {
    const badge = document.getElementById('cartbadge');
    badge.style.transform = 'skewX(-5deg) scale(1.1)';
    badge.style.boxShadow = '0 0 20px var(--acg)';
    setTimeout(() => { badge.style.transform = 'skewX(-5deg) scale(1)'; badge.style.boxShadow = '' }, 300);
}

/* ═══════════════════════════════════════
   WHATSAPP SEND
═══════════════════════════════════════ */
function sendWhatsApp() {
    const items = Object.values(cart);
    if (items.length === 0) return;

    let msg = 'Olá! Gostaria de agendar os seguintes serviços na Forza Garage CWB:\n\n';
    items.forEach(i => {
        msg += `✅ *${i.name}*`;
        if (i.detail) msg += ` (${i.detail})`;
        msg += ` — a partir de R$ ${i.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n`;
    });
    const total = cartTotal();
    msg += `\n💰 *Estimativa total: R$ ${total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}*`;
    msg += '\n\n📅 Qual seria a melhor data para agendamento?';

    const num = '5541999999999'; // ← TROQUE PELO NÚMERO REAL
    const url = 'https://wa.me/' + num + '?text=' + encodeURIComponent(msg);
    window.open(url, '_blank');
}

/* ═══════════════════════════════════════
   NAV / THEME SWITCH
═══════════════════════════════════════ */
const TM = { b: '', c: 'tc', v: 'tv', h: 'th', e: 'te', p: 'tp', g: 'te', x: '' };
const VM = { b: 'vb', c: 'vc', v: 'vv', h: 'vh', e: 've', p: 'vp', g: 'vg', x: 'vx' };
const TTM = { b: 'tb', c: 'tc', v: 'tv', h: 'th', e: 'te', p: 'tp', g: 'tg', x: 'tx' };

function sw(btn) {
    const t = btn.dataset.t;
    document.querySelectorAll('.ntab').forEach(x => x.classList.remove('on'));
    btn.classList.add('on');
    document.body.className = TM[t];
    document.querySelectorAll('.sv').forEach(x => x.classList.remove('on'));
    document.getElementById(VM[t]).classList.add('on');
    const el = document.getElementById(TTM[t]);
    if (el) { el.classList.remove('glitch'); void el.offsetWidth; el.classList.add('glitch'); setTimeout(() => el.classList.remove('glitch'), 500) }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ═══════════════════════════════════════
   LIVE STATUS
═══════════════════════════════════════ */
function upSt() {
    const brt = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
    const d = brt.getDay(), m = brt.getHours() * 60 + brt.getMinutes();
    let o = false;
    if (d >= 2 && d <= 5 && m >= 540 && m < 1110) o = true;
    if (d === 6 && m >= 600 && m < 1020) o = true;
    if (d === 0 && m >= 840 && m < 990) o = true;
    const dot = document.getElementById('sdot'), st = document.getElementById('stxt'), fs = document.getElementById('fst');
    if (o) {
        dot.className = 'sdot'; st.textContent = 'ABERTO'; st.style.color = '#22FF88';
        fs.innerHTML = '<span style="color:#22FF88;margin-right:5px">●</span>OPEN NOW';
    } else {
        dot.className = 'sdot cl'; st.textContent = 'FECHADO'; st.style.color = '#FF4444';
        fs.innerHTML = '<span style="color:#FF4444;margin-right:5px">●</span>CLOSED';
    }
}
upSt(); setInterval(upSt, 60000);

/* ═══════════════════════════════════════
   COMPARE SLIDERS
═══════════════════════════════════════ */
function initSlider(slId, afId, hdId) {
    const sl = document.getElementById(slId), af = document.getElementById(afId), hd = document.getElementById(hdId);
    if (!sl || !af || !hd) return;
    let drag = false;
    function set(x) {
        const r = sl.getBoundingClientRect();
        let p = ((x - r.left) / r.width) * 100; p = Math.max(4, Math.min(96, p));
        af.style.clipPath = 'inset(0 ' + (100 - p) + '% 0 0)'; hd.style.left = p + '%';
    }
    hd.addEventListener('mousedown', () => drag = true);
    hd.addEventListener('touchstart', () => drag = true, { passive: true });
    document.addEventListener('mouseup', () => drag = false);
    document.addEventListener('touchend', () => drag = false);
    document.addEventListener('mousemove', e => { if (drag) set(e.clientX) });
    document.addEventListener('touchmove', e => { if (drag) set(e.touches[0].clientX) }, { passive: true });
    sl.addEventListener('click', e => set(e.clientX));
}
initSlider('cmpS', 'cmpA', 'cmpH');
initSlider('cmpS2', 'cmpA2', 'cmpH2');

/* ═══════════════════════════════════════
   KEYBOARD NAV
═══════════════════════════════════════ */
document.addEventListener('keydown', e => {
    const m = { '1': 'b', '2': 'c', '3': 'v', '4': 'h', '5': 'e', '6': 'p', '7': 'g', '8': 'x' };
    if (m[e.key]) { const b = document.querySelector('[data-t="' + m[e.key] + '"]'); if (b) sw(b); }
    if (e.key === 'Escape') closeCart();
});

renderCart();