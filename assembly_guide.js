// KLANN V13 - Guia de armado paso a paso sincronizada con el visor 3D.
// Usa los ganchos publicos window.KLANN (API) y window.KLANN_PARTS (piezas), y window.__klannGuideTick (bucle).

const STORE_KEY = 'klann_v13_guia_armado';

// ---------------------------------------------------------------- pasos
const STEPS = [
  {
    title: 'Preparación de piezas y motores N20 (6 V)',
    show: ['motores'], hl: ['motores'],
    cam: { pos: [80, 92, 118], tgt: [0, 48, 0] },
    parts: [['motores', '2× motorreductor N20 6 V 30:1']],
    extra: [['#e2e8f0', 'Rayos Ø2.0 mm (ejes)'], ['#fbbf24', 'Cerámico 100 nF (104) ×2'], ['#ebeae4', 'Conector JST-XH-2P hembra ×2']],
    text: [
      'Repasa todos los agujeros de eje con broca o lima hasta que el rayo de Ø2.0 mm entre sin forzar y sin rebabas.',
      'Suelda un cerámico 100 nF (104) directo en los dos bornes de cada motor, con las patas lo más cortas posible.',
      'Suelda los cables de cada motor a su conector JST-XH-2P hembra (rojo = +, negro = −).',
    ],
    alerts: [['warn', 'No calientes el motor más de 3 s por borne: el imán y las escobillas se dañan.']],
    checks: ['Ejes Ø2.0 mm repasados sin rebabas', '100 nF soldado en el motor izquierdo', '100 nF soldado en el motor derecho', 'JST-XH-2P en ambos motores'],
  },
  {
    title: 'Núcleo central y motores',
    show: ['chasis', 'motores'], hl: ['chasis', 'motores'],
    cam: { pos: [140, 112, 150], tgt: [0, 46, 0] },
    parts: [['chasis', 'Bastidor / base del núcleo central'], ['motores', '2× N20 con abrazadera']],
    text: [
      'Coloca la base, la cubierta de motores y la bandeja superior del núcleo.',
      'Monta los dos N20 en el bloque central, espalda con espalda, con los ejes saliendo hacia los costados (izquierda y derecha).',
      'Fija cada motor con su abrazadera; el eje debe quedar centrado en el agujero del piñón.',
    ],
    alerts: [['warn', 'Los dos ejes deben quedar coaxiales: si un motor queda inclinado, el piñón 16T roza el 24T.']],
    checks: ['Base, cubierta y bandeja colocadas', 'Ambos N20 alineados hacia los costados', 'Abrazaderas apretadas sin deformar el motor'],
  },
  {
    title: 'Tren de engranajes internos',
    show: ['chasis', 'motores', 'paredes', 'pinon', 'engranajes', 'ejes'], hl: ['pinon', 'engranajes', 'paredes'],
    cam: { pos: [35, 72, -112], tgt: [0, 52, -40] }, xray: true,
    parts: [['pinon', 'Piñón N20 16T (×2)'], ['engranajes', 'Engranaje 24T (×4)'], ['paredes', 'Paredes de celosía (×4)'], ['ejes', 'Rayos Ø2.0 mm y separadores']],
    text: [
      'Calza el piñón 16T a presión en el eje de cada motor.',
      'Coloca los dos engranajes 24T de cada lado en sus ejes delantero y trasero, engranando con el piñón.',
      'Cierra con las paredes de celosía interiores y exteriores y pasa los rayos/separadores que las unen.',
    ],
    alerts: [['warn', 'Prueba mecánica #1: gira a mano cada lado. Debe girar suave, sin puntos duros ni saltos de diente.']],
    checks: ['Piñones 16T calzados', '4 engranajes 24T engranados', 'Paredes de celosía cerradas', 'Prueba #1: giro suave en ambos lados'],
  },
  {
    title: 'Manivelas y sincronización de fase (180°)',
    show: ['chasis', 'motores', 'paredes', 'pinon', 'engranajes', 'ejes', 'manivelas'], hl: ['manivelas'],
    cam: { pos: [0, 58, 205], tgt: [0, 44, 0] },
    parts: [['manivelas', 'Manivelas (×8)']],
    text: [
      'Monta las manivelas en los ejes de los engranajes 24T (doble D).',
      'En cada lado, la manivela delantera y la trasera quedan desfasadas 180°: cuando una apunta arriba, la otra apunta abajo.',
      'Repite en el lado contrario como espejo; así siempre hay 4 patas en apoyo (trípode alternado).',
    ],
    alerts: [['crit', 'Si dos manivelas del mismo lado quedan en fase (0°), la araña cojea y pierde velocidad. Revisa los 180° antes de seguir.']],
    checks: ['Manivelas lado izquierdo a 180°', 'Manivelas lado derecho a 180°'],
  },
  {
    title: 'Ensamblaje de las 8 patas Klann',
    show: ['chasis', 'motores', 'paredes', 'pinon', 'engranajes', 'ejes', 'manivelas', 'balancines', 'bielas', 'patas', 'pasadores'],
    hl: ['balancines', 'bielas', 'patas', 'pasadores'],
    cam: { pos: [170, 125, 175], tgt: [0, 44, 0] },
    parts: [['balancines', 'Balancines superior e inferior'], ['bielas', 'Bielas acopladoras (×8)'], ['patas', 'Patas Klann (×8, rojas / verdes alternadas)'], ['pasadores', 'Pasadores Ø2.0 mm + anillos de retención']],
    text: [
      'Lado izquierdo: balancín inferior, biela acopladora desde la manivela, pata y balancín superior.',
      'Alterna los colores de pata como en el visor (fase 0° / 180°) y une cada articulación con su pasador.',
      'Cierra cada pasador con su anillo de retención; repite el lado derecho como espejo.',
    ],
    alerts: [['warn', 'Prueba mecánica #2: da una vuelta completa a cada lado. Ninguna pata debe chocar con otra ni con el chasis.']],
    checks: ['4 patas del lado izquierdo', '4 patas del lado derecho (espejo)', 'Anillos de retención en todos los pasadores', 'Prueba #2: vuelta completa sin choques'],
  },
  {
    title: 'Soldadura de la PCB KLANN V13 (LiPo 3S)',
    show: ['pcb'], hl: ['pcb'], explode: false,
    cam: { pos: [0, 175, 42], tgt: [0, 76, 0] },
    parts: [['pcb', 'PCB KLANN V13 (88 × 32 mm, 1 cara)']],
    extra: [['#f59e0b', 'SMD cara de cobre: R1, R2, R3, C1, C3'], ['#e2e8f0', 'Puentes W1, W2, W3'], ['#111827', 'THT: F1, C4, D1, C2, J_SW, J_OLED, 2× JST-XH'], ['#facc15', 'Coleta XT30 en J_BAT']],
    text: [
      '1) Cara de cobre: suelda primero los 5 SMD (R1, R2, R3, C1, C3).',
      '2) Puentes de señal W1, W2 y W3 con alambre aislado recto.',
      '3) THT de arriba: F1 (o fusible aéreo 3 A), C4 (+ a la izquierda), D1 1N5819 (banda K a la izquierda), C2 (+ abajo), J_SW, J_OLED y 2× JST-XH-2P.',
      '4) Tiras hembra para U1 y U2. 5) Coleta XT30 en J_BAT: − a la izquierda, + a la derecha.',
    ],
    alerts: [['crit', 'Ajusta el buck U5 (MP1584) a 5.00 V en banco ANTES de soldarlo a la placa.'], ['warn', 'Respeta la polaridad de C2, C4 y D1: al revés se dañan con 12.6 V.']],
    checks: ['5 SMD en cara de cobre', 'Puentes W1–W3', 'THT superiores (F1, C4, D1, C2, conectores)', 'Tiras hembra de U1 y U2', 'U5 ajustado a 5.00 V antes de soldar', 'XT30 en J_BAT (− izq., + der.)'],
  },
  {
    title: 'Prueba "sin humo" (6 puntos)',
    show: ['pcb'], hl: ['pcb'],
    cam: { pos: [25, 150, 85], tgt: [0, 76, 0] },
    parts: [['pcb', 'PCB V13 soldada, sin módulos al inicio']],
    text: [
      'Haz las pruebas en orden con el multímetro y una fuente limitada en corriente. No sigas si un punto falla.',
    ],
    alerts: [['crit', 'Nunca conectes la LiPo directa hasta pasar los 6 puntos.']],
    checks: [
      'ABIERTO: VM–GND, V5–GND y 3V3–GND',
      'CONTINUIDAD: GND en estrella (J_BAT−, C2−, U2.GND_a, U1.GND) y los 3 puentes',
      '4.7–4.8 V en C4 con fuente 12 V limitada a 100 mA (solo U5)',
      'Consumo < 150 mA con U1, U2 y U3, sin motores',
      'D1 bloquea: con J_SW abierto y USB conectado, VM = 0 V',
      'Bus I2C en reposo: SDA y SCL = 3.3 V (nunca 5 V)',
    ],
  },
  {
    title: 'Montaje final y primer encendido (3S)',
    show: ['*'], hl: ['pcb', 'lipo', 'oled', 'cap'],
    cam: { pos: [175, 128, 150], tgt: [0, 58, 0] },
    parts: [['pcb', 'PCB V13 con módulos'], ['lipo', 'LiPo 3S con XT30'], ['oled', 'OLED 0.96" (0x3C)']],
    text: [
      'Fija la PCB en los 4 pasadores (D2.4 mm) y los 4 tornillos M2.',
      'Pega el GY-521 plano y paralelo a los ejes X/Y del chasis.',
      'Conecta J_MOT_R (arriba), J_MOT_L (abajo), J_OLED (SCL, SDA, GND, 3V3), J_SW y por último la LiPo 3S.',
      'Firmware: divisor 100k / 22k (factor 5.5455) y duty_max = 6.0 / vbat (≤ 48–50 % a 12.6 V).',
    ],
    alerts: [['warn', 'Primer arranque con las patas en el aire y duty bajo; sube la velocidad solo si todo gira bien.']],
    checks: ['PCB fijada (4 pasadores + 4 M2)', 'GY-521 plano y alineado X/Y', 'J_MOT_R, J_MOT_L, J_OLED y J_SW conectados', 'Firmware con factor 5.5455 y duty_max', 'Primer encendido correcto'],
  },
];

