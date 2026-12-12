/* ==========================================================
   هيكل لوحات التحكم: القائمة الجانبية + الشريط العلوي
   كل صفحة داخل student/ parent/ admin/ تستخدم هذا الملف.
   الصفحة تحدد نفسها عبر: <body data-role="student" data-page="exams">
   ========================================================== */

/* روابط القائمة الجانبية لكل دور (file = اسم ملف الصفحة) */
const NAV = {
  student: [
    { page: 'home', file: 'index.html', label: 'الرئيسية', icon: 'home' },
    { page: 'profile', file: 'profile.html', label: 'حسابي الدراسي', icon: 'user' },
    { page: 'subjects', file: 'subjects.html', label: 'المواد الدراسية', icon: 'book' },
    { page: 'exams', file: 'exams.html', label: 'الاختبارات', icon: 'clipboard' },
    { page: 'courses', file: 'courses.html', label: 'الوحدات والدروس', icon: 'play' },
    { page: 'tasks', file: 'tasks.html', label: 'المهام والواجبات', icon: 'checkCircle' },
    { page: 'notifications', file: 'notifications.html', label: 'التنبيهات', icon: 'bell' },
    { page: 'support', file: 'support.html', label: 'الدعم الفني', icon: 'headset' },
  ],
  parent: [
    { page: 'home', file: 'index.html', label: 'الرئيسية', icon: 'home' },
    { page: 'children', file: 'children.html', label: 'أبنائي وإضافة طفل', icon: 'users' },
    { page: 'progress', file: 'progress.html', label: 'متابعة مستوى الطالب', icon: 'chart' },
    { page: 'content', file: 'content.html', label: 'الاختبارات والوحدات', icon: 'clipboard' },
    { page: 'subscription', file: 'subscription.html', label: 'الاشتراك', icon: 'crown' },
    { page: 'tutor', file: 'tutor.html', label: 'المدرس الخصوصي', icon: 'cap' },
    { page: 'notifications', file: 'notifications.html', label: 'التنبيهات', icon: 'bell' },
    { page: 'support', file: 'support.html', label: 'الدعم الفني', icon: 'headset' },
  ],
  admin: [
    { page: 'home', file: 'index.html', label: 'الرئيسية', icon: 'home' },
    { page: 'subjects', file: 'subjects.html', label: 'إدارة المواد', icon: 'book' },
    { page: 'exams', file: 'exams.html', label: 'إدارة الاختبارات', icon: 'clipboard' },
    { page: 'courses', file: 'courses.html', label: 'إدارة الوحدات والدروس', icon: 'play' },
    { page: 'users', file: 'users.html', label: 'إدارة المستخدمين', icon: 'users' },
    { page: 'permissions', file: 'permissions.html', label: 'الصلاحيات وتوزيعها', icon: 'shield' },
    { page: 'requirements', file: 'requirements.html', label: 'تحديد المتطلبات', icon: 'list' },
    { page: 'subscriptions', file: 'subscriptions.html', label: 'الاشتراكات', icon: 'crown' },
    { page: 'support', file: 'support.html', label: 'تذاكر الدعم الفني', icon: 'headset' },
  ],
};

