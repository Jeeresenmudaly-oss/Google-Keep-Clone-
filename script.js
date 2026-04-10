'use strict';

/* ═══════════════════════════════════════════════════════════════
   GOOGLE KEEP CLONE — script.js
═══════════════════════════════════════════════════════════════ */

// ── Colour Palettes ───────────────────────────────────────────
const COLORS = [
  { name: 'Default', hex: null       },
  { name: 'Coral',   hex: '#faafa8'  },
  { name: 'Peach',   hex: '#f39f76'  },
  { name: 'Sand',    hex: '#fff8b8'  },
  { name: 'Sage',    hex: '#e2f6d3'  },
  { name: 'Fog',     hex: '#b4dde9'  },
  { name: 'Storm',   hex: '#aeccdc'  },
  { name: 'Dusk',    hex: '#d3bfdb'  },
  { name: 'Blossom', hex: '#f6e2dd'  },
  { name: 'Clay',    hex: '#e9e3d4'  },
  { name: 'Chalk',   hex: '#efeff1'  },
];

const COLORS_DARK = [
  { name: 'Default', hex: null       },
  { name: 'Coral',   hex: '#77172e'  },
  { name: 'Peach',   hex: '#692b17'  },
  { name: 'Sand',    hex: '#7c4a03'  },
  { name: 'Sage',    hex: '#264d3b'  },
  { name: 'Fog',     hex: '#0d3b4e'  },
  { name: 'Storm',   hex: '#1e3a5f'  },
  { name: 'Dusk',    hex: '#3d2149'  },
  { name: 'Blossom', hex: '#5c2b29'  },
  { name: 'Clay',    hex: '#4b443a'  },
  { name: 'Chalk',   hex: '#232427'  },
];

// ── SVG Icons ─────────────────────────────────────────────────
const ICON_MOON = `<path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/>`;
const ICON_SUN  = `<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>`;

// ── State ─────────────────────────────────────────────────────
let notes        = [];   // master list — order IS the display order
let dark         = false;
let searchQuery  = '';
let creatorColor = null;
let editNote     = null;
let gridView     = true;

// Drag-and-drop state
let dragId       = null;  // id of card being dragged
let dragDidMove  = false; // prevents click firing after a drag