// ---------------------------------------------------------------- estado guardado
let saved = { step: 0, checks: {} };
try { saved = Object.assign(saved, JSON.parse(localStorage.getItem(STORE_KEY) || '{}')); } catch (e) { /* sin almacenamiento */ }
const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(saved)); } catch (e) { /* sin almacenamiento */ } };

// ---------------------------------------------------------------- UI
const panel = document.createElement('aside');
panel.id = 'guide-panel';
panel.innerHTML = `
  <div class="g-head">
    <div class="g-kicker">GUÍA DE ARMADO • KLANN V13</div>
    <div class="g-title"><span id="g-num"></span><span id="g-title"></span></div>
    <div class="g-progress"><div id="g-bar"></div></div>
    <div class="g-meta"><span id="g-step-of"></span><span id="g-check-of"></span></div>
  </div>
  <ol class="g-timeline" id="g-timeline"></ol>
  <div class="g-body" id="g-body"></div>
  <div class="g-nav">
    <button id="g-prev" class="g-btn">◀ Anterior</button>
    <button id="g-next" class="g-btn g-primary">Siguiente ▶</button>
  </div>`;
document.body.appendChild(panel);

const tools = document.createElement('div');
tools.id = 'guide-tools';
tools.innerHTML = `
  <button id="g-xray" class="g-tool">👁 Rayos X del chasis</button>
  <button id="g-explode" class="g-tool">💥 Vista explosionada</button>
  <button id="g-cam" class="g-tool">🎥 Encuadrar paso</button>`;
