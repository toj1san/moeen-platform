-- ==========================================================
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

-- الدورات والشروحات
CREATE TABLE courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subject_id INT NOT NULL,
  grade TINYINT NOT NULL,
  type ENUM('course','lesson') NOT NULL DEFAULT 'lesson',  -- course = دورة، lesson = شرح
  title VARCHAR(150) NOT NULL,
  minutes INT NOT NULL DEFAULT 15,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (grade) REFERENCES grades(id)
);

-- دروس كل دورة
CREATE TABLE lessons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  course_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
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
INSERT INTO grades (id, name) VALUES
  (1, 'الأول المتوسط'),
  (2, 'الثاني المتوسط'),
  (3, 'الثالث المتوسط');
INSERT INTO users (id, name, email, password, role, gender, grade, status, created_at) VALUES
  (1, 'مدير النظام', 'admin@moeen.sa', '$2y$10$76EUT/MJVc06EtnkwufX4eB2563sI2OuoFQAf1P1/G/ttc7LDNLE.', 'admin', 'm', NULL, 'active', '2026-09-01'),
  (2, 'علي أحمد', 'ali@moeen.sa', '$2y$10$76EUT/MJVc06EtnkwufX4eB2563sI2OuoFQAf1P1/G/ttc7LDNLE.', 'student', 'm', 2, 'active', '2026-09-03'),
  (3, 'سارة أحمد', 'sara@moeen.sa', '$2y$10$76EUT/MJVc06EtnkwufX4eB2563sI2OuoFQAf1P1/G/ttc7LDNLE.', 'student', 'f', 1, 'active', '2026-09-03'),
  (4, 'أم علي', 'mother@moeen.sa', '$2y$10$76EUT/MJVc06EtnkwufX4eB2563sI2OuoFQAf1P1/G/ttc7LDNLE.', 'parent', 'f', NULL, 'active', '2026-09-02'),
  (5, 'نورة سعد', 'noura@moeen.sa', '$2y$10$76EUT/MJVc06EtnkwufX4eB2563sI2OuoFQAf1P1/G/ttc7LDNLE.', 'student', 'f', 3, 'active', '2026-09-10'),
  (6, 'ريم خالد', 'reem@moeen.sa', '$2y$10$76EUT/MJVc06EtnkwufX4eB2563sI2OuoFQAf1P1/G/ttc7LDNLE.', 'student', 'f', 1, 'pending', '2026-12-07'),
  (7, 'أبو فهد', 'abufahad@moeen.sa', '$2y$10$76EUT/MJVc06EtnkwufX4eB2563sI2OuoFQAf1P1/G/ttc7LDNLE.', 'parent', 'm', NULL, 'pending', '2026-12-08'),
  (8, 'فهد عبدالله', 'fahad@moeen.sa', '$2y$10$76EUT/MJVc06EtnkwufX4eB2563sI2OuoFQAf1P1/G/ttc7LDNLE.', 'student', 'm', 3, 'active', '2026-10-01');
INSERT INTO parent_children (id, parent_id, student_id) VALUES
  (1, 4, 2),
  (2, 4, 3);
INSERT INTO subjects (id, name, description, icon, tone) VALUES
  (1, 'لغتي الخالدة', 'القراءة والنحو والكتابة والأساليب اللغوية.', 'book', 'pink'),
  (2, 'الرياضيات', 'الأعداد والجبر والهندسة والإحصاء.', 'calculator', 'blue'),
  (3, 'العلوم', 'المادة والطاقة والخلية والأرض والفضاء.', 'flask', 'green'),
  (4, 'الدراسات الإسلامية', 'التوحيد والفقه والحديث والتفسير.', 'moon', 'amber'),
  (5, 'الدراسات الاجتماعية', 'التاريخ والجغرافيا والمواطنة.', 'map', 'red'),
  (6, 'اللغة الإنجليزية', 'القواعد والمفردات والقراءة والمحادثة.', 'language', 'blue'),
  (7, 'المهارات الرقمية', 'الحاسب والبرمجة والأمن الرقمي.', 'monitor', 'green'),
  (8, 'التفكير الناقد', 'مهارات التحليل والاستنتاج وحل المشكلات.', 'brain', 'pink');
