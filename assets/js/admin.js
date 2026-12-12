/* ==========================================================
   لوحة مدير النظام (الإدارة)
   ========================================================== */

const TONES = ['', 'pink', 'blue', 'green', 'amber', 'red'];
const SUBJECT_ICONS = ['book', 'calculator', 'flask', 'moon', 'map', 'language', 'monitor', 'brain', 'palette', 'ball', 'globe', 'star'];

/* زر حذف موحّد مع تأكيد */
function bindDelete(el, attr, table, message, after) {
  $$(`[${attr}]`, el).forEach((b) => (b.onclick = async () => {
    if (!(await confirmBox(message))) return;
    const id = Number(b.getAttribute(attr));
    if (after) after(id);
    Store.remove(table, id);
    toast('تم الحذف');
    App.render();
  }));
}

function gradeBadges(grades) {
  return grades.map((g) => `<span class="badge">${gradeName(g).replace(' المتوسط', '')}</span>`).join(' ');
}

const Pages = {
  /* ---------------- الرئيسية ---------------- */
  home(el, u) {
    const users = Store.all('users');
    const pending = users.filter((x) => x.status === 'pending');
    const activeSubs = Store.where('subscriptions', (s) => s.status === 'active');
    el.innerHTML = `
      ${welcomeBanner(
        'لوحة الإدارة',
        pending.length ? `لديك <b>${pending.length}</b> ${pending.length === 1 ? 'طلب تسجيل ينتظر' : 'طلبات تسجيل تنتظر'} موافقتك.` : 'لا توجد طلبات تسجيل معلّقة، وجميع الحسابات معتمدة.',
        artImg('study.svg'),
        `<a class="btn btn-primary" href="users.html">${icon('userCheck', 'icon-sm')} مراجعة طلبات التسجيل</a><a class="btn btn-ghost" href="subjects.html">${icon('plus', 'icon-sm')} إضافة مادة</a>`
      )}
      <div class="grid grid-4">
        ${statCard('users', '', users.filter((x) => x.role === 'student' && x.status === 'active').length, 'طالب وطالبة')}
        ${statCard('heart', 'tone-pink', users.filter((x) => x.role === 'parent' && x.status === 'active').length, 'ولي أمر')}
        ${statCard('userPlus', 'tone-amber', pending.length, 'بانتظار القبول')}
        ${statCard('crown', 'tone-green', activeSubs.length, 'اشتراك فعّال')}
      </div>
      <div class="section-title"><h2>الإجراءات السريعة</h2></div>
      <div class="tiles">
        ${tile('subjects.html', 'book', '', 'إضافة مواد')}
        ${tile('exams.html', 'clipboard', 'tone-blue', 'إضافة اختبارات')}
        ${tile('courses.html', 'play', 'tone-pink', 'إضافة الوحدات والدروس')}
        ${tile('users.html', 'userCheck', 'tone-green', 'اعتماد الحسابات')}
        ${tile('users.html', 'userX', 'tone-red', 'حذف حساب')}
        ${tile('requirements.html', 'list', 'tone-amber', 'تحديد المتطلبات')}
        ${tile('permissions.html', 'shield', '', 'الصلاحيات وتوزيعها')}
        ${tile('subscriptions.html', 'crown', 'tone-amber', 'الاشتراكات')}
      </div>
      <div class="grid grid-2">
        <section class="card">
          <div class="card-head"><h3>${icon('userPlus')} طلبات التسجيل بانتظار الاعتماد</h3><a class="btn btn-sm btn-soft" href="users.html">إدارة المستخدمين</a></div>
          <div class="stack" style="gap:10px">${pending.map(pendingRow).join('') || emptyState('لا توجد طلبات جديدة', 'userCheck')}</div>
        </section>
        <section class="card">
          <div class="card-head"><h3>${icon('layers')} محتوى المنصة</h3></div>
          <div class="stack" style="gap:12px">
            ${[1, 2, 3].map((g) => {
              const n = Store.where('exams', (x) => x.grade === g).length + Store.where('courses', (c) => c.grade === g).length;
              return `<div><div class="row-between small"><b>${gradeName(g)}</b><span class="muted">${Store.subjectsForGrade(g).length} مواد • ${n} اختبار وشرح</span></div><div class="progress"><span style="width:${Math.min(100, n * 12)}%"></span></div></div>`;
            }).join('')}
          </div>
          <div class="divider">أدوات التجربة</div>
          <button class="btn btn-ghost btn-block" id="resetDemo">${icon('refresh')} إعادة البيانات التجريبية</button>
        </section>
      </div>`;
    bindPending(el);
    $('#resetDemo').onclick = async () => {
      if (!(await confirmBox('سيتم حذف كل التعديلات وإرجاع البيانات التجريبية الأصلية. متابعة؟', { okText: 'إعادة البيانات' }))) return;
      Store.reset(true);
      toast('تمت إعادة البيانات التجريبية');
      App.renderShell();
      App.render();
    };
  },

  /* ---------------- إدارة المواد ---------------- */
  subjects(el) {
    const list = Store.all('subjects');
    el.innerHTML = `
      <div class="section-title"><h2>المواد الدراسية (${list.length})</h2><button class="btn btn-primary" id="addSubject">${icon('plus')} إضافة مادة</button></div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>المادة</th><th>الصفوف</th><th>الاختبارات</th><th>الشروحات</th><th></th></tr></thead>
        <tbody>${list.map((s) => `<tr>
          <td><div class="row">${subjectIcon(s.id)}<div><b>${esc(s.name)}</b><div class="small muted">${esc(s.desc)}</div></div></div></td>
          <td>${gradeBadges(s.grades)}</td>
          <td>${Store.where('exams', (x) => x.subjectId === s.id).length}</td>
          <td>${Store.where('courses', (c) => c.subjectId === s.id).length}</td>
          <td><div class="actions">
            <button class="btn btn-sm btn-soft" data-edit="${s.id}">${icon('edit', 'icon-sm')} تعديل</button>
            <button class="btn btn-sm btn-danger" data-del="${s.id}">${icon('trash', 'icon-sm')} حذف</button>
          </div></td></tr>`).join('')}</tbody>
      </table></div>`;
    $('#addSubject').onclick = () => subjectForm();
    $$('[data-edit]', el).forEach((b) => (b.onclick = () => subjectForm(Store.find('subjects', b.dataset.edit))));
    bindDelete(el, 'data-del', 'subjects', 'حذف المادة سيحذف معها اختباراتها وشروحاتها. هل أنت متأكد؟', (id) => {
      Store.db.exams = Store.all('exams').filter((x) => x.subjectId !== id);
      Store.db.courses = Store.all('courses').filter((c) => c.subjectId !== id);
    });
  },

  /* ---------------- إدارة الاختبارات ---------------- */
  exams(el) {
    el.innerHTML = `
      <div class="section-title">
        <h2>الاختبارات</h2>
        <div class="toolbar">
          <select class="select" id="fGrade" aria-label="الصف"><option value="">كل الصفوف</option>${gradeOptions()}</select>
          <select class="select" id="fKind" aria-label="نوع الاختبار"><option value="">كل الأنواع</option><option value="exam">اختبارات الوحدات</option><option value="quiz">اختبارات الدروس القصيرة</option></select>
          <button class="btn btn-primary" id="addExam">${icon('plus')} إضافة اختبار</button>
        </div>
      </div>
      <div id="examTable"></div>`;
    const draw = () => {
      const g = Number($('#fGrade').value), k = $('#fKind').value;
      const list = Store.where('exams', (x) => (!g || x.grade === g) && (!k || (x.kind || 'exam') === k));
      $('#examTable').innerHTML = list.length ? `<div class="table-wrap"><table class="table">
        <thead><tr><th>الاختبار</th><th>النوع</th><th>المادة</th><th>الصف</th><th>الأسئلة</th><th>المدة</th><th>عدد المختبرين</th><th></th></tr></thead>
        <tbody>${list.map((x) => `<tr>
          <td><b>${esc(x.title)}</b></td><td><span class="badge">${Store.isQuiz(x) ? 'اختبار درس' : 'اختبار وحدة'}</span></td><td>${subjectName(x.subjectId)}</td><td>${gradeName(x.grade)}</td>
          <td>${x.questions.length}</td><td>${x.minutes} د</td>
          <td>${new Set(Store.where('examResults', (r) => r.examId === x.id).map((r) => r.studentId)).size}</td>
          <td><div class="actions"><button class="btn btn-sm btn-soft" data-edit="${x.id}">${icon('edit', 'icon-sm')}</button><button class="btn btn-sm btn-danger" data-del="${x.id}" aria-label="حذف">${icon('trash', 'icon-sm')}</button></div></td>
        </tr>`).join('')}</tbody></table></div>` : emptyState('لا توجد اختبارات لهذا الصف', 'clipboard');
      $$('[data-edit]', el).forEach((b) => (b.onclick = () => examForm(Store.find('exams', b.dataset.edit))));
      bindDelete(el, 'data-del', 'exams', 'هل تريد حذف هذا الاختبار ونتائجه؟', (id) => {
        Store.db.examResults = Store.all('examResults').filter((r) => r.examId !== id);
        /* فك ارتباط الاختبار بالدروس والوحدات (مثل ON DELETE SET NULL في MySQL) */
        Store.all('courses').forEach((c) => {
          if (c.examId === id) c.examId = null;
          (c.lessons || []).forEach((l) => { if (l && typeof l === 'object' && l.examId === id) l.examId = null; });
        });
      });
    };
    $('#fGrade').onchange = draw;
    $('#fKind').onchange = draw;
    $('#addExam').onclick = () => examForm();
    draw();
  },

  /* ---------------- إدارة الوحدات والشروحات ---------------- */
  courses(el) {
    el.innerHTML = `
      <div class="section-title">
        <h2>الوحدات والدروس</h2>
        <div class="toolbar">
          <select class="select" id="fGrade" aria-label="الصف"><option value="">كل الصفوف</option>${gradeOptions()}</select>
          <select class="select" id="fSubject" aria-label="المادة"><option value="">كل المواد</option>${subjectOptions()}</select>
          <select class="select" id="fTerm" aria-label="الفصل الدراسي"><option value="">كل الفصول</option><option value="1">الفصل الأول</option><option value="2">الفصل الثاني</option></select>
          <button class="btn btn-primary" id="addCourse">${icon('plus')} إضافة وحدة</button>
        </div>
      </div>
      <p class="muted" style="margin-top:-6px">كل وحدة تضم دروسًا، ولكل درس رابط شرح من يوتيوب واختبار قصير اختياري بعده.</p>
      <div class="grid grid-3" id="courseGrid"></div>`;
    const draw = () => {
      const g = Number($('#fGrade').value), sId = Number($('#fSubject').value), t = Number($('#fTerm').value);
      const list = Store.where('courses', (c) => (!g || c.grade === g) && (!sId || c.subjectId === sId) && (!t || (c.term || 1) === t))
        .sort((a, b) => a.grade - b.grade || byUnitOrder(a, b));
      $('#courseGrid').innerHTML = list.map((c) => {
        const ls = Store.lessonsOf(c);
        return `<article class="card unit-card">
          <div class="top">${subjectIcon(c.subjectId)}<div style="flex:1;min-width:0"><span class="small muted">${subjectName(c.subjectId)} • ${gradeName(c.grade)} • ${termName(c.term)}</span><h4>${esc(c.title)}</h4></div></div>
          <div class="meta"><span>${icon('layers', 'icon-sm')} ${arCount(ls.length, LESSONS_W)}</span><span>${icon('play', 'icon-sm')} ${arCount(ls.filter((l) => l.videoId).length, ['مقطع مرئي', 'مقطعان مرئيان', 'مقاطع مرئية', 'مقطعًا مرئيًا'])}</span><span>${icon('clipboard', 'icon-sm')} ${arCount(ls.filter((l) => l.examId).length, QUIZZES_W)}</span></div>
          ${c.source ? `<p class="source-credit">المصدر: ${esc(c.source)}</p>` : '<p class="source-credit">لم يُحدَّد مصدر الشرح</p>'}
          <div class="row"><button class="btn btn-sm btn-soft" style="flex:1" data-edit="${c.id}">${icon('edit', 'icon-sm')} تعديل</button><button class="btn btn-sm btn-danger" data-del="${c.id}" aria-label="حذف الوحدة">${icon('trash', 'icon-sm')} حذف</button></div>
        </article>`;
      }).join('') || emptyState('لا توجد وحدات مطابقة', 'play');
      $$('[data-edit]', el).forEach((b) => (b.onclick = () => courseForm(Store.find('courses', b.dataset.edit))));
      bindDelete(el, 'data-del', 'courses', 'هل تريد حذف هذه الوحدة ودروسها؟', (id) => {
        Store.db.courseProgress = Store.all('courseProgress').filter((p) => p.courseId !== id);
      });
    };
    $('#fGrade').onchange = draw;
    $('#fSubject').onchange = draw;
    $('#fTerm').onchange = draw;
    $('#addCourse').onclick = () => courseForm();
    draw();
  },

  /* ---------------- إدارة المستخدمين ---------------- */
  users(el, me) {
    el.innerHTML = `
      <div class="section-title">
        <div class="segmented" id="roleTabs" style="min-width:min(520px,100%)">
          <button class="active" data-f="">الكل</button><button data-f="pending">بانتظار القبول</button><button data-f="student">الطلاب</button><button data-f="parent">أولياء الأمور</button>
        </div>
        <div class="input-icon" style="min-width:220px">${icon('search')}<input class="input" id="userSearch" placeholder="بحث بالاسم أو البريد"></div>
      </div>
      <div id="userTable"></div>`;
    let filter = '';
    const draw = () => {
      const q = $('#userSearch').value.trim().toLowerCase();
      const list = Store.all('users').filter((x) =>
        (!filter || (filter === 'pending' ? x.status === 'pending' : x.role === filter)) &&
        (!q || x.name.toLowerCase().includes(q) || x.email.toLowerCase().includes(q)));
      $('#userTable').innerHTML = list.length ? `<div class="table-wrap"><table class="table table-stack">
        <thead><tr><th>المستخدم</th><th class="hide-sm">النوع</th><th class="hide-sm">الصف / الأبناء</th><th class="hide-sm">تاريخ التسجيل</th><th>الحالة</th><th></th></tr></thead>
        <tbody>${list.map((x) => `<tr>
          <td><div class="row">${avatar(x, 'avatar-sm')}<div><b>${esc(x.name)}</b><div class="small muted">${esc(x.email)}</div></div></div></td>
          <td class="hide-sm">${roleLabel(x)}</td>
          <td class="hide-sm">${x.role === 'student' ? gradeName(x.grade) : x.role === 'parent' ? Store.childrenOf(x.id).map((k) => esc(k.name)).join('، ') || '—' : '—'}</td>
          <td class="hide-sm">${fmtDate(x.createdAt)}</td>
          <td>${x.status === 'active' ? '<span class="badge badge-green">مفعّل</span>' : '<span class="badge badge-amber">بانتظار القبول</span>'}</td>
          <td><div class="actions">
            ${x.status === 'pending' ? `<button class="btn btn-sm btn-success" data-accept="${x.id}">${icon('userCheck', 'icon-sm')} قبول</button>` : ''}
            ${x.id !== me.id ? `<button class="btn btn-sm btn-danger" data-del="${x.id}">${icon('userX', 'icon-sm')} ${x.status === 'pending' ? 'رفض' : 'حذف'}</button>` : ''}
          </div></td></tr>`).join('')}</tbody></table></div>` : emptyState('لا يوجد مستخدمون مطابقون', 'users');
      bindPending(el);
    };
    $$('#roleTabs button').forEach((b) => (b.onclick = () => {
      filter = b.dataset.f;
      $$('#roleTabs button').forEach((x) => x.classList.toggle('active', x === b));
      draw();
    }));
    $('#userSearch').oninput = draw;
    draw();
  },

  /* ---------------- الصلاحيات وتوزيعها ---------------- */
  permissions(el) {
    const perms = Store.all('permissionList');
    const roles = [['student', 'الطالب'], ['parent', 'ولي الأمر'], ['admin', 'مدير النظام']];
    const rp = Store.db.rolePermissions;
    el.innerHTML = `
      <section class="card">
        <div class="card-head"><h3>${icon('shield')} توزيع الصلاحيات على الأدوار</h3><button class="btn btn-primary" id="savePerms">حفظ التغييرات</button></div>
        <p class="muted small">حدّد ما يستطيع كل نوع من المستخدمين فعله داخل المنصة.</p>
        <div class="table-wrap"><table class="table" id="permTable">
          <thead><tr><th>الصلاحية</th>${roles.map(([, l]) => `<th style="text-align:center">${l}</th>`).join('')}</tr></thead>
          <tbody>${perms.map((p) => `<tr><td><b>${esc(p.label)}</b></td>${roles.map(([r]) =>
            `<td style="text-align:center"><input type="checkbox" class="checkbox" style="width:20px;height:20px;accent-color:var(--primary)" data-role="${r}" data-perm="${p.key}" ${rp[r].includes(p.key) ? 'checked' : ''} aria-label="${esc(p.label)}"></td>`).join('')}</tr>`).join('')}</tbody>
        </table></div>
      </section>
      <div class="grid grid-3">${roles.map(([r, l]) => `
        <section class="card"><div class="card-head"><h3>${l}</h3><span class="badge">${rp[r].length} صلاحيات</span></div>
        <div class="stack" style="gap:6px">${rp[r].map((k) => { const p = perms.find((x) => x.key === k); return p ? `<div class="row small">${icon('check', 'icon-sm')} ${esc(p.label)}</div>` : ''; }).join('')}</div></section>`).join('')}</div>`;
    $('#savePerms').onclick = () => {
      const next = {};
      roles.forEach(([r]) => (next[r] = $$(`[data-role="${r}"]`, el).filter((c) => c.checked).map((c) => c.dataset.perm)));
      Store.setPermissions(next);
      toast('تم حفظ الصلاحيات');
      App.render();
    };
  },

  /* ---------------- تحديد المتطلبات ---------------- */
  requirements(el) {
    const list = Store.all('requirements');
    const cats = [...new Set(list.map((r) => r.category))];
    el.innerHTML = `
      <div class="section-title"><h2>متطلبات المنصة</h2><button class="btn btn-primary" id="addReq">${icon('plus')} إضافة متطلب</button></div>
      <div class="grid grid-3">${cats.map((c) => `
        <section class="card"><div class="card-head"><h3>${icon('list')} ${esc(c)}</h3></div>
          <div class="stack" style="gap:10px">${list.filter((r) => r.category === c).map((r) => `
            <div class="task"><span class="pill-icon" style="width:34px;height:34px">${icon('check', 'icon-sm')}</span>
              <div style="flex:1"><b>${esc(r.title)}</b><div class="small muted">${esc(r.desc)}</div></div>
              <button class="icon-btn" style="width:34px;height:34px" data-del="${r.id}" aria-label="حذف">${icon('trash', 'icon-sm')}</button></div>`).join('')}</div>
        </section>`).join('') || emptyState('لا توجد متطلبات', 'list')}</div>`;
    bindDelete(el, 'data-del', 'requirements', 'حذف هذا المتطلب؟');
    $('#addReq').onclick = () => openModal({
      title: 'إضافة متطلب',
      body: `<form id="reqForm">
        <div class="field"><label>التصنيف</label><input class="input" name="category" list="cats" required placeholder="مثال: التسجيل"><datalist id="cats">${cats.map((c) => `<option value="${esc(c)}">`).join('')}</datalist></div>
        <div class="field"><label>المتطلب</label><input class="input" name="title" required></div>
        <div class="field"><label>التوضيح</label><textarea class="textarea" name="desc"></textarea></div></form>`,
      footer: `<button class="btn btn-ghost" data-close>إلغاء</button><button class="btn btn-primary" form="reqForm">إضافة</button>`,
      onMount(m, close) {
        $('#reqForm', m).onsubmit = (e) => {
          e.preventDefault();
          const d = formData(e.target);
          Store.insert('requirements', { category: d.category.trim(), title: d.title.trim(), desc: d.desc.trim() });
          close(); toast('تمت إضافة المتطلب'); App.render();
        };
      },
    });
  },

  /* ---------------- الاشتراكات ---------------- */
  subscriptions(el) {
    const subs = Store.all('subscriptions').slice().sort((a, b) => b.id - a.id);
    const plans = Store.all('plans');
    const active = subs.filter((s) => s.status === 'active');
    const revenue = active.reduce((sum, s) => sum + (Store.find('plans', s.planId)?.price || 0), 0);
    el.innerHTML = `
      <div class="grid grid-3">
        ${statCard('crown', 'tone-amber', active.length, 'اشتراك فعّال')}
        ${statCard('trend', 'tone-green', revenue + ' ريال', 'إيراد الاشتراكات الفعّالة')}
        ${statCard('layers', '', plans.length, 'باقات متاحة')}
      </div>
      <section class="card">
        <div class="card-head"><h3>${icon('crown')} الباقات</h3></div>
        <div class="grid grid-3">${plans.map((p) => `
          <div class="card plan" style="box-shadow:none">
            <h4 style="margin:0">${esc(p.name)}</h4>
            <div class="price" style="font-size:24px">${p.price ? p.price + ' <small>ريال / ' + esc(p.period) + '</small>' : 'مجانًا'}</div>
            <form class="row" data-price="${p.id}"><input class="input" type="number" min="0" name="price" value="${p.price}" aria-label="السعر" style="padding-block:7px"><button class="btn btn-sm btn-soft">تحديث السعر</button></form>
            <span class="small muted">${Store.where('subscriptions', (s) => s.planId === p.id && s.status === 'active').length} مشترك فعّال</span>
          </div>`).join('')}</div>
      </section>
      <section class="card">
        <div class="card-head"><h3>${icon('list')} سجل الاشتراكات</h3></div>
        ${subs.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>ولي الأمر</th><th>الباقة</th><th>من</th><th>إلى</th><th>الحالة</th><th></th></tr></thead><tbody>
        ${subs.map((s) => { const p = Store.find('users', s.parentId); return `<tr><td>${p ? esc(p.name) : '—'}</td><td>${esc(Store.find('plans', s.planId)?.name || '')}</td><td>${fmtDate(s.start)}</td><td>${fmtDate(s.end)}</td>
          <td>${s.status === 'active' ? '<span class="badge badge-green">فعّال</span>' : '<span class="badge badge-red">منتهي</span>'}</td>
          <td><div class="actions">${s.status === 'active' ? `<button class="btn btn-sm btn-danger" data-end="${s.id}">إيقاف</button>` : ''}</div></td></tr>`; }).join('')}
        </tbody></table></div>` : emptyState('لا توجد اشتراكات', 'crown')}
      </section>`;
    $$('[data-price]', el).forEach((f) => (f.onsubmit = (e) => {
      e.preventDefault();
      Store.update('plans', f.dataset.price, { price: Math.max(0, Number(formData(f).price) || 0) });
      toast('تم تحديث السعر'); App.render();
    }));
    $$('[data-end]', el).forEach((b) => (b.onclick = async () => {
      if (!(await confirmBox('إيقاف هذا الاشتراك؟', { okText: 'إيقاف' }))) return;
      Store.update('subscriptions', b.dataset.end, { status: 'ended' });
      toast('تم إيقاف الاشتراك'); App.render();
    }));

    /* اشتراكات المدرس الخصوصي */
    const tp = Store.tutorPlan();
    const tsubs = Store.all('tutorSubscriptions').slice().sort((a, b) => b.id - a.id);
    const tActive = tsubs.filter((s) => s.status === 'active');
    const sec = document.createElement('section');
    sec.className = 'card';
    sec.innerHTML = `
      <div class="card-head"><h3>${icon('cap')} المدرس الخصوصي</h3><span class="small muted">${tActive.length} اشتراك فعّال • ${tActive.reduce((a, s) => a + s.total, 0)} ريال شهريًا</span></div>
      <form class="row" id="tutorPrice" style="flex-wrap:wrap">
        <span>سعر الطفل الواحد شهريًا (الطفل الثالث فما بعده بنصفه):</span>
        <input class="input" type="number" min="0" name="price" value="${tp.price}" aria-label="سعر المدرس الخصوصي" style="max-width:140px;padding-block:7px">
        <button class="btn btn-sm btn-soft">تحديث السعر</button>
      </form>
      ${tsubs.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>ولي الأمر</th><th>الأبناء</th><th>الجنسية</th><th>المادة</th><th>المبلغ</th><th>الدفع</th><th>الحالة</th><th></th></tr></thead><tbody>
      ${tsubs.map((s) => `<tr><td>${esc(Store.find('users', s.parentId)?.name || '—')}</td><td>${s.children.length}</td><td>${esc(s.nationality)}</td>
        <td>${s.subjectId ? esc(subjectName(s.subjectId)) : 'كل المواد'}</td><td>${s.total} ريال</td><td>Apple Pay<div class="small muted" dir="ltr" style="text-align:start">${esc(s.paymentRef)}</div></td>
        <td>${s.status === 'active' ? '<span class="badge badge-green">فعّال</span>' : '<span class="badge badge-red">منتهي</span>'}</td>
        <td><div class="actions">${s.status === 'active' ? `<button class="btn btn-sm btn-danger" data-tend="${s.id}">إيقاف</button>` : ''}</div></td></tr>`).join('')}
      </tbody></table></div>` : emptyState('لا توجد اشتراكات مدرس خصوصي بعد', 'cap')}`;
    el.appendChild(sec);
    $('#tutorPrice').onsubmit = (e) => {
      e.preventDefault();
      Store.update('tutorPlans', tp.id, { price: Math.max(0, Number(formData(e.target).price) || 0) });
      toast('تم تحديث سعر المدرس الخصوصي'); App.render();
    };
    $$('[data-tend]', el).forEach((b) => (b.onclick = async () => {
      if (!(await confirmBox('إيقاف اشتراك المدرس الخصوصي؟', { okText: 'إيقاف' }))) return;
      Store.update('tutorSubscriptions', b.dataset.tend, { status: 'ended' });
      toast('تم إيقاف الاشتراك'); App.render();
    }));
  },

  /* ---------------- تذاكر الدعم الفني ---------------- */
  support(el) {
    let filter = 'open';
    const draw = () => {
      const all = Store.all('supportTickets').slice().sort((a, b) => b.id - a.id);
      const list = filter === 'all' ? all : all.filter((t) => t.status === filter);
      const count = (s) => all.filter((t) => t.status === s).length;
      el.innerHTML = `
        <div class="grid grid-3">
          ${statCard('chat', 'tone-amber', count('open'), 'بانتظار الرد')}
          ${statCard('checkCircle', 'tone-green', count('answered'), 'تم الرد')}
          ${statCard('list', '', all.length, 'كل التذاكر')}
        </div>
        <section class="card">
          <div class="toolbar"><div class="segmented" role="group" aria-label="حالة التذكرة">${[['open', 'بانتظار الرد'], ['answered', 'تم الرد'], ['closed', 'مغلقة'], ['all', 'الكل']].map(([k, l]) =>
            `<button class="${k === filter ? 'active' : ''}" aria-pressed="${k === filter}" data-f="${k}">${l}</button>`).join('')}</div></div>
          ${list.length ? `<div class="stack">${list.map((t) => { const who = Store.find('users', t.userId); return `
            <article class="ticket">
              <div class="row" style="justify-content:space-between;flex-wrap:wrap"><b>${esc(t.subject)}</b><span class="row" style="gap:8px"><span class="small muted">${who ? esc(who.name) + ' • ' + roleLabel(who) : '—'} • ${esc(t.category)} • ${fmtDate(t.date)}</span>${ticketStatus(t.status)}</span></div>
              <p>${esc(t.message)}</p>
              ${t.reply ? `<div class="ticket-reply"><b>${icon('headset', 'icon-sm')} الرد</b><p>${esc(t.reply)}</p></div>` : ''}
              ${t.status !== 'closed' ? `<form class="row" data-reply="${t.id}" style="flex-wrap:wrap">
                <input class="input" name="reply" required placeholder="اكتب الرد" aria-label="الرد على التذكرة" style="flex:1;min-width:200px">
                <button class="btn btn-sm btn-primary">إرسال الرد</button>
                <button type="button" class="btn btn-sm btn-ghost" data-close-t="${t.id}">إغلاق التذكرة</button></form>` : ''}
            </article>`; }).join('')}</div>` : emptyState('لا توجد تذاكر هنا', 'chat')}
        </section>`;
      $$('[data-f]', el).forEach((b) => (b.onclick = () => { filter = b.dataset.f; draw(); }));
      $$('[data-reply]', el).forEach((f) => (f.onsubmit = (e) => {
        e.preventDefault();
        const t = Store.find('supportTickets', f.dataset.reply);
        const reply = formData(f).reply.trim();
        Store.update('supportTickets', t.id, { reply, status: 'answered' });
        Store.notify(t.userId, 'رد على تذكرة الدعم', `«${t.subject}»: ${reply}`, 'info');
        toast('تم إرسال الرد'); draw();
      }));
      $$('[data-close-t]', el).forEach((b) => (b.onclick = () => { Store.update('supportTickets', b.dataset.closeT, { status: 'closed' }); toast('تم إغلاق التذكرة'); draw(); }));
    };
    draw();
  },
};