document.body.appendChild(tools);

const timeline = panel.querySelector('#g-timeline');
STEPS.forEach((s, i) => {
  const li = document.createElement('li');
  li.innerHTML = `<button data-step="${i}" title="${s.title}">${i + 1}</button>`;
  timeline.appendChild(li);
});

// ---------------------------------------------------------------- grupos 3D
let A = null;            // window.KLANN
const G = {};            // grupo -> [Object3D]
const FIT = new Map();   // objetos que la cinematica recoloca cada cuadro -> eje de encaje
let groupsReady = false;
const add = (k, o) => { if (o) (G[k] = G[k] || []).push(o); };

function buildGroups(P) {
  if (groupsReady || !A || !P) return;
  add('chasis', P.baseM); add('chasis', P.deckM); add('chasis', P.trayM);
  add('lipo', P.lipoGrp); add('cap', P.capGrp); add('oled', P.oledGrp); add('pcb', P.pcbRoot);
  for (const it of A.explodeZItems) { FIT.set(it.obj, ['z', 1]); if (it.dzMax === 46) add('pcb', it.obj); }
  for (const it of A.explodeYItems) FIT.set(it.obj, ['y', it.yS]);
  for (const r of [...A.wallRigs, ...A.gearRigs]) FIT.set(r.mesh, ['z', 1]);
  for (const lr of A.legRigs) for (const o of [lr.crk, lr.lowR, lr.coup, lr.leg, lr.upR, ...Object.values(lr.pins)]) FIT.set(o, ['z', 1]);
  for (const it of A.explodeYItems) add(it.dyMax === 8 ? 'motores' : 'engranajes', it.obj);
  for (const w of A.wallRigs) add('paredes', w.mesh);
  for (const g of A.gearRigs) add(g.mesh.material === A.matPinion ? 'pinon' : 'engranajes', g.mesh);
  const legPins = new Set();
  for (const lr of A.legRigs) {
    add('manivelas', lr.crk); add('balancines', lr.upR); add('balancines', lr.lowR);
    add('bielas', lr.coup); add('patas', lr.leg);
    for (const p of Object.values(lr.pins)) { add('pasadores', p); legPins.add(p); }
  }
  for (const n of A.capNodes) if (!legPins.has(n)) add(n.isMesh ? 'chasis' : 'ejes', n);
  const tagged = new Set(Object.values(G).flat());
  for (const c of A.robotRoot.children) if (!tagged.has(c)) add('otros', c);
  groupsReady = true;
  renderParts();
  if (on) applyStep(true);
}