INSERT INTO subject_grades (subject_id, grade) VALUES
  (1, 1),
  (1, 2),
  (1, 3),
  (2, 1),
  (2, 2),
  (2, 3),
  (3, 1),
  (3, 2),
  (3, 3),
  (4, 1),
  (4, 2),
  (4, 3),
  (5, 1),
  (5, 2),
  (5, 3),
  (6, 1),
  (6, 2),
  (6, 3),
  (7, 1),
  (7, 2),
  (7, 3),
  (8, 3);
INSERT INTO exams (id, subject_id, grade, title, minutes) VALUES
  (1, 2, 2, 'الأعداد النسبية', 10),
  (2, 3, 2, 'الخلية وتركيبها', 8),
  (3, 1, 2, 'الأساليب اللغوية', 8),
  (4, 6, 2, 'Present Simple', 6),
  (5, 2, 1, 'الكسور العشرية', 8),
  (6, 3, 1, 'المادة وخصائصها', 6),
  (7, 4, 1, 'التوحيد: أنواع التوحيد', 5),
  (8, 8, 3, 'مهارات الاستنتاج', 6),
  (9, 2, 3, 'المعادلات الخطية', 10);
INSERT INTO questions (exam_id, question, option_1, option_2, option_3, option_4, correct_option, sort_order) VALUES
  (1, 'أي مما يلي عدد نسبي؟', '√2', '3/4', 'π', '√5', 2, 0),
  (1, 'ناتج 2/3 + 1/3 =', '1', '3/6', '2/9', '1/3', 1, 1),
  (1, 'العدد 0.25 يساوي الكسر:', '1/2', '1/4', '2/5', '1/5', 2, 2),
  (1, 'ناتج (-3) × (-4) =', '-12', '7', '12', '-7', 3, 3),
  (2, 'الوحدة الأساسية في بناء الكائن الحي هي:', 'النسيج', 'الخلية', 'العضو', 'الجهاز', 2, 0),
  (2, 'العضية المسؤولة عن إنتاج الطاقة:', 'النواة', 'الفجوة', 'الميتوكندريا', 'الجدار الخلوي', 3, 1),
  (2, 'توجد البلاستيدات الخضراء في الخلية:', 'الحيوانية', 'النباتية', 'البكتيرية', 'العصبية', 2, 2),
  (3, '"ما أجملَ السماءَ!" أسلوب:', 'استفهام', 'تعجب', 'نداء', 'نفي', 2, 0),
  (3, '"يا طالبَ العلمِ اجتهد" أسلوب:', 'نداء', 'أمر فقط', 'شرط', 'مدح', 1, 1),
  (3, 'أداة الاستفهام في "متى تسافر؟":', 'تسافر', 'متى', 'لا يوجد', '؟', 2, 2),
  (4, 'She ___ to school every day.', 'go', 'goes', 'going', 'gone', 2, 0),
  (4, 'They ___ football on Fridays.', 'plays', 'play', 'playing', 'is play', 2, 1),
  (4, '___ he like milk?', 'Do', 'Is', 'Does', 'Are', 3, 2),
  (5, 'ناتج 0.5 + 0.25 =', '0.75', '0.30', '0.7', '7.5', 1, 0),
  (5, 'أكبر عدد مما يلي:', '0.09', '0.9', '0.099', '0.19', 2, 1),
  (5, 'تقريب 3.46 لأقرب عشر:', '3.4', '3.5', '3', '4', 2, 2),
  (6, 'حالة المادة التي لها شكل وحجم ثابتان:', 'السائلة', 'الغازية', 'الصلبة', 'البلازما', 3, 0),
  (6, 'تحول الماء إلى بخار يسمى:', 'تجمد', 'تبخر', 'انصهار', 'تكثف', 2, 1),
  (6, 'الكثافة = الكتلة ÷', 'الوزن', 'الحجم', 'المساحة', 'الزمن', 2, 2),
  (7, 'عدد أنواع التوحيد:', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 2, 0),
  (7, 'إفراد الله بالعبادة هو توحيد:', 'الربوبية', 'الألوهية', 'الأسماء والصفات', 'لا شيء مما سبق', 2, 1),
  (8, 'كل الطيور لها ريش، والعصفور طائر، إذن:', 'العصفور بلا ريش', 'للعصفور ريش', 'لا يمكن الحكم', 'الريش للطيور الكبيرة فقط', 2, 0),
  (8, 'الحجة التي تعتمد على مثال واحد فقط تسمى:', 'تعميمًا متسرعًا', 'استنتاجًا صحيحًا', 'برهانًا', 'فرضية مثبتة', 1, 1),
  (9, 'حل المعادلة 2س + 4 = 10:', '2', '3', '7', '4', 2, 0),
  (9, 'ميل المستقيم ص = 3س + 1:', '1', '3', '4', '-3', 2, 1);