/* ==================== طلبات القبول ==================== */
function pendingRow(x) {
  return `<div class="row">${avatar(x, 'avatar-sm')}<div style="flex:1"><b>${esc(x.name)}</b><div class="small muted">${roleLabel(x)}${x.grade ? ' • ' + gradeName(x.grade) : ''}</div></div>
    <button class="btn btn-sm btn-success" data-accept="${x.id}">قبول</button><button class="btn btn-sm btn-danger" data-del="${x.id}">رفض</button></div>`;
}

function bindPending(el) {
  $$('[data-accept]', el).forEach((b) => (b.onclick = () => {
    const x = Store.update('users', b.dataset.accept, { status: 'active' });
    Store.notify(x.id, 'تم اعتماد حسابك', 'مرحبًا بك في منصة مُعين، أصبح حسابك فعّالًا ويمكنك استخدام المنصة.', 'user');
    toast(`تم قبول حساب ${x.name}`);
    App.render();
  }));
  bindDelete(el, 'data-del', 'users', 'هل تريد حذف هذا الحساب نهائيًا؟', (id) => {
    Store.db.parentChildren = Store.all('parentChildren').filter((l) => l.parentId !== id && l.studentId !== id);
    Store.db.tasks = Store.all('tasks').filter((t) => t.studentId !== id);
    Store.db.examResults = Store.all('examResults').filter((r) => r.studentId !== id);
    Store.db.notifications = Store.all('notifications').filter((n) => n.userId !== id);
  });
}

