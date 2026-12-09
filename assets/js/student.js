/* ==========================================================
   لوحة الطالب / الطالبة
   كل دالة داخل Pages = صفحة (اسمها في data-page في ملف HTML)
   ========================================================== */

const Pages = {
  /* ---------------- الرئيسية ---------------- */
  home(el, u) {
    const tasks = Store.where('tasks', (t) => t.studentId === u.id);
    const pending = tasks.filter((t) => !t.done);
    const avg = Store.averageOf(u.id);
    const subjects = Store.subjectsForGrade(u.grade);
    const quotes = Store.all('quotes');
    const quote = quotes[new Date().getDate() % quotes.length];

    el.innerHTML = `
      ${welcomeBanner(`مرحبًا بك يا ${esc(u.name.split(' ')[0])} في منصة مُعين 👋`, `${gradeName(u.grade)} • “${esc(quote)}”`)}

      <div class="grid grid-4">
        ${statCard('book', '', subjects.length, 'مادة دراسية')}
        ${statCard('checkCircle', 'tone-amber', pending.length, 'مهمة متبقية')}
        ${statCard('trophy', 'tone-green', avg === null ? '—' : avg + '%', 'متوسط درجاتي')}
        ${statCard('clipboard', 'tone-blue', Store.resultsOf(u.id).length, 'اختبار منجز')}
      </div>

      <div class="grid grid-auto">
        ${tile('subjects.html', 'book', '', 'المواد الدراسية')}
        ${tile('exams.html', 'clipboard', 'tone-blue', 'الاختبارات')}
        ${tile('courses.html', 'play', 'tone-pink', 'الشروحات والدورات')}
        ${tile('tasks.html', 'checkCircle', 'tone-green', 'إنهاء المهام')}
        ${tile('profile.html', 'user', 'tone-amber', 'حسابي الدراسي')}
        ${tile('notifications.html', 'bell', 'tone-red', 'التنبيهات')}
      </div>

      <div class="grid grid-2">
        <section class="card">
          <div class="card-head"><h3>${icon('checkCircle')} مهامي القادمة</h3><a href="tasks.html" class="btn btn-sm btn-soft">عرض الكل</a></div>
          <div class="stack" style="gap:10px">${pending.slice(0, 4).map(taskRow).join('') || emptyState('أنجزت كل مهامك، أحسنت! 🎉', 'trophy')}</div>
        </section>
        <section class="card">
          <div class="card-head"><h3>${icon('clipboard')} اختبارات بانتظارك</h3><a href="exams.html" class="btn btn-sm btn-soft">عرض الكل</a></div>
          <div class="stack" style="gap:10px">${examsFor(u).filter((x) => !x.result).slice(0, 4).map((x) => `
            <div class="row">${subjectIcon(x.exam.subjectId)}<div style="flex:1"><b>${esc(x.exam.title)}</b><div class="small muted">${subjectName(x.exam.subjectId)} • ${x.exam.questions.length} أسئلة</div></div>
            <button class="btn btn-sm btn-primary" data-exam="${x.exam.id}">ابدأ</button></div>`).join('') || emptyState('لا توجد اختبارات جديدة', 'clipboard')}
          </div>
        </section>
      </div>`;
    bindTasks(el);
    bindExamButtons(el, u);
  },

  /* ---------------- حسابي الدراسي ---------------- */
  profile(el, u) {
    const avg = Store.averageOf(u.id);
    const parents = Store.where('parentChildren', (l) => l.studentId === u.id).map((l) => Store.find('users', l.parentId)).filter(Boolean);
    const results = Store.resultsOf(u.id);
    el.innerHTML = `
      <div class="grid grid-3">
        <section class="card" style="text-align:center">
          ${avatar(u, 'avatar-lg').replace('class="avatar', 'style="margin:0 auto 10px" class="avatar')}
          <h3 style="margin:0">${esc(u.name)}</h3>
          <p class="muted">${roleLabel(u)} • ${gradeName(u.grade)}</p>
          <div class="ring" style="--p:${avg || 0};--c:var(--${scoreTone(avg) || 'primary'});margin:0 auto" data-label="${avg === null ? '—' : avg + '%'}"></div>
          <p class="small muted" style="margin-top:8px">المستوى العام: <b>${levelLabel(avg)}</b></p>
        </section>
        <section class="card" style="grid-column:span 2">
          <div class="card-head"><h3>${icon('edit')} بياناتي</h3></div>
          <form id="profileForm">
            <div class="form-row">
              <div class="field"><label>الاسم</label><input class="input" name="name" value="${esc(u.name)}" required></div>
              <div class="field"><label>البريد الإلكتروني</label><input class="input" value="${esc(u.email)}" disabled></div>
            </div>
            <div class="form-row">
              <div class="field"><label>الصف الدراسي</label><select class="select" name="grade">${gradeOptions(u.grade)}</select></div>
              <div class="field"><label>ولي الأمر المرتبط</label><input class="input" value="${parents.map((p) => p.name).join('، ') || 'لا يوجد'}" disabled></div>
            </div>
            <button class="btn btn-primary">حفظ التعديلات</button>
          </form>
        </section>
      </div>
      <section class="card">
        <div class="card-head"><h3>${icon('trophy')} سجل نتائجي</h3></div>
        ${results.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>الاختبار</th><th>المادة</th><th>التاريخ</th><th>الدرجة</th></tr></thead><tbody>
          ${results.map((r) => { const ex = Store.find('exams', r.examId); return `<tr><td>${esc(ex ? ex.title : 'اختبار محذوف')}</td><td>${ex ? subjectName(ex.subjectId) : ''}</td><td>${fmtDate(r.date)}</td><td><span class="badge badge-${scoreTone(r.score)}">${r.score}%</span></td></tr>`; }).join('')}
        </tbody></table></div>` : emptyState('لم تختبر أي اختبار بعد', 'clipboard')}
      </section>`;
    $('#profileForm').onsubmit = (e) => {
      e.preventDefault();
      const d = formData(e.target);
      Store.update('users', u.id, { name: d.name.trim() || u.name, grade: Number(d.grade) });
      toast('تم حفظ بياناتك');
      App.renderShell();
      App.render();
    };
  },

  /* ---------------- المواد الدراسية ---------------- */
  subjects(el, u) {
    const subjects = Store.subjectsForGrade(u.grade);
    el.innerHTML = `
      <div class="section-title"><h2>مواد ${gradeName(u.grade)}</h2><span class="badge">${subjects.length} مواد</span></div>
      <div class="grid grid-3">
        ${subjects.map((s) => {
          const exams = Store.where('exams', (x) => x.subjectId === s.id && x.grade === u.grade);
          const courses = Store.where('courses', (c) => c.subjectId === s.id && c.grade === u.grade);
          const done = exams.filter((x) => Store.resultsOf(u.id).some((r) => r.examId === x.id)).length;
          const pct = exams.length ? Math.round((done / exams.length) * 100) : 0;
          return `<article class="card subject-card">
            <div class="top">${subjectIcon(s.id)}<div><h4>${esc(s.name)}</h4><span class="small muted">${esc(s.desc)}</span></div></div>
            <div class="meta"><span>${icon('clipboard', 'icon-sm')} ${exams.length} اختبار</span><span>${icon('play', 'icon-sm')} ${courses.length} شرح</span></div>
            <div><div class="row-between small"><span class="muted">إنجاز الاختبارات</span><b>${pct}%</b></div><div class="progress"><span style="width:${pct}%"></span></div></div>
            <button class="btn btn-soft btn-sm" data-subject="${s.id}">تفاصيل المادة</button>
          </article>`;
        }).join('') || emptyState('لا توجد مواد لصفك بعد', 'book')}
      </div>`;
    $$('[data-subject]', el).forEach((b) => (b.onclick = () => subjectModal(Number(b.dataset.subject), u)));
  },

  /* ---------------- الاختبارات ---------------- */
  exams(el, u) {
    const list = examsFor(u);
    el.innerHTML = `
      <div class="section-title">
        <h2>اختبارات ${gradeName(u.grade)}</h2>
        <div class="toolbar">
          <select class="select" id="fSubject"><option value="">كل المواد</option>${subjectOptions('', u.grade)}</select>
          <select class="select" id="fState"><option value="">الكل</option><option value="new">لم أختبرها</option><option value="done">منجزة</option></select>
        </div>
      </div>
      <div class="grid grid-3" id="examList"></div>`;
    const draw = () => {
      const s = Number($('#fSubject').value), st = $('#fState').value;
      const items = list.filter((x) => (!s || x.exam.subjectId === s) && (!st || (st === 'done' ? x.result : !x.result)));
      $('#examList').innerHTML = items.map(({ exam, result }) => `
        <article class="card subject-card">
          <div class="top">${subjectIcon(exam.subjectId)}<div style="flex:1"><h4>${esc(exam.title)}</h4><span class="small muted">${subjectName(exam.subjectId)}</span></div>
            ${result ? `<span class="badge badge-${scoreTone(result.score)}">${result.score}%</span>` : '<span class="badge">جديد</span>'}</div>
          <div class="meta"><span>${icon('list', 'icon-sm')} ${exam.questions.length} أسئلة</span><span>${icon('clock', 'icon-sm')} ${exam.minutes} دقائق</span></div>
          <button class="btn ${result ? 'btn-soft' : 'btn-primary'} btn-sm" data-exam="${exam.id}">${result ? 'إعادة الاختبار' : 'ابدأ الاختبار'}</button>
        </article>`).join('') || emptyState('لا توجد اختبارات مطابقة', 'clipboard');
      bindExamButtons(el, u);
    };
    $('#fSubject').onchange = draw;
    $('#fState').onchange = draw;
    draw();
  },

  /* ---------------- الدورات والشروحات ---------------- */
  courses(el, u) {
    const list = Store.where('courses', (c) => c.grade === u.grade);
    el.innerHTML = `
      <div class="section-title">
        <h2>الدورات والشروحات</h2>
        <div class="segmented" id="typeTabs" style="min-width:260px">
          <button class="active" data-type="">الكل</button><button data-type="course">دورات</button><button data-type="lesson">شروحات</button>
        </div>
      </div>
      <div class="grid grid-3" id="courseList"></div>`;
    const draw = (type) => {
      $('#courseList').innerHTML = list.filter((c) => !type || c.type === type).map((c) => {
        const p = Store.progressOf(u.id, c.id);
        const pct = Math.round(((p ? p.done.length : 0) / c.lessons.length) * 100);
        return `<article class="card subject-card">
          <div class="top">${subjectIcon(c.subjectId)}<div style="flex:1"><h4>${esc(c.title)}</h4><span class="small muted">${subjectName(c.subjectId)}</span></div>
            <span class="badge ${c.type === 'course' ? 'badge-pink' : 'badge-blue'}">${c.type === 'course' ? 'دورة' : 'شرح'}</span></div>
          <div class="meta"><span>${icon('layers', 'icon-sm')} ${c.lessons.length} دروس</span><span>${icon('clock', 'icon-sm')} ${c.minutes} دقيقة</span></div>
          <div><div class="row-between small"><span class="muted">التقدم</span><b>${pct}%</b></div><div class="progress ${pct === 100 ? 'green' : ''}"><span style="width:${pct}%"></span></div></div>
          <button class="btn ${pct ? 'btn-soft' : 'btn-primary'} btn-sm" data-course="${c.id}">${pct === 100 ? 'مراجعة' : pct ? 'متابعة' : 'ابدأ الآن'}</button>
        </article>`;
      }).join('') || emptyState('لا توجد دورات لصفك بعد', 'play');
      $$('[data-course]', el).forEach((b) => (b.onclick = () => courseModal(Number(b.dataset.course), u)));
    };
    $$('#typeTabs button').forEach((b) => (b.onclick = () => {
      $$('#typeTabs button').forEach((x) => x.classList.toggle('active', x === b));
      draw(b.dataset.type);
    }));
    draw('');
  },

  /* ---------------- المهام (إنهاء المهام) ---------------- */
  tasks(el, u) {
    const tasks = Store.where('tasks', (t) => t.studentId === u.id).sort((a, b) => a.done - b.done || a.due.localeCompare(b.due));
    const done = tasks.filter((t) => t.done).length;
    const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    el.innerHTML = `
      <section class="card">
        <div class="row-between" style="margin-bottom:10px">
          <div><h3 style="margin:0">أنجزت ${done} من ${tasks.length} مهام</h3><span class="muted small">استمر! كل مهمة تقربك من هدفك</span></div>
          <button class="btn btn-primary" id="addTask">${icon('plus')} مهمة جديدة</button>
        </div>
        <div class="progress green"><span style="width:${pct}%"></span></div>
      </section>
      <div class="grid grid-2">
        <section class="card"><div class="card-head"><h3>${icon('clock')} قيد الإنجاز</h3></div>
          <div class="stack" style="gap:10px">${tasks.filter((t) => !t.done).map(taskRow).join('') || emptyState('لا توجد مهام متبقية 🎉', 'trophy')}</div></section>
        <section class="card"><div class="card-head"><h3>${icon('checkCircle')} منجزة</h3></div>
          <div class="stack" style="gap:10px">${tasks.filter((t) => t.done).map(taskRow).join('') || emptyState('لم تنجز مهام بعد', 'checkCircle')}</div></section>
      </div>`;
    bindTasks(el);
    $('#addTask').onclick = () => openModal({
      title: 'إضافة مهمة جديدة',
      body: `<form id="taskForm">
        <div class="field"><label>عنوان المهمة</label><input class="input" name="title" required placeholder="مثال: حل تمارين الدرس الثالث"></div>
        <div class="form-row">
          <div class="field"><label>المادة</label><select class="select" name="subjectId">${subjectOptions('', u.grade)}</select></div>
          <div class="field"><label>تاريخ التسليم</label><input class="input" type="date" name="due" value="${today()}" required></div>
        </div></form>`,
      footer: `<button class="btn btn-ghost" data-close>إلغاء</button><button class="btn btn-primary" form="taskForm">إضافة</button>`,
      onMount(m, close) {
        $('#taskForm', m).onsubmit = (e) => {
          e.preventDefault();
          const d = formData(e.target);
          if (!d.title.trim()) return toast('اكتب عنوان المهمة', 'error');
          Store.insert('tasks', { studentId: u.id, title: d.title.trim(), subjectId: Number(d.subjectId), due: d.due, done: false });
          close(); toast('تمت إضافة المهمة'); App.render();
        };
      },
    });
  },

  /* ---------------- التنبيهات ---------------- */
  notifications: notificationsPage,
};

/* ==================== دوال مساعدة للطالب ==================== */

function examsFor(u) {
  return Store.where('exams', (x) => x.grade === u.grade).map((exam) => ({
    exam,
    result: Store.resultsOf(u.id).filter((r) => r.examId === exam.id).sort((a, b) => b.id - a.id)[0],
  }));
}

function taskRow(t) {
  const late = !t.done && t.due < today();
  return `<div class="task ${t.done ? 'done' : ''}">
    <button class="check" data-toggle="${t.id}" aria-label="${t.done ? 'إلغاء الإنجاز' : 'تم الإنجاز'}">${icon('check', 'icon-sm')}</button>
    <div style="flex:1;min-width:0"><div class="title">${esc(t.title)}</div>
      <div class="small muted">${subjectName(t.subjectId)} • ${fmtDate(t.due, true)} ${late ? '<span class="badge badge-red">متأخرة</span>' : ''}</div></div>
    <button class="icon-btn" data-del-task="${t.id}" aria-label="حذف المهمة" style="width:34px;height:34px">${icon('trash', 'icon-sm')}</button>
  </div>`;
}

function bindTasks(el) {
  $$('[data-toggle]', el).forEach((b) => (b.onclick = () => {
    const t = Store.find('tasks', b.dataset.toggle);
    Store.update('tasks', t.id, { done: !t.done });
    if (!t.done) toast('أحسنت! أنهيت المهمة 🎉');
    App.render();
  }));
  $$('[data-del-task]', el).forEach((b) => (b.onclick = async () => {
    if (await confirmBox('هل تريد حذف هذه المهمة؟')) { Store.remove('tasks', b.dataset.delTask); toast('تم حذف المهمة'); App.render(); }
  }));
}

function bindExamButtons(el, u) {
  $$('[data-exam]', el).forEach((b) => (b.onclick = () => examModal(Number(b.dataset.exam), u)));
}

/* نافذة حل الاختبار */
function examModal(id, u) {
  const ex = Store.find('exams', id);
  openModal({
    title: ex.title,
    wide: true,
    body: `<div class="row-between" style="margin-bottom:14px"><span class="badge">${subjectName(ex.subjectId)}</span><span class="muted small">${icon('clock', 'icon-sm')} ${ex.minutes} دقائق</span></div>
      <form id="examForm">${ex.questions.map((q, i) => `
        <fieldset class="question" style="margin-inline:0"><h4>${i + 1}. ${esc(q.q)}</h4>
          ${q.options.map((o, j) => `<label class="option" data-q="${i}" data-o="${j}"><input type="radio" name="q${i}" value="${j}" required> ${esc(o)}</label>`).join('')}
        </fieldset>`).join('')}</form>
      <div id="examResult"></div>`,
    footer: `<button class="btn btn-ghost" data-close>إغلاق</button><button class="btn btn-primary" form="examForm" id="submitExam">تسليم الإجابات</button>`,
    onMount(m) {
      $('#examForm', m).onsubmit = (e) => {
        e.preventDefault();
        const d = formData(e.target);
        if (Object.keys(d).length < ex.questions.length) return toast('أجب عن جميع الأسئلة', 'error');
        let correct = 0;
        ex.questions.forEach((q, i) => {
          const chosen = Number(d['q' + i]);
          if (chosen === q.answer) correct++;
          $(`[data-q="${i}"][data-o="${q.answer}"]`, m).classList.add('correct');
          if (chosen !== q.answer) $(`[data-q="${i}"][data-o="${chosen}"]`, m).classList.add('wrong');
        });
        $$('input', m).forEach((i) => (i.disabled = true));
        const score = Math.round((correct / ex.questions.length) * 100);
        Store.insert('examResults', { studentId: u.id, examId: ex.id, score, date: today() });
        /* تنبيه ولي الأمر بالنتيجة */
        Store.where('parentChildren', (l) => l.studentId === u.id).forEach((l) =>
          Store.notify(l.parentId, 'نتيجة اختبار', `${u.name} حصل على ${score}% في اختبار ${ex.title}.`, 'exam'));
        $('#submitExam', m).remove();
        $('#examResult', m).innerHTML = `<div class="card row" style="background:var(--${scoreTone(score)}-50);border:0">
          <span class="pill-icon tone-${scoreTone(score)}">${icon(score >= 60 ? 'trophy' : 'refresh')}</span>
          <div><h3 style="margin:0">نتيجتك: ${score}% (${correct} من ${ex.questions.length})</h3><span class="muted">${score >= 85 ? 'ممتاز! استمر 🌟' : score >= 60 ? 'جيد، راجع الأخطاء لتتحسن' : 'لا بأس، راجع الشرح وحاول مرة أخرى'}</span></div></div>`;
        $('#examResult', m).scrollIntoView({ behavior: 'smooth', block: 'center' });
        App.render();
      };
    },
  });
}

/* نافذة الدورة: قائمة الدروس مع تعليم الدرس كمكتمل */
function courseModal(id, u) {
  const c = Store.find('courses', id);
  let p = Store.progressOf(u.id, c.id);
  const draw = (m) => {
    p = Store.progressOf(u.id, c.id);
    const done = p ? p.done : [];
    $('#lessonList', m).innerHTML = c.lessons.map((l, i) => `
      <div class="task ${done.includes(i) ? 'done' : ''}">
        <button class="check" data-lesson="${i}" aria-label="تعليم الدرس كمكتمل">${icon('check', 'icon-sm')}</button>
        <span class="title">الدرس ${i + 1}: ${esc(l)}</span>
        <span class="badge">${icon('play', 'icon-sm')}</span>
      </div>`).join('');
    $$('[data-lesson]', m).forEach((b) => (b.onclick = () => {
      const i = Number(b.dataset.lesson);
      if (!p) p = Store.insert('courseProgress', { studentId: u.id, courseId: c.id, done: [] });
      p.done = p.done.includes(i) ? p.done.filter((x) => x !== i) : [...p.done, i];
      Store.save();
      draw(m);
      App.render();
    }));
  };
  openModal({
    title: c.title,
    wide: true,
    body: `<div style="aspect-ratio:16/8;border-radius:16px;background:linear-gradient(135deg,#2d2848,#5535a8);display:grid;place-items:center;color:#fff;margin-bottom:16px">
        <div style="text-align:center"><span class="pill-icon" style="width:64px;height:64px;margin:0 auto 8px;background:rgba(255,255,255,.15);color:#fff">${icon('play', 'icon-lg')}</span>
        <span class="small">مكان عرض الفيديو (يُضاف رابط الشرح لاحقًا)</span></div></div>
      <div class="stack" style="gap:8px" id="lessonList"></div>`,
    footer: `<button class="btn btn-primary" data-close>تم</button>`,
    onMount: (m) => draw(m),
  });
}

/* نافذة تفاصيل المادة */
function subjectModal(id, u) {
  const s = Store.find('subjects', id);
  const exams = Store.where('exams', (x) => x.subjectId === id && x.grade === u.grade);
  const courses = Store.where('courses', (c) => c.subjectId === id && c.grade === u.grade);
  openModal({
    title: s.name,
    body: `<p class="muted">${esc(s.desc)}</p>
      <h4>${icon('clipboard', 'icon-sm')} الاختبارات</h4>
      ${exams.map((x) => `<div class="row-between" style="padding:6px 0"><span>${esc(x.title)}</span><a class="btn btn-sm btn-soft" href="exams.html">الاختبارات</a></div>`).join('') || '<p class="muted small">لا توجد اختبارات</p>'}
      <h4 style="margin-top:14px">${icon('play', 'icon-sm')} الشروحات والدورات</h4>
      ${courses.map((c) => `<div class="row-between" style="padding:6px 0"><span>${esc(c.title)}</span><a class="btn btn-sm btn-soft" href="courses.html">مشاهدة</a></div>`).join('') || '<p class="muted small">لا توجد شروحات</p>'}`,
  });
}
