/* Amora Sovereign — interações da landing page */

// Endereço que recebe as mensagens do formulário de contato.
// Troque pelo e-mail oficial da empresa antes de publicar.
const CONTACT_EMAIL = 'contato@amorasovereign.site';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- navegação ---------- */
const nav = document.querySelector('.nav');
const toggle = document.querySelector('.nav__toggle');
const menu = document.getElementById('menu');

const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 24);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

const setMenu = (open) => {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.querySelector('.sr').textContent = open ? 'Fechar menu' : 'Abrir menu';
  menu.classList.toggle('is-open', open);
};
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

// destaca a seção atual no menu
const links = [...menu.querySelectorAll('a[href^="#"]')];
const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
const spy = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    links.forEach((a) => a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + entry.target.id)));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach((s) => spy.observe(s));

/* ---------- hero: a convergência entre IA e XR ---------- */
const canvas = document.querySelector('.hero__canvas');
const ctx = canvas.getContext('2d');
const mark = document.querySelector('.hero__mark');
let W = 0, H = 0, DPR = 1, nodes = [], sparks = [], mouse = { x: 0, y: 0 }, t = 0, running = true;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // rede neural (lado esquerdo)
  const count = W < 700 ? 26 : 46;
  nodes = Array.from({ length: count }, () => ({
    x: Math.random() * W * 0.55, y: H * 0.12 + Math.random() * H * 0.76,
    vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25, r: 1 + Math.random() * 1.8,
  }));
  sparks = Array.from({ length: W < 700 ? 14 : 28 }, newSpark);
}

function target() {
  const r = mark.getBoundingClientRect();
  const c = canvas.getBoundingClientRect();
  return { x: r.left - c.left + r.width / 2, y: r.top - c.top + r.height * 0.45 };
}

function newSpark() {
  const fromAI = Math.random() < 0.5;
  return { fromAI, p: Math.random(), speed: 0.0025 + Math.random() * 0.004,
    sx: fromAI ? Math.random() * W * 0.4 : W * (0.75 + Math.random() * 0.25),
    sy: fromAI ? H * (0.2 + Math.random() * 0.6) : H * (0.65 + Math.random() * 0.35) };
}

function drawGrid(tc) {
  // grade em perspectiva (XR), ancorada no canto inferior direito
  const horizon = H * 0.58, vx = W * 0.78 + mouse.x * 20;
  ctx.lineWidth = 1;
  for (let i = -14; i <= 14; i++) {
    const a = 0.05 + 0.08 * (1 - Math.abs(i) / 14);
    ctx.strokeStyle = `rgba(201,205,210,${a})`;
    ctx.beginPath(); ctx.moveTo(vx, horizon); ctx.lineTo(vx + i * W * 0.09, H); ctx.stroke();
  }
  const shift = reduceMotion ? 0 : (t * 0.6) % 1;
  for (let k = 0; k < 12; k++) {
    const f = (k + shift) / 12, y = horizon + (H - horizon) * f * f;
    ctx.strokeStyle = `rgba(201,205,210,${0.03 + f * 0.12})`;
    ctx.beginPath(); ctx.moveTo(vx - W * 1.3 * f, y); ctx.lineTo(vx + W * 1.3 * f, y); ctx.stroke();
  }
}

