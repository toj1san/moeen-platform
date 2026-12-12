/* ==========================================================
   لوحة الطالب / الطالبة
   كل دالة داخل Pages = صفحة (اسمها في data-page في ملف HTML)
   ========================================================== */

const Pages = {
  /* ---------------- الرئيسية ---------------- */
  home(el, u) {
    const tasks = Store.where('tasks', (t) => t.studentId === u.id);
    const pending = tasks.filter((t) => !t.done);
    const dueToday = pending.filter((t) => t.due <= today()).length;
    const avg = Store.averageOf(u.id);
    const subjects = Store.subjectsForGrade(u.grade);
    const quotes = Store.all('quotes');
    const quote = quotes[new Date().getDate() % quotes.length];
    const waiting = examsFor(u).filter((x) => !x.result);

    const summary = dueToday
      ? `لديك <b>${dueToday === 1 ? 'مهمة واحدة مستحقة' : dueToday === 2 ? 'مهمتان مستحقتان' : dueToday <= 10 ? dueToday + ' مهام مستحقة' : dueToday + ' مهمة مستحقة'}</b> اليوم، و<b>${arCount(waiting.length, ['اختبار', 'اختباران', 'اختبارات', 'اختبارًا'])}</b> لم ${waiting.length === 1 ? 'يُؤدَّ' : waiting.length === 2 ? 'يُؤدَّيا' : 'تُؤدَّ'} بعد.`
      : `لا توجد مهام مستحقة اليوم. ${waiting.length ? `يوجد <b>${waiting.length}</b> اختبارات متاحة لم تُؤدَّ بعد.` : 'يمكنك مراجعة الدروس السابقة.'}`;

    el.innerHTML = `
      ${welcomeBanner(
        `مرحبًا، ${esc(u.name)}`,
        `${gradeName(u.grade)} • ${summary}`,
        stickyNote(quote),
        `<a class="btn btn-primary" href="tasks.html">${icon('checkCircle', 'icon-sm')} المهام والواجبات</a><a class="btn btn-ghost" href="exams.html">الاختبارات</a>`
      )}

      <div class="grid grid-main">
        <section class="card">
          <div class="card-head"><h3>${icon('calendar')} المهام والواجبات القادمة</h3><a href="tasks.html" class="btn btn-sm btn-soft">عرض الكل</a></div>
          ${plannerView(pending) || emptyState('لا توجد مهام أو واجبات متبقية.', 'checkCircle')}
        </section>
        <div class="stack" style="align-content:start">
          <section class="card">
            <div class="card-head"><h3>${icon('trophy')} مستواي</h3><a href="profile.html" class="btn btn-sm btn-ghost">التفاصيل</a></div>
            <div class="row-between">
              <div class="score"><b>${avg === null ? '—' : avg}</b>${avg === null ? '' : '<span class="muted">/ 100</span>'}</div>
              <span class="badge badge-${scoreTone(avg) || 'blue'}">${levelLabel(avg)}</span>
            </div>
            <div class="progress ${scoreTone(avg)}" style="margin-top:12px"><span style="width:${avg || 0}%"></span></div>
            <p class="small muted" style="margin:10px 0 0">متوسط ${Store.resultsOf(u.id).length} اختبارات منجزة</p>
          </section>
          <section class="card">
            <div class="card-head"><h3>${icon('clipboard')} اختبارات لم تُؤدَّ بعد</h3></div>
            <div class="stack" style="gap:12px">${waiting.slice(0, 3).map((x) => `
              <div class="row">${subjectIcon(x.exam.subjectId)}<div style="flex:1;min-width:0"><b>${esc(x.exam.title)}</b><div class="xs muted">${subjectName(x.exam.subjectId)} • ${x.exam.questions.length} أسئلة • ${x.exam.minutes} د</div></div>
              <button class="btn btn-sm btn-primary" data-exam="${x.exam.id}">ابدأ</button></div>`).join('') || emptyState('لا توجد اختبارات جديدة', 'clipboard')}
            </div>
          </section>
        </div>
      </div>

      <section>
        <div class="section-title" style="margin-bottom:14px"><h2>مقرراتي الدراسية</h2><a href="subjects.html" class="btn btn-sm btn-ghost">عرض جميع المقررات</a></div>
        <div class="notebooks">${subjects.map(notebook).join('')}</div>
      </section>`;
    bindTasks(el);
    bindExamButtons(el, u);
    $$('[data-subject]', el).forEach((b) => (b.onclick = () => subjectModal(Number(b.dataset.subject), u)));
  },

  /* ---------------- حسابي الدراسي ---------------- */
  profile(el, u) {
    const avg = Store.averageOf(u.id);
    const parents = Store.where('parentChildren', (l) => l.studentId === u.id).map((l) => Store.find('users', l.parentId)).filter(Boolean);
    const results = Store.resultsOf(u.id);
    el.innerHTML = `
      <div class="grid grid-3">
        <section class="card" style="text-align:center">
          <div style="display:grid;place-items:center;margin-bottom:10px">${avatar(u, 'avatar-lg')}</div>
          <h3 style="margin:0">${esc(u.name)}</h3>
          <p class="muted">${roleLabel(u)} • ${gradeName(u.grade)}</p>
          <div class="score" style="justify-content:center"><b>${avg === null ? '—' : avg}</b>${avg === null ? '' : '<span class="muted">/ 100</span>'}</div>
          <span class="badge badge-${scoreTone(avg) || 'blue'}" style="margin-top:8px">${levelLabel(avg)}</span>
          <div class="progress ${scoreTone(avg)}" style="margin-top:14px"><span style="width:${avg || 0}%"></span></div>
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
        <div class="card-head"><h3>${icon('trophy')} سجل النتائج</h3></div>
        ${results.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>الاختبار</th><th>المادة</th><th>التاريخ</th><th>الدرجة</th></tr></thead><tbody>
          ${results.map((r) => { const ex = Store.find('exams', r.examId); return `<tr><td>${esc(ex ? ex.title : 'اختبار محذوف')}</td><td>${ex ? subjectName(ex.subjectId) : ''}</td><td>${fmtDate(r.date)}</td><td><span class="badge badge-${scoreTone(r.score)}">${r.score}%</span></td></tr>`; }).join('')}
        </tbody></table></div>` : emptyState('لم تؤدِّ أي اختبار بعد.', 'clipboard')}
      </section>`;
    $('#profileForm').onsubmit = (e) => {
      e.preventDefault();
      const d = formData(e.target);
      Store.update('users', u.id, { name: d.name.trim() || u.name, grade: Number(d.grade) });
      toast('تم حفظ البيانات بنجاح');
      App.renderShell();
      App.render();
    };
  },

  /* ---------------- المواد الدراسية ---------------- */
  subjects(el, u) {
    const subjects = Store.subjectsForGrade(u.grade);
    el.innerHTML = `
      <div class="section-title"><h2>مقررات ${gradeName(u.grade)}</h2><span class="badge">${subjects.length} مقررات</span></div>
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
            <button class="btn btn-soft btn-sm" data-subject="${s.id}">تفاصيل المقرر</button>
          </article>`;
        }).join('') || emptyState('لا توجد مقررات مضافة لهذا الصف.', 'book')}
      </div>`;
    $$('[data-subject]', el).forEach((b) => (b.onclick = () => subjectModal(Number(b.dataset.subject), u)));
  },

  /* ---------------- الاختبارات ---------------- */
  exams(el, u) {
    let quizzes = new URLSearchParams(location.search).get('type') === 'quiz';
    let term = 0;
    /* الفصل الدراسي لكل اختبار مأخوذ من الوحدة المرتبط بها (الاختبارات غير المرتبطة بوحدة تظهر في كل الفصول) */
    const termOf = new Map();
    Store.where('courses', (c) => c.grade === u.grade).forEach((c) => {
      if (c.examId) termOf.set(c.examId, c.term || 1);
      (c.lessons || []).forEach((l) => l.examId && termOf.set(l.examId, c.term || 1));
    });
    el.innerHTML = `
      <div class="section-title">
        <h2>اختبارات ${gradeName(u.grade)}</h2>
        <div class="toolbar">
          <div class="segmented" id="kindTabs" role="group" aria-label="نوع الاختبار">
            <button type="button" data-kind="exam" class="${quizzes ? '' : 'active'}">اختبارات الوحدات</button>
            <button type="button" data-kind="quiz" class="${quizzes ? 'active' : ''}">اختبارات الدروس</button>
          </div>
          ${termTabs(term)}
          <select class="select" id="fSubject" aria-label="المادة"><option value="">عرض جميع المقررات</option>${subjectOptions('', u.grade)}</select>
          <select class="select" id="fState" aria-label="حالة الاختبار"><option value="">الكل</option><option value="new">لم تُؤدَّ</option><option value="done">مُنجزة</option></select>
        </div>
      </div>
      <div class="grid grid-3" id="examList"></div>`;
    const draw = () => {
      const list = examsFor(u, quizzes);
      const s = Number($('#fSubject').value), st = $('#fState').value;
      const items = list.filter((x) => (!s || x.exam.subjectId === s) && (!st || (st === 'done' ? x.result : !x.result))
        && (!term || !termOf.has(x.exam.id) || termOf.get(x.exam.id) === term));
      $('#examList').innerHTML = items.map(({ exam, result }) => `
        <article class="card subject-card">
          <div class="top">${subjectIcon(exam.subjectId)}<div style="flex:1"><h4>${esc(exam.title)}</h4><span class="small muted">${subjectName(exam.subjectId)}</span></div>
            ${result ? `<span class="badge badge-${scoreTone(result.score)}">${result.score}%</span>` : '<span class="badge">جديد</span>'}</div>
          <div class="meta"><span>${icon('list', 'icon-sm')} ${exam.questions.length} أسئلة</span><span>${icon('clock', 'icon-sm')} ${exam.minutes} دقائق</span></div>
          <button class="btn ${result ? 'btn-soft' : 'btn-primary'} btn-sm" data-exam="${exam.id}">${result ? 'إعادة الاختبار' : 'بدء الاختبار'}</button>
        </article>`).join('') || emptyState('لا توجد اختبارات مطابقة لخيارات التصفية.', 'clipboard');
      bindExamButtons(el, u);
    };
    $('#fSubject').onchange = draw;
    $('#fState').onchange = draw;
    bindTermTabs(el, (t) => { term = t; draw(); });
    $$('#kindTabs button').forEach((b) => (b.onclick = () => {
      quizzes = b.dataset.kind === 'quiz';
      $$('#kindTabs button').forEach((x) => x.classList.toggle('active', x === b));
      draw();
    }));
    draw();
  },

  /* ---------------- الوحدات والدروس ---------------- */
  /* الوحدات الدراسية: كل وحدة دروس مرئية من يوتيوب، وبعد كل درس اختبار قصير */
  courses(el, u) {
    const list = Store.where('courses', (c) => c.grade === u.grade).sort(byUnitOrder);
    let term = Number(new URLSearchParams(location.search).get('term')) || 0;
    const subjects = Store.subjectsForGrade(u.grade).filter((s) => list.some((c) => c.subjectId === s.id));
    const preset = Number(new URLSearchParams(location.search).get('subject')) || '';
    el.innerHTML = `
      <div class="section-title">
        <h2>الشروحات والوحدات الدراسية</h2>
        <div class="toolbar">
          ${termTabs(term)}
          <label class="sr-only" for="fSubject">المادة</label>
          <select class="select" id="fSubject"><option value="">جميع المواد</option>${subjects.map((s) => `<option value="${s.id}" ${s.id === preset ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
        </div>
      </div>
      <p class="muted" style="margin-top:-6px">شروحات مرئية لمقررات ${gradeName(u.grade)} من مصادر تعليمية موثوقة، يعقب كل درس اختبار قصير للتحقق من الفهم.</p>
      <div class="grid grid-3" id="courseList"></div>`;
    const draw = () => {
      const s = Number($('#fSubject').value);
      $('#courseList').innerHTML = list.filter((c) => (!s || c.subjectId === s) && (!term || (c.term || 1) === term)).map((c) => unitCard(c, u)).join('')
        || emptyState('لا توجد وحدات دراسية لصفك بعد', 'play');
      $$('[data-course]', el).forEach((b) => (b.onclick = () => courseModal(Number(b.dataset.course), u)));
    };
    $('#fSubject').onchange = draw;
    bindTermTabs(el, (t) => { term = t; draw(); });
    draw();
  },

  /* ---------------- المهام (إنهاء المهام) ---------------- */
  tasks(el, u) {
    const tasks = Store.where('tasks', (t) => t.studentId === u.id).sort((a, b) => a.done - b.done || a.due.localeCompare(b.due));
    const done = tasks.filter((t) => t.done).length;
    const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    el.innerHTML = `
      <section class="card">
        <div class="row-between" style="margin-bottom:10px">
          <div><h3 style="margin:0">أنجزت ${done} من ${tasks.length} مهام</h3><span class="muted small">نسبة إنجاز المهام والواجبات</span></div>
          <button class="btn btn-primary" id="addTask">${icon('plus')} مهمة جديدة</button>
        </div>
        <div class="progress green"><span style="width:${pct}%"></span></div>
      </section>
      <div class="grid grid-2">
        <section class="card"><div class="card-head"><h3>${icon('clock')} قيد الإنجاز</h3></div>
          <div class="stack" style="gap:10px">${tasks.filter((t) => !t.done).map(taskRow).join('') || emptyState('لا توجد مهام أو واجبات متبقية.', 'checkCircle')}</div></section>
        <section class="card"><div class="card-head"><h3>${icon('checkCircle')} منجزة</h3></div>
          <div class="stack" style="gap:10px">${tasks.filter((t) => t.done).map(taskRow).join('') || emptyState('لا توجد مهام منجزة بعد.', 'checkCircle')}</div></section>
      </div>`;
    bindTasks(el);
    $('#addTask').onclick = () => openModal({
      title: 'إضافة مهمة أو واجب',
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
          if (!d.title.trim()) return toast('يُرجى كتابة عنوان المهمة', 'error');
          Store.insert('tasks', { studentId: u.id, title: d.title.trim(), subjectId: Number(d.subjectId), due: d.due, done: false });
          close(); toast('تمت إضافة المهمة بنجاح'); App.render();
        };
      },
    });
  },

  /* ---------------- التنبيهات ---------------- */
  notifications: notificationsPage,
  support: supportPage,
};

/* ==================== دوال مساعدة للطالب ==================== */

/* المخطط: المهام مجمعة حسب يوم التسليم */
const WEEKDAY = new Intl.DateTimeFormat('ar', { weekday: 'long' });
function plannerView(pending) {
  if (!pending.length) return '';
  const groups = {};
  pending.forEach((t) => {
    const key = t.due < today() ? 'late' : t.due;
    (groups[key] = groups[key] || []).push(t);
  });
  const keys = Object.keys(groups).sort((a, b) => (a === 'late' ? -1 : b === 'late' ? 1 : a.localeCompare(b))).slice(0, 4);
  return `<div class="planner">${keys.map((k) => {
    const d = k === 'late' ? null : new Date(k + 'T00:00:00');
    const label = k === 'late' ? `<b style="color:var(--red)">!</b><span>متأخرة</span>`
      : `<b>${d.getDate()}</b><span>${k === today() ? 'اليوم' : WEEKDAY.format(d)}</span>`;
    return `<div class="day ${k === today() ? 'today' : ''}"><div class="day-label">${label}</div><div class="day-tasks">${groups[k].map(taskRow).join('')}</div></div>`;
  }).join('')}</div>`;
}

/* دفتر مادة */
function notebook(s) {
  const n = Store.where('exams', (x) => x.subjectId === s.id).length + Store.where('courses', (c) => c.subjectId === s.id).length;
  return `<button class="notebook ${s.tone ? 'tone-' + s.tone : ''}" data-subject="${s.id}">
    <span class="pill-icon">${icon(s.icon)}</span>
    <b>${esc(s.name)}</b>
    <span class="meta"><span>${n} اختبارات ودروس</span></span>
  </button>`;
}

/* اختبارات صف الطالب. quizzes: true = الاختبارات القصيرة بعد الدروس، false = اختبارات الوحدات */
function examsFor(u, quizzes = false) {
  return Store.where('exams', (x) => x.grade === u.grade && Store.isQuiz(x) === quizzes).map((exam) => ({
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
    if (!t.done) toast('تم تسجيل إنجاز المهمة');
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
function examModal(id, u, onDone) {
  const ex = Store.find('exams', id);
  if (!ex) return toast('هذا الاختبار لم يعد متاحًا', 'error');
  openModal({
    title: ex.title,
    wide: true,
    body: `<div class="row-between" style="margin-bottom:14px"><span class="badge">${subjectName(ex.subjectId)}</span><span class="muted small">${icon('clock', 'icon-sm')} ${ex.minutes} دقائق</span></div>
      <form id="examForm">${ex.questions.map((q, i) => `
        <fieldset class="question" style="margin-inline:0"><h4>${i + 1}. ${mathText(q.q)}</h4>
          ${q.options.map((o, j) => `<label class="option" data-q="${i}" data-o="${j}"><input type="radio" name="q${i}" value="${j}" required> ${mathText(o)}</label>`).join('')}
        </fieldset>`).join('')}</form>
      <div id="examResult"></div>`,
    footer: `<button class="btn btn-ghost" data-close>إغلاق</button><button class="btn btn-primary" form="examForm" id="submitExam">تسليم الإجابات</button>`,
    onMount(m) {
      $('#examForm', m).onsubmit = (e) => {
        e.preventDefault();
        const d = formData(e.target);
        if (Object.keys(d).length < ex.questions.length) return toast('يُرجى الإجابة عن جميع الأسئلة', 'error');
        /* نرسل اختيارات الطالب فقط، والتصحيح وتنبيه ولي الأمر يتمان في Store.submitExam */
        const answers = ex.questions.map((q, i) => Number(d['q' + i]));
        const { score, correct, key } = Store.submitExam(ex.id, answers);
        answers.forEach((chosen, i) => {
          $(`[data-q="${i}"][data-o="${key[i]}"]`, m).classList.add('correct');
          if (chosen !== key[i]) $(`[data-q="${i}"][data-o="${chosen}"]`, m).classList.add('wrong');
        });
        $$('input', m).forEach((i) => (i.disabled = true));
        $('#submitExam', m).remove();
        $('#examResult', m).innerHTML = `<div class="card row" style="background:var(--${scoreTone(score)}-bg);border:0">
          <span class="pill-icon tone-${scoreTone(score)}">${icon(score >= 60 ? 'trophy' : 'refresh')}</span>
          <div><h3 style="margin:0">نتيجتك: <bdi dir="ltr">${score}%</bdi> (${correct} من ${ex.questions.length})</h3><span class="muted">${score >= 85 ? 'أداء ممتاز.' : score >= 60 ? 'أداء جيد، ويُستحسن مراجعة الأسئلة الخاطئة.' : 'يُنصح بمراجعة الدرس ثم إعادة الاختبار.'}</span></div></div>`;
        $('#examResult', m).scrollIntoView({ behavior: 'smooth', block: 'center' });
        App.render();
        if (onDone) onDone(score);
      };
    },
  });
}

/* بطاقة وحدة دراسية */
function unitCard(c, u) {
  const lessons = Store.lessonsOf(c);
  const p = Store.progressOf(u.id, c.id);
  const pct = Store.unitPct(c, p);
  const quizzes = lessons.filter((l) => l.examId).length;
  return `<article class="card unit-card">
    <div class="top">${subjectIcon(c.subjectId)}<div style="flex:1;min-width:0"><span class="small muted">${subjectName(c.subjectId)} • ${termName(c.term)}</span><h4>${esc(c.title)}</h4></div></div>
    <div class="meta"><span>${icon('layers', 'icon-sm')} ${arCount(lessons.length, LESSONS_W)}</span><span>${icon('clock', 'icon-sm')} ${c.minutes} دقيقة</span>${quizzes ? `<span>${icon('clipboard', 'icon-sm')} ${arCount(quizzes, QUIZZES_W)}</span>` : ''}</div>
    ${c.source ? `<p class="source-credit">${icon('play', 'icon-sm')} المصدر: ${esc(c.source)}</p>` : ''}
    <div><div class="row-between small"><span class="muted">نسبة الإنجاز</span><b>${pct}%</b></div><div class="progress ${pct === 100 ? 'green' : ''}"><span style="width:${pct}%"></span></div></div>
    <button class="btn ${pct ? 'btn-soft' : 'btn-primary'} btn-sm" data-course="${c.id}">${pct === 100 ? 'مراجعة الوحدة' : pct ? 'متابعة الدراسة' : 'ابدأ الوحدة'}</button>
  </article>`;
}

/* رابط تضمين يوتيوب (youtube-nocookie لا يضع ملفات تتبع قبل التشغيل) */
function embedUrl(videoId) {
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&modestbranding=1&hl=ar`;
}

/* نافذة الوحدة: مشغل الدرس + اختبر فهمك + قائمة الدروس */
function courseModal(id, u, start) {
  const c = Store.find('courses', id);
  if (!c) return toast('هذه الوحدة لم تعد متاحة', 'error');
  const lessons = Store.lessonsOf(c);
  if (!lessons.length) return toast('لم تُضف دروس لهذه الوحدة بعد', 'info');
  const doneList = () => (Store.progressOf(u.id, c.id)?.done || []);
  const lastScore = (examId) => Store.resultsOf(u.id).filter((r) => r.examId === examId).sort((a, b) => b.id - a.id)[0];
  /* أول درس لم يُنجز */
  let cur = start ?? Math.max(0, lessons.findIndex((_, i) => !doneList().includes(i)));

  const setDone = (i, value) => {
    let p = Store.progressOf(u.id, c.id);
    if (!p) p = Store.insert('courseProgress', { studentId: u.id, courseId: c.id, done: [] });
    const has = p.done.includes(i);
    if (value === has) return;
    Store.update('courseProgress', p.id, { done: value ? [...p.done, i] : p.done.filter((x) => x !== i) });
  };

  const drawStage = (m) => {
    const l = lessons[cur];
    const done = doneList().includes(cur);
    const res = l.examId && lastScore(l.examId);
    $('#lessonStage', m).innerHTML = `
      ${l.videoId
        ? `<div class="lesson-player"><iframe src="${embedUrl(l.videoId)}" title="${esc(l.title)}" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`
        : `<div class="lesson-player is-empty"><span class="muted">لم يُضف مقطع الشرح لهذا الدرس بعد.</span></div>`}
      <div class="lesson-meta">
        <div class="lesson-info">
          <span class="small muted">الدرس ${cur + 1} من ${lessons.length}</span>
          <h3>${esc(l.title)}</h3>
          ${c.source ? `<p class="source-credit">الشرح: ${esc(c.source)}${l.minutes ? ` • ${l.minutes} دقيقة` : ''}${l.videoId ? ` • <a href="https://www.youtube.com/watch?v=${encodeURIComponent(l.videoId)}" target="_blank" rel="noopener">المشاهدة على يوتيوب</a>` : ''}</p>` : ''}
        </div>
        <div class="row" style="flex-wrap:wrap;gap:8px">
          <button class="btn btn-soft btn-sm" data-watch aria-pressed="${done}">${icon(done ? 'checkCircle' : 'check', 'icon-sm')} ${done ? 'تمت مشاهدة الدرس' : 'تعليم الدرس كمكتمل'}</button>
          ${l.examId ? `<button class="btn btn-primary btn-sm" data-quiz>${icon('clipboard', 'icon-sm')} ${res ? `أعد الاختبار (آخر نتيجة ${res.score}%)` : 'اختبر فهمك'}</button>` : ''}
        </div>
      </div>`;
    $('[data-watch]', m).onclick = () => { setDone(cur, !done); draw(m); App.render(); };
    const q = $('[data-quiz]', m);
    if (q) q.onclick = () => examModal(l.examId, u, (score) => {
      if (score >= 60) setDone(cur, true);
      draw(m);
    });
  };

  const drawList = (m) => {
    const done = doneList();
    $('#lessonList', m).innerHTML = lessons.map((l, i) => {
      const res = l.examId && lastScore(l.examId);
      /* رقم الدرس وعلامة ✓ يرسمهما CSS (.lesson-item::before) */
      return `<li>
        <button type="button" class="lesson-item ${done.includes(i) ? 'is-done' : ''} ${i === cur ? 'is-current' : ''}" data-go="${i}" ${i === cur ? 'aria-current="true"' : ''}
          aria-label="الدرس ${i + 1}: ${esc(l.title)}${done.includes(i) ? ' (مكتمل)' : ''}">
          <span class="title">${esc(l.title)}</span>
          ${res ? `<span class="badge badge-${scoreTone(res.score)}"><bdi dir="ltr">${res.score}%</bdi></span>` : ''}
          ${l.minutes ? `<small>${l.minutes} د</small>` : ''}
        </button></li>`;
    }).join('');
    $$('[data-go]', m).forEach((b) => (b.onclick = () => { cur = Number(b.dataset.go); draw(m); $('#lessonStage', m).scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  };

  const draw = (m) => {
    drawStage(m);
    drawList(m);
    const pct = Store.unitPct(c, Store.progressOf(u.id, c.id));
    $('#unitPct', m).textContent = pct + '%';
    $('#unitBar', m).style.width = pct + '%';
  };

  openModal({
    title: c.title,
    wide: true,
    body: `<div id="lessonStage"></div>
      <div class="row-between small" style="margin-top:18px"><b>دروس الوحدة</b><span class="muted">الإنجاز <b><bdi dir="ltr" id="unitPct">0%</bdi></b></span></div>
      <div class="progress" style="margin:6px 0 10px"><span id="unitBar" style="width:0"></span></div>
      <ol class="lesson-list" id="lessonList"></ol>
      ${c.examId && Store.find('exams', c.examId) ? `<div class="row-between card" style="margin-top:12px"><span>${icon('clipboard', 'icon-sm')} اختبار الوحدة</span><button class="btn btn-soft btn-sm" data-unit-exam>ابدأ اختبار الوحدة</button></div>` : ''}`,
    footer: `<button class="btn btn-ghost" data-close>إغلاق</button>`,
    onMount(m) {
      draw(m);
      const ue = $('[data-unit-exam]', m);
      if (ue) ue.onclick = () => examModal(c.examId, u, () => draw(m));
    },
  });
}

/* نافذة تفاصيل المقرر */
function subjectModal(id, u) {
  const s = Store.find('subjects', id);
  const exams = Store.where('exams', (x) => x.subjectId === id && x.grade === u.grade && !Store.isQuiz(x));
  const courses = Store.where('courses', (c) => c.subjectId === id && c.grade === u.grade);
  openModal({
    title: s.name,
    body: `<p class="muted">${esc(s.desc)}</p>
      <h4>${icon('play', 'icon-sm')} الوحدات الدراسية</h4>
      ${courses.map((c) => `<div class="row-between" style="padding:6px 0;gap:10px"><span>${esc(c.title)} <span class="small muted">(${arCount(Store.lessonsOf(c).length, LESSONS_W)})</span></span><button class="btn btn-sm btn-soft" data-open-unit="${c.id}">عرض الوحدة</button></div>`).join('') || '<p class="muted small">لا توجد وحدات</p>'}
      <h4 style="margin-top:14px">${icon('clipboard', 'icon-sm')} اختبارات الوحدات</h4>
      ${exams.map((x) => `<div class="row-between" style="padding:6px 0"><span>${esc(x.title)}</span><a class="btn btn-sm btn-soft" href="exams.html">الاختبارات</a></div>`).join('') || '<p class="muted small">لا توجد اختبارات</p>'}`,
    onMount(m) {
      $$('[data-open-unit]', m).forEach((b) => (b.onclick = () => courseModal(Number(b.dataset.openUnit), u)));
    },
  });
}