// ── Utilities ─────────────────────────────────────────────────
const uid  = () => Date.now() + Math.random();
const esc  = s  => (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const $    = id => document.getElementById(id);
const palette = () => dark ? COLORS_DARK : COLORS;

// ════════════════════════════════════════════════════════════
// PERSISTENCE
// ════════════════════════════════════════════════════════════
function loadNotes() {
  try { notes = JSON.parse(localStorage.getItem('gk_notes') || '[]'); }
  catch (_) { notes = []; }
  if (!notes.length) seedNotes();
}

function saveNotes() {
  localStorage.setItem('gk_notes', JSON.stringify(notes));
}

function seedNotes() {
  notes = [
    {
      id: uid(), pinned: true, color: null,
      title: 'Welcome to Keep!',
      body:  'Your Google Keep clone is ready!\n\n✓ Add & delete notes\n✓ Pin important ones\n✓ Colour-code everything\n✓ Search through your notes\n✓ Toggle dark mode (moon icon ☽)\n✓ Drag notes to reorder them',
    },
    {
      id: uid(), pinned: true, color: null,
      title: 'Big Idea',
      body:  'Build something that makes people smile every day.',
    },
    {
      id: uid(), pinned: false, color: '#e2f6d3',
      title: 'Grocery List',
      body:  'Milk\nEggs\nBread\nButter\nAvocados',
    },
    {
      id: uid(), pinned: false, color: '#faafa8',
      title: '',
      body:  "Don't forget to call mom on Sunday!",
    },
    {
      id: uid(), pinned: false, color: '#b4dde9',
      title: 'Meeting Notes',
      body:  'Discussed Q3 roadmap.\nAction item: finalise feature spec by Friday.',
    },
  ];
  saveNotes();
}

// ════════════════════════════════════════════════════════════
// RENDERING
// ════════════════════════════════════════════════════════════
function render() {
  const q = searchQuery.toLowerCase().trim();

  // Filter — preserve array order (= user-defined drag order)
  const visible = notes.filter(n =>
    !q ||
    (n.title || '').toLowerCase().includes(q) ||
    (n.body  || '').toLowerCase().includes(q)
  );

  const pinned = visible.filter(n =>  n.pinned);
  const other  = visible.filter(n => !n.pinned);
  const box    = $('container');

  if (!visible.length) {
    box.innerHTML = emptyHTML(q);
    return;
  }

  const gridCls = gridView ? 'masonry' : 'masonry single-col';
  let html = '';

  if (pinned.length) {
    html += `<div class="section-group" data-section="pinned">
      <div class="section-label">Pinned</div>
      <div class="${gridCls} drag-zone" data-section="pinned">
        ${pinned.map(cardHTML).join('')}
      </div>
    </div>`;
  }

  if (other.length) {
    html += `<div class="section-group" data-section="other">
      ${pinned.length ? '<div class="section-label">Other</div>' : ''}
      <div class="${gridCls} drag-zone" data-section="other">
        ${other.map(cardHTML).join('')}
      </div>
    </div>`;
  }

  box.innerHTML = html;
  attachDragListeners();
}

function emptyHTML(q) {
  return `<div class="empty">
    <div class="empty-icon">
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2
          5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45
          1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7zm2 12.68V16h-4
          v-2.32C8.48 12.56 7 10.93 7 9c0-2.76 2.24-5 5-5s5 2.24 5 5c0
          1.93-1.48 3.56-3 4.68z"/>
      </svg>
    </div>
    <p class="empty-text">${q ? 'No matching notes found.' : 'Notes that you add appear here'}</p>
  </div>`;
}

function cardHTML(n) {
  // Resolve background colour (dark-mode aware)
  const lightEntry = COLORS.find(c => c.hex === n.color);
  const darkEntry  = lightEntry ? COLORS_DARK.find(c => c.name === lightEntry.name) : null;
  const bg         = (dark && darkEntry) ? darkEntry.hex : n.color;
  const effectiveBg = bg || (dark ? '#2d2e30' : '#ffffff');
  const border      = n.color
    ? 'none'
    : `1px solid ${dark ? '#3c4043' : '#e0e0e0'}`;

  const swatches = COLORS.slice(1, 5).map(c =>
    `<button class="qcdot" style="background:${c.hex}"
      data-action="quick-color" data-id="${n.id}" data-hex="${c.hex}"
      title="${c.name}"></button>`
  ).join('');

  return `
  <div class="ncard${n.pinned ? ' pinned' : ''}"
      style="background:${effectiveBg};border:${border}"
      draggable="true"
      data-id="${n.id}"
      data-action="open-modal">

    <button class="npin"
        data-action="toggle-pin" data-id="${n.id}"
        title="${n.pinned ? 'Unpin note' : 'Pin note'}">
      <svg viewBox="0 0 24 24"
          fill="${n.pinned ? 'currentColor' : 'none'}"
          stroke="currentColor" stroke-width="2">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21
                 12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01L12 2z"/>
      </svg>
    </button>

    <div class="nbody">
      ${n.title ? `<div class="ntitle">${esc(n.title)}</div>` : ''}
      ${n.body  ? `<div class="ntext">${esc(n.body)}</div>`  : ''}
    </div>

    <div class="note-actions">
      ${swatches}
      <button class="del" data-action="delete" data-id="${n.id}" title="Delete note">
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9
            2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
        </svg>
      </button>
    </div>
  </div>`;
}

// ════════════════════════════════════════════════════════════
// DRAG-AND-DROP REORDERING
// ════════════════════════════════════════════════════════════

/* Strategy:
   - Each .ncard has draggable="true" and carries data-id.
   - Dragging over another card shows a "drop-before" indicator line.
   - On drop we splice the note to its new position in the notes array
     (within the same pinned/unpinned group).
   - We track dragDidMove so a quick drag doesn't fire openModal.         */

function attachDragListeners() {
  const cards = document.querySelectorAll('.ncard');

  cards.forEach(card => {
    card.addEventListener('dragstart', onDragStart);
    card.addEventListener('dragend',   onDragEnd);
    card.addEventListener('dragover',  onDragOver);
    card.addEventListener('dragleave', onDragLeave);
    card.addEventListener('drop',      onDrop);
  });
}

function onDragStart(e) {
  dragId      = parseFloat(this.dataset.id);
  dragDidMove = false;
  this.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  // Store id in transfer so drop works across re-renders
  e.dataTransfer.setData('text/plain', String(dragId));
}

function onDragEnd() {
  dragId = null;
  document.querySelectorAll('.ncard').forEach(c => {
    c.classList.remove('dragging', 'drag-over-before', 'drag-over-after');
  });
}

function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  dragDidMove = true;

  const target = this;
  const targetId = parseFloat(target.dataset.id);
  if (targetId === dragId) return;

  // Clear all indicators first
  document.querySelectorAll('.ncard').forEach(c =>
    c.classList.remove('drag-over-before', 'drag-over-after')
  );

  // Determine whether to insert before or after based on mouse position
  const rect   = target.getBoundingClientRect();
  const midY   = rect.top + rect.height / 2;
  const before = e.clientY < midY;

  target.classList.add(before ? 'drag-over-before' : 'drag-over-after');
}

