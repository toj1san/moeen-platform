/* ==========================================================
   صفحة الزائر: نبذة + مزايا + عبارات تحفيزية + الدخول والتسجيل
   ========================================================== */

const HOME_OF = { student: 'student/index.html', parent: 'parent/index.html', admin: 'admin/index.html' };

/* أيقونات داخل حقول الإدخال */
$$('.input-icon[data-icon]').forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)));

/* ---------------- التبديل بين الدخول والتسجيل ---------------- */
function setTab(tab) {
  $$('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  $('#loginForm').classList.toggle('hidden', tab !== 'login');
  $('#registerForm').classList.toggle('hidden', tab !== 'register');
  $('#authTitle').textContent = tab === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب جديد';
  $('#authSub').textContent = tab === 'login' ? 'أهلًا بعودتك! أدخل بياناتك للمتابعة' : 'انضم إلى منصة مُعين خلال دقيقة';
  $('#authIcon').innerHTML = icon(tab === 'login' ? 'login' : 'userPlus');
}
$$('[data-tab]').forEach((b) => (b.onclick = () => setTab(b.dataset.tab)));
setTab('login');

$$('[data-goto-login]').forEach((a) => a.addEventListener('click', () => setTimeout(() => $('#loginEmail').focus(), 400)));

/* ---------------- تسجيل الدخول ---------------- */
function goHome(user) {
  window.location.href = HOME_OF[user.role];
}

$('#loginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const { email, password } = formData(e.target);
  if (!email || !password) return toast('أدخل البريد الإلكتروني وكلمة المرور', 'error');
  const res = Store.login(email, password);
  if (res.error) return toast(res.error, 'error');
  toast(`مرحبًا ${res.user.name}`);
  setTimeout(() => goHome(res.user), 500);
});

/* حسابات تجريبية بضغطة واحدة */
const DEMOS = [
  { email: 'ali@moeen.sa', label: 'طالب' },
  { email: 'mother@moeen.sa', label: 'ولية أمر' },
  { email: 'admin@moeen.sa', label: 'المدير' },
];
$('#demoAccounts').innerHTML = DEMOS.map((d) => {
  const u = Store.all('users').find((x) => x.email === d.email);
  return u ? `<button type="button" data-email="${u.email}"><img src="${avatarSrc(u)}" alt="">${d.label}</button>` : '';
}).join('');
$$('#demoAccounts button').forEach((b) => (b.onclick = () => {
  const u = Store.all('users').find((x) => x.email === b.dataset.email);
  const res = Store.login(u.email, u.password);
  if (res.error) return toast(res.error, 'error');
  goHome(res.user);
}));

$('#visitorBtn').onclick = () => toast('أنت الآن تتصفح كزائر، تعرّف على المنصة بالأسفل');

/* ---------------- إنشاء حساب ---------------- */
let regRole = 'student';
$('#regGrade').innerHTML = gradeOptions(1);
$$('#roleSwitch button').forEach((b) => (b.onclick = () => {
  regRole = b.dataset.role;
  $$('#roleSwitch button').forEach((x) => x.classList.toggle('active', x === b));
  $('#gradeField').classList.toggle('hidden', regRole !== 'student');
}));

$('#registerForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const d = formData(e.target);
  if (!d.name.trim() || !d.email.trim() || !d.password) return toast('أكمل جميع الحقول', 'error');
  if (!/^\S+@\S+\.\S+$/.test(d.email)) return toast('البريد الإلكتروني غير صحيح', 'error');
  if (d.password.length < 6) return toast('كلمة المرور 6 أحرف على الأقل', 'error');
  if (Store.all('users').some((u) => u.email.toLowerCase() === d.email.trim().toLowerCase())) return toast('هذا البريد مسجل مسبقًا', 'error');

  Store.insert('users', {
    name: d.name.trim(), email: d.email.trim(), password: d.password, role: regRole, gender: d.gender,
    ...(regRole === 'student' ? { grade: Number(d.grade) } : {}),
    status: 'pending', createdAt: today(),
  });
  Store.all('users').filter((u) => u.role === 'admin').forEach((a) => Store.notify(a.id, 'طلب تسجيل جديد', `${d.name.trim()} يطلب الانضمام للمنصة.`, 'user'));
  e.target.reset();
  setTab('login');
  toast('تم إنشاء الحساب، بانتظار موافقة المدير');
});