function groupColor(k) {
  for (const o of G[k] || []) {
    let col = null;
    o.traverse(m => { if (!col && m.isMesh && m.material && m.material.color) col = m.material.color; });
    if (col) return '#' + col.getHexString();
  }
  return '#94a3b8';
}

// ---------------------------------------------------------------- resaltado
let hlMeshes = [];
function clearHighlight() {
  for (const m of hlMeshes) if (m.userData.gOrigMat) { m.material = m.userData.gOrigMat; delete m.userData.gOrigMat; }
  hlMeshes = [];
}
function setHighlight(keys) {
  clearHighlight();
  for (const k of keys) for (const o of G[k] || []) o.traverse(m => {
    if (!m.isMesh || !m.material || !m.material.emissive || m.userData.gOrigMat) return;
    m.userData.gOrigMat = m.material;
    const c = m.material.clone();
    c.emissive = new A.THREE.Color(0x38bdf8);
    c.emissiveIntensity = 0.3;
    m.material = c; hlMeshes.push(m);
  });
}

// ---------------------------------------------------------------- modo guia
let on = false, cur = Math.min(Math.max(saved.step | 0, 0), STEPS.length - 1);
let camAnim = null, fitT = 1, stepT = 0, prev = null;

function visibleSet(s) { return s.show.includes('*') ? null : new Set(s.show); }

function applyStep(keepCam) {
  if (!A) return;
  const s = STEPS[cur];
  if (groupsReady) setHighlight(s.hl);
  if (s.xray !== undefined && A.isXray() !== s.xray) A.applyXray(s.xray);
  if (A.getExplode() > 0.05) A.setExplode(0);
  if (!keepCam) frameStep();
  stepT = 0; fitT = 0;
  renderStep();
  saved.step = cur; save();
}

