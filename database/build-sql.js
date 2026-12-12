// ==========================================================
// يولّد database/smart_student_db.sql تلقائيًا من assets/js/data.js
// (data.js هو المصدر الوحيد للبيانات التجريبية، فلا نكتبها مرتين)
// الاستخدام من مجلد المشروع:
//   node database/build-sql.js . "<hash>"
// <hash> = ناتج password_hash('123456') في PHP، مثلًا:
//   C:\xampp\php\php.exe -r "echo password_hash('123456', PASSWORD_DEFAULT);"
// ==========================================================
const fs = require('fs');
const path = require('path');
const root = process.argv[2];
const hash = process.argv[3];
const src = fs.readFileSync(path.join(root, 'assets/js/data.js'), 'utf8');
const SEED = new Function(src + '\nreturn SEED;')();

const q = (v) => {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'boolean') return v ? '1' : '0';
  if (typeof v === 'number') return String(v);
  return "'" + String(v).replace(/\\/g, '\\\\').replace(/'/g, "''") + "'";
};
const ins = (table, cols, rows) => rows.length
  ? `INSERT INTO ${table} (${cols.join(', ')}) VALUES\n` + rows.map((r) => '  (' + r.map(q).join(', ') + ')').join(',\n') + ';\n'
  : '';

let out = `-- ==========================================================
-- قاعدة بيانات منصة مُعين: smart_student_db
-- طريقة الاستيراد: افتح http://localhost/phpmyadmin ← تبويب "استيراد (Import)"
-- ← اختر هذا الملف ← "تنفيذ (Go)". (أو من تبويب SQL: الصق المحتوى ونفّذ)
-- تنبيه: هذا الملف يحذف القاعدة القديمة ويعيد إنشاءها بالبيانات التجريبية.
-- كلمة مرور كل الحسابات التجريبية: 123456 (محفوظة مشفّرة بـ password_hash)
-- ==========================================================

DROP DATABASE IF EXISTS smart_student_db;
CREATE DATABASE smart_student_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smart_student_db;

-- الصفوف الدراسية (المرحلة المتوسطة)
CREATE TABLE grades (
  id TINYINT PRIMARY KEY,
  name VARCHAR(50) NOT NULL
);

-- المستخدمون: طالب / ولي أمر / مدير
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,                 -- مشفّرة بـ password_hash
  role ENUM('student','parent','admin') NOT NULL,
  gender ENUM('m','f') NOT NULL DEFAULT 'm',
  grade TINYINT NULL,                             -- للطالب فقط: 1 أو 2 أو 3
  status ENUM('pending','active') NOT NULL DEFAULT 'pending',
  created_at DATE NOT NULL,
  FOREIGN KEY (grade) REFERENCES grades(id)
);

-- ربط ولي الأمر بأبنائه
CREATE TABLE parent_children (
  id INT AUTO_INCREMENT PRIMARY KEY,
  parent_id INT NOT NULL,
  student_id INT NOT NULL,
  UNIQUE (parent_id, student_id),
  FOREIGN KEY (parent_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

-- المواد الدراسية
CREATE TABLE subjects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255) DEFAULT '',
  icon VARCHAR(30) NOT NULL DEFAULT 'book',
  tone VARCHAR(20) NOT NULL DEFAULT ''
);

-- الصفوف التي تُدرَّس فيها كل مادة
CREATE TABLE subject_grades (
  subject_id INT NOT NULL,
  grade TINYINT NOT NULL,
  PRIMARY KEY (subject_id, grade),
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (grade) REFERENCES grades(id)
);

-- الاختبارات
CREATE TABLE exams (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kind ENUM('exam','quiz') NOT NULL DEFAULT 'exam',  -- exam = اختبار وحدة، quiz = اختبار قصير بعد الدرس
  subject_id INT NOT NULL,
  grade TINYINT NOT NULL,
  title VARCHAR(150) NOT NULL,
  minutes INT NOT NULL DEFAULT 10,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (grade) REFERENCES grades(id)
);

-- أسئلة الاختبارات (اختيار من متعدد: 4 خيارات)
CREATE TABLE questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exam_id INT NOT NULL,
  question TEXT NOT NULL,
  option_1 VARCHAR(255) NOT NULL,
  option_2 VARCHAR(255) NOT NULL,
  option_3 VARCHAR(255) NOT NULL,
  option_4 VARCHAR(255) NOT NULL,
  correct_option TINYINT NOT NULL,                -- رقم الخيار الصحيح من 1 إلى 4
  sort_order INT NOT NULL DEFAULT 0,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
);

-- نتائج الطلاب
CREATE TABLE exam_results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  exam_id INT NOT NULL,
  score TINYINT NOT NULL,                         -- من 100
  taken_at DATE NOT NULL,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
);

-- الوحدات الدراسية (وحدة من مقرر مادة لصف وفصل دراسي)، ومصدر شروحاتها على يوتيوب
CREATE TABLE courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subject_id INT NOT NULL,
  grade TINYINT NOT NULL,
  term TINYINT NOT NULL DEFAULT 1,                -- الفصل الدراسي: 1 أو 2 أو 3
  type ENUM('course','lesson') NOT NULL DEFAULT 'course',  -- course = وحدة، lesson = شرح منفرد
  title VARCHAR(150) NOT NULL,
  minutes INT NOT NULL DEFAULT 15,                -- مجموع مدد الدروس
  source VARCHAR(150) NULL,                       -- المعلم أو القناة صاحبة الشرح
  playlist_id VARCHAR(64) NULL,                   -- معرّف قائمة التشغيل على يوتيوب
  exam_id INT NULL,                               -- اختبار الوحدة (اختياري)
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (grade) REFERENCES grades(id),
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE SET NULL
);

-- دروس كل وحدة: لكل درس فيديو يوتيوب واختبار قصير بعده
CREATE TABLE lessons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  course_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  video_id VARCHAR(20) NULL,                      -- معرّف فيديو يوتيوب (11 حرفًا) مثل NJS8DZvUEFw
  minutes INT NULL,                               -- مدة الفيديو بالدقائق
  exam_id INT NULL,                               -- الاختبار القصير بعد الدرس
  sort_order INT NOT NULL DEFAULT 0,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE SET NULL
);

-- تقدم الطالب في الدورة: أرقام الدروس المنجزة (تبدأ من 0) بصيغة JSON مثل [0,1,2]
CREATE TABLE course_progress (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  course_id INT NOT NULL,
  done_lessons TEXT NOT NULL,
  UNIQUE (student_id, course_id),
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- مهام وواجبات الطالب
CREATE TABLE tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  subject_id INT NULL,
  title VARCHAR(200) NOT NULL,
  due_date DATE NULL,
  done TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL
);

-- تنبيهات الجرس
CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  body VARCHAR(255) DEFAULT '',
  type VARCHAR(20) NOT NULL DEFAULT 'info',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATE NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- باقات الاشتراك (المزايا بصيغة JSON)
CREATE TABLE plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  price DECIMAL(8,2) NOT NULL DEFAULT 0,
  period VARCHAR(30) NOT NULL DEFAULT '',
  features TEXT NOT NULL
);

-- اشتراكات أولياء الأمور
CREATE TABLE subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  parent_id INT NOT NULL,
  plan_id INT NOT NULL,
  status ENUM('active','ended') NOT NULL DEFAULT 'active',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (plan_id) REFERENCES plans(id)
);

-- باقة المدرس الخصوصي (سعر الطفل الواحد شهريًا، والجنسيات المتاحة بصيغة JSON)
CREATE TABLE tutor_plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  price DECIMAL(8,2) NOT NULL DEFAULT 0,
  period VARCHAR(30) NOT NULL DEFAULT '',
  features TEXT NOT NULL,
  nationalities TEXT NOT NULL
);

-- اشتراكات المدرس الخصوصي (الأبناء بصيغة JSON، والدفع عبر Apple Pay فقط)
CREATE TABLE tutor_subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  parent_id INT NOT NULL,
  children TEXT NOT NULL,
  nationality VARCHAR(30) NOT NULL,
  subject_id INT NULL,
  total DECIMAL(8,2) NOT NULL,
  status ENUM('active','ended') NOT NULL DEFAULT 'active',
  payment_method ENUM('apple_pay') NOT NULL DEFAULT 'apple_pay',
  payment_ref VARCHAR(20) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL
);

-- تذاكر الدعم الفني
CREATE TABLE support_tickets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  category VARCHAR(40) NOT NULL,
  subject VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('open','answered','closed') NOT NULL DEFAULT 'open',
  reply TEXT,
  created_at DATE NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- قائمة الصلاحيات
CREATE TABLE permissions (
  perm_key VARCHAR(50) PRIMARY KEY,
  label VARCHAR(100) NOT NULL
);

-- توزيع الصلاحيات على الأدوار
CREATE TABLE role_permissions (
  role ENUM('student','parent','admin') NOT NULL,
  perm_key VARCHAR(50) NOT NULL,
  PRIMARY KEY (role, perm_key),
  FOREIGN KEY (perm_key) REFERENCES permissions(perm_key) ON DELETE CASCADE
);

-- متطلبات المنصة
CREATE TABLE requirements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category VARCHAR(50) NOT NULL,
  title VARCHAR(150) NOT NULL,
  description VARCHAR(255) DEFAULT ''
);

-- العبارات التحفيزية
CREATE TABLE quotes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  text VARCHAR(255) NOT NULL
);

-- ==========================================================
-- البيانات التجريبية
-- ==========================================================
`;