const App = {
  user: null,
  role: document.body.dataset.role,
  page: document.body.dataset.page,

  init() {
    /* حماية الصفحة: لازم يكون مسجل دخول وبنفس الدور */
    this.user = Store.currentUser();
    if (!this.user || this.user.role !== this.role) {
      window.location.href = `${BASE}index.html#login`;
      return;
    }
    this.renderShell();
    this.render();
  },

  /* إعادة رسم محتوى الصفحة الحالية (بعد أي إضافة/حذف) */
  render() {
    this.user = Store.currentUser();
    const content = $('#content');
    const fn = Pages[this.page];
    content.innerHTML = '';
    if (fn) fn(content, this.user);
    this.renderBell();
  },

  renderShell() {
    const u = this.user;
    const items = NAV[this.role];
    const current = items.find((i) => i.page === this.page) || items[0];
    document.title = `${current.label} | منصة مُعين`;

    $('#app').innerHTML = `
      <div class="shell">
        <aside class="sidebar" id="sidebar" aria-label="القائمة الرئيسية">
          <a class="brand" href="index.html">
            <img src="${BASE}assets/img/logo.svg" alt="">
            <span><b>منصة مُعين</b><small>مساعد الطالب</small></span>
          </a>
          <div class="side-user">
            ${avatar(u)}
            <div><b>${esc(u.name)}</b><small>${roleLabel(u)}${u.grade ? ' • ' + gradeName(u.grade) : ''}</small></div>
          </div>
          <nav class="nav">
            ${items.map((i) => `
              <a href="${i.file}" class="${i.page === this.page ? 'active' : ''}" ${i.page === this.page ? 'aria-current="page"' : ''}>
                ${icon(i.icon)}<span>${i.label}</span>
                ${i.page === 'notifications' || (i.page === 'users' && this.role === 'admin') ? '<span class="count hidden" data-count="' + i.page + '"></span>' : ''}
              </a>`).join('')}
          </nav>
          <button class="logout" id="logoutBtn">${icon('logout')}<span>تسجيل الخروج</span></button>
        </aside>
        <div class="overlay" id="overlay"></div>
        <div class="main">
          <header class="topbar">
            <button class="icon-btn menu-btn" id="menuBtn" aria-label="فتح القائمة">${icon('menu')}</button>
            <div><h1>${current.label}</h1><div class="date">${todayLong()}</div></div>
            <span class="spacer"></span>
            ${themeButton()}
            <div class="dropdown" id="bellDrop">
              <button class="icon-btn" id="bellBtn" aria-label="التنبيهات">${icon('bell')}<span class="dot hidden" id="bellDot"></span></button>
              <div class="dropdown-menu" id="bellMenu"></div>
            </div>
            <a href="${this.role === 'student' ? 'profile.html' : 'index.html'}" class="row hide-sm" style="color:inherit">
              ${avatar(u, 'avatar-sm')}
            </a>
          </header>
          <main class="content" id="content"></main>
        </div>
      </div>`;

    $('#logoutBtn').onclick = () => {
      Store.logout();
      window.location.href = `${BASE}index.html`;
    };
    $('#menuBtn').onclick = () => document.body.classList.add('nav-open');
    $('#overlay').onclick = () => document.body.classList.remove('nav-open');
    $('#bellBtn').onclick = (e) => {
      e.stopPropagation();
      $('#bellDrop').classList.toggle('open');
    };
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#bellDrop')) $('#bellDrop').classList.remove('open');
    });
  },

  /* جرس التنبيهات أعلى الصفحة */
  renderBell() {
    const list = Store.where('notifications', (n) => n.userId === this.user.id).sort((a, b) => b.date.localeCompare(a.date));
    const unread = list.filter((n) => !n.read).length;
    const dot = $('#bellDot');
    dot.textContent = unread;
    dot.classList.toggle('hidden', !unread);
    const count = $('[data-count="notifications"]');
    if (count) { count.textContent = unread; count.classList.toggle('hidden', !unread); }
    const pending = $('[data-count="users"]');
    if (pending) {
      const n = Store.where('users', (u) => u.status === 'pending').length;
      pending.textContent = n;
      pending.classList.toggle('hidden', !n);
    }

    const notifPage = this.role === 'admin' ? null : 'notifications.html';
    $('#bellMenu').innerHTML = `
      <div class="row-between" style="padding:6px 10px">
        <b>التنبيهات</b>
        ${unread ? '<button class="btn btn-sm btn-soft" id="markAll">تحديد الكل كمقروء</button>' : ''}
      </div>
      ${list.slice(0, 5).map(notifItem).join('') || emptyState('لا توجد تنبيهات', 'bell')}
      ${notifPage ? `<a class="btn btn-ghost btn-block btn-sm" href="${notifPage}" style="margin-top:6px">عرض كل التنبيهات</a>` : ''}`;
    const markAll = $('#markAll');
    if (markAll) markAll.onclick = () => {
      Store.markRead(list);
      App.render();
    };
  },
};

const NOTIF_ICON = { exam: ['clipboard', 'blue'], task: ['checkCircle', 'amber'], award: ['trophy', 'green'], course: ['play', 'pink'], sub: ['crown', 'amber'], user: ['userPlus', 'blue'], info: ['info', 'blue'] };
function notifItem(n) {
  const [ic, tone] = NOTIF_ICON[n.type] || NOTIF_ICON.info;
  return `<div class="notif-item ${n.read ? '' : 'unread'}">
    <span class="pill-icon tone-${tone}" style="width:38px;height:38px">${icon(ic, 'icon-sm')}</span>
    <div style="flex:1"><b>${esc(n.title)}</b><p>${esc(n.body)}</p><span class="small muted">${fmtDate(n.date, true)}</span></div>
  </div>`;
}

