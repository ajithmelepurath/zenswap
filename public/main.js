const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const state = {
  currentType: 'all',
  currentTab: 'sell',
  user: null,
  uploadedFiles: [],
};

// Utils
const escapeHtml = (str) => {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
};

async function getCurrentUser() {
  try {
    const res = await fetch('/api/auth/me');
    const json = await res.json();
    state.user = json.user;
  } catch (_) {
    state.user = null;
  }
  renderUserSlot();
}

function renderUserSlot() {
  const slot = $('#user-slot');
  if (!slot) return;

  if (state.user) {
    const initials = state.user.name?.[0].toUpperCase() || 'U';
    const roleLabel = state.user.role === 'donor' ? 'Donor' : (state.user.role === 'receiver' ? 'Charity' : '');

    slot.innerHTML = `
      <div class="user-menu" style="display: flex; align-items: center; gap: 12px; background: var(--glass); padding: 6px 16px; border-radius: 99px; cursor: pointer" onclick="toggleMenu()">
        <div class="user-info" style="text-align: right">
          <div style="font-size: 14px; font-weight: 600">${escapeHtml(state.user.name)}</div>
          <div style="font-size: 10px; color: var(--primary)">${roleLabel}</div>
        </div>
        <div class="avatar" style="width: 36px; height: 36px; background: var(--primary); color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700">${initials}</div>
      </div>
      <div id="dropdown-menu" class="hidden" style="position: absolute; top: 60px; right: 24px; background: var(--card); border: 1px solid var(--border); border-radius: 12px; width: 180px; box-shadow: var(--shadow-lg); z-index: 1000">
        <div style="padding: 12px; border-bottom: 1px solid var(--border); font-size: 12px; color: var(--text-muted)">Welcome!</div>
        <a href="#" style="display: block; padding: 12px; text-decoration: none; color: var(--text); font-size: 14px" onclick="logout()">Sign Out</a>
      </div>
    `;
  } else {
    slot.innerHTML = `
      <div style="display: flex; gap: 12px">
        <a href="/login.html" class="btn btn-ghost" style="padding: 10px 20px; font-size: 14px">Sign In</a>
        <a href="/signup.html" class="btn" style="padding: 10px 20px; font-size: 14px">Join Now</a>
      </div>
    `;
  }
}

function toggleMenu() {
  $('#dropdown-menu')?.classList.toggle('hidden');
}

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.reload();
}

// Listings
async function fetchListings() {
  const params = new URLSearchParams();
  if (state.currentType !== 'all') params.set('type', state.currentType);
  const q = $('#main-search')?.value.trim() || '';
  if (q) params.set('q', q);

  if (state.user) params.set('role', state.user.role);

  const res = await fetch(`/api/listings?${params}`);
  const items = await res.json();
  renderListings(items);
}