/* ==================== النماذج (إضافة / تعديل) ==================== */

function gradeChecks(selected = [1, 2, 3]) {
  return `<div class="row" style="flex-wrap:wrap">${SEED.grades.map((g) =>
    `<label class="checkbox"><input type="checkbox" name="grades" value="${g.id}" ${selected.includes(g.id) ? 'checked' : ''}> ${g.name}</label>`).join('')}</div>`;
}

function subjectForm(s) {
  openModal({
    title: s ? 'تعديل مادة' : 'إضافة مادة جديدة',
    body: `<form id="subjectForm">
      <div class="field"><label>اسم المادة</label><input class="input" name="name" required value="${esc(s?.name || '')}" placeholder="مثال: لغتي الخالدة"></div>
      <div class="field"><label>وصف مختصر</label><input class="input" name="desc" value="${esc(s?.desc || '')}"></div>
      <div class="field"><label>الصفوف</label>${gradeChecks(s?.grades)}</div>
      <div class="form-row">
        <div class="field"><label>الأيقونة</label><select class="select" name="icon">${SUBJECT_ICONS.map((i) => `<option ${s?.icon === i ? 'selected' : ''}>${i}</option>`).join('')}</select></div>
        <div class="field"><label>اللون</label><select class="select" name="tone">${TONES.map((t) => `<option value="${t}" ${s?.tone === t ? 'selected' : ''}>${t || 'أخضر'}</option>`).join('')}</select></div>
      </div>
      <div class="row"><span class="small muted">معاينة:</span><span class="pill-icon" id="iconPreview"></span></div></form>`,
    footer: `<button class="btn btn-ghost" data-close>إلغاء</button><button class="btn btn-primary" form="subjectForm">${s ? 'حفظ' : 'إضافة المادة'}</button>`,
    onMount(m, close) {
      const f = $('#subjectForm', m);
      const preview = () => { const p = $('#iconPreview', m); p.className = `pill-icon ${f.tone.value ? 'tone-' + f.tone.value : ''}`; p.innerHTML = icon(f.icon.value); };
      f.icon.onchange = f.tone.onchange = preview;
      preview();
      f.onsubmit = (e) => {
        e.preventDefault();
        const grades = $$('[name="grades"]:checked', f).map((c) => Number(c.value));
        if (!f.name.value.trim()) return toast('يُرجى كتابة اسم المادة', 'error');
        if (!grades.length) return toast('يُرجى اختيار صف دراسي واحد على الأقل', 'error');
        const data = { name: f.name.value.trim(), desc: f.desc.value.trim(), grades, icon: f.icon.value, tone: f.tone.value };
        if (s) Store.update('subjects', s.id, data); else Store.insert('subjects', data);
        close(); toast(s ? 'تم حفظ المادة' : 'تمت إضافة المادة'); App.render();
      };
    },
  });
}

