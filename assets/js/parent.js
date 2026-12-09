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
  return `<section class="card">${emptyState('لم تضف أي طفل بعد. أضف طفلك لتبدأ متابعته.', 'userPlus')}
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
    const unread = Store.where('notifications', (n) => n.userId === u.id && !n.read).length;
    const allAvg = kids.map((k) => Store.averageOf(k.id)).filter((x) => x !== null);
    const avg = allAvg.length ? Math.round(allAvg.reduce((a, b) => a + b, 0) / allAvg.length) : null;

    el.innerHTML = `
      ${welcomeBanner(`مرحبًا بك يا ${esc(u.name)} في منصة مُعين 👋`, 'تابع مستوى أبنائك، واطّلع على اختباراتهم وشروحاتهم، واستقبل التنبيهات أولًا بأول.')}
      <div class="grid grid-4">
        ${statCard('users', '', kids.length, 'أبنائي')}
        ${statCard('crown', 'tone-amber', esc(plan.name.replace('الباقة ', '')), 'الاشتراك')}
        ${statCard('trend', 'tone-green', avg === null ? '—' : avg + '%', 'مستوى الأداء')}
        ${statCard('bell', 'tone-red', unread, 'تنبيهات جديدة')}
      </div>
      <section class="card">
        <div class="card-head"><h3>${icon('users')} أبنائي</h3><a class="btn btn-sm btn-primary" href="children.html">${icon('plus', 'icon-sm')} إضافة طفل</a></div>
        ${kids.length ? `<div class="grid grid-2">${kids.map(childCard).join('')}</div>` : emptyState('لم تضف أي طفل بعد', 'userPlus')}
      </section>
      <div class="grid grid-auto">
        ${tile('children.html', 'userPlus', '', 'إضافة طفل')}
        ${tile('progress.html', 'chart', 'tone-green', 'متابعة المستوى')}
        ${tile('content.html', 'clipboard', 'tone-blue', 'الاختبارات والشروحات')}
        ${tile('subscription.html', 'crown', 'tone-amber', 'الاشتراك')}
        ${tile('notifications.html', 'bell', 'tone-red', 'التنبيهات')}
      </div>`;
  },

  /* ---------------- أبنائي وإضافة طفل ---------------- */
  children(el, u) {
    const kids = Store.childrenOf(u.id);
    el.innerHTML = `
      <div class="grid grid-2">
        <section class="card">
          <div class="card-head"><h3>${icon('link')} ربط حساب طفل موجود</h3></div>
          <p class="muted small">إذا كان لطفلك حساب في المنصة، اكتب بريده الإلكتروني لربطه بحسابك.</p>
          <form id="linkForm">
            <div class="field"><label>بريد الطفل الإلكتروني</label><input class="input" name="email" type="email" placeholder="child@moeen.sa" required></div>
            <button class="btn btn-primary">${icon('link', 'icon-sm')} ربط الحساب</button>
          </form>
          <p class="small muted" style="margin:12px 0 0">للتجربة: جرّب ربط <b>noura@moeen.sa</b></p>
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
      const email = formData(e.target).email.trim().toLowerCase();
      const child = Store.all('users').find((x) => x.email.toLowerCase() === email && x.role === 'student');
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
    const courses = Store.where('courses', (c) => c.grade === child.grade);

    el.innerHTML = `
      <div class="section-title">
        <div class="row">${avatar(child)}<div><h2>${esc(child.name)}</h2><span class="muted small">${gradeName(child.grade)}</span></div></div>
        ${childPicker(u, child)}
      </div>
      <div class="grid grid-4">
        <div class="card stat"><div class="ring" style="--p:${avg || 0};--c:var(--${scoreTone(avg) || 'primary'});width:70px;height:70px" data-label=""></div><div><div class="value">${avg === null ? '—' : avg + '%'}</div><div class="label">${levelLabel(avg)}</div></div></div>
        ${statCard('clipboard', 'tone-blue', results.length, 'اختبار منجز')}
        ${statCard('checkCircle', 'tone-green', `${t.done}/${t.total}`, 'مهام منجزة')}
        ${statCard('alert', 'tone-red', t.late, 'مهام متأخرة')}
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
          <div class="card-head"><h3>${icon('play')} التقدم في الدورات والشروحات</h3></div>
          <div class="stack" style="gap:12px">${courses.map((c) => {
            const p = Store.progressOf(child.id, c.id);
            const pct = Math.round(((p ? p.done.length : 0) / c.lessons.length) * 100);
            return `<div><div class="row-between small"><span><b>${esc(c.title)}</b> <span class="muted">• ${subjectName(c.subjectId)}</span></span><b>${pct}%</b></div><div class="progress ${pct === 100 ? 'green' : ''}"><span style="width:${pct}%"></span></div></div>`;
          }).join('') || emptyState('لا توجد دورات لهذا الصف', 'play')}</div>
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

  /* ---------------- الاختبارات والشروحات (للاطلاع) ---------------- */
  content(el, u) {
    const child = selectedChild(u);
    if (!child) { el.innerHTML = noChildren(); return; }
    const exams = Store.where('exams', (x) => x.grade === child.grade);
    const courses = Store.where('courses', (c) => c.grade === child.grade);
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
          <div class="card-head"><h3>${icon('play')} الدورات والشروحات</h3><span class="badge">${courses.length}</span></div>
          <div class="stack" style="gap:10px">${courses.map((c) => {
            const p = Store.progressOf(child.id, c.id);
            const pct = Math.round(((p ? p.done.length : 0) / c.lessons.length) * 100);
            return `<div class="row">${subjectIcon(c.subjectId)}<div style="flex:1"><b>${esc(c.title)}</b><div class="small muted">${c.type === 'course' ? 'دورة' : 'شرح'} • ${c.lessons.length} دروس • ${c.minutes} دقيقة</div></div><span class="badge ${pct === 100 ? 'badge-green' : ''}">${pct}%</span></div>`;
          }).join('') || emptyState('لا توجد شروحات', 'play')}</div>
        </section>
      </div>`;
    bindChildPicker(el);
  },

  /* ---------------- الاشتراك ---------------- */
  subscription(el, u) {
    const sub = Store.where('subscriptions', (s) => s.parentId === u.id && s.status === 'active')[0];
    const currentId = sub ? sub.planId : 1;
    el.innerHTML = `
      ${sub ? `<section class="card row" style="background:var(--primary-50);border-color:var(--primary-100)">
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

  notifications: notificationsPage,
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
        <span class="badge">${t.done}/${t.total} مهام</span>
      </div>
    </div>
    <div class="stack" style="gap:6px">
      <a class="btn btn-sm btn-soft" href="progress.html" onclick="localStorage.setItem('${CHILD_KEY}', ${k.id})">متابعة</a>
      ${withUnlink ? `<button class="btn btn-sm btn-danger" data-unlink="${k.id}">إلغاء الربط</button>` : ''}
    </div>
  </div>`;
}