INSERT INTO exam_results (id, student_id, exam_id, score, taken_at) VALUES
  (1, 2, 1, 75, '2026-11-20'),
  (2, 2, 3, 100, '2026-11-24'),
  (3, 2, 4, 67, '2026-12-01'),
  (4, 3, 5, 100, '2026-11-22'),
  (5, 3, 6, 67, '2026-11-29'),
  (6, 5, 8, 50, '2026-12-02');
INSERT INTO courses (id, subject_id, grade, type, title, minutes) VALUES
  (1, 2, 2, 'course', 'دورة تأسيس الجبر', 95),
  (2, 3, 2, 'lesson', 'شرح: أجزاء الخلية بالرسم', 14),
  (3, 1, 2, 'lesson', 'شرح: الأساليب اللغوية', 18),
  (4, 6, 2, 'course', 'English Grammar Basics', 70),
  (5, 2, 1, 'lesson', 'شرح: الكسور العشرية', 16),
  (6, 3, 1, 'course', 'دورة: عالم المادة', 60),
  (7, 7, 1, 'course', 'دورة: البرمجة للمبتدئين', 120),
  (8, 8, 3, 'lesson', 'شرح: المغالطات المنطقية', 20),
  (9, 2, 3, 'course', 'دورة: المعادلات والدوال', 110);
INSERT INTO lessons (course_id, title, sort_order) VALUES
  (1, 'مقدمة في المتغيرات', 0),
  (1, 'العبارات الجبرية', 1),
  (1, 'تبسيط العبارات', 2),
  (1, 'حل المعادلات البسيطة', 3),
  (1, 'مسائل تطبيقية', 4),
  (2, 'أجزاء الخلية الحيوانية', 0),
  (2, 'الفرق بين الخلية النباتية والحيوانية', 1),
  (3, 'أسلوب التعجب', 0),
  (3, 'أسلوب النداء', 1),
  (3, 'أسلوب الاستفهام', 2),
  (4, 'Present Simple', 0),
  (4, 'Present Continuous', 1),
  (4, 'Past Simple', 2),
  (4, 'Questions', 3),
  (5, 'القيمة المنزلية', 0),
  (5, 'الجمع والطرح', 1),
  (5, 'التقريب', 2),
  (6, 'حالات المادة', 0),
  (6, 'الخواص الفيزيائية', 1),
  (6, 'الكثافة', 2),
  (6, 'التغيرات الكيميائية', 3),
  (7, 'ما هي البرمجة؟', 0),
  (7, 'الخوارزميات', 1),
  (7, 'سكراتش: أول مشروع', 2),
  (7, 'الحلقات', 3),
  (7, 'الشروط', 4),
  (7, 'مشروع ختامي', 5),
  (8, 'ما المغالطة؟', 0),
  (8, 'التعميم المتسرع', 1),
  (8, 'رجل القش', 2),
  (9, 'المعادلات الخطية', 0),
  (9, 'الميل', 1),
  (9, 'الدوال', 2),
  (9, 'تمثيل الدوال بيانيًا', 3);
INSERT INTO course_progress (id, student_id, course_id, done_lessons) VALUES
  (1, 2, 1, '[0,1,2]'),
  (2, 2, 3, '[0,1,2]'),
  (3, 3, 7, '[0,1]');
INSERT INTO tasks (id, student_id, subject_id, title, due_date, done) VALUES
  (1, 2, 2, 'حل تمارين صفحة 45 رياضيات', '2026-12-10', 0),
  (2, 2, 3, 'مراجعة درس الخلية', '2026-12-11', 0),
  (3, 2, 1, 'كتابة تعبير عن الوطن', '2026-12-08', 1),
  (4, 2, 6, 'حفظ كلمات الوحدة الثالثة', '2026-12-13', 0),
  (5, 3, 7, 'مشروع سكراتش الأول', '2026-12-12', 0),
  (6, 3, 2, 'حل واجب الكسور', '2026-12-09', 1);
