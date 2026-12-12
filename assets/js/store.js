/* ==========================================================
   طبقة التخزين (Store)
   ----------------------------------------------------------
   تعمل بوضعين، وباقي ملفات JavaScript لا تعرف الفرق:

   1) وضع الخادم (XAMPP + PHP + MySQL):
      الصفحة تُفتح من ملف .php فيحقن الخادم بيانات المستخدم في
      window.MOEEN_SERVER، وكل إضافة/تعديل/حذف تُرسل إلى api/save.php
      فتُحفظ في قاعدة البيانات smart_student_db:
        Store.insert('tasks', x)       ->  INSERT INTO tasks ...
        Store.update('tasks', id, x)   ->  UPDATE tasks SET ... WHERE id = ?
        Store.remove('tasks', id)      ->  DELETE FROM tasks WHERE id = ?
        Store.login(email, pass)       ->  SELECT + password_verify + $_SESSION

   2) الوضع التجريبي (فتح index.html مباشرة أو GitHub Pages):
      لا يوجد خادم، فتُحفظ البيانات في ذاكرة المتصفح localStorage
      وتبدأ من البيانات التجريبية في data.js.
   ========================================================== */

/* رقم الإصدار يتغير عند تغيير البيانات التجريبية (v2: الوحدات والدروس المرئية) */
const DB_KEY = 'moeen_db_v2';
const SESSION_KEY = 'moeen_session_v1';
const SERVER = window.MOEEN_SERVER || null;

/* إرسال طلب إلى ملف PHP وانتظار الرد (متزامن ليبقى استخدام Store بسيطًا) */
function serverRequest(file, body) {
  const xhr = new XMLHttpRequest();
  xhr.open('POST', SERVER.api + file, false);
  xhr.setRequestHeader('Content-Type', 'application/json');
  try {
    xhr.send(JSON.stringify(body));
  } catch (e) {
    throw new Error('تعذّر الاتصال بالخادم. تأكد أن Apache وMySQL يعملان في XAMPP');
  }
  let data;
  try {
    data = JSON.parse(xhr.responseText);
  } catch (e) {
    data = { error: 'رد غير متوقع من الخادم' };
  }
  if (xhr.status >= 400 || data.error) throw new Error(data.error || 'حدث خطأ في الخادم');
  return data;
}

/* عند رفض الخادم لعملية: نعرض الرسالة ونوقف باقي الخطوات */
function serverWrite(body, file = 'save.php') {
  try {
    return serverRequest(file, body);
  } catch (e) {
    toast(e.message, 'error');
    e.handled = true;
    throw e;
  }
}
/* الأخطاء التي عرضناها للمستخدم لا داعي لظهورها مرة أخرى في الكونسول */
window.addEventListener('error', (e) => { if (e.error && e.error.handled) e.preventDefault(); });