/* ---------------- نبذة: أرقام سريعة ---------------- */
$('#aboutStats').innerHTML = [
  ['3', 'صفوف دراسية'],
  [Store.all('subjects').length, 'مادة دراسية'],
  [Store.all('exams').length + Store.all('courses').length, 'اختبار وشرح'],
].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');

/* ---------------- المزايا والخدمات ---------------- */
const FEATURES = [
  ['book', '', 'موادك في دفاتر مرتبة', 'كل مواد صفك مع اختباراتها وشروحاتها في مكان واحد.'],
  ['clipboard', 'tone-blue', 'اختبارات تُصحَّح فورًا', 'تعرف نتيجتك وأخطاءك لحظة التسليم، وتعيد المحاولة متى شئت.'],
  ['play', 'tone-pink', 'دورات وشروحات', 'شروحات قصيرة ودورات كاملة، مع متابعة تقدمك درسًا بدرس.'],
  ['calendar', 'tone-green', 'جدول مذاكرة يومي', 'مهامك مرتبة حسب موعد التسليم، وتنهيها بضغطة.'],
  ['chart', 'tone-amber', 'متابعة ولي الأمر', 'مستوى كل مادة ونتيجة كل اختبار، بوضوح ودون إزعاج.'],
  ['bell', 'tone-red', 'تنبيهات في وقتها', 'اختبار جديد، مهمة اقترب موعدها، أو نتيجة وصلت.'],
];
$('#featureList').innerHTML = FEATURES.map(([ic, tone, t, d]) => `
  <div class="feature">
    <span class="pill-icon ${tone}">${icon(ic)}</span>
    <div><h4>${t}</h4><p>${d}</p></div>
  </div>`).join('');

/* معاينة حقيقية لجدول الطالب من البيانات التجريبية */
const demoTasks = [
  { id: 0, title: 'حل تمارين صفحة 45', subjectId: 2, done: true },
  { id: 0, title: 'مراجعة درس الخلية', subjectId: 3, done: false },
  { id: 0, title: 'حفظ كلمات الوحدة الثالثة', subjectId: 6, done: false },
];
$('#peekTasks').innerHTML = demoTasks.map((t) => `
  <div class="task ${t.done ? 'done' : ''}">
    <span class="check">${icon('check', 'icon-sm')}</span>
    <div style="flex:1;min-width:0"><div class="title">${esc(t.title)}</div><div class="xs muted">${subjectName(t.subjectId)}</div></div>
  </div>`).join('');

/* ---------------- جدار العبارات التحفيزية ---------------- */
const NOTE_TONES = ['', 'pink', 'mint', 'lilac', 'blue'];
$('#notesWall').innerHTML = Store.all('quotes').map((q, i) =>
  `<figure class="note ${NOTE_TONES[i % NOTE_TONES.length]}" style="margin:0">${esc(q)}</figure>`).join('');

/* حد سفلي للشريط العلوي عند التمرير */
const header = $('.site-header');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* زر الوضع النهاري/الليلي في الشريط العلوي */
$('#themeSlot').outerHTML = themeButton();

/* لو المستخدم مسجل دخول مسبقًا نعرض له زر الرجوع للوحته */
const logged = Store.currentUser();
if (logged) {
  $('#loginForm').insertAdjacentHTML('afterbegin', `
    <div class="row" style="padding:12px;margin-bottom:14px;border-radius:14px;background:var(--primary-soft)">
      ${avatar(logged, 'avatar-sm')}
      <div style="flex:1;line-height:1.5"><b>${esc(logged.name)}</b><br><span class="xs muted">أنت مسجّل الدخول</span></div>
      <a class="btn btn-primary btn-sm" href="${HOME_OF[logged.role]}">لوحتي</a>
    </div>`);
}
