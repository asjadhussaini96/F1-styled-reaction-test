// ── DATA ──
const DRIVERS = [
  { num: 1,  name: "Max Verstappen",   team: "Red Bull",    color: "#3671C6", short: "VER" },
  { num: 44, name: "Lewis Hamilton",   team: "Ferrari",     color: "#E8002D", short: "HAM" },
  { num: 16, name: "Charles Leclerc",  team: "Ferrari",     color: "#E8002D", short: "LEC" },
  { num: 63, name: "George Russell",   team: "Mercedes",    color: "#27F4D2", short: "RUS" },
  { num: 4,  name: "Lando Norris",     team: "McLaren",     color: "#FF8000", short: "NOR" },
  { num: 81, name: "Oscar Piastri",    team: "McLaren",     color: "#FF8000", short: "PIA" },
  { num: 14, name: "Fernando Alonso",  team: "Aston Martin",color: "#358C75", short: "ALO" },
  { num: 55, name: "Carlos Sainz",     team: "Williams",    color: "#64C4FF", short: "SAI" },
  { num: 22, name: "Yuki Tsunoda",     team: "VCARB",       color: "#6692FF", short: "TSU" },
  { num: 23, name: "Alex Albon",       team: "Williams",    color: "#64C4FF", short: "ALB" },
  { num: 18, name: "Lance Stroll",     team: "Aston Martin",color: "#358C75", short: "STR" },
  { num: 10, name: "Pierre Gasly",     team: "Alpine",      color: "#FF87BC", short: "GAS" },
];

// ── STATE ──
let user           = null;
let selectedDriver = null;
let attempt        = 0;
let times          = [];
let lightsTimeout  = null;
let goTimeout      = null;
let canClick       = false;
let raceActive     = false;
let histChart      = null;

const MAX_ATTEMPTS = 3;

// Light elements — populated after DOM is ready
let lights = [];

// ── DOM READY ──
document.addEventListener('DOMContentLoaded', () => {
  lights = [
    document.getElementById('l1'),
    document.getElementById('l2'),
    document.getElementById('l3'),
    document.getElementById('l4'),
    document.getElementById('l5'),
  ];

  document.getElementById('email-input')
    .addEventListener('keydown', e => { if (e.key === 'Enter') handleLogin(); });
});

// ════════════════════════════════════
//  STORAGE
// ════════════════════════════════════

function storageKey(email) {
  return 'f1rt_' + email.toLowerCase().replace(/[^a-z0-9]/g, '_');
}

function loadHistory(email) {
  try { return JSON.parse(localStorage.getItem(storageKey(email)) || '[]'); }
  catch { return []; }
}

function saveSession(email, avg) {
  const h = loadHistory(email);
  h.push({
    date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
    avg: Math.round(avg),
  });
  if (h.length > 20) h.splice(0, h.length - 20);
  localStorage.setItem(storageKey(email), JSON.stringify(h));
}

// ════════════════════════════════════
//  LOGIN
// ════════════════════════════════════

function handleLogin() {
  const v = document.getElementById('email-input').value.trim();
  if (!v || !v.includes('@')) {
    document.getElementById('email-input').style.borderColor = '#e10600';
    return;
  }
  user = v;
  document.getElementById('user-tag').innerHTML = `Pilot: <span>${user}</span>`;
  show('select');
  buildGrid();
}

// ════════════════════════════════════
//  DRIVER GRID
// ════════════════════════════════════