/* استخراج معرّف فيديو يوتيوب (11 حرفًا) من الرابط، مثل:
   https://www.youtube.com/watch?v=NJS8DZvUEFw أو https://youtu.be/NJS8DZvUEFw
   (الخادم يتحقق مرة أخرى في api/lib.php بالدالة youtube_id) */
function youtubeId(text) {
  const t = String(text || '').trim();
  if (/^[\w-]{11}$/.test(t)) return t;
  const m = t.match(/(?:v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
  return m ? m[1] : '';
}

/* نموذج الوحدة: بياناتها + جدول الدروس (العنوان، رابط يوتيوب، المدة، الاختبار القصير) */
function courseForm(c) {
  let lessons = c ? Store.lessonsOf(c).map((l) => ({ ...l })) : [{ title: '', videoId: '', minutes: '' }];
  const quizOptions = (grade, subjectId, selected) => `<option value="">بدون اختبار</option>` +
    Store.where('exams', (x) => Store.isQuiz(x) && x.grade === grade && x.subjectId === subjectId)
      .map((x) => `<option value="${x.id}" ${x.id === selected ? 'selected' : ''}>${esc(x.title)}</option>`).join('');
  openModal({
    title: c ? 'تعديل وحدة' : 'إضافة وحدة دراسية',
    wide: true,
    body: `<form id="courseForm">
      <div class="field"><label for="cTitle">عنوان الوحدة</label><input class="input" id="cTitle" name="title" required value="${esc(c?.title || '')}" placeholder="مثال: الفصل 1: الجبر والدوال"></div>
      <div class="grid grid-3" style="gap:12px">
        <div class="field"><label>المادة</label><select class="select" name="subjectId">${subjectOptions(c?.subjectId)}</select></div>
        <div class="field"><label>الصف</label><select class="select" name="grade">${gradeOptions(c?.grade || 1)}</select></div>
        <div class="field"><label>الفصل الدراسي</label><select class="select" name="term">${[1, 2, 3].map((t) => `<option value="${t}" ${(c?.term || 1) === t ? 'selected' : ''}>${['', 'الأول', 'الثاني', 'الثالث'][t]}</option>`).join('')}</select></div>
      </div>
      <div class="field"><label for="cSource">مصدر الشرح (اسم المعلم أو القناة)</label><input class="input" id="cSource" name="source" value="${esc(c?.source || '')}" placeholder="مثال: أ. أحمد الفديد — قناة «احمد الفديد / رياضيات»"></div>
      <div class="row-between" style="margin:10px 0"><b>الدروس</b><button type="button" class="btn btn-sm btn-soft" id="addL">${icon('plus', 'icon-sm')} درس جديد</button></div>
      <p class="small muted" style="margin-top:-4px">الصق رابط الفيديو من يوتيوب كما هو (مثل https://www.youtube.com/watch?v=...)، وستظهر صورته للتأكد.</p>
      <div id="lList" class="stack" style="gap:10px"></div></form>`,
    footer: `<button class="btn btn-ghost" data-close>إلغاء</button><button class="btn btn-primary" form="courseForm">${c ? 'حفظ' : 'إضافة الوحدة'}</button>`,
    onMount(m, close) {
      const form = $('#courseForm', m);
      const ctx = () => ({ grade: Number(form.grade.value), subjectId: Number(form.subjectId.value) });
      const read = () => {
        $$('[data-l]', m).forEach((box, i) => {
          lessons[i].title = $('[data-lt]', box).value;
          lessons[i].videoId = youtubeId($('[data-lv]', box).value) || $('[data-lv]', box).value.trim();
          lessons[i].minutes = Number($('[data-lm]', box).value) || '';
          lessons[i].examId = Number($('[data-lq]', box).value) || undefined;
        });
      };
      const preview = (box) => {
        const id = youtubeId($('[data-lv]', box).value);
        const raw = $('[data-lv]', box).value.trim();
        $('[data-lp]', box).innerHTML = id
          ? `<img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="صورة الفيديو" width="96" height="54" style="border-radius:6px;display:block">`
          : raw ? '<span class="small" style="color:var(--red)">رابط غير صالح</span>' : '';
      };
      const draw = () => {
        const { grade, subjectId } = ctx();
        $('#lList', m).innerHTML = lessons.map((l, i) => `
          <div class="card" data-l style="padding:12px">
            <div class="row" style="gap:8px;margin-bottom:8px"><b>${i + 1}.</b>
              <input class="input" data-lt maxlength="150" value="${esc(l.title || '')}" placeholder="عنوان الدرس" aria-label="عنوان الدرس ${i + 1}" required>
              ${lessons.length > 1 ? `<button type="button" class="icon-btn" data-rml="${i}" aria-label="حذف الدرس">${icon('trash', 'icon-sm')}</button>` : ''}</div>
            <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
              <input class="input" data-lv dir="ltr" style="flex:2;min-width:200px" value="${esc(l.videoId ? 'https://www.youtube.com/watch?v=' + l.videoId : '')}" placeholder="رابط يوتيوب" aria-label="رابط فيديو الدرس ${i + 1}">
              <input class="input" data-lm type="number" min="1" style="width:90px" value="${l.minutes || ''}" placeholder="دقائق" aria-label="مدة الدرس ${i + 1} بالدقائق">
              <select class="select" data-lq style="flex:1;min-width:180px" aria-label="اختبار الدرس ${i + 1}">${quizOptions(grade, subjectId, l.examId)}</select>
              <span data-lp></span>
            </div>
          </div>`).join('');
        $$('[data-l]', m).forEach((box) => { preview(box); $('[data-lv]', box).oninput = () => preview(box); });
        $$('[data-rml]', m).forEach((b) => (b.onclick = () => { read(); lessons.splice(Number(b.dataset.rml), 1); draw(); }));
      };
      draw();
      /* تغيير الصف أو المادة يُلغي ربط اختبارات الدروس (لأنها لصف ومادة محددين)، فنطلب التأكيد أولًا */
      let prev = ctx();
      form.grade.onchange = form.subjectId.onchange = async () => {
        read();
        if (lessons.some((l) => l.examId) && !(await confirmBox('تغيير الصف أو المادة سيُلغي ربط الاختبارات القصيرة بالدروس. هل تريد المتابعة؟', { okText: 'متابعة', danger: false }))) {
          form.grade.value = prev.grade; form.subjectId.value = prev.subjectId;
          return;
        }
        prev = ctx();
        draw();
      };
      $('#addL', m).onclick = () => { read(); lessons.push({ title: '', videoId: '', minutes: '' }); draw(); };
      form.onsubmit = (e) => {
        e.preventDefault();
        read();
        const d = formData(form);
        const bad = lessons.findIndex((l) => l.videoId && !youtubeId(l.videoId));
        if (bad >= 0) return toast(`رابط يوتيوب غير صالح في الدرس ${bad + 1}`, 'error');
        const clean = lessons.filter((l) => l.title.trim()).map((l) => {
          const o = { title: l.title.trim() };
          if (l.videoId) o.videoId = youtubeId(l.videoId);
          if (l.minutes) o.minutes = Number(l.minutes);
          if (l.examId) o.examId = l.examId;
          return o;
        });
        if (!clean.length) return toast('يُرجى إضافة درس واحد على الأقل', 'error');
        const data = { title: d.title.trim(), type: 'course', term: Number(d.term) || 1, grade: Number(d.grade), subjectId: Number(d.subjectId),
          source: d.source.trim() || null, minutes: clean.reduce((sum, l) => sum + (l.minutes || 0), 0) || 1, lessons: clean };
        if (c) Store.update('courses', c.id, data);
        else {
          const nc = Store.insert('courses', data);
          Store.where('users', (u) => u.role === 'student' && u.grade === nc.grade && u.status === 'active')
            .forEach((u) => Store.notify(u.id, 'وحدة جديدة', `أُضيفت وحدة "${nc.title}" في ${subjectName(nc.subjectId)}.`, 'course'));
        }
        close(); toast('تم حفظ الوحدة'); App.render();
      };
    },
  });
}

/* نموذج الاختبار مع إضافة الأسئلة */
function examForm(x) {
  let questions = x ? JSON.parse(JSON.stringify(x.questions)) : [{ q: '', options: ['', '', '', ''], answer: 0 }];
  openModal({
    title: x ? 'تعديل اختبار' : 'إضافة اختبار جديد',
    wide: true,
    body: `<form id="examForm">
      <div class="field"><label>عنوان الاختبار</label><input class="input" name="title" required value="${esc(x?.title || '')}"></div>
      <div class="grid grid-3" style="gap:12px">
        <div class="field"><label>نوع الاختبار</label><select class="select" name="kind"><option value="exam">اختبار وحدة</option><option value="quiz" ${Store.isQuiz(x) ? 'selected' : ''}>اختبار قصير بعد درس</option></select></div>
        <div class="field"><label>الصف</label><select class="select" name="grade">${gradeOptions(x?.grade || 1)}</select></div>
        <div class="field"><label>المادة</label><select class="select" name="subjectId">${subjectOptions(x?.subjectId)}</select></div>
        <div class="field"><label>المدة (دقيقة)</label><input class="input" type="number" min="1" name="minutes" value="${x?.minutes || 10}"></div>
      </div>
      <div class="row-between" style="margin:6px 0 10px"><b>الأسئلة</b><button type="button" class="btn btn-sm btn-soft" id="addQ">${icon('plus', 'icon-sm')} سؤال جديد</button></div>
      <div id="qList"></div></form>`,
    footer: `<button class="btn btn-ghost" data-close>إلغاء</button><button class="btn btn-primary" form="examForm">${x ? 'حفظ' : 'إضافة الاختبار'}</button>`,
    onMount(m, close) {
      const read = () => {
        $$('.question', m).forEach((box, i) => {
          questions[i].q = $('[data-qt]', box).value;
          questions[i].options = $$('[data-opt]', box).map((o) => o.value);
          questions[i].answer = Number(($('[data-ans]:checked', box) || {}).value || 0);
        });
      };
      const draw = () => {
        $('#qList', m).innerHTML = questions.map((q, i) => `
          <div class="question">
            <div class="row" style="margin-bottom:8px"><b>${i + 1}.</b><input class="input" data-qt value="${esc(q.q)}" placeholder="نص السؤال" required>
              ${questions.length > 1 ? `<button type="button" class="icon-btn" data-rmq="${i}" aria-label="حذف السؤال">${icon('trash', 'icon-sm')}</button>` : ''}</div>
            <div class="grid grid-2" style="gap:8px">${q.options.map((o, j) => `
              <label class="option" style="margin:0"><input type="radio" name="ans${i}" data-ans value="${j}" ${q.answer === j ? 'checked' : ''} title="الإجابة الصحيحة"><input class="input" data-opt value="${esc(o)}" placeholder="الخيار ${j + 1}" required style="padding:6px 10px"></label>`).join('')}</div>
            <span class="small muted">حدّد الدائرة بجانب الإجابة الصحيحة</span>
          </div>`).join('');
        $$('[data-rmq]', m).forEach((b) => (b.onclick = () => { read(); questions.splice(Number(b.dataset.rmq), 1); draw(); }));
      };
      draw();
      $('#addQ', m).onclick = () => { read(); questions.push({ q: '', options: ['', '', '', ''], answer: 0 }); draw(); };
      $('#examForm', m).onsubmit = (e) => {
        e.preventDefault();
        read();
        const d = formData(e.target);
        const data = { title: d.title.trim(), kind: d.kind === 'quiz' ? 'quiz' : 'exam', grade: Number(d.grade), subjectId: Number(d.subjectId), minutes: Number(d.minutes) || 1, questions };
        if (x) Store.update('exams', x.id, data);
        else {
          const ex = Store.insert('exams', data);
          /* تنبيه طلاب الصف بالاختبار الجديد */
          Store.where('users', (u) => u.role === 'student' && u.grade === ex.grade && u.status === 'active')
            .forEach((u) => Store.notify(u.id, 'اختبار جديد', `أُضيف اختبار "${ex.title}" في ${subjectName(ex.subjectId)}.`, 'exam'));
        }
        close(); toast('تم حفظ الاختبار'); App.render();
      };
    },
  });
}