const S = SEED;
out += ins('grades', ['id', 'name'], S.grades.map((g) => [g.id, g.name]));
out += ins('users', ['id', 'name', 'email', 'password', 'role', 'gender', 'grade', 'status', 'created_at'],
  S.users.map((u) => [u.id, u.name, u.email, hash, u.role, u.gender, u.grade ?? null, u.status, u.createdAt]));
out += ins('parent_children', ['id', 'parent_id', 'student_id'], S.parentChildren.map((l) => [l.id, l.parentId, l.studentId]));
out += ins('subjects', ['id', 'name', 'description', 'icon', 'tone'], S.subjects.map((s) => [s.id, s.name, s.desc, s.icon, s.tone]));
out += ins('subject_grades', ['subject_id', 'grade'], S.subjects.flatMap((s) => s.grades.map((g) => [s.id, g])));
out += ins('exams', ['id', 'kind', 'subject_id', 'grade', 'title', 'minutes'], S.exams.map((e) => [e.id, e.kind || 'exam', e.subjectId, e.grade, e.title, e.minutes]));
out += ins('questions', ['exam_id', 'question', 'option_1', 'option_2', 'option_3', 'option_4', 'correct_option', 'sort_order'],
  S.exams.flatMap((e) => e.questions.map((x, i) => [e.id, x.q, ...x.options, x.answer + 1, i])));
