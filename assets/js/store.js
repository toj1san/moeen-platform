/* ==========================================================
   طبقة التخزين (تحاكي قاعدة البيانات)
   ----------------------------------------------------------
   الآن: نحفظ في ذاكرة المتصفح localStorage.
   المرحلة الثانية: كل دالة هنا تقابلها استعلامات SQL في PHP:
     Store.all('subjects')        ->  SELECT * FROM subjects
     Store.insert('subjects', x)  ->  INSERT INTO subjects ...
     Store.update('subjects', id, x) -> UPDATE subjects SET ... WHERE id = ?
     Store.remove('subjects', id) ->  DELETE FROM subjects WHERE id = ?
   ========================================================== */

const DB_KEY = 'moeen_db_v1';
const SESSION_KEY = 'moeen_session_v1';

const Store = {
  db: null,

  /* تحميل البيانات: إن لم توجد ننسخ البيانات التجريبية */
  load() {
    try {
      this.db = JSON.parse(localStorage.getItem(DB_KEY));
    } catch (e) {
      this.db = null;
    }
    if (!this.db) this.reset(false);
    return this.db;
  },

  save() {
    localStorage.setItem(DB_KEY, JSON.stringify(this.db));
  },

  /* إرجاع البيانات التجريبية الأصلية */
  reset(keepSession = true) {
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
    const rec = { id: this.nextId(table), ...row };
    this.db[table].push(rec);
    this.save();
    return rec;
  },

  update(table, id, changes) {
    const rec = this.find(table, id);
    if (rec) Object.assign(rec, changes);
    this.save();
    return rec;
  },

  remove(table, id) {
    this.db[table] = this.all(table).filter((r) => r.id !== Number(id));
    this.save();
  },

  /* ---------------- الجلسة (تسجيل الدخول) ---------------- */
  login(email, password) {
    const user = this.all('users').find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!user) return { error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' };
    if (user.status === 'pending') return { error: 'حسابك بانتظار موافقة مدير النظام' };
    localStorage.setItem(SESSION_KEY, String(user.id));
    return { user };
  },

  logout() {
    localStorage.removeItem(SESSION_KEY);
  },

  currentUser() {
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

  progressOf(studentId, courseId) {
    return this.all('courseProgress').find((p) => p.studentId === studentId && p.courseId === courseId);
  },

  notify(userId, title, body, type = 'info') {
    this.insert('notifications', { userId, title, body, type, read: false, date: today() });
  },
};

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

Store.load();