function buildGrid() {
  const grid = document.getElementById('drivers-grid');
  grid.innerHTML = '';

  DRIVERS.forEach(d => {
    const card = document.createElement('div');
    card.className = 'driver-card';
    card.innerHTML = `
      <div class="team-dot" style="background:${d.color}"></div>
      <div class="car-num" style="color:${d.color}">${d.num}</div>
      <div class="driver-name">${d.name}</div>
      <div class="team-name">${d.team}</div>`;

    card.onclick = () => {
      document.querySelectorAll('.driver-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedDriver = d;
      document.getElementById('btn-race').disabled = false;
    };

    grid.appendChild(card);
  });
}

// ════════════════════════════════════
//  RACE
// ════════════════════════════════════

function startRace() {
  if (!selectedDriver) return;
  attempt = 0;
  times   = [];
  updatePips();
  drawCar(selectedDriver.color);
  document.getElementById('driver-display').innerHTML =
    `<strong>#${selectedDriver.num} ${selectedDriver.short}</strong> &nbsp;/&nbsp; ${selectedDriver.team}`;
  show('race');
  setTimeout(runAttempt, 600);
}

function runAttempt() {
  clearAllTimeouts();
  resetLights();
  document.getElementById('result-flash').classList.remove('show');
  document.getElementById('race-instr').textContent = 'LIGHTS OUT IMMINENT…';
  document.getElementById('race-instr').style.opacity = '1';
  canClick   = false;
  raceActive = true;

  // Light up one by one, ~1 s apart
  for (let i = 0; i < 5; i++) {
    lightsTimeout = setTimeout(() => {
      lights[i].classList.add('on');

      if (i === 4) {
        // Random delay 200–900 ms after all lights on → lights out
        const delay = 200 + Math.random() * 700;
        goTimeout = setTimeout(() => {
          resetLights();
          canClick   = true;
          raceActive = false;
          document.getElementById('race-instr').textContent = 'CLICK NOW!';
          window._goTime = performance.now();
        }, delay);
      }
    }, 1000 + i * 1000);
  }
}

function handleClick() {
  if (document.getElementById('result-flash').classList.contains('show')) return;

  if (!canClick) {
    if (raceActive) jumpStart();
    return;
  }

  const rt = Math.round(performance.now() - window._goTime);
  canClick = false;
  times.push(rt);

  const isLast = attempt + 1 >= MAX_ATTEMPTS;
  document.getElementById('result-ms').textContent       = rt;
  document.getElementById('result-next-btn').textContent = isLast ? 'SEE RESULTS →' : 'NEXT ATTEMPT →';
  document.getElementById('result-flash').classList.add('show');
  document.getElementById('race-instr').textContent = 'WAITING FOR LIGHTS…';
}

function jumpStart() {
  clearAllTimeouts();
  canClick   = false;
  raceActive = false;
  resetLights();
  document.getElementById('race-instr').textContent = 'JUMP START — wait for lights';
  setTimeout(runAttempt, 2000);
}

function nextAttempt() {
  attempt++;
  document.getElementById('result-flash').classList.remove('show');
  updatePips();
  if (attempt >= MAX_ATTEMPTS) { showResults(); return; }
  setTimeout(runAttempt, 500);
}

function updatePips() {
  const el = document.getElementById('pips');
  el.innerHTML = '';
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    const p = document.createElement('div');
    p.className = 'pip' + (i < attempt ? ' done' : i === attempt ? ' active' : '');
    el.appendChild(p);
  }
}

function resetLights()      { lights.forEach(l => l.classList.remove('on')); }
function clearAllTimeouts() { clearTimeout(lightsTimeout); clearTimeout(goTimeout); }

// ════════════════════════════════════
//  CAR SVG
// ════════════════════════════════════

function drawCar(color) {
  const svg = document.getElementById('car-svg');
  svg.innerHTML = `
    <defs>
      <linearGradient id="body-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${lighten(color, 30)}"/>
        <stop offset="100%" stop-color="${color}"/>
      </linearGradient>
      <linearGradient id="nose-g" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#222"/>
        <stop offset="100%" stop-color="${color}"/>
      </linearGradient>
      <filter id="glow">
        <feGaussianBlur stdDeviation="3" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <!-- shadow -->
    <ellipse cx="170" cy="110" rx="110" ry="10" fill="rgba(0,0,0,.4)"/>
    <!-- rear wing -->
    <rect x="60" y="28" width="120" height="10" rx="2" fill="#111" stroke="#333" stroke-width="1"/>
    <rect x="72" y="24" width="96"  height="6"  rx="1" fill="#222"/>
    <!-- rear tyres -->
    <rect x="54"  y="50" width="32" height="46" rx="14" fill="#1a1a1a" stroke="#333" stroke-width="1.5"/>
    <rect x="154" y="50" width="32" height="46" rx="14" fill="#1a1a1a" stroke="#333" stroke-width="1.5"/>
    <!-- main body -->
    <path d="M88 38 L92 28 L148 28 L152 38 L158 90 L152 98 L88 98 L82 90 Z" fill="url(#body-g)" rx="4"/>
    <!-- cockpit -->
    <ellipse cx="120" cy="66" rx="18" ry="22" fill="#0a0a0a"/>
    <ellipse cx="120" cy="62" rx="12" ry="14" fill="#0d0d0d" stroke="#222" stroke-width="1"/>
    <!-- visor -->
    <ellipse cx="120" cy="56" rx="9" ry="7" fill="#1a3a6a" opacity=".9"/>
    <!-- halo -->
    <path d="M106 55 Q120 50 134 55" stroke="#888" stroke-width="3" fill="none" stroke-linecap="round"/>
    <!-- sidepods -->
    <path d="M82 56 Q70 58 66 74 Q68 86 80 88 L88 88 L88 54 Z" fill="${darken(color, 20)}"/>
    <path d="M158 56 Q170 58 174 74 Q172 86 160 88 L152 88 L152 54 Z" fill="${darken(color, 20)}"/>
    <!-- sidepod vents -->
    <line x1="73" y1="64" x2="80" y2="64" stroke="#333" stroke-width="1.5"/>
    <line x1="73" y1="69" x2="80" y2="69" stroke="#333" stroke-width="1.5"/>
    <line x1="73" y1="74" x2="80" y2="74" stroke="#333" stroke-width="1.5"/>
    <line x1="160" y1="64" x2="167" y2="64" stroke="#333" stroke-width="1.5"/>
    <line x1="160" y1="69" x2="167" y2="69" stroke="#333" stroke-width="1.5"/>
    <line x1="160" y1="74" x2="167" y2="74" stroke="#333" stroke-width="1.5"/>
    <!-- nose -->
    <path d="M108 28 L132 28 L128 8 L112 8 Z" fill="url(#nose-g)"/>
    <path d="M116 8 L124 8 L122 2 L118 2 Z" fill="#111"/>
    <!-- front wing -->
    <rect x="94" y="12" width="52" height="6" rx="2" fill="#111" stroke="#333" stroke-width="1"/>
    <rect x="86" y="16" width="68" height="4" rx="1" fill="#1a1a1a"/>
    <!-- front tyres -->
    <rect x="82"  y="12" width="22" height="30" rx="9" fill="#1a1a1a" stroke="#333" stroke-width="1.5"/>
    <rect x="136" y="12" width="22" height="30" rx="9" fill="#1a1a1a" stroke="#333" stroke-width="1.5"/>
    <!-- tyre logo -->
    <text x="70"  y="38" font-size="5" fill="#555" font-family="Arial" transform="rotate(-90 70 38)">PIRELLI</text>
    <text x="170" y="38" font-size="5" fill="#555" font-family="Arial" transform="rotate(90 170 38)">PIRELLI</text>
    <!-- number plate -->
    <rect x="108" y="82" width="24" height="12" rx="2" fill="rgba(0,0,0,.5)"/>
    <text x="120" y="91" text-anchor="middle" font-family="'Orbitron',monospace" font-size="8" font-weight="900" fill="${color}">${selectedDriver.num}</text>
    <!-- DRS glow -->
    <rect x="88" y="95" width="64" height="3" rx="1" fill="${color}" opacity=".4" filter="url(#glow)"/>
  `;
}

