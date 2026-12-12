(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(.2,.7,.2,1)';
const anim = (el, kf, o = {}) => REDUCED ? null : el.animate(kf, { duration: 500, easing: EASE, fill: 'backwards', ...o });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Data ---------- */
const BOOKS = [
 { id: 1, title: 'Introduction to Algorithms', author: 'Thomas H. Cormen', cat: 'Computer Science', isbn: '978-0262033848', rating: 4.9, reviews: 142, copies: 6 },
 { id: 2, title: 'Clean Code: Agile Software', author: 'Robert C. Martin', cat: 'Computer Science', isbn: '978-0132350884', rating: 4.8, reviews: 215, copies: 4 },
 { id: 3, title: 'Principles of Microeconomics', author: 'N. Gregory Mankiw', cat: 'Business', isbn: '978-1305971493', rating: 4.6, reviews: 89, copies: 0 },
 { id: 4, title: 'Engineering Mechanics: Dynamics', author: 'J. L. Meriam', cat: 'Engineering', isbn: '978-1118885840', rating: 4.7, reviews: 64, copies: 8 },
 { id: 5, title: 'Calculus: Early Transcendentals', author: 'James Stewart', cat: 'Mathematics', isbn: '978-1285740621', rating: 4.7, reviews: 120, copies: 5 },
 { id: 6, title: 'Introduction to Linear Algebra', author: 'Gilbert Strang', cat: 'Mathematics', isbn: '978-0980232776', rating: 4.8, reviews: 97, copies: 3 },
 { id: 7, title: 'Database System Concepts', author: 'Abraham Silberschatz', cat: 'Computer Science', isbn: '978-0078022159', rating: 4.5, reviews: 76, copies: 2 },
 { id: 8, title: 'Operating System Concepts', author: 'Abraham Silberschatz', cat: 'Computer Science', isbn: '978-1118063330', rating: 4.6, reviews: 101, copies: 0 },
 { id: 9, title: 'Marketing Management', author: 'Philip Kotler', cat: 'Business', isbn: '978-0133856460', rating: 4.4, reviews: 58, copies: 7 },
 { id: 10, title: 'Pride and Prejudice', author: 'Jane Austen', cat: 'Literature', isbn: '978-0141439518', rating: 4.8, reviews: 188, copies: 9 },
 { id: 11, title: 'Fluid Mechanics', author: 'Frank M. White', cat: 'Engineering', isbn: '978-0073398273', rating: 4.5, reviews: 52, copies: 3 },
 { id: 12, title: 'Hamlet', author: 'William Shakespeare', cat: 'Literature', isbn: '978-0743477123', rating: 4.7, reviews: 134, copies: 4 }
];
const USERS = { student: { id: 'STU-2026-0421', pin: 'password123', name: 'Student' }, admin: { id: 'admin', pin: 'admin123', name: 'Librarian' } };

/* ---------- Storage (safe) ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const user = () => { try { return JSON.parse(sessionStorage.getItem('lms_user')); } catch { return null; } };
const loans = () => store.get('lms_loans', []);
const available = b => Math.max(0, b.copies - loans().filter(l => l.id === b.id && l.type === 'borrow').length);

/* ---------- Toast ---------- */
function toast(msg, type = 'ok') {
  let box = $('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.append(box); }
  const t = document.createElement('div'); t.className = 'toast ' + type;
  t.innerHTML = `<i class="fa-solid ${type === 'ok' ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i><span>${esc(msg)}</span>`;
  box.append(t);
  anim(t, [{ opacity: 0, transform: 'translateX(40px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 400 });
  setTimeout(() => { const a = anim(t, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(10px)' }], { duration: 300, fill: 'forwards' }); a ? a.onfinish = () => t.remove() : t.remove(); }, 3200);
}

/* ---------- Modal ---------- */
function openModal(html) {
  closeModal(true);
  const ov = document.createElement('div'); ov.className = 'overlay'; ov.id = 'modal-ov';
  ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><button class="modal-close" aria-label="Close">&times;</button>${html}</div>`;
  document.body.append(ov);
  const m = $('.modal', ov);
  anim(ov, [{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
  anim(m, [{ opacity: 0, transform: 'translateY(30px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('.modal-close')) closeModal(); });
  return m;
}
function closeModal(instant) {
  const ov = $('#modal-ov'); if (!ov) return;
  ov.id = '';
  const a = instant ? null : anim(ov, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
  a ? a.onfinish = () => ov.remove() : ov.remove();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

/* ---------- Books: modals & actions ---------- */
function badge(b) {
  const n = available(b);
  return n > 0 ? `<span class="badge badge-success"><i class="fa-solid fa-circle-check"></i> ${n} Available</span>` : `<span class="badge badge-danger"><i class="fa-solid fa-circle-xmark"></i> Reserved</span>`;
}
window.viewBookDetails = id => {
  const b = BOOKS.find(x => x.id === id); if (!b) return;
  const m = openModal(`<h3>${esc(b.title)}</h3><p class="meta">by ${esc(b.author)}</p>
    <p><strong>Category:</strong> ${esc(b.cat)}</p><p><strong>ISBN:</strong> ${b.isbn}</p>
    <p><strong>Rating:</strong> <span style="color:#d97706"><i class="fa-solid fa-star"></i> ${b.rating}</span> (${b.reviews} reviews)</p>
    <p style="margin:.8rem 0">${badge(b)}</p>
    <button class="btn btn-primary" id="m-act"><i class="fa-solid fa-book-bookmark"></i> ${available(b) ? 'Borrow this book' : 'Reserve this book'}</button>`);
  $('#m-act', m).onclick = () => openBorrowModal(id);
};
window.openBorrowModal = id => {
  const b = BOOKS.find(x => x.id === id); if (!b) return;
  const u = user(), ok = available(b) > 0, verb = ok ? 'Borrow' : 'Reserve';
  if (!u) {
    const m = openModal(`<h3>Sign in required</h3><p class="meta">Please sign in to ${verb.toLowerCase()} “${esc(b.title)}”.</p><a class="btn btn-primary" href="student-login.html">Go to Student Login</a>`);
    return;
  }
  const due = new Date(Date.now() + 14 * 864e5).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const m = openModal(`<h3>${verb} “${esc(b.title)}”</h3><p class="meta">by ${esc(b.author)}</p>
    <p>${ok ? `Loan period: <strong>14 days</strong>. Due date: <strong>${due}</strong>.` : 'All copies are out. You will be notified when one is returned.'}</p>
    <div style="display:flex;gap:.6rem;margin-top:1.2rem"><button class="btn btn-primary" id="m-ok">Confirm ${verb}</button><button class="btn btn-outline" id="m-no">Cancel</button></div>`);
  $('#m-no', m).onclick = () => closeModal();
  $('#m-ok', m).onclick = () => {
    const l = loans();
    if (l.some(x => x.id === id)) { toast('You already have this title.', 'err'); return closeModal(); }
    if (ok && l.filter(x => x.type === 'borrow').length >= 5) { toast('Borrow limit of 5 books reached.', 'err'); return closeModal(); }
    l.push({ id, type: ok ? 'borrow' : 'reserve', due }); store.set('lms_loans', l);
    closeModal(); toast(ok ? `Borrowed “${b.title}”. Due ${due}.` : `Reserved “${b.title}”.`);
    renderCatalog();
  };
};
function showLoans() {
  const l = loans();
  const rows = l.map(x => { const b = BOOKS.find(k => k.id === x.id); return `<div class="loan"><span><strong>${esc(b.title)}</strong><br><small>${x.type === 'borrow' ? 'Due ' + esc(x.due) : 'Reserved'}</small></span><button class="btn btn-sm btn-outline" data-ret="${x.id}">${x.type === 'borrow' ? 'Return' : 'Cancel'}</button></div>`; }).join('');
  const m = openModal(`<h3>My Loans & Reservations</h3><p class="meta">${l.length} item(s)</p>${rows || '<p>Nothing borrowed yet.</p>'}`);
  $$('[data-ret]', m).forEach(btn => btn.onclick = () => {
    const row = btn.closest('.loan');
    store.set('lms_loans', loans().filter(x => x.id !== +btn.dataset.ret));
    const a = anim(row, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(40px)' }], { duration: 300, fill: 'forwards' });
    const done = () => { row.remove(); toast('Updated.'); renderCatalog(); };
    a ? a.onfinish = done : done();
  });
}

/* ---------- Catalog ---------- */
function bookCard(b, i) {
  const ok = available(b) > 0;
  return `<div class="book-card" data-i="${i}"><div class="book-cover book-cover-accent-${(b.id % 4) + 1}"><div class="book-cover-badge">${badge(b)}</div><i class="fa-solid fa-book-open"></i></div>
  <div class="book-details"><span class="book-category">${esc(b.cat)}</span><h3 class="book-title">${esc(b.title)}</h3><p class="book-author">by ${esc(b.author)}</p>
  <div class="book-meta"><div class="book-rating"><i class="fa-solid fa-star"></i> ${b.rating} <small>(${b.reviews})</small></div><span>ISBN: ${b.isbn.slice(0, 10)}...</span></div>
  <div class="book-actions"><button class="btn btn-sm ${ok ? 'btn-primary' : 'btn-outline'}" onclick="openBorrowModal(${b.id})"><i class="fa-${ok ? 'solid fa-book-bookmark' : 'regular fa-clock'}"></i> ${ok ? 'Borrow' : 'Reserve'}</button>
  <button class="btn btn-sm btn-outline" onclick="viewBookDetails(${b.id})">Details</button></div></div></div>`;
}
function renderCatalog() {
  const grid = $('#catalog-book-grid'); if (!grid) return;
  const q = $('#catalog-search').value.trim().toLowerCase(), cat = $('#category-filter').value, sort = $('#sort-filter').value;
  let list = BOOKS.filter(b => (cat === 'all' || b.cat === cat) && (!q || [b.title, b.author, b.isbn, b.isbn.replace(/-/g, '')].some(s => s.toLowerCase().includes(q.replace(/-/g, '')) || s.toLowerCase().includes(q))));
  list.sort((a, b) => sort === 'rating' ? b.rating - a.rating : sort === 'availability' ? available(b) - available(a) : a.title.localeCompare(b.title));
  grid.innerHTML = list.length ? list.map(bookCard).join('') : '<p class="empty"><i class="fa-regular fa-face-frown" style="font-size:2rem"></i><br>No books match your search.</p>';
  $$('.book-card', grid).forEach((c, i) => anim(c, [{ opacity: 0, transform: 'translateY(30px) scale(.96)' }, { opacity: 1, transform: 'none' }], { delay: Math.min(i, 12) * 60 }));
  tiltAll(grid);
}
function initCatalog() {
  if (!$('#catalog-book-grid')) return;
  const p = new URLSearchParams(location.search);
  if (p.get('search')) $('#catalog-search').value = p.get('search');
  const c = p.get('category'); if (c && $$('#category-filter option').some(o => o.value === c)) $('#category-filter').value = c;
  let t; $('#catalog-search').addEventListener('input', () => { clearTimeout(t); t = setTimeout(renderCatalog, 180); });
  ['#category-filter', '#sort-filter'].forEach(s => $(s).addEventListener('change', renderCatalog));
  renderCatalog();
}

/* ---------- Visual effects ---------- */
function tiltAll(root = document) {
  if (REDUCED) return;
  $$('.book-card, .category-card, .service-card, .info-card', root).forEach(el => {
    if (el._tilt) return; el._tilt = true;
    el.addEventListener('mousemove', e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; el.style.transform = `perspective(700px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`; });
    el.addEventListener('mouseleave', () => { const a = el.animate([{ transform: el.style.transform || 'none' }, { transform: 'none' }], { duration: 300, easing: EASE }); el.style.transform = ''; });
  });
}
function ripples() {
  document.addEventListener('click', e => {
    const b = e.target.closest('.btn'); if (!b || REDUCED) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, s = document.createElement('span');
    s.className = 'ripple'; Object.assign(s.style, { width: d + 'px', height: d + 'px', left: e.clientX - r.left - d / 2 + 'px', top: e.clientY - r.top - d / 2 + 'px' });
    b.append(s); s.animate([{ transform: 'scale(0)', opacity: .6 }, { transform: 'scale(1)', opacity: 0 }], { duration: 600 }).onfinish = () => s.remove();
  });
}
function reveal() {
  const sel = '.section-header, .category-card, .book-card, .service-card, .info-card, .notice-box, .auth-card, .faq-item, table, .two-col > *';
  const els = $$(sel).filter(el => !el.closest('#catalog-book-grid'));
  if (REDUCED || !('IntersectionObserver' in window)) return;
  els.forEach(el => el.style.opacity = 0);
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return; const el = en.target, sib = [...el.parentElement.children].indexOf(el);
    el.style.opacity = ''; anim(el, [{ opacity: 0, transform: 'translateY(36px)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: Math.min(sib, 6) * 90 });
    io.unobserve(el);
  }), { threshold: .12 });
  els.forEach(el => io.observe(el));
}
function counters() {
  $$('.stat-number[data-count]').forEach(el => {
    const end = +el.dataset.count, dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '', dur = 1800, fmt = v => v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
    el.textContent = fmt(0); if (REDUCED) { el.textContent = fmt(end); return; }
    new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); const t0 = performance.now();
      (function tick(t) { const p = Math.min((t - t0) / dur, 1); el.textContent = fmt(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); })(t0);
    }).observe(el);
  });
}
function heroTitle() {
  const h = $('.hero-title'); if (!h || REDUCED) return;
  const words = h.textContent.trim().split(/\s+/); h.setAttribute('aria-label', h.textContent.trim());
  h.innerHTML = words.map(w => `<span class="w" aria-hidden="true">${esc(w)}</span>`).join(' ');
  $$('.w', h).forEach((w, i) => anim(w, [{ opacity: 0, transform: 'translateY(40px) rotate(4deg)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 200 + i * 90 }));
  ['.hero-tag', '.hero-subtitle', '.hero-search-form', '.hero-stats'].forEach((s, i) => { const e = $(s); e && anim(e, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 100 + i * 250 }); });
}
function header() {
  const bar = document.createElement('div'); bar.id = 'progress'; document.body.prepend(bar);
  const hd = $('.main-header'); let tick = false;
  const upd = () => { const h = document.documentElement, p = h.scrollTop / ((h.scrollHeight - h.clientHeight) || 1); bar.style.transform = `scaleX(${p})`; hd && hd.classList.toggle('scrolled', h.scrollTop > 10); tick = false; };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  const tg = $('.mobile-toggle'), menu = $('.nav-menu');
  if (tg && menu) tg.addEventListener('click', () => {
    const open = menu.classList.toggle('open'); tg.setAttribute('aria-expanded', open);
    tg.firstElementChild.className = open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
    if (open) anim(menu, [{ opacity: 0, transform: 'translateY(-12px)' }, { opacity: 1, transform: 'none' }], { duration: 300 });
  });
}

/* ---------- Auth ---------- */
function shake(el) { anim(el, [{ transform: 'translateX(0)' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(0)' }], { duration: 400 }); }

function initLogin(formId, idId, pinId, role, msgId) {
  const f = $(formId);
  if (!f) return;

  f.addEventListener('submit', async e => {
    e.preventDefault();

    const id = $(idId).value.trim();
    const pin = $(pinId).value;
    const msg = $(msgId);

    // STUDENT LOGIN: Flask + MongoDB API
    if (role === 'student') {
      msg.textContent = 'Checking login...';

      try {
        const response = await fetch('/api/student/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            student_id: id,
            password: pin
          })
        });

        const data = await response.json();

        if (response.ok && data.success) {
          msg.textContent = data.message;

          const card = $('.auth-card');
          const animation = anim(card, [
            { opacity: 1, transform: 'none' },
            {
              opacity: 0,
              transform: 'translateY(-30px) scale(.95)'
            }
          ], {
            duration: 400,
            fill: 'forwards'
          });

          if (animation) {
            animation.onfinish = () => {
              location.href = data.redirect || '/student-dashboard';
            };
          } else {
            location.href = data.redirect || '/student-dashboard';
          }

        } else {
          msg.textContent =
            data.message || 'Invalid Student ID or Password.';

          shake($('.auth-card'));
        }

      } catch (error) {
        msg.textContent =
          'Unable to connect to server. Please try again.';

        shake($('.auth-card'));
        console.error('Student login error:', error);
      }

      return;
    }

    // ADMIN LOGIN: Original behavior unchanged
    const u = USERS[role];

    if (
      id.toLowerCase() === u.id.toLowerCase() &&
      pin === u.pin
    ) {
      sessionStorage.setItem(
        'lms_user',
        JSON.stringify({
          id: u.id,
          name: u.name,
          role
        })
      );

      sessionStorage.setItem(
        'lms_flash',
        `Welcome back, ${u.name}!`
      );

      const card = $('.auth-card');

      const a = anim(card, [
        { opacity: 1, transform: 'none' },
        {
          opacity: 0,
          transform: 'translateY(-30px) scale(.95)'
        }
      ], {
        duration: 400,
        fill: 'forwards'
      });

      a
        ? a.onfinish = () => location.href = 'index.html'
        : location.href = 'index.html';

    } else {
      msg.textContent =
        'Invalid ID or password. Use the demo credentials below.';

      shake($('.auth-card'));
    }
  });
}

function navAuth() {
  const u = user(), slot = $('#nav-login'); 
  if (u && slot) {
    slot.outerHTML = `<button class="btn btn-sm btn-outline" id="nav-loans"><i class="fa-solid fa-user"></i> ${esc(u.name)}</button><button class="btn btn-sm btn-primary" id="nav-logout"><i class="fa-solid fa-right-from-bracket"></i> Logout</button>`;
    $('#nav-loans').onclick = showLoans;
    $('#nav-logout').onclick = () => { sessionStorage.removeItem('lms_user'); sessionStorage.setItem('lms_flash', 'You have been signed out.'); location.reload(); };
  }
  const fl = sessionStorage.getItem('lms_flash'); if (fl) { sessionStorage.removeItem('lms_flash'); setTimeout(() => toast(fl), 400); }
}

/* ---------- FAQ, forms ---------- */
function faq() {
  $$('.faq-item').forEach(item => {
    const q = $('.faq-q', item), a = $('.faq-a', item), ic = $('i', q); let open = false;
    q.addEventListener('click', () => {
      open = !open; q.setAttribute('aria-expanded', open);
      const h = a.scrollHeight; a.style.height = open ? h + 'px' : '0';
      a.animate(open ? [{ height: '0px' }, { height: h + 'px' }] : [{ height: h + 'px' }, { height: '0px' }], { duration: 350, easing: EASE });
      ic.animate([{ transform: `rotate(${open ? 0 : 180}deg)` }, { transform: `rotate(${open ? 180 : 0}deg)` }], { duration: 350, fill: 'forwards' });
    });
  });
}
function simpleForms() {
  $$('form[data-toast]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const bad = $$('[required]', f).find(i => !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value)));
    if (bad) { bad.focus(); shake(f); return toast('Please fill in all fields correctly.', 'err'); }
    toast(f.dataset.toast); f.reset();
  }));
}

/* ---------- Init ---------- */
document.addEventListener('DOMContentLoaded', () => {
  header(); navAuth(); ripples(); heroTitle(); counters(); initCatalog(); faq(); simpleForms();
  initLogin('#student-login-form', '#student-id', '#student-password', 'student', '#login-msg');
  initLogin('#admin-login-form', '#admin-id', '#admin-password', 'admin', '#login-msg');
  reveal(); tiltAll();
});
})();

/* =====================================
   DARK MODE & LIGHT MODE
===================================== */

function initTheme() {
  const savedTheme = localStorage.getItem('lms-theme') || 'light';

  // Apply saved theme
  document.documentElement.setAttribute('data-theme', savedTheme);

  // Find navigation actions
  const navActions = document.querySelector('.nav-actions');

  if (!navActions) return;

  // Create theme toggle button
  const themeButton = document.createElement('button');

  themeButton.className = 'theme-toggle';
  themeButton.type = 'button';
  themeButton.setAttribute('aria-label', 'Toggle theme');
  themeButton.title = 'Toggle Dark/Light Mode';

  // Update button icon
  function updateIcon(theme) {
    themeButton.innerHTML = theme === 'dark'
      ? '<i class="fa-solid fa-sun"></i>'
      : '<i class="fa-solid fa-moon"></i>';
  }

  updateIcon(savedTheme);

  // Insert button before mobile menu button
  const mobileToggle = navActions.querySelector('.mobile-toggle');

  if (mobileToggle) {
    navActions.insertBefore(themeButton, mobileToggle);
  } else {
    navActions.appendChild(themeButton);
  }

  // Toggle theme
  themeButton.addEventListener('click', function () {
    const currentTheme =
      document.documentElement.getAttribute('data-theme');

    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', newTheme);

    localStorage.setItem('lms-theme', newTheme);

    updateIcon(newTheme);
  });
}

// Initialize theme
initTheme();
