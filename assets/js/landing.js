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
  toast(`مرحبًا ${res.user.name} 👋`);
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

$('#visitorBtn').onclick = () => toast('أنت الآن تتصفح كزائر، تعرّف على المنصة بالأسفل 👇');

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
  toast('تم إنشاء الحساب، بانتظار موافقة المدير ✅');
});

/* ---------------- نبذة: أرقام سريعة ---------------- */
$('#aboutStats').innerHTML = [
  ['3', 'صفوف دراسية', 'cap', ''],
  [Store.all('subjects').length, 'مادة دراسية', 'book', 'tone-pink'],
  [Store.all('exams').length + Store.all('courses').length, 'اختبار وشرح', 'clipboard', 'tone-green'],
].map(([v, l, ic, tone]) => `
  <div class="card stat" style="padding:14px">
    <span class="pill-icon ${tone}">${icon(ic)}</span>
    <div><div class="value">${v}</div><div class="label">${l}</div></div>
  </div>`).join('');

/* ---------------- المزايا والخدمات ---------------- */
const FEATURES = [
  ['book', '', 'إدارة المواد', 'كل مواد صفك الدراسي مرتبة في مكان واحد مع الدروس المرتبطة بها.'],
  ['clipboard', 'tone-blue', 'الاختبارات', 'اختبارات قصيرة لكل مادة، مع النتيجة والتصحيح فور الانتهاء.'],
  ['play', 'tone-pink', 'الدورات والشروحات', 'شروحات مبسطة ودورات متكاملة تتابع تقدمك فيها درسًا بدرس.'],
  ['checkCircle', 'tone-green', 'المهام والواجبات', 'أضف واجباتك وحدد مواعيدها وأنجزها لتبقى منظّمًا.'],
  ['chart', 'tone-amber', 'متابعة المستوى', 'يرى ولي الأمر مستوى ابنه في كل مادة برسوم بيانية واضحة.'],
  ['bell', 'tone-red', 'التنبيهات والتذكير', 'تنبيهات بالجرس للاختبارات الجديدة والمهام والنتائج.'],
];
$('#featuresGrid').innerHTML = FEATURES.map(([ic, tone, t, d]) => `
  <article class="card feature">
    <span class="pill-icon ${tone}">${icon(ic)}</span>
    <h4>${t}</h4>
    <p>${d}</p>
  </article>`).join('');

/* ---------------- العبارات التحفيزية ---------------- */
const quotes = Store.all('quotes');
const QUOTE_ICONS = [['target', ''], ['trophy', 'tone-amber'], ['trend', 'tone-green'], ['star', 'tone-pink'], ['flame', 'tone-red']];
$('#quoteBoard').innerHTML = `<h3 class="row" style="margin-bottom:6px">${icon('quote')} عبارات اليوم</h3>` +
  quotes.map((q, i) => `<div class="quote"><span class="pill-icon ${QUOTE_ICONS[i % 5][1]}" style="width:36px;height:36px">${icon(QUOTE_ICONS[i % 5][0], 'icon-sm')}</span>${esc(q)}</div>`).join('');
let qi = 0;
const rot = $('#quoteRotator');
function nextQuote() {
  rot.style.opacity = 0;
  setTimeout(() => { rot.textContent = `“${quotes[qi++ % quotes.length]}”`; rot.style.opacity = 1; }, 250);
}
nextQuote();
setInterval(nextQuote, 3500);

/* لو المستخدم مسجل دخول مسبقًا نعرض له زر الرجوع للوحته */
const logged = Store.currentUser();
if (logged) {
  $('#loginForm').insertAdjacentHTML('afterbegin', `
    <div class="card row" style="padding:12px;margin-bottom:14px;background:var(--primary-50)">
      ${avatar(logged, 'avatar-sm')}
      <div style="flex:1"><b>${esc(logged.name)}</b><br><span class="small muted">أنت مسجل دخول</span></div>
      <a class="btn btn-primary btn-sm" href="${HOME_OF[logged.role]}">لوحتي</a>
    </div>`);
}
