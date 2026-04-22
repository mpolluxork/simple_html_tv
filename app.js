// ============================================
// DATOS DE CANALES CON CATEGORÍAS
// ============================================
const DEFAULT_STREAMS = [
  // 📰 Noticias
  { label: "Milenio TV",        id: "tQ941SU5UR0", cat: "📰 Noticias" },
  { label: "DW Español",        id: "jRnqxURJ120", cat: "📰 Noticias" },
  { label: "Euro News",         id: "pykpO5kQJ98", cat: "📰 Noticias" },
  { label: "N+ Foro Noticias",  id: "p2AzyIEuFak", cat: "📰 Noticias" },
  // 🦸 Animación & Cómics
  { label: "Tom And Jerry",             id: "400k2SKoeh4", cat: "🦸 Animación & Cómics" },
  { label: "DuckTales",                 id: "XD50huu0M24", cat: "🦸 Animación & Cómics" },
  { label: "My Adventures with Superman", id: "vjFzO4NkTS8", cat: "🦸 Animación & Cómics" },
  { label: "El Chavo",                  id: "fy_fYd3ZwPE", cat: "🦸 Animación & Cómics" },
  { label: "The Smurfs",               id: "SgFhzFF2tYA", cat: "🦸 Animación & Cómics" },
  { label: "Transformers",             id: "YGbsgUXdelE", cat: "🦸 Animación & Cómics" },
  { label: "Harry Potter Wizarding World", id: "nnxc0ILp9lU", cat: "🦸 Animación & Cómics" },
  { label: "Harry Potter Great Moments",  id: "WVwP298MU7I", cat: "🦸 Animación & Cómics" },
  // 🎬 Clips de Películas
  { label: "Police Academy",           id: "koAHvs1Sf7M", cat: "🎬 Clips de Películas" },
  { label: "Mortal Kombat",            id: "89c4owSHL2E", cat: "🎬 Clips de Películas" },
  { label: "Superman Christopher Reeve", id: "sgBRGOmcCzM", cat: "🎬 Clips de Películas" },
  { label: "Avengers: Doomsday Clock", id: "f17J3AXVK5w", cat: "🎬 Clips de Películas" },
  { label: "WatchMojo",                id: "AHa_Uz50sJk", cat: "🎬 Clips de Películas" },
  // ⚽ Deportes
  { label: "Claro Deportes",           id: "CCmTb2nCjTc", cat: "⚽ Deportes" },
  // 🍳 Cocina
  { label: "Marco Pierre White's Great British Feast", id: "UFjZTGwFYjU", cat: "🍳 Cocina" },
  { label: "Asian Home Cooking",       id: "tEh8JHKqqWY", cat: "🍳 Cocina" },
  // 🦁 Naturaleza & Viajes
  { label: "Exploring America's National Parks", id: "wVd836vHl6s", cat: "🦁 Naturaleza & Viajes" },
  { label: "Incredible Animals from the Wild",   id: "yyvzht3NFpE", cat: "🦁 Naturaleza & Viajes" },
  // 🎪 Entretenimiento
  { label: "Cirque Du Soleil Live",    id: "typxqJU-pFQ", cat: "🎪 Entretenimiento" },
  // 🎵 Música & Radio
  { label: "Lo-fi hip hop",           id: "jfKfPfyJRdk", cat: "🎵 Música & Radio" },
  { label: "Radio 90's Hits",          id: "_wYENnYaboM", cat: "🎵 Música & Radio" },
  { label: "The Good Life Radio",      id: "36YnV9STBqc", cat: "🎵 Música & Radio" },
  { label: "Oldies Radio",             id: "nR-Zen2s2Qw", cat: "🎵 Música & Radio" },
];

const CATEGORIES = ["📰 Noticias","🦸 Animación & Cómics","🎬 Clips de Películas","⚽ Deportes","🍳 Cocina","🦁 Naturaleza & Viajes","🎪 Entretenimiento","🎵 Música & Radio"];

// ============================================
// STATE
// ============================================
let channels = [];
let currentIndex = 0;
let osdTimer = null;
let chInputBuffer = '';
let chInputTimer = null;

// Mapa de ID → categoría para enriquecer canales sin campo cat
const DEFAULT_CAT_MAP = {};
DEFAULT_STREAMS.forEach(ch => { DEFAULT_CAT_MAP[ch.id] = ch.cat; });

// ============================================
// INIT
// ============================================
async function init() {
  await loadChannels();
  buildEPG();
  buildCrudTable();
  populateCatSelect();
  tuneChannel(0, false);
  bindEvents();
}

async function loadChannels() {
  try {
    const res = await fetch('/api/channels');
    if (!res.ok) throw new Error('No se pudo cargar');
    const raw = await res.json();
    // Si un canal no tiene cat, asignarlo desde DEFAULT_CAT_MAP o "🎪 Entretenimiento"
    channels = raw.map(ch => ({
      ...ch,
      cat: ch.cat || DEFAULT_CAT_MAP[ch.id] || '🎪 Entretenimiento'
    }));
  } catch (e) {
    console.warn('Usando canales por default:', e);
    channels = [...DEFAULT_STREAMS];
  }
}