function onDragLeave(e) {
  // Only remove if we truly left the card (not just a child element)
  if (!this.contains(e.relatedTarget)) {
    this.classList.remove('drag-over-before', 'drag-over-after');
  }
}

function onDrop(e) {
  e.preventDefault();
  dragDidMove = true;

  const targetId = parseFloat(this.dataset.id);
  if (!dragId || dragId === targetId) return;

  const rect   = this.getBoundingClientRect();
  const before = e.clientY < rect.top + rect.height / 2;

  // Find both notes
  const dragIdx   = notes.findIndex(n => n.id === dragId);
  const targetIdx = notes.findIndex(n => n.id === targetId);
  if (dragIdx === -1 || targetIdx === -1) return;

  const dragNote   = notes[dragIdx];
  const targetNote = notes[targetIdx];

  // Only allow reordering within the same section (pinned ↔ pinned, other ↔ other)
  if (dragNote.pinned !== targetNote.pinned) {
    showToast('You can only reorder within the same section');
    return;
  }

  // Remove dragged note from array
  notes.splice(dragIdx, 1);

  // Recalculate target index after removal
  const newTargetIdx = notes.findIndex(n => n.id === targetId);
  const insertAt     = before ? newTargetIdx : newTargetIdx + 1;

  notes.splice(insertAt, 0, dragNote);
  saveNotes();
  render();
}

// ════════════════════════════════════════════════════════════
// COLOUR DOTS
// ════════════════════════════════════════════════════════════
function buildDots(containerId, currentHex, callbackName) {
  const el = $(containerId);
  if (!el) return;

  el.innerHTML = COLORS.map(c => {
    const bg  = c.hex || (dark ? '#5f6368' : '#e0e0e0');
    const sel = (c.hex === currentHex) || (!c.hex && !currentHex);
    return `<span class="cdot${sel ? ' sel' : ''}"
      style="background:${bg}"
      data-callback="${callbackName}"
      data-hex="${c.hex || ''}"
      title="${c.name}"></span>`;
  }).join('');
}

// ════════════════════════════════════════════════════════════
// NOTE CREATOR
// ════════════════════════════════════════════════════════════
function expandCreator() {
  $('creator').classList.add('open');
  $('ctitle').focus();
  buildDots('ccolors', creatorColor, 'setCC');
}

function setCC(hex) {
  creatorColor = hex || null;
  $('creator').style.background = creatorColor || '';
  buildDots('ccolors', creatorColor, 'setCC');
}

function closeCreator() {
  const title = ($('ctitle').value || '').trim();
  const body  = ($('cbody').value  || '').trim();

  if (title || body) {
    // New notes go to the top of their section (unshift into "other" group)
    notes.unshift({ id: uid(), title, body, color: creatorColor, pinned: false });
    saveNotes();
    render();
    showToast('Note added');
  }

  $('creator').classList.remove('open');
  $('creator').style.background = '';
  $('ctitle').value = '';
  $('cbody').value  = '';
  creatorColor = null;
}