function lighten(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16)        + amt);
  const g = Math.min(255, ((n >> 8) & 0xff) + amt);
  const b = Math.min(255, (n & 0xff)        + amt);
  return `rgb(${r},${g},${b})`;
}
function darken(hex, amt) { return lighten(hex, -amt); }

// ════════════════════════════════════
//  RESULTS
// ════════════════════════════════════

function showResults() {
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  saveSession(user, avg);

  // Colour-code average
  const avgEl = document.getElementById('avg-num');
  avgEl.textContent = Math.round(avg);
  avgEl.className   = 'avg-num ' + (avg < 200 ? 'green' : avg < 280 ? 'yellow' : 'red');

  // Rank label
  const rank =
    avg < 150 ? "Superhuman — are you sure you didn't jump the lights?" :
    avg < 200 ? "🏆 Elite — F1 driver level"                            :
    avg < 250 ? "🟡 Strong — well above average"                        :
    avg < 300 ? "Average human reaction time"                           :
               "Needs warming up — try again";
  document.getElementById('rank-label').innerHTML = `<strong>${rank}</strong>`;

  // Per-run splits
  const best = Math.min(...times);
  document.getElementById('splits').innerHTML = times.map((t, i) =>
    `<div class="split-item">
       <div class="split-val" style="color:${t === best ? '#00d4aa' : '#f0f0f0'}">${t}</div>
       <div class="split-lbl">RUN ${i + 1}</div>
     </div>`
  ).join('');

  // History chart
  const history = loadHistory(user);
  const ctx     = document.getElementById('history-chart').getContext('2d');
  if (histChart) histChart.destroy();
  histChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: history.map(h => h.date),
      datasets: [{
        data:               history.map(h => h.avg),
        borderColor:        '#e10600',
        backgroundColor:    'rgba(225,6,0,.08)',
        borderWidth:        2,
        pointBackgroundColor: '#e10600',
        pointRadius:        4,
        pointHoverRadius:   6,
        tension:            0.35,
        fill:               true,
      }],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#111',
          borderColor:     '#2a2a2a',
          borderWidth:     1,
          titleColor:      '#666',
          bodyColor:       '#f0f0f0',
          callbacks: { label: ctx => `${ctx.parsed.y} ms` },
        },
      },
      scales: {
        x: { grid: { color: '#1a1a1a' }, ticks: { color: '#555', font: { size: 10 } } },
        y: {
          grid: { color: '#1a1a1a' },
          ticks: { color: '#555', font: { size: 10 }, callback: v => v + 'ms' },
          suggestedMin: 100,
          suggestedMax: 400,
        },
      },
    },
  });

  show('results');
}

function goSelect() { clearAllTimeouts(); show('select'); }

// ════════════════════════════════════
//  SCREEN SWITCH
// ════════════════════════════════════

function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}
