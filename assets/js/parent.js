/* ==========================================================
   لوحة ولي الأمر / ولية الأمر
   ========================================================== */

/* الطفل المختار حاليًا (نحفظه حتى يبقى عند التنقل بين الصفحات) */
const CHILD_KEY = 'moeen_selected_child';
function selectedChild(u) {
  const kids = Store.childrenOf(u.id);
  const saved = Number(localStorage.getItem(CHILD_KEY));
  return kids.find((k) => k.id === saved) || kids[0] || null;
}
function childPicker(u, current) {
  const kids = Store.childrenOf(u.id);
  if (kids.length < 2) return '';
  return `<div class="segmented" id="childPicker" style="min-width:240px">${kids.map((k) =>
    `<button class="${current && k.id === current.id ? 'active' : ''}" data-child="${k.id}">${esc(k.name.split(' ')[0])}</button>`).join('')}</div>`;
}
function bindChildPicker(el) {
  $$('[data-child]', el).forEach((b) => (b.onclick = () => { localStorage.setItem(CHILD_KEY, b.dataset.child); App.render(); }));
}
function noChildren() {
  return `<section class="card">${emptyState('لا يوجد أبناء مرتبطون بالحساب. أضف حساب الابن لبدء المتابعة.', 'userPlus')}
    <div style="text-align:center"><a class="btn btn-primary" href="children.html">${icon('plus')} إضافة طفل</a></div></section>`;
}

/* ملخص أداء الطالب في كل مادة */
function subjectStats(child) {
  return Store.subjectsForGrade(child.grade).map((s) => {
    const rs = Store.resultsOf(child.id).filter((r) => { const ex = Store.find('exams', r.examId); return ex && ex.subjectId === s.id; });
    const avg = rs.length ? Math.round(rs.reduce((a, r) => a + r.score, 0) / rs.length) : null;
    return { subject: s, avg, count: rs.length };
  });
}

function childTasks(child) {
  const t = Store.where('tasks', (x) => x.studentId === child.id);
  return { total: t.length, done: t.filter((x) => x.done).length, late: t.filter((x) => !x.done && x.due < today()).length };
}