function frameStep() {
  const s = STEPS[cur];
  const T = A.THREE;
  const t0 = A.controls.target.clone(), t1 = new T.Vector3(...s.cam.tgt);
  const s0 = new T.Spherical().setFromVector3(A.camera.position.clone().sub(t0));
  const s1 = new T.Spherical().setFromVector3(new T.Vector3(...s.cam.pos).sub(t1));
  let dth = s1.theta - s0.theta;
  while (dth > Math.PI) dth -= 2 * Math.PI;
  while (dth < -Math.PI) dth += 2 * Math.PI;
  camAnim = { t0, t1, s0, s1, dth, start: performance.now() };
}

window.__klannGuideTick = (dt, now) => {
  if (!on || !groupsReady) return;
  const s = STEPS[cur];
  const vis = visibleSet(s);
  for (const [k, list] of Object.entries(G)) {
    const v = vis === null ? true : vis.has(k);
    for (const o of list) o.visible = v;
  }
  A.trailsGroup.visible = false; A.limitGroup.visible = false;
  for (const lr of A.legRigs) lr.ring.visible = false;
  // encaje suave: las piezas del paso bajan / entran a su posicion en ~0.9 s
  stepT += dt; fitT = Math.min(1, stepT / 0.9);
  const off = (1 - (1 - Math.pow(1 - fitT, 3))) * 14;
  if (off > 0.01) for (const k of s.hl) for (const o of G[k] || []) {
    const f = FIT.get(o);
    if (f) o.position[f[0]] += f[1] * off * (f[0] === 'y' ? 0.6 : 1);
  }
  const pulse = 0.1 + 0.2 * (0.5 + 0.5 * Math.sin(now / 260));
  for (const m of hlMeshes) m.material.emissiveIntensity = pulse;
  if (camAnim) {
    // orbita alrededor del objetivo (nunca atraviesa la arana)
    const k = Math.min(1, (performance.now() - camAnim.start) / 1100);
    const e = k < 0.5 ? 4 * k ** 3 : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const { s0, s1 } = camAnim;
    A.controls.target.lerpVectors(camAnim.t0, camAnim.t1, e);
    const sp = new A.THREE.Spherical(s0.radius + (s1.radius - s0.radius) * e, s0.phi + (s1.phi - s0.phi) * e, s0.theta + camAnim.dth * e);
    A.camera.position.setFromSpherical(sp).add(A.controls.target);
    if (k >= 1) camAnim = null;
  }
};

function enter() {
  if (on || !A) return;
  on = true; window.__klannGuideOn = true;
  prev = { walking: A.getWalking(), drive: A.getDrive(), xray: A.isXray(), trails: A.trailsGroup.visible, limit: A.limitGroup.visible };
  A.setActiveTab('3d');
  A.setDriveCmd('STOP'); A.setWalking(false);
  document.body.classList.add('guide-on');
  setTabs('guide');
  applyStep(false);
}
function exit(tab) {
  if (!on) return;
  on = false; window.__klannGuideOn = false;
  clearHighlight();
  for (const list of Object.values(G)) for (const o of list) o.visible = true;
  if (prev) {
    A.trailsGroup.visible = prev.trails; A.limitGroup.visible = prev.limit;
    if (A.isXray() !== prev.xray) A.applyXray(prev.xray);
    A.setWalking(prev.walking); A.setDriveCmd(prev.drive);
  }
  const caps = document.getElementById('chk-caps'); if (caps && !caps.checked) A.capNodes.forEach(n => { n.visible = false; });
  const pcbChk = document.getElementById('chk-pcb'); if (pcbChk && !pcbChk.checked && window.KLANN_PARTS) window.KLANN_PARTS.pcbRoot.visible = false;
  document.body.classList.remove('guide-on');
  setTabs(tab);
}
function setTabs(t) {
  document.getElementById('tab-guide').classList.toggle('active', t === 'guide');
  document.getElementById('tab-3d').classList.toggle('active', t === '3d');
  document.getElementById('tab-pcb').classList.toggle('active', t === 'pcb');
}

// ---------------------------------------------------------------- render del panel
const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function renderParts() { if (on || document.getElementById('g-body').childElementCount) renderStep(); }