out += ins('exam_results', ['id', 'student_id', 'exam_id', 'score', 'taken_at'], S.examResults.map((r) => [r.id, r.studentId, r.examId, r.score, r.date]));
out += ins('courses', ['id', 'subject_id', 'grade', 'term', 'type', 'title', 'minutes', 'source', 'playlist_id', 'exam_id'],
  S.courses.map((c) => [c.id, c.subjectId, c.grade, c.term || 1, c.type, c.title, c.minutes, c.source ?? null, c.playlistId ?? null, c.examId ?? null]));
out += ins('lessons', ['course_id', 'title', 'video_id', 'minutes', 'exam_id', 'sort_order'], S.courses.flatMap((c) => c.lessons.map((l, i) => {
  const x = typeof l === 'string' ? { title: l } : l;
  return [c.id, x.title, x.videoId ?? null, x.minutes ?? null, x.examId ?? null, i];
})));
out += ins('course_progress', ['id', 'student_id', 'course_id', 'done_lessons'], S.courseProgress.map((p) => [p.id, p.studentId, p.courseId, JSON.stringify(p.done)]));
out += ins('tasks', ['id', 'student_id', 'subject_id', 'title', 'due_date', 'done'], S.tasks.map((t) => [t.id, t.studentId, t.subjectId, t.title, t.due, t.done]));
out += ins('notifications', ['id', 'user_id', 'title', 'body', 'type', 'is_read', 'created_at'], S.notifications.map((n) => [n.id, n.userId, n.title, n.body, n.type, n.read, n.date]));
out += ins('plans', ['id', 'name', 'price', 'period', 'features'], S.plans.map((p) => [p.id, p.name, p.price, p.period, JSON.stringify(p.features)]));
out += ins('subscriptions', ['id', 'parent_id', 'plan_id', 'status', 'start_date', 'end_date'], S.subscriptions.map((s) => [s.id, s.parentId, s.planId, s.status, s.start, s.end]));
out += ins('tutor_plans', ['id', 'name', 'price', 'period', 'features', 'nationalities'],
  S.tutorPlans.map((p) => [p.id, p.name, p.price, p.period, JSON.stringify(p.features), JSON.stringify(p.nationalities)]));
out += ins('tutor_subscriptions', ['id', 'parent_id', 'children', 'nationality', 'subject_id', 'total', 'status', 'payment_method', 'payment_ref', 'start_date', 'end_date'],
  S.tutorSubscriptions.map((s) => [s.id, s.parentId, JSON.stringify(s.children), s.nationality, s.subjectId ?? null, s.total, s.status, s.payment, s.paymentRef, s.start, s.end]));
out += ins('support_tickets', ['id', 'user_id', 'category', 'subject', 'message', 'status', 'reply', 'created_at'],
  S.supportTickets.map((t) => [t.id, t.userId, t.category, t.subject, t.message, t.status, t.reply, t.date]));
out += ins('permissions', ['perm_key', 'label'], S.permissionList.map((p) => [p.key, p.label]));
out += ins('role_permissions', ['role', 'perm_key'], Object.entries(S.rolePermissions).flatMap(([r, ks]) => ks.map((k) => [r, k])));
out += ins('requirements', ['id', 'category', 'title', 'description'], S.requirements.map((r) => [r.id, r.category, r.title, r.desc]));
out += ins('quotes', ['text'], S.quotes.map((t) => [t]));

fs.mkdirSync(path.join(root, 'database'), { recursive: true });
fs.writeFileSync(path.join(root, 'database/smart_student_db.sql'), out);
console.log('written', out.length);