// ════════════════════════════════════════════════════════════
// NOTE ACTIONS
// ════════════════════════════════════════════════════════════
function deleteNote(id) {
  notes = notes.filter(n => n.id !== id);
  saveNotes(); render(); showToast('Note deleted');
}

function togglePin(id) {
  const n = notes.find(n => n.id === id);
  if (!n) return;
  n.pinned = !n.pinned;

  // Move to top of target section
  notes.splice(notes.indexOf(n), 1);
  if (n.pinned) {
    // Put at start of pinned group
    const firstOtherIdx = notes.findIndex(x => !x.pinned);
    notes.splice(firstOtherIdx === -1 ? 0 : firstOtherIdx, 0, n);
    // Actually — put right at index 0 for pinned
    notes.splice(notes.indexOf(n), 1);
    notes.unshift(n);
  } else {
    // Put at start of unpinned group
    const firstOtherIdx = notes.findIndex(x => !x.pinned);
    notes.splice(firstOtherIdx === -1 ? notes.length : firstOtherIdx, 0, n);
  }

  saveNotes(); render();
}

function quickColor(id, hex) {
  const n = notes.find(n => n.id === id);
  if (n) { n.color = hex || null; saveNotes(); render(); }
}

// ════════════════════════════════════════════════════════════
// EDIT MODAL
// ════════════════════════════════════════════════════════════
function openModal(id) {
  // Don't open modal if a drag just happened
  if (dragDidMove) { dragDidMove = false; return; }

  editNote = notes.find(n => n.id === id);
  if (!editNote) return;

  $('mtitle').value = editNote.title || '';
  $('mbody').value  = editNote.body  || '';

  const lightEntry = COLORS.find(c => c.hex === editNote.color);
  const darkEntry  = lightEntry ? COLORS_DARK.find(c => c.name === lightEntry.name) : null;
  const modalBg    = (dark && darkEntry) ? darkEntry.hex : editNote.color;
  $('modal').style.background = modalBg || (dark ? '#2d2e30' : '#fff');

  buildDots('mcolors', editNote.color, 'setMC');
  $('overlay').classList.add('on');
  $('mtitle').focus();
}

function setMC(hex) {
  if (!editNote) return;
  editNote.color = hex || null;

  const lightEntry = COLORS.find(c => c.hex === editNote.color);
  const darkEntry  = lightEntry ? COLORS_DARK.find(c => c.name === lightEntry.name) : null;
  const modalBg    = (dark && darkEntry) ? darkEntry.hex : editNote.color;
  $('modal').style.background = modalBg || (dark ? '#2d2e30' : '#fff');

  buildDots('mcolors', editNote.color, 'setMC');
  saveNotes();
}

function closeModal() {
  if (!editNote) return;
  editNote.title = ($('mtitle').value || '').trim();
  editNote.body  = ($('mbody').value  || '').trim();

  if (!editNote.title && !editNote.body) {
    notes = notes.filter(n => n.id !== editNote.id);
    showToast('Empty note discarded');
  }

  saveNotes(); render();
  $('overlay').classList.remove('on');
  editNote = null;
}

// ════════════════════════════════════════════════════════════
// DARK MODE
// ════════════════════════════════════════════════════════════
function setDarkIcon() {
  const btn = $('darkToggle');
  // Sun = currently dark (click to go light); Moon = currently light (click to go dark)
  btn.innerHTML = dark
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="20" height="20">${ICON_SUN}</svg>`
    : `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">${ICON_MOON}</svg>`;
  btn.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
}

function toggleDark() {
  dark = !dark;
  document.body.classList.toggle('dark', dark);
  localStorage.setItem('gk_dark', dark ? '1' : '');
  setDarkIcon();
  render();
}

// ════════════════════════════════════════════════════════════
// VIEW TOGGLE (grid ↔ list)
// ════════════════════════════════════════════════════════════
function toggleView() {
  gridView = !gridView;
  $('viewIcon').innerHTML = gridView
    ? `<path d="M3 5v14h17V5H3zm4 12H5v-2h2v2zm0-4H5v-2h2v2zm0-4H5V7h2v2zm11 8H9v-2h9v2zm0-4H9v-2h9v2zm0-4H9V7h9v2z"/>`
    : `<path d="M4 11h5V5H4v6zm0 7h5v-6H4v6zm6 0h5v-6h-5v6zm6 0h5v-6h-5v6zm-6-7h5V5h-5v6zm6-6v6h5V5h-5z"/>`;
  render();
}

