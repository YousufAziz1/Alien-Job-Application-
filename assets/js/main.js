// PERA main.js — handles job data, rendering, and form submission

const JOBS = [
  {
    id: 'moon-intern',
    title: 'Moon Intern',
    location: 'Lunar Sector',
    salary: '300 crater coins/week',
    description: 'Responsible for adjusting Earth\'s night light manually.'
  },
  {
    id: 'oxygen-tester',
    title: 'Oxygen Tester',
    location: 'Earth, Zone 7',
    salary: '500 breaths/hour',
    description: 'Must breathe deeply. Humans preferred but not required.'
  },
  {
    id: 'cow-communication-expert',
    title: 'Cow Communication Expert',
    location: 'Rural Area',
    salary: '10 liters milk/day',
    description: 'Translate moo-signals into project reports.'
  },
  {
    id: 'cloud-painter',
    title: 'Cloud Painter',
    location: 'Sky Department, Earth',
    salary: '42 rainbow coupons/night',
    description: 'Add dramatic sunsets and optional double rainbows.'
  },
  {
    id: 'giraffe-supervisor',
    title: 'Giraffe Supervisor',
    location: 'Savannah HQ',
    salary: 'Unlimited leafy greens',
    description: 'Ensure neck compliance and coordinate head-in-the-clouds meetings.'
  },
  {
    id: 'volcano-whisperer',
    title: 'Volcano Whisperer',
    location: 'Geology, Fire Division',
    salary: '8,000 magma miles/month',
    description: 'Calm lava via poetry and gentle lullabies.'
  }
];

function getJobs() { return JOBS; }

function $(sel) { return document.querySelector(sel); }
function $all(sel) { return Array.from(document.querySelectorAll(sel)); }

// Simple Web Audio manager (created on first enable to satisfy autoplay policies)
const SoundManager = {
  ctx: null,
  enabled: false,
  master: null,
  ensureContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.4;
      this.master.connect(this.ctx.destination);
    }
  },
  enable() {
    this.ensureContext();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.enabled = true;
  },
  disable() {
    this.enabled = false;
  },
  // UFO whoosh: descending pitch noise + sine
  playUfoWhoosh() {
    if (!this.enabled) return;
    this.ensureContext();
    const now = this.ctx.currentTime;

    // Noise burst
    const bufferSize = this.ctx.sampleRate * 0.6;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.2, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    noise.connect(nGain).connect(this.master);
    noise.start(now);

    // Sine glide
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.6);
    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(0.0, now);
    oGain.gain.linearRampToValueAtTime(0.25, now + 0.08);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(oGain).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.65);
  },
  // Laser ping: short high-pitch blip
  playPing() {
    if (!this.enabled) return;
    this.ensureContext();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1600, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.12);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.35, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.15);
  }
};

function getSoundPref() {
  const v = localStorage.getItem('peraSound');
  if (v === 'on' || v === 'off') return v;
  // default ON
  return 'on';
}

function setSoundPref(v) {
  localStorage.setItem('peraSound', v);
}

function createSoundToggle() {
  if ($('.sound-toggle')) return;
  const btn = document.createElement('button');
  btn.className = 'sound-toggle';
  btn.title = 'Toggle sounds';

  // Initialize from preference
  const pref = getSoundPref();
  if (pref === 'on') {
    SoundManager.enable();
    btn.textContent = '🔊 Sound';
    btn.setAttribute('aria-pressed', 'true');
  } else {
    btn.textContent = '🔇 Sound';
    btn.setAttribute('aria-pressed', 'false');
  }

  btn.addEventListener('click', () => {
    if (!SoundManager.enabled) {
      SoundManager.enable();
      btn.textContent = '🔊 Sound';
      btn.setAttribute('aria-pressed', 'true');
      setSoundPref('on');
      // Friendly whoosh when enabling on Home
      if (document.body.getAttribute('data-page') === 'home') {
        setTimeout(() => SoundManager.playUfoWhoosh(), 200);
      }
    } else {
      SoundManager.disable();
      btn.textContent = '🔇 Sound';
      btn.setAttribute('aria-pressed', 'false');
      setSoundPref('off');
    }
  });
  document.body.appendChild(btn);
}

function renderJobs() {
  const container = $('#job-list');
  if (!container) return;
  const jobs = getJobs();
  container.innerHTML = jobs.map(job => `
    <article class="card job-card">
      <h3>${job.title}</h3>
      <div class="job-meta">📍 ${job.location}</div>
      <div class="job-salary">💰 ${job.salary}</div>
      <p>${job.description}</p>
      <a class="btn btn-primary" href="apply.html?job=${encodeURIComponent(job.id)}">Apply Now</a>
    </article>
  `).join('');

  // Play a ping to celebrate loaded jobs (single ping)
  SoundManager.playPing();
}

function populateJobSelect() {
  const select = $('#preferredJob');
  if (!select) return;
  const jobs = getJobs();
  select.innerHTML = '<option value="">Select your dream Earth job</option>' + jobs.map(j => `<option value="${j.id}">${j.title}</option>`).join('');

  const params = new URLSearchParams(window.location.search);
  const pre = params.get('job');
  if (pre) {
    select.value = pre;
  }
}

function handleForm() {
  const form = $('#application-form');
  if (!form) return;
  const status = $('#submit-status');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    // Fake submit: show status with rocket animation
    form.classList.add('hidden');
    status.classList.remove('hidden');

    // Optional: log the data to console for demo
    const data = Object.fromEntries(new FormData(form).entries());
    console.log('PERA Application Submitted', data);
    SoundManager.playPing();
  });
}

function init() {
  const page = document.body.getAttribute('data-page');
  createSoundToggle();
  // Ensure audio resumes on first user interaction if needed
  const unlock = () => {
    if (SoundManager.ctx && SoundManager.ctx.state === 'suspended' && getSoundPref() === 'on') {
      SoundManager.ctx.resume();
      // subtle cue on home after resume
      if (page === 'home') setTimeout(() => SoundManager.playUfoWhoosh(), 150);
    }
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
    window.removeEventListener('touchstart', unlock);
  };
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
  window.addEventListener('touchstart', unlock, { once: true });
  if (page === 'jobs') renderJobs();
  if (page === 'apply') { populateJobSelect(); handleForm(); }
  // Optionally cue a whoosh after enabling sound on Home via toggle (handled in toggle)
}

document.addEventListener('DOMContentLoaded', init);