function renderStep() {
  const s = STEPS[cur];
  const ck = saved.checks[cur] || [];
  const done = ck.filter(Boolean).length;
  panel.querySelector('#g-num').textContent = `Paso ${cur + 1}`;
  panel.querySelector('#g-title').textContent = s.title;
  panel.querySelector('#g-step-of').textContent = `${cur + 1} de ${STEPS.length}`;
  const totalChecks = STEPS.reduce((n, st) => n + st.checks.length, 0);
  const allDone = Object.entries(saved.checks).reduce((n, [, a]) => n + (a || []).filter(Boolean).length, 0);
  panel.querySelector('#g-check-of').textContent = `${allDone}/${totalChecks} comprobaciones`;
  panel.querySelector('#g-bar').style.width = `${((cur + 1) / STEPS.length) * 100}%`;
  timeline.querySelectorAll('button').forEach((b, i) => {
    const c = saved.checks[i] || [];
    b.classList.toggle('cur', i === cur);
    b.classList.toggle('done', STEPS[i].checks.length > 0 && c.filter(Boolean).length === STEPS[i].checks.length);
  });
  const cards = s.parts.map(([k, lbl]) => `<div class="g-card"><i style="background:${groupColor(k)}"></i>${esc(lbl)}</div>`)
    .concat((s.extra || []).map(([c, lbl]) => `<div class="g-card"><i style="background:${c}"></i>${esc(lbl)}</div>`)).join('');
  const alerts = (s.alerts || []).map(([t, txt]) => `<div class="g-alert ${t}">${t === 'crit' ? '⛔' : '⚠️'} ${esc(txt)}</div>`).join('');
  const checks = s.checks.map((c, i) => `<label class="g-check"><input type="checkbox" data-i="${i}" ${ck[i] ? 'checked' : ''}/> <span>${esc(c)}</span></label>`).join('');
  panel.querySelector('#g-body').innerHTML = `
    <div class="g-sec">Piezas del paso</div><div class="g-cards">${cards}</div>
    <div class="g-sec">Instrucciones</div><ul class="g-text">${s.text.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    ${alerts}
    <div class="g-sec">Checklist <span class="g-cnt">${done}/${s.checks.length}</span></div>${checks}`;
  panel.querySelector('#g-prev').disabled = cur === 0;
  panel.querySelector('#g-next').textContent = cur === STEPS.length - 1 ? 'Volver al paso 1 ↺' : 'Siguiente ▶';
  document.getElementById('g-xray').classList.toggle('active', A ? A.isXray() : false);
  document.getElementById('g-explode').classList.toggle('active', A ? A.getExplode() > 0.5 : false);
}

panel.addEventListener('change', (e) => {
  const i = e.target.dataset && e.target.dataset.i;
  if (i === undefined) return;
  const a = saved.checks[cur] = saved.checks[cur] || [];
  a[+i] = e.target.checked; save(); renderStep();
});
const go = (i) => { cur = (i + STEPS.length) % STEPS.length; applyStep(false); };
panel.querySelector('#g-prev').addEventListener('click', () => { if (cur > 0) go(cur - 1); });
panel.querySelector('#g-next').addEventListener('click', () => go(cur + 1));
timeline.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(+b.dataset.step); });
document.getElementById('g-xray').addEventListener('click', () => { A.applyXray(!A.isXray()); renderStep(); });
document.getElementById('g-explode').addEventListener('click', () => { A.setExplode(A.getExplode() > 0.5 ? 0 : 100); renderStep(); });
document.getElementById('g-cam').addEventListener('click', () => frameStep());
window.addEventListener('keydown', (e) => {
  if (!on || e.target.tagName === 'INPUT') return;
  if (e.key === 'ArrowRight') go(cur + 1);
  if (e.key === 'ArrowLeft' && cur > 0) go(cur - 1);
});

// ---------------------------------------------------------------- arranque
function init() {
  A = window.KLANN;
  document.getElementById('tab-guide').addEventListener('click', enter);
  document.getElementById('tab-3d').addEventListener('click', () => exit('3d'));
  document.getElementById('tab-pcb').addEventListener('click', () => exit('pcb'));
  if (window.KLANN_PARTS) buildGroups(window.KLANN_PARTS);
  window.addEventListener('klann-ready', (e) => buildGroups(e.detail));
  if (location.hash === '#guia') enter();
}
if (window.KLANN) init(); else window.addEventListener('klann-api', init, { once: true });