INSERT INTO notifications (id, user_id, title, body, type, is_read, created_at) VALUES
  (1, 2, 'اختبار جديد', 'أُضيف اختبار "الخلية وتركيبها" في العلوم.', 'exam', 0, '2026-12-08'),
  (2, 2, 'تذكير بمهمة', 'موعد "حل تمارين صفحة 45" غدًا.', 'task', 0, '2026-12-09'),
  (3, 2, 'أحسنت!', 'حصلت على 100% في اختبار الأساليب اللغوية.', 'award', 1, '2026-11-24'),
  (4, 4, 'نتيجة اختبار', 'علي حصل على 67% في اختبار Present Simple.', 'exam', 0, '2026-12-01'),
  (5, 4, 'مهمة متأخرة', 'سارة لديها مهمة لم تُنجز بعد.', 'task', 0, '2026-12-09'),
  (6, 4, 'تجديد الاشتراك', 'اشتراكك الشهري ينتهي بعد 12 يومًا.', 'sub', 1, '2026-12-05'),
  (7, 3, 'دورة جديدة', 'أُضيفت دورة "البرمجة للمبتدئين".', 'course', 0, '2026-12-06'),
  (8, 1, 'طلبات تسجيل جديدة', 'يوجد حسابان بانتظار القبول.', 'user', 0, '2026-12-08');
INSERT INTO plans (id, name, price, period, features) VALUES
  (1, 'الباقة المجانية', 0, 'دائمًا', '["متابعة طفل واحد","الاختبارات الأساسية","التنبيهات"]'),
  (2, 'الباقة الشهرية', 29, 'شهريًا', '["متابعة حتى 3 أبناء","كل الاختبارات والدورات","تقارير المستوى","التنبيهات الفورية"]'),
  (3, 'الباقة السنوية', 249, 'سنويًا', '["متابعة حتى 5 أبناء","كل مزايا الشهرية","تقرير شهري مفصل","خصم 28%"]');
INSERT INTO subscriptions (id, parent_id, plan_id, status, start_date, end_date) VALUES
  (1, 4, 2, 'active', '2026-11-21', '2026-12-21');
INSERT INTO permissions (perm_key, label) VALUES
  ('view_subjects', 'عرض المواد الدراسية'),
  ('take_exams', 'حل الاختبارات'),
  ('view_courses', 'مشاهدة الدورات والشروحات'),
  ('manage_tasks', 'إدارة المهام الشخصية'),
  ('link_children', 'إضافة الأبناء وربطهم'),
  ('view_child_progress', 'متابعة مستوى الأبناء'),
  ('manage_subscription', 'إدارة الاشتراك'),
  ('manage_content', 'إضافة المواد والاختبارات والدورات'),
  ('manage_users', 'قبول وحذف الحسابات');
INSERT INTO role_permissions (role, perm_key) VALUES
  ('student', 'view_subjects'),
  ('student', 'take_exams'),
  ('student', 'view_courses'),
  ('student', 'manage_tasks'),
  ('parent', 'view_subjects'),
  ('parent', 'view_courses'),
  ('parent', 'link_children'),
  ('parent', 'view_child_progress'),
  ('parent', 'manage_subscription'),
  ('admin', 'view_subjects'),
  ('admin', 'take_exams'),
  ('admin', 'view_courses'),
  ('admin', 'manage_content'),
  ('admin', 'manage_users'),
  ('admin', 'manage_subscription');
INSERT INTO requirements (id, category, title, description) VALUES
  (1, 'التسجيل', 'أن يكون الطالب في المرحلة المتوسطة', 'من الصف الأول حتى الثالث المتوسط.'),
  (2, 'التسجيل', 'بريد إلكتروني صالح', 'يُستخدم لتسجيل الدخول واستعادة الحساب.'),
  (3, 'التسجيل', 'موافقة المدير على الحساب', 'كل حساب جديد يبقى بانتظار القبول.'),
  (4, 'الدراسة', 'نسبة النجاح في الاختبار 60%', 'أقل من ذلك يظهر تنبيه لولي الأمر.'),
  (5, 'ولي الأمر', 'ربط الطفل ببريده الإلكتروني', 'يجب أن يكون للطفل حساب مفعّل.');
INSERT INTO quotes (text) VALUES
  ('نظّم وقتك… تصل لهدفك'),
  ('كل مهمة صغيرة… تقرّبك من النجاح'),
  ('اجتهد اليوم… لتفخر غدًا'),
  ('أنت قادر… على التميّز دائمًا'),
  ('خطوة كل يوم أفضل من قفزة كل شهر');
