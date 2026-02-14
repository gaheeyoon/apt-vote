// ============================================
// Vote System - Main Application
// ============================================
 
const SUPABASE_URL = 'https://ymannchcchjgkqoygled.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InltYW5uY2hjY2hqZ2txb3lnbGVkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczMTU5NDQsImV4cCI6MjA4Mjg5MTk0NH0.vAzDK_w-2oR2eciOJ7ieeXEflnnOG6VutNWoBgiPv_k';
const EDGE_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/verify-password`;

// Updated Categories
const CATEGORIES = ['발전기금(홍대)', '회비', '관리비', '구매 반대'];
const VOTERS = ['가희', '명건', '석현', '준영', '혜아', '성진', '영민'];

let db = null;
let voteItems = [];
let votes = [];
// currentMode removed as requested

// ============================================
// Initialize
// ============================================
function init() {
  const token = sessionStorage.getItem('vote_token');
  if (token) {
    showVotePage();
    return;
  }
  setupEntryPage();
}

function setupEntryPage() {
  const submitBtn = document.getElementById('submitBtn');
  const passwordInput = document.getElementById('passwordInput');
  const toggleBtn = document.getElementById('toggleVisibility');

  submitBtn.addEventListener('click', handlePasswordSubmit);
  passwordInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handlePasswordSubmit();
  });
  passwordInput.addEventListener('input', () => {
    document.getElementById('statusMessage').className = 'status-message';
    passwordInput.classList.remove('error', 'success');
  });
  toggleBtn.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';
    toggleBtn.querySelector('.eye-open').style.display = isPassword ? 'none' : 'block';
    toggleBtn.querySelector('.eye-closed').style.display = isPassword ? 'block' : 'none';
  });

  setTimeout(() => passwordInput.focus(), 800);
}

// ============================================
// Password Verification
// ============================================
async function handlePasswordSubmit() {
  const passwordInput = document.getElementById('passwordInput');
  const submitBtn = document.getElementById('submitBtn');
  const password = passwordInput.value.trim();

  if (!password) {
    showEntryStatus('비밀번호를 입력해주세요.', 'error');
    passwordInput.classList.add('error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.classList.add('loading');
  passwordInput.disabled = true;

  try {
    const response = await fetch(EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = await response.json();

    if (data.success) {
      sessionStorage.setItem('vote_token', data.token);
      passwordInput.classList.add('success');
      showEntryStatus('인증 성공!', 'success');
      setTimeout(() => document.getElementById('successOverlay').classList.add('visible'), 500);
      setTimeout(() => showVotePage(), 2000);
    } else {
      passwordInput.classList.add('error');
      showEntryStatus(data.error || '비밀번호가 올바르지 않습니다.', 'error');
      passwordInput.select();
    }
  } catch (err) {
    showEntryStatus('서버 연결에 실패했습니다.', 'error');
    passwordInput.classList.add('error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.classList.remove('loading');
    passwordInput.disabled = false;
  }
}

function showEntryStatus(message, type) {
  const el = document.getElementById('statusMessage');
  el.textContent = message;
  el.className = `status-message visible ${type}`;
}

// ============================================
// Show Vote Page
// ============================================
function showVotePage() {
  document.body.classList.remove('entry-bg');
  document.getElementById('entryPage').style.display = 'none';
  document.getElementById('entryEffects').style.display = 'none';
  document.getElementById('successOverlay').classList.remove('visible');
  document.getElementById('votePage').classList.add('active');

  // Initialize Supabase client
  try {
    db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    console.log('Supabase client initialized successfully');
  } catch (err) {
    console.error('Failed to initialize Supabase:', err);
    alert('데이터베이스 연결에 실패했습니다. 페이지를 새로고침해주세요.');
    return;
  }

  setupVotePage();
  loadData();
}

// ============================================
// Vote Page Setup
// ============================================
function setupVotePage() {
  // Add item
  document.getElementById('addItemBtn').addEventListener('click', addItem);
  document.getElementById('newItemInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addItem();
  });

  // Generate stamps
  renderStamps();
}

// ============================================
// Stamps - Realistic Red Seal
// ============================================
function renderStamps() {
  const row = document.getElementById('stampsRow');
  row.innerHTML = VOTERS.map(name => `
    <div class="stamp" draggable="true" data-voter="${name}">
      <div class="stamp-inner">
        <span class="stamp-name">${name}</span>
      </div>
    </div>
  `).join('');

  row.querySelectorAll('.stamp').forEach(stamp => {
    stamp.addEventListener('dragstart', handleDragStart);
    stamp.addEventListener('dragend', handleDragEnd);
    stamp.addEventListener('touchstart', handleTouchStart, { passive: false });
    stamp.addEventListener('touchmove', handleTouchMove, { passive: false });
    stamp.addEventListener('touchend', handleTouchEnd);
  });
}

// ============================================
// Drag & Drop
// ============================================
let dragData = null;
let dragGhost = null;

function handleDragStart(e) {
  const voter = e.target.closest('.stamp').dataset.voter;
  dragData = { voter }; // Removed mode
  e.dataTransfer.setData('text/plain', JSON.stringify(dragData));
  e.dataTransfer.effectAllowed = 'move';
  e.target.closest('.stamp').classList.add('dragging');
}

function handleDragEnd(e) {
  e.target.closest('.stamp').classList.remove('dragging');
  dragData = null;
}

function handleTouchStart(e) {
  e.preventDefault();
  const stamp = e.target.closest('.stamp');
  const voter = stamp.dataset.voter;
  dragData = { voter };

  dragGhost = stamp.cloneNode(true);
  dragGhost.classList.add('drag-ghost');
  document.body.appendChild(dragGhost);

  const touch = e.touches[0];
  dragGhost.style.left = (touch.clientX - 30) + 'px';
  dragGhost.style.top = (touch.clientY - 30) + 'px';
  stamp.classList.add('dragging');
}

function handleTouchMove(e) {
  e.preventDefault();
  if (!dragGhost) return;
  const touch = e.touches[0];
  dragGhost.style.left = (touch.clientX - 30) + 'px';
  dragGhost.style.top = (touch.clientY - 30) + 'px';

  document.querySelectorAll('.drop-zone').forEach(dz => dz.classList.remove('drag-over'));
  const el = document.elementFromPoint(touch.clientX, touch.clientY);
  const dropZone = el?.closest('.drop-zone');
  if (dropZone && !dropZone.classList.contains('completed')) {
    dropZone.classList.add('drag-over');
  }
}

function handleTouchEnd(e) {
  document.querySelectorAll('.stamp.dragging').forEach(s => s.classList.remove('dragging'));
  document.querySelectorAll('.drop-zone.drag-over').forEach(dz => dz.classList.remove('drag-over'));

  if (dragGhost) {
    const touch = e.changedTouches[0];
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const dropZone = el?.closest('.drop-zone');
    if (dropZone && !dropZone.classList.contains('completed') && dragData) {
      const itemId = dropZone.dataset.itemId;
      const category = dropZone.dataset.category;
      handleVoteDrop(itemId, category, dragData.voter);
    }
    dragGhost.remove();
    dragGhost = null;
  }
  dragData = null;
}

function setupDropZones() {
  document.querySelectorAll('.drop-zone').forEach(dz => {
    dz.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (!dz.classList.contains('completed')) {
        e.dataTransfer.dropEffect = 'move';
        dz.classList.add('drag-over');
      }
    });
    dz.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
    dz.addEventListener('drop', async (e) => {
      e.preventDefault();
      dz.classList.remove('drag-over');
      if (dz.classList.contains('completed')) return;

      try {
        const data = JSON.parse(e.dataTransfer.getData('text/plain'));
        const itemId = dz.dataset.itemId;
        const category = dz.dataset.category;
        handleVoteDrop(itemId, category, data.voter);
      } catch (err) {
        console.error('Drop error:', err);
      }
    });
  });
}

// Vote drop handler - defaults to 'vote' since we removed modes
async function handleVoteDrop(itemId, category, voter) {
  const item = voteItems.find(i => i.id === itemId);
  if (item?.is_completed) return;

  const existing = votes.find(v => v.item_id === itemId && v.category === category && v.voter === voter);

  if (existing) {
     // If already voted, maybe we don't need to do anything, or we could toggle?
     // For now, just re-saving acts as confirmation, or we could alert.
     // But let's just ignore if exactly same.
     return;
  } else {
    const { data, error } = await db
      .from('votes')
      .insert({ item_id: itemId, category, voter, vote_type: 'vote' })
      .select()
      .single();
    if (!error && data) {
      votes.push(data);
      renderTable();
    }
  }
}

// ============================================
// Data Loading
// ============================================
async function loadData() {
  const loading = document.getElementById('voteLoading');
  loading.classList.remove('hidden');

  try {
    const [itemsRes, votesRes] = await Promise.all([
      db.from('vote_items').select('*').order('created_at', { ascending: true }),
      db.from('votes').select('*')
    ]);

    if (itemsRes.error) console.error('Items load error:', itemsRes.error);
    if (votesRes.error) console.error('Votes load error:', votesRes.error);

    voteItems = itemsRes.data || [];
    votes = votesRes.data || [];

    renderTable();
    setupRealtime();
  } catch (err) {
    console.error('Load error:', err);
  } finally {
    loading.classList.add('hidden');
  }
}

// ============================================
// Realtime
// ============================================
function setupRealtime() {
  db
    .channel('vote-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'vote_items' }, (payload) => {
      handleRealtimeItems(payload);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'votes' }, (payload) => {
      handleRealtimeVotes(payload);
    })
    .subscribe();
}

function handleRealtimeItems(payload) {
  if (payload.eventType === 'INSERT') {
    if (!voteItems.find(i => i.id === payload.new.id)) {
      voteItems.push(payload.new);
    }
  } else if (payload.eventType === 'UPDATE') {
    const idx = voteItems.findIndex(i => i.id === payload.new.id);
    if (idx >= 0) voteItems[idx] = payload.new;
  } else if (payload.eventType === 'DELETE') {
    voteItems = voteItems.filter(i => i.id !== payload.old.id);
    votes = votes.filter(v => v.item_id !== payload.old.id);
  }
  renderTable();
}

function handleRealtimeVotes(payload) {
  if (payload.eventType === 'INSERT') {
    if (!votes.find(v => v.id === payload.new.id)) {
      votes.push(payload.new);
    }
  } else if (payload.eventType === 'UPDATE') {
    const idx = votes.findIndex(v => v.id === payload.new.id);
    if (idx >= 0) votes[idx] = payload.new;
  } else if (payload.eventType === 'DELETE') {
    votes = votes.filter(v => v.id !== payload.old.id);
  }
  renderTable();
}

// ============================================
// Add Item
// ============================================
async function addItem() {
  const input = document.getElementById('newItemInput');
  const name = input.value.trim();
  if (!name) {
    input.focus();
    return;
  }

  input.disabled = true;
  const { data, error } = await db
    .from('vote_items')
    .insert({ name })
    .select()
    .single();

  if (error) {
    console.error('Add item error:', error);
  }

  if (!error && data) {
    if (!voteItems.find(i => i.id === data.id)) {
      voteItems.push(data);
    }
    renderTable();
    input.value = '';
  }

  input.disabled = false;
  input.focus();
}

// ============================================
// Admin Password Check
// ============================================
function verifyAdminPassword() {
  const password = prompt('관리자 권한이 필요합니다.\n비밀번호를 입력하세요:');
  if (password === '022077') {
    return true;
  } else {
    if (password !== null) alert('비밀번호가 올바르지 않습니다.');
    return false;
  }
}

// ============================================
// Delete Item
// ============================================
async function deleteItem(itemId) {
  const item = voteItems.find(i => i.id === itemId);
  // Allow deleting completed items, but still requires admin check
  
  // Admin Check
  if (!verifyAdminPassword()) return;

  if (!confirm('정말로 이 물품을 삭제하시겠습니까?')) return;

  const { error } = await db
    .from('vote_items')
    .delete()
    .eq('id', itemId);

  if (!error) {
    voteItems = voteItems.filter(i => i.id !== itemId);
    votes = votes.filter(v => v.item_id !== itemId);
    renderTable();
  }
}

// ============================================
// Complete Vote
// ============================================
async function completeVote(itemId) {
  // Admin Check
  if (!verifyAdminPassword()) return;

  if (!confirm('투표를 완료하시겠습니까?\n완료 후에는 수정할 수 없습니다.')) return;

  const { error } = await db
    .from('vote_items')
    .update({ is_completed: true })
    .eq('id', itemId);

  if (!error) {
    const item = voteItems.find(i => i.id === itemId);
    if (item) item.is_completed = true;
    renderTable();
  }
}

// ============================================
// Remove Vote
// ============================================
async function removeVote(voteId) {
  const vote = votes.find(v => v.id === voteId);
  if (!vote) return;
  const item = voteItems.find(i => i.id === vote.item_id);
  if (item?.is_completed) return;

  // Ideally, users can remove their own votes without admin password, 
  // currently we allow it freely.
  // User asked for "each row" deletion to be admin protected, but "remove vote" 
  // is just removing a stamp. I'll keep this open for now as it wasn't specified 
  // to be admin-only, only "each row delete" (item delete).

  const { error } = await db
    .from('votes')
    .delete()
    .eq('id', voteId);

  if (!error) {
    votes = votes.filter(v => v.id !== voteId);
    renderTable();
  }
}

// ============================================
// Render
// ============================================
function renderTable() {
  const tbody = document.getElementById('voteTableBody');
  const emptyState = document.getElementById('emptyState');

  if (voteItems.length === 0) {
    tbody.innerHTML = '';
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';

  tbody.innerHTML = voteItems.map(item => {
    const isCompleted = item.is_completed;
    const rowClass = isCompleted ? 'completed' : '';

    const categoryCells = CATEGORIES.map(cat => {
      const cellVotes = votes.filter(v => v.item_id === item.id && v.category === cat);
      const stampHtml = cellVotes.map(v => {
        // Updated stamp display logic
        const removeBtn = isCompleted ? '' : `<button class="remove-vote" onclick="removeVote('${v.id}')" title="취소">×</button>`;
        return `<span class="stamp-vote ${isCompleted ? 'completed' : ''}">${v.voter}${removeBtn}</span>`;
      }).join('');

      const completedClass = isCompleted ? 'completed' : '';
      return `<td>
        <div class="drop-zone ${completedClass}" data-item-id="${item.id}" data-category="${cat}">
          ${stampHtml || ''}
        </div>
      </td>`;
    }).join('');

    const deleteBtn = `<button class="item-delete-btn" onclick="deleteItem('${item.id}')" title="삭제">🗑</button>`;
    const completeBtn = isCompleted
      ? '<button class="complete-btn completed">✅ 완료</button>'
      : `<button class="complete-btn" onclick="completeVote('${item.id}')">투표 완료</button>`;

    return `<tr class="${rowClass}">
      <td>
        <div class="item-name">
          <span class="item-text">${escapeHtml(item.name)}</span>
          ${deleteBtn}
        </div>
      </td>
      ${categoryCells}
      <td>${completeBtn}</td>
    </tr>`;
  }).join('');

  // Re-setup drop zones
  setupDropZones();
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ============================================
// Start
// ============================================
document.addEventListener('DOMContentLoaded', init);
