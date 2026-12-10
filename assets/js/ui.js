/* ==========================================================
   أدوات الواجهة المشتركة: نوافذ منبثقة، تنبيهات، تنسيق تواريخ...
   ========================================================== */

/* مسار الجذر: "" للصفحة الرئيسية و "../" للصفحات داخل المجلدات */
const BASE = document.body.dataset.base || '';

/* حماية النصوص من الأكواد (مهم جدًا عند عرض ما يكتبه المستخدم) */
function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* العدد مع المعدود بالعربية الصحيحة:
   arCount(1, ['درس', 'درسان', 'دروس', 'درسًا']) => "درس واحد"، 2 => "درسان"، 5 => "5 دروس"، 12 => "12 درسًا" */
function arCount(n, [one, two, few, many]) {
  if (n === 1) return `${one} واحد`;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}
const LESSONS_W = ['درس', 'درسان', 'دروس', 'درسًا'];
const QUIZZES_W = ['اختبار قصير', 'اختباران قصيران', 'اختبارات قصيرة', 'اختبارًا قصيرًا'];

/* نص سؤال أو خيار: يُعزل العدد السالب (مثل −3) باتجاه يسار-يمين حتى لا تنتقل إشارة السالب إلى يمينه في النص العربي */
function mathText(s) {
  return esc(s).replace(/(^|[\s(،,:=])([−-]\d[\d.,/²³]*)/g, '$1<bdi dir="ltr">$2</bdi>');
}

/* الفصل الدراسي للوحدة، وترتيب الوحدات: المادة ثم الفصل ثم ترتيب الإضافة */
function termName(t) {
  return ['', 'الفصل الدراسي الأول', 'الفصل الدراسي الثاني', 'الفصل الدراسي الثالث'][t || 1] || '';
}
const byUnitOrder = (a, b) => a.subjectId - b.subjectId || (a.term || 1) - (b.term || 1) || a.id - b.id;
/* أزرار اختيار الفصل الدراسي (الكل / الأول / الثاني) */
function termTabs(active) {
  return `<div class="segmented" id="termTabs" role="group" aria-label="الفصل الدراسي">
    ${[[0, 'كل الفصول'], [1, 'الفصل الأول'], [2, 'الفصل الثاني']].map(([t, n]) => `<button type="button" data-term="${t}" class="${t === active ? 'active' : ''}" aria-pressed="${t === active}">${n}</button>`).join('')}
  </div>`;
}
function bindTermTabs(root, onChange) {
  $$('#termTabs button', root).forEach((b) => (b.onclick = () => {
    $$('#termTabs button', root).forEach((x) => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); });
    onChange(Number(b.dataset.term));
  }));
}

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------------- التنسيق ---------------- */
const dateFmt = new Intl.DateTimeFormat('ar-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
const shortDateFmt = new Intl.DateTimeFormat('ar-u-nu-latn', { day: 'numeric', month: 'short' });
function fmtDate(iso, short = false) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  return (short ? shortDateFmt : dateFmt).format(d);
}

function gradeName(g) {
  const gr = SEED.grades.find((x) => x.id === Number(g));
  return gr ? gr.name : '';
}

function roleLabel(user) {
  if (user.role === 'admin') return 'مدير النظام';
  if (user.role === 'parent') return user.gender === 'f' ? 'ولية الأمر' : 'ولي الأمر';
  return user.gender === 'f' ? 'طالبة' : 'طالب';
}

function avatarSrc(user) {
  const map = { admin: 'admin', parent: user.gender === 'f' ? 'mother' : 'father', student: user.gender === 'f' ? 'girl' : 'boy' };
  return `${BASE}assets/img/avatar-${map[user.role]}.svg`;
}

function avatar(user, cls = '') {
  return `<span class="avatar ${cls}"><img src="${avatarSrc(user)}" alt=""></span>`;
}

function subjectName(id) {
  const s = Store.find('subjects', id);
  return s ? s.name : 'مادة محذوفة';
}

function subjectIcon(id, cls = '') {
  const s = Store.find('subjects', id);
  return `<span class="pill-icon tone-${s ? s.tone : 'blue'} ${cls}">${icon(s ? s.icon : 'book')}</span>`;
}

/* لون الدرجة: أخضر ممتاز، أصفر متوسط، أحمر ضعيف */
function scoreTone(score) {
  if (score === null || score === undefined) return '';
  if (score >= 85) return 'green';
  if (score >= 60) return 'amber';
  return 'red';
}

