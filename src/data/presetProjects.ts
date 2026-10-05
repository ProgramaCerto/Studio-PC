import { Project } from '../types';

export const PRESET_PROJECTS: Project[] = [
  {
    id: '1028394851',
    title: 'Dashboard Analítico Moderno',
    description: 'Painel executivo com gráficos interativos em Canvas, estatísticas em tempo real e tema escuro elegante.',
    author: 'Equipe WebCode',
    createdAt: '2026-07-01',
    updatedAt: '2026-07-28',
    tags: ['Dashboard', 'Canvas', 'CSS Grid', 'Interativo'],
    likes: 842,
    views: 3250,
    instructions: 'Clique nos botões de filtro no topo para atualizar os dados do gráfico em tempo real.',
    notes: 'Construído com HTML5, CSS customizado com variáveis e JavaScript puro com renderização em Canvas.',
    files: [
      {
        id: 'html-1',
        name: 'index.html',
        language: 'html',
        content: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dashboard Analítico Executivo</title>
  <link rel="stylesheet" href="style.css">
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;800&display=swap" rel="stylesheet">
</head>
<body>
  <div class="app-layout">
    <!-- Sidebar -->
    <aside class="sidebar">
      <div class="brand">
        <div class="logo-icon">⚡</div>
        <span>Nexus Analytics</span>
      </div>
      <nav class="nav-menu">
        <a href="#" class="nav-item active">📊 Visão Geral</a>
        <a href="#" class="nav-item">📈 Métricas</a>
        <a href="#" class="nav-item">👥 Usuários</a>
        <a href="#" class="nav-item">⚙️ Configurações</a>
      </nav>
    </aside>

    <!-- Content Area -->
    <main class="main-content">
      <header class="top-header">
        <div>
          <h1>Painel Executivo</h1>
          <p class="subtitle">Acompanhamento de desempenho e tráfego em tempo real</p>
        </div>
        <div class="time-filter">
          <button class="filter-btn active" onclick="updateData('24h')">24h</button>
          <button class="filter-btn" onclick="updateData('7d')">7 Dias</button>
          <button class="filter-btn" onclick="updateData('30d')">30 Dias</button>
        </div>
      </header>

      <!-- Metric Cards Grid -->
      <section class="cards-grid">
        <div class="metric-card">
          <span class="card-label">Receita Total</span>
          <div class="card-value" id="valRevenue">R$ 128.450</div>
          <span class="card-trend trend-up">▲ +14.8% este mês</span>
        </div>
        <div class="metric-card">
          <span class="card-label">Usuários Ativos</span>
          <div class="card-value" id="valUsers">24.890</div>
          <span class="card-trend trend-up">▲ +8.2% este mês</span>
        </div>
        <div class="metric-card">
          <span class="card-label">Taxa de Conversão</span>
          <div class="card-value" id="valConversion">3.64%</div>
          <span class="card-trend trend-down">▼ -0.4% este mês</span>
        </div>
        <div class="metric-card">
          <span class="card-label">Tempo Médio na Página</span>
          <div class="card-value" id="valTime">4m 12s</div>
          <span class="card-trend trend-up">▲ +12.5% este mês</span>
        </div>
      </section>

      <!-- Chart Section -->
      <section class="chart-section">
        <div class="chart-header">
          <h3>Evolução de Tráfego e Requisições</h3>
          <span class="live-indicator"><span class="dot"></span> Ao Vivo</span>
        </div>
        <div class="canvas-wrapper">
          <canvas id="analyticsChart" width="800" height="320"></canvas>
        </div>
      </section>
    </main>
  </div>

  <script src="script.js"></script>
</body>
</html>`,
      },
      {
        id: 'css-1',
        name: 'style.css',
        language: 'css',
        content: `/* Reset & Dark Theme Styling */
:root {
  --bg-primary: #0F172A;
  --bg-secondary: #1E293B;
  --bg-card: #334155;
  --accent: #38BDF8;
  --accent-hover: #0EA5E9;
  --text-main: #F8FAFC;
  --text-muted: #94A3B8;
  --border-color: #334155;
  --success: #10B981;
  --danger: #EF4444;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: 'Plus Jakarta Sans', sans-serif;
  background-color: var(--bg-primary);
  color: var(--text-main);
  min-height: 100vh;
}

.app-layout {
  display: flex;
  min-height: 100vh;
}

/* Sidebar */
.sidebar {
  width: 240px;
  background-color: var(--bg-secondary);
  border-right: 1px solid var(--border-color);
  padding: 24px;
  display: flex;
  flex-direction: column;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 18px;
  font-weight: 800;
  color: var(--text-main);
  margin-bottom: 32px;
}

.logo-icon {
  width: 36px;
  height: 36px;
  background: linear-gradient(135deg, #38BDF8, #818CF8);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.nav-menu {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.nav-item {
  color: var(--text-muted);
  text-decoration: none;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.2s;
}

.nav-item:hover, .nav-item.active {
  background-color: var(--border-color);
  color: var(--accent);
}

/* Main Content */
.main-content {
  flex: 1;
  padding: 32px;
  overflow-y: auto;
}

.top-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 28px;
}

h1 {
  font-size: 24px;
  font-weight: 800;
}

.subtitle {
  color: var(--text-muted);
  font-size: 13px;
  margin-top: 4px;
}

.time-filter {
  display: flex;
  background-color: var(--bg-secondary);
  padding: 4px;
  border-radius: 10px;
  border: 1px solid var(--border-color);
}

.filter-btn {
  background: none;
  border: none;
  color: var(--text-muted);
  padding: 6px 14px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.filter-btn.active {
  background-color: var(--accent);
  color: var(--bg-primary);
}

/* Metric Cards */
.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 20px;
  margin-bottom: 28px;
}

.metric-card {
  background-color: var(--bg-secondary);
  border: 1px solid var(--border-color);
  padding: 20px;
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.card-label {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.card-value {
  font-size: 24px;
  font-weight: 800;
  margin: 10px 0 6px 0;
}

.card-trend {
  font-size: 12px;
  font-weight: 600;
}

.trend-up { color: var(--success); }
.trend-down { color: var(--danger); }

/* Chart Area */
.chart-section {
  background-color: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 16px;
  padding: 24px;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.chart-header h3 {
  font-size: 16px;
  font-weight: 700;
}

.live-indicator {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--success);
  font-weight: 600;
}

.dot {
  width: 8px;
  height: 8px;
  background-color: var(--success);
  border-radius: 50%;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(1.3); }
  100% { opacity: 1; transform: scale(1); }
}

.canvas-wrapper {
  width: 100%;
}

canvas {
  width: 100%;
  height: 280px;
  display: block;
}`,
      },
      {
        id: 'js-1',
        name: 'script.js',
        language: 'javascript',
        content: `// Interactive Canvas Chart Logic
const canvas = document.getElementById('analyticsChart');
const ctx = canvas.getContext('2d');

// DPR setup for sharp rendering
const dpr = window.devicePixelRatio || 1;
canvas.width = canvas.parentElement.clientWidth * dpr;
canvas.height = 280 * dpr;
ctx.scale(dpr, dpr);

let dataPoints = [35, 42, 28, 65, 50, 78, 92, 85, 95, 110, 105, 128];
let targetPoints = [...dataPoints];
let currentPoints = [...dataPoints];

function drawChart() {
  const width = canvas.width / dpr;
  const height = 280;
  const padding = 40;

  ctx.clearRect(0, 0, width, height);

  // Background Grid Lines
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let y = padding; y <= height - padding; y += (height - 2 * padding) / 4) {
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
  }
  ctx.stroke();

  // Smooth Curve Construction
  const xStep = (width - 2 * padding) / (currentPoints.length - 1);
  const maxVal = Math.max(...currentPoints, 150);

  ctx.beginPath();
  const getX = (i) => padding + i * xStep;
  const getY = (val) => height - padding - (val / maxVal) * (height - 2 * padding);

  ctx.moveTo(getX(0), getY(currentPoints[0]));

  for (let i = 0; i < currentPoints.length - 1; i++) {
    const x1 = getX(i);
    const y1 = getY(currentPoints[i]);
    const x2 = getX(i + 1);
    const y2 = getY(currentPoints[i + 1]);
    const xc = (x1 + x2) / 2;
    const yc = (y1 + y2) / 2;
    ctx.quadraticCurveTo(x1, y1, xc, yc);
  }
  ctx.lineTo(getX(currentPoints.length - 1), getY(currentPoints[currentPoints.length - 1]));

  // Stroke Gradient
  const strokeGradient = ctx.createLinearGradient(0, 0, width, 0);
  strokeGradient.addColorStop(0, '#38BDF8');
  strokeGradient.addColorStop(1, '#818CF8');

  ctx.strokeStyle = strokeGradient;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Area Fill Gradient
  const fillGradient = ctx.createLinearGradient(0, padding, 0, height - padding);
  fillGradient.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
  fillGradient.addColorStop(1, 'rgba(56, 189, 248, 0.0)');

  ctx.lineTo(getX(currentPoints.length - 1), height - padding);
  ctx.lineTo(getX(0), height - padding);
  ctx.closePath();
  ctx.fillStyle = fillGradient;
  ctx.fill();

  // Draw Glowing Data Points
  currentPoints.forEach((val, i) => {
    const x = getX(i);
    const y = getY(val);

    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

function animatePoints() {
  let changed = false;
  for (let i = 0; i < currentPoints.length; i++) {
    const diff = targetPoints[i] - currentPoints[i];
    if (Math.abs(diff) > 0.1) {
      currentPoints[i] += diff * 0.1;
      changed = true;
    } else {
      currentPoints[i] = targetPoints[i];
    }
  }
  drawChart();
  if (changed) requestAnimationFrame(animatePoints);
}

function updateData(filter) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');

  if (filter === '24h') {
    targetPoints = [40, 55, 30, 80, 60, 90, 110, 95, 120, 140, 130, 150];
    document.getElementById('valRevenue').innerText = 'R$ 42.180';
    document.getElementById('valUsers').innerText = '8.120';
  } else if (filter === '7d') {
    targetPoints = [120, 100, 140, 110, 160, 180, 195, 210, 200, 240, 230, 260];
    document.getElementById('valRevenue').innerText = 'R$ 310.900';
    document.getElementById('valUsers').innerText = '64.300';
  } else {
    targetPoints = [35, 42, 28, 65, 50, 78, 92, 85, 95, 110, 105, 128];
    document.getElementById('valRevenue').innerText = 'R$ 128.450';
    document.getElementById('valUsers').innerText = '24.890';
  }

  animatePoints();
}

drawChart();`,
      },
    ],
  },
  {
    id: '2948201948',
    title: 'Simulador de Física & Constelação de Partículas',
    description: 'Animação de rede neural interativa em Canvas com detecção de proximidade do cursor.',
    author: 'Equipe WebCode',
    createdAt: '2026-07-10',
    updatedAt: '2026-07-28',
    tags: ['Canvas', 'Matemática', 'Animação', 'Interactive'],
    likes: 612,
    views: 2800,
    instructions: 'Mova o cursor do mouse sobre a tela para conectar interativamente as partículas com feixes de luz.',
    files: [
      {
        id: 'p-html',
        name: 'index.html',
        language: 'html',
        content: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Constelação de Partículas Interativa</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="overlay-info">
    <h2>Matriz de Partículas Interativa</h2>
    <p>Mova o mouse para interagir com o campo de força e vetor de energia.</p>
  </div>
  <canvas id="particleCanvas"></canvas>
  <script src="script.js"></script>
</body>
</html>`,
      },
      {
        id: 'p-css',
        name: 'style.css',
        language: 'css',
        content: `* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  background-color: #0B0F19;
  color: #F3F4F6;
  font-family: system-ui, -apple-system, sans-serif;
  overflow: hidden;
  height: 100vh;
}

.overlay-info {
  position: absolute;
  top: 24px;
  left: 24px;
  z-index: 10;
  background: rgba(17, 24, 39, 0.7);
  backdrop-filter: blur(12px);
  padding: 16px 24px;
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

h2 {
  font-size: 16px;
  font-weight: 700;
  color: #60A5FA;
  margin-bottom: 4px;
}

p {
  font-size: 12px;
  color: #9CA3AF;
}

canvas {
  display: block;
  width: 100vw;
  height: 100vh;
}`,
      },
      {
        id: 'p-js',
        name: 'script.js',
        language: 'javascript',
        content: `const canvas = document.getElementById('particleCanvas');
const ctx = canvas.getContext('2d');

let width = canvas.width = window.innerWidth;
let height = canvas.height = window.innerHeight;

const particles = [];
const particleCount = 80;
const mouse = { x: null, y: null, radius: 150 };

window.addEventListener('mousemove', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});

window.addEventListener('resize', () => {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
});

class Particle {
  constructor() {
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    this.vx = (Math.random() - 0.5) * 1.2;
    this.vy = (Math.random() - 0.5) * 1.2;
    this.size = Math.random() * 2 + 1.5;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;

    if (this.x < 0 || this.x > width) this.vx *= -1;
    if (this.y < 0 || this.y > height) this.vy *= -1;
  }

  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fillStyle = '#60A5FA';
    ctx.fill();
  }
}

for (let i = 0; i < particleCount; i++) {
  particles.push(new Particle());
}

function connect() {
  for (let a = 0; a < particles.length; a++) {
    for (let b = a; b < particles.length; b++) {
      const dx = particles[a].x - particles[b].x;
      const dy = particles[a].y - particles[b].y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < 120) {
        ctx.strokeStyle = \`rgba(96, 165, 250, \${1 - dist / 120})\`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(particles[a].x, particles[a].y);
        ctx.lineTo(particles[b].x, particles[b].y);
        ctx.stroke();
      }
    }

    // Connect to mouse
    if (mouse.x && mouse.y) {
      const mdx = particles[a].x - mouse.x;
      const mdy = particles[a].y - mouse.y;
      const mdist = Math.sqrt(mdx * mdx + mdy * mdy);

      if (mdist < mouse.radius) {
        ctx.strokeStyle = \`rgba(244, 114, 182, \${1 - mdist / mouse.radius})\`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(particles[a].x, particles[a].y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      }
    }
  }
}

function animate() {
  ctx.clearRect(0, 0, width, height);
  particles.forEach(p => {
    p.update();
    p.draw();
  });
  connect();
  requestAnimationFrame(animate);
}

animate();`,
      },
    ],
  },
];