const Store = {
  db: null,
  server: Boolean(SERVER),

  /* تحميل البيانات */
  load() {
    if (SERVER) {
      this.db = SERVER.db;
      return this.db;
    }
    try {
      this.db = JSON.parse(localStorage.getItem(DB_KEY));
    } catch (e) {
      this.db = null;
    }
    if (!this.db) this.reset(false);
    /* نسخة محفوظة من إصدار أقدم: نضيف الجداول الجديدة فقط دون المساس بالبيانات */
    let added = false;
    Object.keys(SEED).forEach((k) => { if (!(k in this.db)) { this.db[k] = JSON.parse(JSON.stringify(SEED[k])); added = true; } });
    if (added) this.save();
    return this.db;
  },

  save() {
    if (!SERVER) localStorage.setItem(DB_KEY, JSON.stringify(this.db));
  },

  /* إرجاع البيانات التجريبية الأصلية */
  reset(keepSession = true) {
    if (SERVER) {
      /* على الخادم: يعيد تنفيذ database/smart_student_db.sql ثم يعيد تحميل الصفحة */
      try {
        serverRequest('reset.php', {});
      } catch (e) {
        toast(e.message, 'error');
        return;
      }
      window.location.reload();
      return;
    }
    this.db = JSON.parse(JSON.stringify(SEED));
    this.save();
    if (!keepSession) localStorage.removeItem(SESSION_KEY);
  },

  all(table) {
    return this.db[table] || [];
  },

  find(table, id) {
    return this.all(table).find((r) => r.id === Number(id));
  },

  where(table, fn) {
    return this.all(table).filter(fn);
  },

  nextId(table) {
    return this.all(table).reduce((max, r) => Math.max(max, r.id), 0) + 1;
  },

  insert(table, row) {
    let rec;
    if (SERVER) {
      rec = serverWrite({ action: 'insert', table, row }).row;
    } else {
      rec = { id: this.nextId(table), ...row };
    }
    (this.db[table] = this.db[table] || []).push(rec);
    this.save();
    return rec;
  },

  update(table, id, changes) {
    const rec = this.find(table, id);
    if (SERVER) {
      const saved = serverWrite({ action: 'update', table, id: Number(id), row: changes }).row;
      if (rec) Object.assign(rec, saved);
      return rec || saved;
    }
    if (rec) Object.assign(rec, changes);
    this.save();
    return rec;
  },

  remove(table, id) {
    if (SERVER) serverWrite({ action: 'remove', table, id: Number(id) });
    this.db[table] = this.all(table).filter((r) => r.id !== Number(id));
    this.save();
  },

  /* حفظ توزيع الصلاحيات على الأدوار (لوحة المدير) */
  setPermissions(rolePermissions) {
    this.db.rolePermissions = SERVER
      ? serverWrite({ action: 'setPermissions', rolePermissions }).rolePermissions
      : rolePermissions;
    this.save();
  },

  /* تسليم اختبار: answers = رقم الخيار المختار لكل سؤال (يبدأ من 0)
     يرجع { score, correct, total, key } حيث key = الإجابات الصحيحة.
     على الخادم: التصحيح والحفظ وتنبيه ولي الأمر كلها في api/exam.php
     (الإجابات الصحيحة لا تصل للمتصفح إلا بعد التسليم). */
  submitExam(examId, answers) {
    if (SERVER) {
      const res = serverWrite({ examId, answers }, 'exam.php');
      this.db.examResults.push(res.result);
      return res;
    }
    const ex = this.find('exams', examId);
    const u = this.currentUser();
    const key = ex.questions.map((q) => q.answer);
    const correct = key.filter((a, i) => a === answers[i]).length;
    const score = Math.round((correct / key.length) * 100);
    this.insert('examResults', { studentId: u.id, examId: ex.id, score, date: today() });
    this.where('parentChildren', (l) => l.studentId === u.id).forEach((l) =>
      this.notify(l.parentId, 'نتيجة اختبار', `${u.name} حصل على ${score}% في «${ex.title}».`, 'exam'));
    return { score, correct, total: key.length, key };
  },

  /* البحث عن طالب ببريده (ولي الأمر يربط طفله) */
  findStudent(email) {
    const e = email.trim().toLowerCase();
    if (!SERVER) return this.all('users').find((x) => x.email.toLowerCase() === e && x.role === 'student') || null;
    let user;
    try {
      user = serverRequest('auth.php', { action: 'findStudent', email: e }).user;
    } catch (err) {
      toast(err.message, 'error');
      return null;
    }
    if (user && !this.find('users', user.id)) this.db.users.push(user);
    return user;
  },

  /* ---------------- الجلسة (تسجيل الدخول) ---------------- */
  login(email, password) {
    if (SERVER) {
      try {
        return serverRequest('auth.php', { action: 'login', email, password });
      } catch (e) {
        return { error: e.message };
      }
    }
    const user = this.all('users').find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!user) return { error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' };
    if (user.status === 'pending') return { error: 'حسابك بانتظار موافقة مدير النظام' };
    localStorage.setItem(SESSION_KEY, String(user.id));
    return { user };
  },

  logout() {
    if (SERVER) {
      try { serverRequest('auth.php', { action: 'logout' }); } catch (e) { /* نكمل الخروج */ }
      return;
    }
    localStorage.removeItem(SESSION_KEY);
  },

  currentUser() {
    if (SERVER) return SERVER.me ? this.find('users', SERVER.me.id) || SERVER.me : null;
    const id = localStorage.getItem(SESSION_KEY);
    return id ? this.find('users', id) : null;
  },

  /* ---------------- استعلامات جاهزة ---------------- */
  childrenOf(parentId) {
    return this.where('parentChildren', (l) => l.parentId === parentId)
      .map((l) => this.find('users', l.studentId))
      .filter(Boolean);
  },

  subjectsForGrade(grade) {
    return this.where('subjects', (s) => s.grades.includes(Number(grade)));
  },

  resultsOf(studentId) {
    return this.where('examResults', (r) => r.studentId === studentId);
  },

  /* متوسط درجات الطالب (أو null إن لم يختبر) */
  averageOf(studentId) {
    const rs = this.resultsOf(studentId);
    if (!rs.length) return null;
    return Math.round(rs.reduce((s, r) => s + r.score, 0) / rs.length);
  },

  /* دروس الوحدة بصيغة موحّدة: { title, videoId, minutes, examId } */
  lessonsOf(course) {
    return (course?.lessons || []).map((l) => {
      const x = typeof l === 'string' ? { title: l } : { ...l };
      if (x.examId && !this.find('exams', x.examId)) x.examId = null;   // اختبار حُذف
      return x;
    });
  },

  /* نسبة إنجاز الوحدة: نعدّ فقط أرقام الدروس الموجودة فعلًا (لا تتجاوز 100%) */
  unitPct(course, progress) {
    const n = this.lessonsOf(course).length;
    if (!n) return 0;
    const done = new Set((progress?.done || []).filter((i) => Number.isInteger(i) && i >= 0 && i < n));
    return Math.round((done.size / n) * 100);
  },

  /* اختبار قصير بعد درس (kind: 'quiz') أم اختبار وحدة */
  isQuiz(exam) {
    return exam?.kind === 'quiz';
  },

  progressOf(studentId, courseId) {
    return this.all('courseProgress').find((p) => p.studentId === studentId && p.courseId === courseId);
  },

  /* تحديد تنبيهات كمقروءة */
  markRead(list) {
    list.filter((n) => !n.read).forEach((n) => this.update('notifications', n.id, { read: true }));
  },

  /* سعر المدرس الخصوصي: الطفلان الأول والثاني بالسعر كاملًا، والثالث فما بعده بنصف السعر
     (نفس الحساب في api/lib.php، والخادم لا يثق بالسعر القادم من المتصفح) */
  tutorPrices(price, count) {
    return Array.from({ length: count }, (_, i) => (i >= 2 ? price / 2 : price));
  },
  tutorPlan() {
    return this.all('tutorPlans')[0] || SEED.tutorPlans[0];
  },

  notify(userId, title, body, type = 'info') {
    if (SERVER && !SERVER.me) return; // تنبيهات التسجيل الجديد يرسلها الخادم بنفسه
    this.insert('notifications', { userId, title, body, type, read: false, date: today() });
  },
};

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

Store.load();