function levelLabel(score) {
  if (score === null || score === undefined) return 'لم يختبر بعد';
  if (score >= 85) return 'ممتاز';
  if (score >= 70) return 'جيد جدًا';
  if (score >= 60) return 'جيد';
  return 'يحتاج متابعة';
}

function emptyState(text, ic = 'info') {
  return `<div class="empty"><span class="pill-icon">${icon(ic, 'icon-lg')}</span><p>${esc(text)}</p></div>`;
}

/* ---------------- رسالة سريعة (Toast) ---------------- */
function toast(message, type = 'success') {
  let box = $('.toasts');
  if (!box) {
    box = document.createElement('div');
    box.className = 'toasts';
    box.setAttribute('role', 'status');
    document.body.appendChild(box);
  }
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `${icon(type === 'error' ? 'alert' : 'checkCircle')}<span>${esc(message)}</span>`;
  box.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

/* ---------------- النافذة المنبثقة (Modal) ----------------
   openModal({ title, body, footer, wide, onMount })
   ترجع دالة close لإغلاق النافذة */
function openModal({ title, body, footer = '', wide = false, onMount }) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `
    <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head">
        <h3>${esc(title)}</h3>
        <button class="icon-btn" data-close aria-label="إغلاق">${icon('x')}</button>
      </div>
      <div class="modal-body">${body}</div>
      ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
    </div>`;
  const close = () => {
    wrap.remove();
    document.removeEventListener('keydown', onKey);
  };
  /* Escape يغلق النافذة العليا فقط (عند فتح اختبار فوق نافذة الوحدة) */
  const onKey = (e) => {
    if (e.key !== 'Escape') return;
    const all = document.querySelectorAll('.modal-backdrop');
    if (all[all.length - 1] === wrap) close();
  };
  wrap.addEventListener('click', (e) => {
    if (e.target === wrap || e.target.closest('[data-close]')) close();
  });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(wrap);
  const first = wrap.querySelector('input, select, textarea');
  if (first) first.focus();
  if (onMount) onMount(wrap, close);
  return close;
}

/* نافذة تأكيد قبل الحذف */
function confirmBox(message, { okText = 'تأكيد الحذف', danger = true } = {}) {
  return new Promise((resolve) => {
    openModal({
      title: 'تأكيد',
      body: `<p style="margin:0">${esc(message)}</p>`,
      footer: `<button class="btn btn-ghost" data-close>إلغاء</button>
               <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok>${esc(okText)}</button>`,
      onMount(el, close) {
        el.addEventListener('click', (e) => {
          if (e.target.closest('[data-ok]')) { close(); resolve(true); }
          else if (e.target.closest('[data-close]') || e.target === el) resolve(false);
        });
      },
    });
  });
}

/* قراءة حقول نموذج كقاموس */
function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

/* خيارات القوائم المنسدلة */
function gradeOptions(selected) {
  return SEED.grades.map((g) => `<option value="${g.id}" ${Number(selected) === g.id ? 'selected' : ''}>${g.name}</option>`).join('');
}
function subjectOptions(selected, grade) {
  const list = grade ? Store.subjectsForGrade(grade) : Store.all('subjects');
  return list.map((s) => `<option value="${s.id}" ${Number(selected) === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
}

/* ---------------- الوضع النهاري / الليلي ----------------
   يُحفظ اختيار المستخدم في localStorage، وأول مرة نتبع إعداد الجهاز.
   (السطر الصغير داخل <head> في كل صفحة يطبّق الوضع قبل ظهور الصفحة) */
const THEME_KEY = 'moeen_theme';
function currentTheme() {
  return document.documentElement.dataset.theme || 'light';
}
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  localStorage.setItem(THEME_KEY, t);
  $$('.theme-toggle').forEach((b) => {
    b.setAttribute('aria-pressed', t === 'dark');
    b.setAttribute('aria-label', t === 'dark' ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي');
  });
}
function themeButton() {
  const dark = currentTheme() === 'dark';
  return `<button class="icon-btn theme-toggle" type="button" aria-pressed="${dark}" aria-label="${dark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}" title="الوضع النهاري / الليلي">
    <span class="i-light">${icon('moon')}</span><span class="i-dark">${icon('sun')}</span></button>`;
}
document.addEventListener('click', (e) => {
  if (e.target.closest('.theme-toggle')) setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
});

/* تاريخ اليوم بصيغة مقروءة */
function todayLong() {
  return new Intl.DateTimeFormat('ar-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
}