/* ترحيب أعلى الرئيسية (شريط رسمي)
   title: العنوان
   side: ما يظهر بجانب الترحيب (شعار هندسي أو لوحة «عبارة اليوم») */
function welcomeBanner(title, text, side = '', actions = '') {
  return `<section class="greet">
    <div>
      <h2>${title}</h2>
      <p>${text}</p>
      ${actions ? `<div class="actions">${actions}</div>` : ''}
    </div>
    ${side}
  </section>`;
}
/* زخرفة هندسية رسمية (نجمة ثمانية) بدل الرسومات.
   المعامل file بقي للتوافق مع الاستدعاءات القديمة ولا يُستخدم. */
function artImg(file) {
  return `<div class="greet-emblem" aria-hidden="true">${geoMotif()}</div>`;
}
function geoMotif() {
  return `<svg viewBox="0 0 120 120" width="120" height="120" fill="none" stroke="currentColor" stroke-width="1.5">
    <rect x="25" y="25" width="70" height="70" rx="2"/>
    <rect x="25" y="25" width="70" height="70" rx="2" transform="rotate(45 60 60)"/>
    <circle cx="60" cy="60" r="20"/>
    <circle cx="60" cy="60" r="49" stroke-dasharray="2 5"/>
  </svg>`;
}
/* لوحة «عبارة اليوم» بأسلوب رسمي (بدل الملاحظة اللاصقة) */
function stickyNote(text, label = 'عبارة اليوم', tone = '') {
  return `<aside class="greet-quote"><span class="greet-quote-label">${esc(label)}</span><p>${esc(text)}</p></aside>`;
}

/* ==================== عناصر مشتركة بين اللوحات ==================== */
function statCard(ic, tone, value, label) {
  return `<div class="card stat"><span class="pill-icon ${tone}">${icon(ic)}</span><div><div class="value">${value}</div><div class="label">${label}</div></div></div>`;
}

function tile(href, ic, tone, label) {
  return `<a class="tile" href="${href}"><span class="pill-icon ${tone}">${icon(ic)}</span><span>${label}</span>${icon('chevronLeft', 'icon-sm chev')}</a>`;
}

/* صفحة التنبيهات (مشتركة بين الطالب وولي الأمر) */
function notificationsPage(el, u) {
  const list = Store.where('notifications', (n) => n.userId === u.id).sort((a, b) => b.date.localeCompare(a.date));
  el.innerHTML = `
    <section class="card">
      <div class="card-head"><h3>${icon('bell')} كل التنبيهات</h3>
        <button class="btn btn-sm btn-soft" id="readAll">تحديد الكل كمقروء</button></div>
      <div class="stack" style="gap:6px">${list.map((n) => `<div class="row" style="align-items:flex-start"><div style="flex:1">${notifItem(n)}</div>
        <button class="icon-btn" data-del-n="${n.id}" aria-label="حذف التنبيه" style="width:34px;height:34px;margin-top:10px">${icon('trash', 'icon-sm')}</button></div>`).join('') || emptyState('لا توجد تنبيهات', 'bell')}</div>
    </section>`;
  $('#readAll').onclick = () => { Store.markRead(list); App.render(); };
  $$('[data-del-n]', el).forEach((b) => (b.onclick = () => { Store.remove('notifications', b.dataset.delN); App.render(); }));
}

/* ---------------- الدعم الفني (مشتركة بين الطالب وولي الأمر) ----------------
   بيانات التواصل تجريبية لأغراض العرض */