async function saveChannels() {
  try {
    const res = await fetch('/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(channels)
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error);
  } catch (e) {
    console.error('Error al guardar canales:', e);
    alert('Error al guardar en el servidor: ' + e.message);
  }
}

// ============================================
// PLAYER
// ============================================
function tuneChannel(index, showOSD = true) {
  if (index < 0) index = channels.length - 1;
  if (index >= channels.length) index = 0;
  currentIndex = index;

  const ch = channels[currentIndex];
  const num = String(currentIndex + 1).padStart(2, '0');
  const isVideoId = /^[a-zA-Z0-9_-]{11}$/.test(ch.id);
  const src = isVideoId
    ? `https://www.youtube.com/embed/${ch.id}?autoplay=1&controls=1&rel=0`
    : `https://www.youtube.com/embed/live_stream?channel=${ch.id}&autoplay=1&controls=1&rel=0`;

  document.getElementById('yt-player').src = src;
  document.getElementById('ch-display').textContent = `CH ${num}`;
  document.getElementById('ch-total').textContent = `/ ${channels.length}`;
  document.getElementById('ch-name').textContent = ch.label;
  document.getElementById('ch-cat').textContent = ch.cat;

  if (showOSD) showChannelOSD(num, ch);
  updateEPGActive();
}

function showChannelOSD(num, ch) {
  const osd = document.getElementById('osd');
  document.getElementById('osd-ch').textContent = `CH ${num}`;
  document.getElementById('osd-name').textContent = ch.label;
  document.getElementById('osd-cat').textContent = ch.cat;
  osd.classList.remove('hidden');
  clearTimeout(osdTimer);
  osdTimer = setTimeout(() => osd.classList.add('hidden'), 3000);
}

// ============================================
// EPG
// ============================================
function buildEPG() {
  const container = document.getElementById('epg-content');
  container.innerHTML = '';
  const grouped = {};
  CATEGORIES.forEach(cat => grouped[cat] = []);
  channels.forEach((ch, i) => {
    if (!grouped[ch.cat]) grouped[ch.cat] = [];
    grouped[ch.cat].push({ ...ch, index: i });
  });
  CATEGORIES.forEach(cat => {
    if (!grouped[cat] || grouped[cat].length === 0) return;
    const label = document.createElement('div');
    label.className = 'epg-category-label';
    label.textContent = cat;
    container.appendChild(label);
    grouped[cat].forEach(ch => {
      const num = String(ch.index + 1).padStart(2, '0');
      const item = document.createElement('div');
      item.className = 'epg-channel';
      item.dataset.index = ch.index;
      item.innerHTML = `<span class="epg-ch-num">CH ${num}</span><span class="epg-ch-name">${ch.label}</span>`;
      item.addEventListener('click', () => {
        tuneChannel(ch.index);
        closeEPG();
      });
      container.appendChild(item);
    });
  });
}