function drawNet() {
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < 130) {
        ctx.strokeStyle = `rgba(230,178,106,${0.18 * (1 - d / 130)})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
  }
  nodes.forEach((n) => {
    ctx.fillStyle = 'rgba(230,178,106,.7)';
    ctx.beginPath(); ctx.arc(n.x + mouse.x * 10, n.y + mouse.y * 10, n.r, 0, Math.PI * 2); ctx.fill();
  });
}

function drawSparks(tg) {
  sparks.forEach((s, i) => {
    const p = s.p, e = p * p * (3 - 2 * p);
    const cx = (s.sx + tg.x) / 2 + (s.fromAI ? 0 : 40), cy = Math.min(s.sy, tg.y) - 80;
    const x = (1 - e) * (1 - e) * s.sx + 2 * (1 - e) * e * cx + e * e * tg.x;
    const y = (1 - e) * (1 - e) * s.sy + 2 * (1 - e) * e * cy + e * e * tg.y;
    const alpha = Math.sin(p * Math.PI);
    ctx.fillStyle = s.fromAI ? `rgba(230,178,106,${alpha})` : `rgba(220,226,232,${alpha})`;
    ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
    if (!reduceMotion) { s.p += s.speed; if (s.p >= 1) sparks[i] = Object.assign(newSpark(), { p: 0 }); }
  });
}

function frame() {
  if (!running) return;
  t += 0.016;
  ctx.clearRect(0, 0, W, H);
  const tg = target();
  const glow = ctx.createRadialGradient(tg.x, tg.y, 0, tg.x, tg.y, Math.max(W, H) * 0.45);
  glow.addColorStop(0, 'rgba(200,141,61,.16)'); glow.addColorStop(1, 'rgba(200,141,61,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  drawGrid();
  drawNet();
  drawSparks(tg);
  if (!reduceMotion) {
    nodes.forEach((n) => {
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0 || n.x > W * 0.58) n.vx *= -1;
      if (n.y < H * 0.08 || n.y > H * 0.92) n.vy *= -1;
    });
    requestAnimationFrame(frame);
  }
}

resize();
frame();
let rT;
window.addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { resize(); if (reduceMotion) frame(); }, 150); });

// para a animação quando o hero sai da tela
new IntersectionObserver(([e]) => {
  const was = running; running = e.isIntersecting;
  if (running && !was && !reduceMotion) requestAnimationFrame(frame);
}).observe(canvas);

// o escudo acompanha o ponteiro
if (!reduceMotion && window.matchMedia('(pointer: fine)').matches) {
  window.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX / window.innerWidth - 0.5;
    mouse.y = e.clientY / window.innerHeight - 0.5;
    mark.style.transform = `translate(${mouse.x * -14}px, ${mouse.y * -10}px) rotateY(${mouse.x * 10}deg)`;
  }, { passive: true });
}

/* ---------- telas do Amora Flow ---------- */
const screens = [...document.querySelectorAll('[data-carousel] img')];
const tabs = [...document.querySelectorAll('.window__tabs button')];
let current = 0, timer;
function show(i) {
  current = i;
  screens.forEach((img, k) => img.classList.toggle('is-active', k === i));
  tabs.forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
}
tabs.forEach((b, i) => b.addEventListener('click', () => { show(i); clearInterval(timer); }));
tabs.forEach((b, i) => b.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const n = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
    tabs[n].focus(); show(n); clearInterval(timer);
  }
}));
if (!reduceMotion) timer = setInterval(() => show((current + 1) % screens.length), 4500);

/* ---------- formulário de contato ---------- */
const form = document.querySelector('.form');
const status = form.querySelector('.form__status');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  let firstInvalid = null;
  form.querySelectorAll('[required]').forEach((f) => {
    const bad = !f.value.trim();
    f.setAttribute('aria-invalid', String(bad));
    if (bad && !firstInvalid) firstInvalid = f;
  });
  if (firstInvalid) {
    status.textContent = 'Preencha nome, contato e uma descrição do projeto para enviar.';
    firstInvalid.focus();
    return;
  }
  const d = Object.fromEntries(new FormData(form));
  const body = `Nome: ${d.nome}\nContato: ${d.contato}\nEmpresa: ${d.empresa || '-'}\n\n${d.mensagem}`;
  window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Projeto: ' + d.nome)}&body=${encodeURIComponent(body)}`;
  status.textContent = 'Abrimos seu aplicativo de e-mail com a mensagem pronta. É só enviar.';
});

document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