// ════════════════════════════════════════════════════════════
// SIDEBAR
// ════════════════════════════════════════════════════════════
function toggleSidebar() {
  const sidebar = $('sidebar');
  const overlay = $('sidebarOverlay');

  if (window.innerWidth <= 600) {
    const open = sidebar.classList.toggle('mobile-open');
    overlay.classList.toggle('visible', open);
  } else {
    sidebar.classList.toggle('collapsed');
    document.querySelector('.main-content').style.marginLeft =
      sidebar.classList.contains('collapsed')
        ? 'var(--sidebar-collapsed)'
        : '';
  }
}

// ════════════════════════════════════════════════════════════
// TOAST
// ════════════════════════════════════════════════════════════
function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('on'), 2500);
}

// ════════════════════════════════════════════════════════════
// EVENT DELEGATION
// ════════════════════════════════════════════════════════════
document.addEventListener('click', function (e) {
  // Note card data-action buttons
  const actionEl = e.target.closest('[data-action]');
  if (actionEl) {
    const action = actionEl.dataset.action;
    const id     = parseFloat(actionEl.dataset.id);

    switch (action) {
      case 'open-modal':
        openModal(id);
        break;
      case 'toggle-pin':
        e.stopPropagation();
        togglePin(id);
        break;
      case 'delete':
        e.stopPropagation();
        deleteNote(id);
        break;
      case 'quick-color':
        e.stopPropagation();
        quickColor(id, actionEl.dataset.hex || null);
        break;
    }
    return;
  }

  // Colour dots in creator / modal
  const dot = e.target.closest('.cdot');
  if (dot) {
    const fn  = dot.dataset.callback;
    const hex = dot.dataset.hex || '';
    if      (fn === 'setCC') setCC(hex);
    else if (fn === 'setMC') setMC(hex);
    return;
  }

  // Sidebar nav
  const navItem = e.target.closest('.nav-item');
  if (navItem) {
    e.preventDefault();
    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    navItem.classList.add('active');
    if (navItem.dataset.view !== 'notes') {
      showToast(`${navItem.querySelector('.nav-label').textContent} — coming soon!`);
    }
  }
});

// ── Named element listeners ───────────────────────────────────
$('sidebarToggle').addEventListener('click', toggleSidebar);

$('sidebarOverlay').addEventListener('click', function () {
  $('sidebar').classList.remove('mobile-open');
  this.classList.remove('visible');
});

$('creatorCollapsed').addEventListener('click', expandCreator);

['newCheckboxBtn', 'newDrawBtn', 'newImageBtn'].forEach(id => {
  $(id).addEventListener('click', e => { e.stopPropagation(); expandCreator(); });
});

$('creatorClose').addEventListener('click', closeCreator);
$('modalClose').addEventListener('click', closeModal);

$('darkToggle').addEventListener('click', toggleDark);
$('viewToggleBtn').addEventListener('click', toggleView);
$('refreshBtn').addEventListener('click', () => { render(); showToast('Refreshed'); });
$('settingsBtn').addEventListener('click', () => showToast('Settings coming soon!'));

$('overlay').addEventListener('click', e => { if (e.target === $('overlay')) closeModal(); });

$('searchInput').addEventListener('input', function () {
  searchQuery = this.value;
  $('clearBtn').classList.toggle('visible', !!searchQuery);
  render();
});

$('clearBtn').addEventListener('click', function () {
  $('searchInput').value = '';
  searchQuery = '';
  this.classList.remove('visible');
  $('searchInput').focus();
  render();
});

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if ($('overlay').classList.contains('on')) closeModal();
  else if ($('creator').classList.contains('open')) closeCreator();
});

// ════════════════════════════════════════════════════════════
// INIT
// ════════════════════════════════════════════════════════════
dark = !!localStorage.getItem('gk_dark');
document.body.classList.toggle('dark', dark);
setDarkIcon();
loadNotes();
render();