const Pages = {
  /* ---------------- الرئيسية ---------------- */
  home(el, u) {
    const kids = Store.childrenOf(u.id);
    const sub = Store.where('subscriptions', (s) => s.parentId === u.id && s.status === 'active')[0];
    const plan = sub ? Store.find('plans', sub.planId) : Store.find('plans', 1);
    const notes = Store.where('notifications', (n) => n.userId === u.id).sort((a, b) => b.date.localeCompare(a.date));
    const late = kids.reduce((n, k) => n + childTasks(k).late, 0);

    el.innerHTML = `
      ${welcomeBanner(
        `مرحبًا، ${esc(u.name)}`,
        kids.length
          ? `${roleLabel(u)} • عدد الأبناء المرتبطين: <b>${kids.length}</b>. ${late ? `يوجد <b>${late}</b> ${late === 1 ? 'واجب متأخر يستدعي' : 'واجبات متأخرة تستدعي'} المتابعة.` : 'جميع المهام والواجبات في مواعيدها.'}`
          : 'أضف حساب ابنك أو ابنتك لبدء متابعة المستوى الدراسي والنتائج.',
        artImg('hero-kids.svg'),
        `<a class="btn btn-primary" href="progress.html">${icon('chart', 'icon-sm')} متابعة المستوى</a><a class="btn btn-ghost" href="children.html">${icon('userPlus', 'icon-sm')} إضافة طفل</a>`
      )}
      <section>
        <div class="section-title" style="margin-bottom:14px"><h2>أبنائي</h2></div>
        ${kids.length ? `<div class="grid grid-2">${kids.map((k) => reportCard(k)).join('')}</div>` : noChildren()}
      </section>
      <div class="grid grid-main">
        <section class="card">
          <div class="card-head"><h3>${icon('bell')} آخر التنبيهات</h3><a class="btn btn-sm btn-soft" href="notifications.html">عرض الكل</a></div>
          <div class="stack" style="gap:4px">${notes.slice(0, 4).map(notifItem).join('') || emptyState('لا توجد تنبيهات', 'bell')}</div>
        </section>
        <section class="card">
          <div class="card-head"><h3>${icon('crown')} اشتراكي</h3></div>
          <div class="display" style="font-size:24px">${esc(plan.name)}</div>
          <p class="small muted">${sub ? `ينتهي في ${fmtDate(sub.end)}` : 'بدون اشتراك مدفوع'}</p>
          <a class="btn btn-ghost btn-block" href="subscription.html">إدارة الاشتراك</a>
        </section>
      </div>`;
  },

  /* ---------------- أبنائي وإضافة طفل ---------------- */
  children(el, u) {
    const kids = Store.childrenOf(u.id);
    el.innerHTML = `
      <div class="grid grid-2">
        <section class="card">
          <div class="card-head"><h3>${icon('link')} ربط حساب طفل موجود</h3></div>
          <p class="muted small">إذا كان للابن حساب مسجل في المنصة، فأدخل بريده الإلكتروني لربطه بحسابك.</p>
          <form id="linkForm">
            <div class="field"><label>بريد الطفل الإلكتروني</label><input class="input" name="email" type="email" placeholder="child@moeen.sa" required></div>
            <button class="btn btn-primary">${icon('link', 'icon-sm')} ربط الحساب</button>
          </form>
          <p class="small muted" style="margin:12px 0 0">للتجربة: يمكن ربط الحساب <b>noura@moeen.sa</b></p>
        </section>
        <section class="card">
          <div class="card-head"><h3>${icon('userPlus')} إنشاء حساب للطفل</h3></div>
          <form id="childForm">
            <div class="form-row">
              <div class="field"><label>اسم الطفل</label><input class="input" name="name" required></div>
              <div class="field"><label>الجنس</label><select class="select" name="gender"><option value="m">طالب</option><option value="f">طالبة</option></select></div>
            </div>
            <div class="form-row">
              <div class="field"><label>المرحلة الدراسية</label><select class="select" name="grade">${gradeOptions(1)}</select></div>
              <div class="field"><label>البريد الإلكتروني</label><input class="input" name="email" type="email" required></div>
            </div>
            <div class="field"><label>كلمة المرور</label><input class="input" name="password" type="password" minlength="6" required placeholder="6 أحرف على الأقل"></div>
            <button class="btn btn-primary">${icon('plus', 'icon-sm')} إنشاء وربط</button>
          </form>
        </section>
      </div>
      <section class="card">
        <div class="card-head"><h3>${icon('users')} الأبناء المرتبطون (${kids.length})</h3></div>
        ${kids.length ? `<div class="grid grid-2">${kids.map((k) => childCard(k, true)).join('')}</div>` : emptyState('لا يوجد أبناء مرتبطون بعد', 'users')}
      </section>`;

    $('#linkForm').onsubmit = (e) => {
      e.preventDefault();
      const child = Store.findStudent(formData(e.target).email);
      if (!child) return toast('لا يوجد طالب بهذا البريد', 'error');
      if (child.status !== 'active') return toast('حساب الطفل لم يُفعّل بعد من المدير', 'error');
      if (kids.some((k) => k.id === child.id)) return toast('هذا الطفل مرتبط بحسابك مسبقًا', 'error');
      Store.insert('parentChildren', { parentId: u.id, studentId: child.id });
      Store.notify(child.id, 'ربط ولي الأمر', `قام ${u.name} بربط حسابك لمتابعة مستواك.`, 'user');
      toast(`تم ربط ${child.name} بنجاح`);
      App.render();
    };
    $('#childForm').onsubmit = (e) => {
      e.preventDefault();
      const d = formData(e.target);
      if (Store.all('users').some((x) => x.email.toLowerCase() === d.email.trim().toLowerCase())) return toast('هذا البريد مسجل مسبقًا', 'error');
      if (d.password.length < 6) return toast('كلمة المرور 6 أحرف على الأقل', 'error');
      /* الحساب الذي ينشئه ولي الأمر يُفعّل مباشرة */
      const child = Store.insert('users', { name: d.name.trim(), email: d.email.trim(), password: d.password, role: 'student', gender: d.gender, grade: Number(d.grade), status: 'active', createdAt: today() });
      Store.insert('parentChildren', { parentId: u.id, studentId: child.id });
      toast(`تم إنشاء حساب ${child.name} وربطه`);
      App.render();
    };
    $$('[data-unlink]', el).forEach((b) => (b.onclick = async () => {
      if (!(await confirmBox('هل تريد إلغاء ربط هذا الطفل بحسابك؟ (لن يُحذف حسابه)', { okText: 'إلغاء الربط' }))) return;
      const link = Store.all('parentChildren').find((l) => l.parentId === u.id && l.studentId === Number(b.dataset.unlink));
      Store.remove('parentChildren', link.id);
      toast('تم إلغاء الربط');
      App.render();
    }));
  },

  /* ---------------- متابعة مستوى الطالب ---------------- */
  progress(el, u) {
    const child = selectedChild(u);
    if (!child) { el.innerHTML = noChildren(); return; }
    const stats = subjectStats(child);
    const avg = Store.averageOf(child.id);
    const t = childTasks(child);
    const results = Store.resultsOf(child.id).sort((a, b) => b.date.localeCompare(a.date));
    const courses = Store.where('courses', (c) => c.grade === child.grade).sort(byUnitOrder);

    el.innerHTML = `
      <div class="section-title">
        <div class="row">${avatar(child)}<div><h2>${esc(child.name)}</h2><span class="muted small">${gradeName(child.grade)}</span></div></div>
        ${childPicker(u, child)}
      </div>
      <div class="grid grid-4">
        <div class="card stat"><span class="pill-icon tone-${scoreTone(avg) || 'blue'}">${icon('trophy')}</span><div><div class="value">${avg === null ? '—' : avg + '%'}</div><div class="label">${levelLabel(avg)}</div></div></div>
        ${statCard('clipboard', 'tone-blue', results.length, 'اختبار منجز')}
        ${statCard('checkCircle', 'tone-green', `${t.done} من ${t.total}`, 'مهام وواجبات منجزة')}
        ${statCard('alert', 'tone-red', t.late, 'واجبات متأخرة')}
      </div>
      <div class="grid grid-2">
        <section class="card">
          <div class="card-head"><h3>${icon('chart')} المستوى في كل مادة</h3></div>
          <div class="stack" style="gap:12px">${stats.map((s) => `
            <div><div class="row-between small"><span class="row" style="gap:6px">${icon(s.subject.icon, 'icon-sm')}<b>${esc(s.subject.name)}</b></span>
              <b class="${s.avg === null ? 'muted' : ''}">${s.avg === null ? 'لم يختبر' : s.avg + '%'}</b></div>
              <div class="progress ${scoreTone(s.avg)}"><span style="width:${s.avg || 0}%"></span></div></div>`).join('')}</div>
        </section>
        <section class="card">
          <div class="card-head"><h3>${icon('play')} التقدم في الوحدات الدراسية</h3></div>
          <div class="stack" style="gap:12px">${courses.map((c) => ({ c, pct: Store.unitPct(c, Store.progressOf(child.id, c.id)) })).filter((x) => x.pct > 0).map(({ c, pct }) =>
            `<div><div class="row-between small"><span><b>${esc(c.title)}</b> <span class="muted">• ${subjectName(c.subjectId)} • ${termName(c.term)}</span></span><b>${pct}%</b></div><div class="progress ${pct === 100 ? 'green' : ''}"><span style="width:${pct}%"></span></div></div>`
          ).join('') || emptyState(courses.length ? 'لم يبدأ الطالب أي وحدة دراسية بعد' : 'لا توجد وحدات لهذا الصف', 'play')}</div>
        </section>
      </div>
      <section class="card">
        <div class="card-head"><h3>${icon('clipboard')} آخر نتائج الاختبارات</h3></div>
        ${results.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>الاختبار</th><th>المادة</th><th>التاريخ</th><th>الدرجة</th><th>التقييم</th></tr></thead><tbody>
          ${results.map((r) => { const ex = Store.find('exams', r.examId); return `<tr><td>${esc(ex ? ex.title : 'اختبار محذوف')}</td><td>${ex ? subjectName(ex.subjectId) : ''}</td><td>${fmtDate(r.date)}</td><td><b>${r.score}%</b></td><td><span class="badge badge-${scoreTone(r.score)}">${levelLabel(r.score)}</span></td></tr>`; }).join('')}
        </tbody></table></div>` : emptyState('لم يختبر الطالب أي اختبار بعد', 'clipboard')}
      </section>`;
    bindChildPicker(el);
  },

  /* ---------------- الاختبارات والوحدات (للاطلاع) ---------------- */
  content(el, u) {
    const child = selectedChild(u);
    if (!child) { el.innerHTML = noChildren(); return; }
    /* اختبارات الوحدات فقط؛ نتائج اختبارات الدروس القصيرة تظهر في صفحة متابعة المستوى */
    const exams = Store.where('exams', (x) => x.grade === child.grade && !Store.isQuiz(x));
    const courses = Store.where('courses', (c) => c.grade === child.grade).sort(byUnitOrder);
    el.innerHTML = `
      <div class="section-title"><h2>محتوى ${gradeName(child.grade)} <span class="muted small">(${esc(child.name)})</span></h2>${childPicker(u, child)}</div>
      <div class="grid grid-2">
        <section class="card">
          <div class="card-head"><h3>${icon('clipboard')} الاختبارات</h3><span class="badge">${exams.length}</span></div>
          <div class="stack" style="gap:10px">${exams.map((x) => {
            const r = Store.resultsOf(child.id).filter((y) => y.examId === x.id).pop();
            return `<div class="row">${subjectIcon(x.subjectId)}<div style="flex:1"><b>${esc(x.title)}</b><div class="small muted">${subjectName(x.subjectId)} • ${x.questions.length} أسئلة</div></div>
              ${r ? `<span class="badge badge-${scoreTone(r.score)}">${r.score}%</span>` : '<span class="badge badge-amber">لم يختبر</span>'}</div>`;
          }).join('') || emptyState('لا توجد اختبارات', 'clipboard')}</div>
        </section>
        <section class="card">
          <div class="card-head"><h3>${icon('play')} الوحدات الدراسية</h3><span class="badge">${courses.length}</span></div>
          <div class="stack" style="gap:10px">${courses.map((c) => {
            const p = Store.progressOf(child.id, c.id);
            const pct = Store.unitPct(c, p);
            return `<div class="row">${subjectIcon(c.subjectId)}<div style="flex:1"><b>${esc(c.title)}</b><div class="small muted">${subjectName(c.subjectId)} • ${termName(c.term)} • ${arCount(c.lessons.length, LESSONS_W)} • ${c.minutes} دقيقة${c.source ? ` • ${esc(c.source)}` : ''}</div></div><span class="badge ${pct === 100 ? 'badge-green' : ''}">${pct}%</span></div>`;
          }).join('') || emptyState('لا توجد وحدات', 'play')}</div>
        </section>
      </div>`;
    bindChildPicker(el);
  },

  /* ---------------- الاشتراك ---------------- */
  subscription(el, u) {
    const sub = Store.where('subscriptions', (s) => s.parentId === u.id && s.status === 'active')[0];
    const currentId = sub ? sub.planId : 1;
    el.innerHTML = `
      ${sub ? `<section class="card row" style="background:var(--primary-soft);border-color:transparent">
        <span class="pill-icon tone-amber">${icon('crown')}</span>
        <div style="flex:1"><b>اشتراكك الحالي: ${esc(Store.find('plans', sub.planId).name)}</b><div class="small muted">من ${fmtDate(sub.start)} إلى ${fmtDate(sub.end)}</div></div>
        <span class="badge badge-green">فعّال</span></section>` : ''}
      <div class="grid grid-3">
        ${Store.all('plans').map((p) => `
          <article class="card plan ${p.id === currentId ? 'current' : ''}">
            ${p.id === 2 ? '<span class="badge badge-pink" style="position:absolute;top:16px;inset-inline-end:16px">الأكثر طلبًا</span>' : ''}
            <span class="pill-icon ${p.price ? 'tone-amber' : ''}">${icon(p.price ? 'crown' : 'gift')}</span>
            <h3 style="margin:0">${esc(p.name)}</h3>
            <div class="price">${p.price ? p.price + ' <small>ريال / ' + esc(p.period) + '</small>' : 'مجانًا'}</div>
            <ul>${p.features.map((f) => `<li>${icon('check', 'icon-sm')} ${esc(f)}</li>`).join('')}</ul>
            ${p.id === currentId ? '<button class="btn btn-soft" disabled>باقتك الحالية</button>' : `<button class="btn btn-primary" data-plan="${p.id}">اختيار الباقة</button>`}
          </article>`).join('')}
      </div>
      <p class="small muted" style="text-align:center">نسخة تجريبية: الاشتراك هنا للعرض فقط ولا يوجد أي دفع حقيقي.</p>`;
    $$('[data-plan]', el).forEach((b) => (b.onclick = async () => {
      const plan = Store.find('plans', b.dataset.plan);
      if (!(await confirmBox(`تفعيل "${plan.name}" تجريبيًا؟`, { okText: 'تفعيل', danger: false }))) return;
      Store.where('subscriptions', (s) => s.parentId === u.id).forEach((s) => (s.status = 'ended'));
      const end = new Date(); end.setMonth(end.getMonth() + (plan.id === 3 ? 12 : 1));
      Store.insert('subscriptions', { parentId: u.id, planId: plan.id, status: 'active', start: today(), end: end.toISOString().slice(0, 10) });
      toast(`تم تفعيل ${plan.name}`);
      App.render();
    }));
  },

  /* ---------------- المدرس الخصوصي ---------------- */
  tutor(el, u) {
    const plan = Store.tutorPlan();
    const kids = Store.childrenOf(u.id);
    const active = Store.where('tutorSubscriptions', (s) => s.parentId === u.id && s.status === 'active')[0];
    const sar = (n) => `${Number.isInteger(n) ? n : n.toFixed(2)} ريال`;
    const head = `
      <section class="card tutor-hero">
        <span class="pill-icon tone-amber">${icon('cap')}</span>
        <div style="flex:1;min-width:220px">
          <h3 style="margin:0">اشتراك ${esc(plan.name)}</h3>
          <p class="muted" style="margin:4px 0 0">مدرس متخصص يتابع ابنك في المادة التي تختارها، بجنسية تختارها أنت.</p>
        </div>
        <div class="price">${plan.price} <small>ريال لكل طفل / ${esc(plan.period)}</small></div>
      </section>`;
    const features = `<ul class="feature-list">${plan.features.map((f) => `<li>${icon('check', 'icon-sm')} ${esc(f)}</li>`).join('')}</ul>`;

    if (active) {
      const names = active.children.map((id) => Store.find('users', id)?.name || '—');
      el.innerHTML = `${head}
        <section class="card">
          <div class="card-head"><h3>${icon('checkCircle')} اشتراكك الحالي</h3><span class="badge badge-green">فعّال</span></div>
          <dl class="kv">
            <dt>الأبناء</dt><dd>${names.map(esc).join('، ')}</dd>
            <dt>جنسية المدرس</dt><dd>${esc(active.nationality)}</dd>
            <dt>المادة</dt><dd>${active.subjectId ? esc(subjectName(active.subjectId)) : 'كل المواد'}</dd>
            <dt>المبلغ الشهري</dt><dd><b>${sar(active.total)}</b></dd>
            <dt>طريقة الدفع</dt><dd>Apple Pay • <span dir="ltr">${esc(active.paymentRef)}</span></dd>
            <dt>المدة</dt><dd>من ${fmtDate(active.start)} إلى ${fmtDate(active.end)}</dd>
          </dl>
          <div class="row" style="justify-content:flex-end"><button class="btn btn-danger" id="cancelTutor">إلغاء الاشتراك</button></div>
        </section>
        <section class="card"><div class="card-head"><h3>${icon('star')} ما يشمله الاشتراك</h3></div>${features}</section>`;
      $('#cancelTutor').onclick = async () => {
        if (!(await confirmBox('إلغاء اشتراك المدرس الخصوصي؟', { okText: 'إلغاء الاشتراك' }))) return;
        Store.update('tutorSubscriptions', active.id, { status: 'ended' });
        toast('تم إلغاء الاشتراك'); App.render();
      };
      return;
    }

    if (!kids.length) { el.innerHTML = head + noChildren(); return; }
    const grades = [...new Set(kids.map((k) => k.grade))];
    const subjects = Store.all('subjects').filter((s) => grades.some((g) => s.grades.includes(g)));
    el.innerHTML = `${head}
      <div class="grid tutor-grid">
        <form class="card stack" id="tutorForm">
          <fieldset class="choice-set"><legend>1. اختر الأبناء</legend>
            <div class="choice-grid">${kids.map((k) => `
              <label class="choice"><input type="checkbox" name="kid" value="${k.id}"><span>${avatar(k, 'avatar-sm')}<b>${esc(k.name)}</b><small>${gradeName(k.grade)}</small></span></label>`).join('')}</div>
            ${kids.length < 3 ? `<p class="small muted" style="margin:6px 0 0">الطفل الثالث بنصف السعر. <a href="children.html">أضف طفلًا آخر</a></p>` : ''}
          </fieldset>
          <fieldset class="choice-set"><legend>2. جنسية المدرس</legend>
            <div class="choice-grid chips">${plan.nationalities.map((n, i) => `
              <label class="choice"><input type="radio" name="nationality" value="${esc(n)}" ${i === 0 ? 'checked' : ''}><span>${esc(n)}</span></label>`).join('')}</div>
          </fieldset>
          <label class="field"><span>3. المادة</span>
            <select class="select" name="subjectId"><option value="0">كل المواد</option>${subjects.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
          ${features}
        </form>
        <aside class="card stack summary" aria-live="polite">
          <div class="card-head"><h3>${icon('wallet')} ملخص الدفع</h3></div>
          <div id="tutorSummary"></div>
          <button type="button" class="applepay" id="payBtn" disabled aria-label="الدفع عبر Apple Pay"><span aria-hidden="true">الدفع عبر</span><b>Apple Pay</b></button>
          <p class="small muted" style="margin:0;text-align:center">الدفع عبر Apple Pay فقط. نسخة تجريبية: لا يتم أي دفع حقيقي.</p>
        </aside>
      </div>`;

    const form = $('#tutorForm');
    const state = () => {
      const ids = $$('input[name=kid]:checked', form).map((x) => Number(x.value));
      const prices = Store.tutorPrices(plan.price, ids.length);
      return { ids, prices, total: prices.reduce((a, b) => a + b, 0), nationality: $('input[name=nationality]:checked', form).value, subjectId: Number(form.subjectId.value) };
    };
    const draw = () => {
      const s = state();
      $('#tutorSummary').innerHTML = s.ids.length ? `
        <ul class="lines">${s.ids.map((id, i) => `<li><span>${esc(Store.find('users', id).name)}${i >= 2 ? ' <span class="badge badge-pink">نصف السعر</span>' : ''}</span><b>${sar(s.prices[i])}</b></li>`).join('')}
          <li class="muted"><span>المدرس</span><span>${esc(s.nationality)} • ${s.subjectId ? esc(subjectName(s.subjectId)) : 'كل المواد'}</span></li></ul>
        <div class="total"><span>الإجمالي الشهري</span><b>${sar(s.total)}</b></div>` : `<p class="muted" style="margin:0">اختر طفلًا واحدًا على الأقل.</p>`;
      $('#payBtn').disabled = !s.ids.length;
    };
    form.addEventListener('change', draw);
    draw();

    $('#payBtn').onclick = () => {
      const s = state();
      openModal({
        title: 'Apple Pay',
        body: `<div class="pay-sheet">
            <div class="row"><img src="${BASE}assets/img/logo.svg" alt="" width="40" height="40"><div><b>منصة مُعين</b><div class="small muted">${esc(plan.name)} • ${s.ids.length} ${s.ids.length === 1 ? 'طفل' : 'أطفال'}</div></div></div>
            <ul class="lines">${s.ids.map((id, i) => `<li><span>${esc(Store.find('users', id).name)}</span><b>${sar(s.prices[i])}</b></li>`).join('')}</ul>
            <div class="total"><span>ادفع لمنصة مُعين</span><b>${sar(s.total)}</b></div>
            <p class="small muted" style="margin:0">محاكاة لشاشة Apple Pay لأغراض العرض. لا تُطلب أي بيانات بطاقة ولا يتم خصم أي مبلغ.</p>
          </div>`,
        footer: `<button class="btn btn-ghost" data-close>إلغاء</button><button class="applepay" data-confirm style="flex:1"><span>تأكيد بـ</span><b>Face ID</b></button>`,
        onMount(m, close) {
          $('[data-confirm]', m).onclick = (e) => {
            e.currentTarget.disabled = true;
            e.currentTarget.innerHTML = '<span>جارٍ التأكيد…</span>';
            setTimeout(() => {
              const end = new Date(); end.setMonth(end.getMonth() + 1);
              try {
                Store.insert('tutorSubscriptions', { parentId: u.id, children: s.ids, nationality: s.nationality, subjectId: s.subjectId || null,
                  total: s.total, status: 'active', payment: 'apple_pay', paymentRef: 'AP-' + Math.random().toString(16).slice(2, 10).toUpperCase(),
                  start: today(), end: end.toISOString().slice(0, 10) });
              } catch (err) { close(); toast(err.message, 'error'); return; }
              close();
              toast('تم الدفع وتفعيل اشتراك المدرس الخصوصي');
              App.render();
            }, 900);
          };
        },
      });
    };
  },

  notifications: notificationsPage,
  support: supportPage,
};

/* بطاقة طفل */
function childCard(k, withUnlink = false) {
  const avg = Store.averageOf(k.id);
  const t = childTasks(k);
  return `<div class="card row" style="box-shadow:none">
    ${avatar(k, 'avatar-lg')}
    <div style="flex:1;min-width:0">
      <b>${esc(k.name)}</b><div class="small muted">${gradeName(k.grade)}</div>
      <div class="row small" style="margin-top:6px;flex-wrap:wrap;gap:6px">
        <span class="badge badge-${scoreTone(avg) || 'blue'}">${levelLabel(avg)}${avg !== null ? ' • ' + avg + '%' : ''}</span>
        <span class="badge">${t.done} من ${t.total} مهام</span>
      </div>
    </div>
    <div class="stack" style="gap:6px">
      <a class="btn btn-sm btn-soft" href="progress.html" onclick="localStorage.setItem('${CHILD_KEY}', ${k.id})">متابعة</a>
      ${withUnlink ? `<button class="btn btn-sm btn-danger" data-unlink="${k.id}">إلغاء الربط</button>` : ''}
    </div>
  </div>`;
}

/* بطاقة تقرير الطفل في الرئيسية */
function reportCard(k) {
  const avg = Store.averageOf(k.id);
  const t = childTasks(k);
  const last = Store.resultsOf(k.id).sort((a, b) => b.date.localeCompare(a.date))[0];
  const lastEx = last && Store.find('exams', last.examId);
  const pct = t.total ? Math.round((t.done / t.total) * 100) : 0;
  return `<article class="card">
    <div class="row" style="gap:14px;margin-bottom:16px">
      ${avatar(k, 'avatar-lg')}
      <div style="flex:1;min-width:0"><h3 class="display" style="font-size:22px;margin:0">${esc(k.name)}</h3><span class="small muted">${gradeName(k.grade)}</span></div>
      <div class="score"><b>${avg === null ? '—' : avg}</b>${avg === null ? '' : '<span class="muted small">%</span>'}</div>
    </div>
    <div class="stack" style="gap:12px">
      <div><div class="row-between small"><span>المستوى العام</span><span class="badge badge-${scoreTone(avg) || 'blue'}">${levelLabel(avg)}</span></div></div>
      <div><div class="row-between small"><span>المهام والواجبات المنجزة</span><b class="num">${t.done} من ${t.total}</b></div><div class="progress green" style="margin-top:6px"><span style="width:${pct}%"></span></div></div>
      <div class="row-between small"><span>آخر اختبار</span><span class="muted">${lastEx ? `${esc(lastEx.title)} • <b style="color:var(--text)"><bdi dir="ltr">${last.score}%</bdi></b>` : 'لم يختبر بعد'}</span></div>
      ${t.late ? `<div class="row small" style="color:var(--red-fg)">${icon('alert', 'icon-sm')} ${t.late} ${t.late === 1 ? 'واجب متأخر' : 'واجبات متأخرة'}</div>` : ''}
    </div>
    <a class="btn btn-soft btn-block" style="margin-top:16px" href="progress.html" onclick="localStorage.setItem('${CHILD_KEY}', ${k.id})">التقرير الكامل</a>
  </article>`;
}
