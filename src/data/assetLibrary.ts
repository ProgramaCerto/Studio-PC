import { AssetItem } from '../types';

export const ASSET_LIBRARY: AssetItem[] = [
  {
    id: 'component-glass-card',
    name: 'Card com Glassmorphism',
    category: 'widgets',
    description: 'Componente de cartão com efeito de vidro fosco, borda translúcida e sombras elegantes.',
    previewSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="80" height="80">
      <rect x="10" y="15" width="80" height="70" rx="12" fill="#1E293B" stroke="#38BDF8" stroke-width="2"/>
      <circle cx="30" cy="35" r="8" fill="#38BDF8"/>
      <rect x="45" y="30" width="35" height="4" rx="2" fill="#F8FAFC"/>
      <rect x="45" y="38" width="25" height="3" rx="1.5" fill="#94A3B8"/>
      <rect x="20" y="55" width="60" height="18" rx="6" fill="#38BDF8"/>
    </svg>`,
    codeSnippet: {
      targetFile: 'style.css',
      code: `/* Componente Glassmorphism Card */
.glass-card {
  background: rgba(30, 41, 59, 0.7);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37);
  color: #F8FAFC;
}`,
    },
  },
  {
    id: 'svg-tech-icon',
    name: 'Ícone de Código SVG',
    category: 'sprites',
    description: 'Ícone vetorial em alta definição para headers e botões de ação.',
    previewSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="60" height="60" fill="none" stroke="#38BDF8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="16 18 22 12 16 6"></polyline>
      <polyline points="8 6 2 12 8 18"></polyline>
    </svg>`,
    codeSnippet: {
      targetFile: 'index.html',
      code: `<!-- Ícone SVG de Código -->
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="code-icon">
  <polyline points="16 18 22 12 16 6"></polyline>
  <polyline points="8 6 2 12 8 18"></polyline>
</svg>`,
    },
  },
  {
    id: 'sound-chime-success',
    name: 'Sintetizador: Chime de Sucesso',
    category: 'sounds',
    description: 'Acorde limpo sintetizado em Web Audio API para confirmação de ações.',
    codeSnippet: {
      targetFile: 'script.js',
      code: `// Chime de Sucesso em Áudio Sintetizado
function playSuccessChime() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const now = ctx.currentTime;
  
  [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.06);
    
    gain.gain.setValueAtTime(0.15, now + idx * 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.4);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start(now + idx * 0.06);
    osc.stop(now + idx * 0.06 + 0.4);
  });
}`,
    },
  },
  {
    id: 'sound-click-modern',
    name: 'Sintetizador: Click UI',
    category: 'sounds',
    description: 'Sinal sonoro sutil de feedback tátil ao clicar em botões.',
    codeSnippet: {
      targetFile: 'script.js',
      code: `// Click UI Suave
function playClickSound() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(800, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.03);
  
  gain.gain.setValueAtTime(0.1, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
  
  osc.connect(gain);
  gain.connect(ctx.destination);
  
  osc.start();
  osc.stop(ctx.currentTime + 0.03);
}`,
    },
  },
  {
    id: 'widget-particles-bg',
    name: 'Fundo Dinâmico de Partículas',
    category: 'widgets',
    description: 'Fundo Canvas responsivo com partículas flutuantes sutis em tom escuro.',
    codeSnippet: {
      targetFile: 'script.js',
      code: `// Fundo de partículas moderno
function createParticleBackground() {
  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.zIndex = '-1';
  canvas.style.pointerEvents = 'none';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  let w = canvas.width = window.innerWidth;
  let h = canvas.height = window.innerHeight;

  const dots = Array.from({ length: 35 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: Math.random() * 2 + 1,
    vx: (Math.random() - 0.5) * 0.8,
    vy: (Math.random() - 0.5) * 0.8
  }));

  function loop() {
    ctx.clearRect(0, 0, w, h);
    dots.forEach(d => {
      d.x += d.vx; d.y += d.vy;
      if (d.x < 0 || d.x > w) d.vx *= -1;
      if (d.y < 0 || d.y > h) d.vy *= -1;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.fill();
    });
    requestAnimationFrame(loop);
  }
  loop();
}
window.addEventListener('DOMContentLoaded', createParticleBackground);`,
    },
  },
];