function renderListings(items) {
  const container = $('#listings');
  if (!items.length) {
    container.innerHTML = `
      <div class="col-span-full" style="padding: 80px 20px; text-align: center; background: var(--glass); border: 2px dashed var(--border); border-radius: var(--radius-lg)">
        <i class="fa-solid fa-box-open" style="font-size: 48px; color: var(--text-muted); margin-bottom: 16px; display: block"></i>
        <h3 style="margin: 0">No listings found</h3>
        <p class="muted">Try adjusting your search or be the first to list something!</p>
      </div>
    `;
    return;
  }

  container.innerHTML = items.map(item => `
    <article class="card" onclick="showDetail('${item._id}')">
      <div class="card-badge ${item.type}">${item.type}</div>
      <div class="card-img-container">
        ${item.images?.[0]
      ? `<img src="${item.images[0]}" class="card-img" alt="${escapeHtml(item.title)}">`
      : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--text-muted);font-size:48px"><i class="fa-solid fa-image"></i></div>`
    }
      </div>
      <div class="card-content">
        <div class="card-price">${item.type === 'donate' ? 'FREE' : (item.price != null ? `${item.currency || 'USD'} ${item.price}` : 'Contact')}</div>
        <div class="card-title">${escapeHtml(item.title)}</div>
        <div class="card-location"><i class="fa-solid fa-location-dot"></i> ${escapeHtml(item.location)}</div>
      </div>
    </article>
  `).join('');
}

// Modal Toggle
function setupModals() {
  const createBtn = $('#create-btn');
  const modal = $('#create-modal');
  const closeBtn = $('#modal-close');

  createBtn.addEventListener('click', () => {
    if (!state.user) {
      window.location.href = '/login.html';
      return;
    }
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  });

  closeBtn.addEventListener('click', () => {
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  });

  $('#detail-close').addEventListener('click', () => {
    $('#detail-modal').classList.add('hidden');
    document.body.style.overflow = '';
  });
}

// Form Handlers
function setupForm() {
  const tabBtns = $$('.tab-btn');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.currentTab = btn.dataset.tab;
      updateFormFields();
    });
  });

  $('#file-input').addEventListener('change', handleFileSelect);

  $('#create-form').addEventListener('submit', handleFormSubmit);
}

function updateFormFields() {
  const priceGroup = $('#price-group');
  const currencyGroup = $('#currency-group');
  const exchangeGroup = $('#exchange-group');

  // Reset
  priceGroup.classList.remove('hidden');
  currencyGroup.classList.remove('hidden');
  exchangeGroup.classList.add('hidden');

  if (state.currentTab === 'donate') {
    priceGroup.classList.add('hidden');
    currencyGroup.classList.add('hidden');
  } else if (state.currentTab === 'exchange') {
    exchangeGroup.classList.remove('hidden');
  } else if (state.currentTab === 'buy') {
    // maybe rename price to "Budget"
    priceGroup.querySelector('label').textContent = 'Budget (Max)';
  } else {
    priceGroup.querySelector('label').textContent = 'Price';
  }
}

async function handleFileSelect(e) {
  const files = Array.from(e.target.files);
  if (state.uploadedFiles.length + files.length > 6) {
    alert('Max 6 images');
    return;
  }

  for (const file of files) {
    if (file.size > 5 * 1024 * 1024) continue;
    state.uploadedFiles.push(file);

    // Preview
    const reader = new FileReader();
    reader.onload = (ev) => {
      const div = document.createElement('div');
      div.className = 'preview-item';
      div.innerHTML = `
        <img src="${ev.target.result}">
        <button type="button" class="remove-btn">&times;</button>
      `;
      div.querySelector('.remove-btn').onclick = () => {
        const idx = state.uploadedFiles.indexOf(file);
        if (idx > -1) state.uploadedFiles.splice(idx, 1);
        div.remove();
      };
      $('#preview-container').appendChild(div);
    };
    reader.readAsDataURL(file);
  }
  e.target.value = '';
}

async function handleFormSubmit(e) {
  e.preventDefault();
  const status = $('#form-status');
  status.textContent = 'Preparing...';

  try {
    // 1. Upload images
    let imageUrls = [];
    if (state.uploadedFiles.length > 0) {
      status.textContent = 'Uploading images...';
      const formData = new FormData();
      state.uploadedFiles.forEach(f => formData.append('files', f));

      const uploadRes = await fetch('/api/uploads', {
        method: 'POST',
        body: formData
      });
      const uploadJson = await uploadRes.json();
      imageUrls = uploadJson.urls || [];
    }

    // 2. Submit listing
    status.textContent = 'Publishing...';
    const form = e.target;
    const data = new FormData(form);
    const body = Object.fromEntries(data.entries());

    body.type = state.currentTab;
    body.images = imageUrls;
    if (body.price) body.price = Number(body.price);

    const res = await fetch('/api/listings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!res.ok) throw new Error('Failed to publish');

    status.textContent = 'Success! Redirecting...';
    setTimeout(() => {
      window.location.reload();
    }, 1000);

  } catch (err) {
    status.textContent = err.message;
  }
}

async function showDetail(id) {
  const modal = $('#detail-modal');
  const content = $('#detail-content');

  modal.classList.remove('hidden');
  content.innerHTML = '<div style="text-align:center;padding:40px"><i class="fa-solid fa-circle-notch fa-spin" style="font-size:32px"></i></div>';

  try {
    const res = await fetch(`/api/listings`); // Simple fetch all then find for now, or use listById if implemented
    const items = await res.json();
    const item = items.find(i => i._id === id);

    if (!item) throw new Error('Not found');

    const badgeIcon = item.type === 'donate' ? 'fa-heart' : 'fa-tag';

    content.innerHTML = `
      <div class="detail-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 32px">
        <div class="detail-gallery">
          ${item.images?.map(img => `<img src="${img}" style="width:100%; border-radius:12px; margin-bottom:12px; border:1px solid var(--border)">`).join('') || ''}
        </div>
        <div class="detail-info">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px">
            <span class="card-badge ${item.type}"><i class="fa-solid ${badgeIcon}"></i> ${item.type}</span>
            <span class="muted">${item.category}</span>
          </div>
          <h1 style="margin-bottom: 8px">${escapeHtml(item.title)}</h1>
          <div style="font-size: 32px; font-weight: 800; color: var(--primary); margin-bottom: 24px">
            ${item.type === 'donate' ? 'FREE DONATION' : (item.price != null ? `${item.currency || 'USD'} ${item.price}` : 'Contact for Price')}
          </div>
          
          <div style="background: var(--glass); padding: 20px; border-radius: 12px; margin-bottom: 24px">
            <div style="font-size: 14px; font-weight: 600; margin-bottom: 8px; color: var(--text-muted)">Location</div>
            <div style="display: flex; align-items: center; gap: 8px">
              <i class="fa-solid fa-location-dot" style="color: var(--primary)"></i>
              <span>${escapeHtml(item.location)}</span>
            </div>
          </div>

          <div style="margin-bottom: 24px">
            <div style="font-size: 14px; font-weight: 600; margin-bottom: 8px; color: var(--text-muted)">Description</div>
            <p style="line-height: 1.6; color: var(--text-muted)">${escapeHtml(item.description)}</p>
          </div>

          ${item.exchangeDesired ? `
            <div style="background: rgba(139, 92, 246, 0.1); border: 1px solid rgba(139, 92, 246, 0.2); padding: 16px; border-radius: 12px; margin-bottom: 24px">
              <div style="font-size: 12px; font-weight: 700; color: #a78bfa; text-transform: uppercase">Desired Swap</div>
              <div style="font-size: 15px">${escapeHtml(item.exchangeDesired)}</div>
            </div>
          ` : ''}

          <div style="display: flex; gap: 12px">
            <button class="btn" style="flex: 1">Contact Owner</button>
            <button class="btn btn-ghost" style="width: 50px"><i class="fa-regular fa-heart"></i></button>
          </div>
        </div>
      </div>
    `;

  } catch (err) {
    content.innerHTML = `<p style="text-align:center;padding:40px;color:red">Error loading details</p>`;
  }
}

// Global Nav
function setupNavigation() {
  const navItems = $$('.nav-item[data-type]');

  if (state.user?.role === 'receiver') {
    state.currentType = 'donate';
    navItems.forEach(item => {
      const type = item.dataset.type;
      if (type && type !== 'all' && type !== 'donate') {
        item.style.display = 'none';
      }
    });
    // Also hide the "plus" button for receivers since they typically receive, not list (optional, but keep it for now)
  }

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      navItems.forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      state.currentType = item.dataset.type;
      fetchListings();
    });
  });

  const categoryChips = $$('.chip[data-category]');
  categoryChips.forEach(chip => {
    chip.addEventListener('click', () => {
      categoryChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      fetchListings(); // Search input and type are still in effect
    });
  });

  $('#main-search').addEventListener('input', debounce(() => {
    fetchListings();
  }, 400));
}

function debounce(fn, ms) {
  let timeout;
  return function () {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn.apply(this, arguments), ms);
  };
}

// Init
window.addEventListener('DOMContentLoaded', () => {
  getCurrentUser().then(fetchListings);
  setupModals();
  setupForm();
  setupNavigation();
});