function updateEPGActive() {
  document.querySelectorAll('.epg-channel').forEach(el => {
    el.classList.toggle('active', parseInt(el.dataset.index) === currentIndex);
  });
  // Scroll active into view
  const active = document.querySelector('.epg-channel.active');
  if (active) active.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function openEPG() {
  document.getElementById('epg-panel').classList.add('open');
  document.getElementById('epg-backdrop').classList.add('visible');
  updateEPGActive();
}

function closeEPG() {
  document.getElementById('epg-panel').classList.remove('open');
  document.getElementById('epg-backdrop').classList.remove('visible');
}

function toggleEPG() {
  const open = document.getElementById('epg-panel').classList.contains('open');
  open ? closeEPG() : openEPG();
}

// ============================================
// CRUD
// ============================================
function buildCrudTable() {
  const tbody = document.getElementById('crud-tbody');
  tbody.innerHTML = '';
  channels.forEach((ch, i) => renderRow(tbody, ch, i));
}

function renderRow(tbody, ch, i) {
  const tr = document.createElement('tr');
  tr.dataset.i = i;
  tr.innerHTML = `
    <td>${String(i+1).padStart(2,'0')}</td>
    <td>${ch.label}</td>
    <td style="font-family:monospace;font-size:0.78rem;color:#777">${ch.id}</td>
    <td>${ch.cat || '—'}</td>
    <td style="display:flex;gap:6px">
      <button class="btn-edit" data-i="${i}" title="Editar">✏️</button>
      <button class="btn-del"  data-i="${i}" title="Eliminar">✕</button>
    </td>
  `;
  tr.querySelector('.btn-edit').addEventListener('click', () => renderEditRow(tbody, ch, i));
  tr.querySelector('.btn-del').addEventListener('click',  () => deleteChannel(i));
  tbody.appendChild(tr);
}

function renderEditRow(tbody, ch, i) {
  const catOptions = CATEGORIES.map(c =>
    `<option value="${c}" ${c === ch.cat ? 'selected' : ''}>${c}</option>`
  ).join('');

  const tr = tbody.querySelector(`tr[data-i="${i}"]`);
  tr.innerHTML = `
    <td>${String(i+1).padStart(2,'0')}</td>
    <td><input class="crud-inline-input" value="${ch.label}" data-field="label"></td>
    <td><input class="crud-inline-input mono" value="${ch.id}" data-field="id"></td>
    <td><select class="crud-inline-select" data-field="cat">${catOptions}</select></td>
    <td style="display:flex;gap:6px">
      <button class="btn-save" data-i="${i}" title="Guardar">💾</button>
      <button class="btn-cancel" data-i="${i}" title="Cancelar">✕</button>
    </td>
  `;
  tr.querySelector('.btn-save').addEventListener('click', async () => {
    channels[i].label = tr.querySelector('[data-field="label"]').value.trim() || ch.label;
    channels[i].id    = tr.querySelector('[data-field="id"]').value.trim()    || ch.id;
    channels[i].cat   = tr.querySelector('[data-field="cat"]').value;
    await saveChannels();
    buildCrudTable();
    buildEPG();
    // Actualizar OSD/info si es el canal actual
    if (i === currentIndex) {
      const num = String(currentIndex + 1).padStart(2, '0');
      document.getElementById('ch-name').textContent = channels[i].label;
      document.getElementById('ch-cat').textContent  = channels[i].cat;
    }
  });
  tr.querySelector('.btn-cancel').addEventListener('click', () => buildCrudTable());
  // Focus en primer campo
  tr.querySelector('.crud-inline-input').focus();
}

function populateCatSelect() {
  const sel = document.getElementById('crud-cat');
  sel.innerHTML = CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('');
}

async function addChannel() {
  const label = document.getElementById('crud-label').value.trim();
  const id    = document.getElementById('crud-id').value.trim();
  const cat   = document.getElementById('crud-cat').value;
  if (!label || !id) return alert('Nombre e ID requeridos');
  channels.push({ label, id, cat });
  await saveChannels();
  buildCrudTable();
  buildEPG();
  document.getElementById('crud-label').value = '';
  document.getElementById('crud-id').value = '';
}

async function deleteChannel(i) {
  if (!confirm(`¿Eliminar "${channels[i].label}"?`)) return;
  channels.splice(i, 1);
  if (currentIndex >= channels.length) currentIndex = channels.length - 1;
  await saveChannels();
  buildCrudTable();
  buildEPG();
}

async function resetDefaults() {
  if (!confirm('¿Restaurar canales por default? Se perderán los cambios.')) return;
  channels = [...DEFAULT_STREAMS];
  await saveChannels();
  buildCrudTable();
  buildEPG();
  tuneChannel(0);
}

function openCRUD() {
  buildCrudTable();
  document.getElementById('crud-modal').classList.remove('hidden');
  document.getElementById('crud-backdrop').classList.remove('hidden');
}

async function closeCRUD() {
  document.getElementById('crud-modal').classList.add('hidden');
  document.getElementById('crud-backdrop').classList.add('hidden');
  // Recargar canales del servidor para garantizar sincronía
  await loadChannels();
  buildEPG();
  buildCrudTable();
  // Actualizar total en display
  document.getElementById('ch-total').textContent = `/ ${channels.length}`;
}

// ============================================
// KEYBOARD
// ============================================
function handleDirectInput(key) {
  chInputBuffer += key;
  clearTimeout(chInputTimer);
  chInputTimer = setTimeout(() => {
    const num = parseInt(chInputBuffer) - 1;
    if (num >= 0 && num < channels.length) tuneChannel(num);
    chInputBuffer = '';
  }, 1200);
}

document.addEventListener('keydown', e => {
  const tag = e.target.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

  switch(e.key) {
    case 'ArrowUp':   case 'PageUp':   tuneChannel(currentIndex + 1); break;
    case 'ArrowDown': case 'PageDown': tuneChannel(currentIndex - 1); break;
    case 'g': case 'G': case 'e': case 'E': toggleEPG(); break;
    case 'Escape': closeEPG(); closeCRUD(); break;
    default:
      if (e.key >= '0' && e.key <= '9') handleDirectInput(e.key);
  }
});

// ============================================
// BIND UI EVENTS
// ============================================
function bindEvents() {
  document.getElementById('btn-ch-up').addEventListener('click',   () => tuneChannel(currentIndex + 1));
  document.getElementById('btn-ch-down').addEventListener('click', () => tuneChannel(currentIndex - 1));
  document.getElementById('btn-epg').addEventListener('click', toggleEPG);
  document.getElementById('btn-close-epg').addEventListener('click', closeEPG);
  document.getElementById('epg-backdrop').addEventListener('click', closeEPG);
  document.getElementById('btn-crud').addEventListener('click', openCRUD);
  document.getElementById('btn-close-crud').addEventListener('click', closeCRUD);
  document.getElementById('crud-backdrop').addEventListener('click', closeCRUD);
  document.getElementById('btn-add-channel').addEventListener('click', addChannel);
  document.getElementById('btn-reset-defaults').addEventListener('click', resetDefaults);
}

// ============================================
// START
// ============================================
document.addEventListener('DOMContentLoaded', init);