const SUPPORT_CATEGORIES = ['مشكلة تقنية', 'الحساب وكلمة المرور', 'الاشتراك والدفع', 'المحتوى والدروس', 'اقتراح أو ملاحظة'];
const SUPPORT_CONTACTS = [
  { icon: 'phone', label: 'الهاتف الموحد', value: '9200 00000', note: 'الأحد – الخميس، 8 ص – 4 م' },
  { icon: 'chat', label: 'واتساب', value: '050 000 0000', note: 'رد خلال ساعات العمل' },
  { icon: 'mail', label: 'البريد الإلكتروني', value: 'support@moeen.sa', note: 'رد خلال يوم عمل' },
];
const SUPPORT_FAQ = [
  ['نسيت كلمة المرور، ماذا أفعل؟', 'أرسل تذكرة من نوع «الحساب وكلمة المرور» بالبريد المسجل، وسيعيد فريق الدعم تعيينها لك.'],
  ['الفيديو لا يعمل داخل الدرس', 'تأكد من اتصال الإنترنت ثم حدّث الصفحة. إن استمرت المشكلة أرسل تذكرة واذكر اسم الدرس.'],
  ['كيف أربط حساب ابني بحسابي؟', 'من صفحة «أبنائي وإضافة طفل» أدخل بريد حساب الابن، أو أنشئ له حسابًا جديدًا مباشرة.'],
  ['كيف يُحسب سعر المدرس الخصوصي؟', 'السعر لكل طفل شهريًا، والطفل الثالث فما بعده بنصف السعر. الدفع عبر Apple Pay فقط.'],
  ['هل يمكن إلغاء الاشتراك؟', 'نعم، من صفحة «المدرس الخصوصي» زر «إلغاء الاشتراك»، ويبقى فعّالًا حتى إلغائه.'],
];
function ticketStatus(s) {
  return { open: '<span class="badge badge-amber">قيد المراجعة</span>', answered: '<span class="badge badge-green">تم الرد</span>', closed: '<span class="badge">مغلقة</span>' }[s] || '';
}
function supportPage(el, u) {
  const mine = Store.where('supportTickets', (t) => t.userId === u.id).sort((a, b) => b.id - a.id);
  el.innerHTML = `
    <div class="grid grid-3">${SUPPORT_CONTACTS.map((c) => `
      <section class="card row" style="align-items:flex-start">
        <span class="pill-icon">${icon(c.icon)}</span>
        <div><div class="small muted">${c.label}</div><b dir="ltr" style="display:block;text-align:start">${c.value}</b><div class="small muted">${c.note}</div></div>
      </section>`).join('')}</div>
    <p class="small muted" style="margin:0">بيانات التواصل أعلاه تجريبية لأغراض العرض.</p>
    <div class="grid grid-2" style="align-items:start">
      <section class="card">
        <div class="card-head"><h3>${icon('chat')} تذكرة دعم جديدة</h3></div>
        <form id="ticketForm" class="stack">
          <label class="field"><span>نوع المشكلة</span>
            <select class="select" name="category" required>${SUPPORT_CATEGORIES.map((c) => `<option>${c}</option>`).join('')}</select></label>
          <label class="field"><span>العنوان</span><input class="input" name="subject" required maxlength="120" placeholder="مثال: الفيديو لا يعمل"></label>
          <label class="field"><span>التفاصيل</span><textarea class="textarea" name="message" required rows="4" maxlength="1000" placeholder="اشرح المشكلة باختصار"></textarea></label>
          <button class="btn btn-primary">${icon('check')} إرسال التذكرة</button>
        </form>
      </section>
      <section class="card">
        <div class="card-head"><h3>${icon('info')} الأسئلة الشائعة</h3></div>
        <div class="faq">${SUPPORT_FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
      </section>
    </div>
    <section class="card">
      <div class="card-head"><h3>${icon('list')} تذاكري</h3></div>
      ${mine.length ? `<div class="stack">${mine.map((t) => `
        <article class="ticket">
          <div class="row" style="justify-content:space-between;flex-wrap:wrap"><b>${esc(t.subject)}</b><span class="row" style="gap:8px"><span class="small muted">${esc(t.category)} • ${fmtDate(t.date)}</span>${ticketStatus(t.status)}</span></div>
          <p>${esc(t.message)}</p>
          ${t.reply ? `<div class="ticket-reply"><b>${icon('headset', 'icon-sm')} رد فريق الدعم</b><p>${esc(t.reply)}</p></div>` : ''}
        </article>`).join('')}</div>` : emptyState('لم ترسل أي تذكرة بعد', 'chat')}
    </section>`;
  $('#ticketForm').onsubmit = (e) => {
    e.preventDefault();
    const d = formData(e.target);
    try {
      Store.insert('supportTickets', { userId: u.id, category: d.category, subject: d.subject.trim(), message: d.message.trim(), status: 'open', reply: '', date: today() });
    } catch (err) { toast(err.message, 'error'); return; }
    /* في الوضع الثابت ننبّه المدير من المتصفح، وعلى الخادم يفعلها api/save.php */
    if (!Store.server) Store.where('users', (x) => x.role === 'admin').forEach((a) => Store.notify(a.id, 'تذكرة دعم جديدة', `${u.name}: ${d.subject.trim()}`, 'user'));
    toast('تم إرسال التذكرة، وسيرد فريق الدعم قريبًا');
    App.render();
  };
}

document.addEventListener('DOMContentLoaded', () => App.init());
