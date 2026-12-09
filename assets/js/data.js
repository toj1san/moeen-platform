/* ==========================================================
   البيانات التجريبية (Seed Data)
   ----------------------------------------------------------
   كل مصفوفة هنا = جدول في قاعدة البيانات smart_student_db
   في المرحلة الثانية (PHP + MySQL) ستُنقل هذه البيانات
   إلى جداول حقيقية بنفس الأسماء والأعمدة.

   ملاحظة: هذه البيانات تُنسخ إلى ذاكرة المتصفح (localStorage)
   أول مرة فقط. لإرجاعها كما هي اضغط "إعادة البيانات التجريبية"
   من صفحة حسابي/لوحة المدير.
   ========================================================== */

const SEED = {
  /* الصفوف الدراسية: المرحلة المتوسطة فقط */
  grades: [
    { id: 1, name: 'الأول المتوسط' },
    { id: 2, name: 'الثاني المتوسط' },
    { id: 3, name: 'الثالث المتوسط' },
  ],

  /* جدول users: كل مستخدمي المنصة
     role: student = طالب/طالبة | parent = ولي/ولية أمر | admin = مدير النظام
     status: active = مفعّل | pending = بانتظار قبول المدير */
  users: [
    { id: 1, name: 'مدير النظام', email: 'admin@moeen.sa', password: '123456', role: 'admin', gender: 'm', status: 'active', createdAt: '2026-09-01' },
    { id: 2, name: 'علي أحمد', email: 'ali@moeen.sa', password: '123456', role: 'student', gender: 'm', grade: 2, status: 'active', createdAt: '2026-09-03' },
    { id: 3, name: 'سارة أحمد', email: 'sara@moeen.sa', password: '123456', role: 'student', gender: 'f', grade: 1, status: 'active', createdAt: '2026-09-03' },
    { id: 4, name: 'أم علي', email: 'mother@moeen.sa', password: '123456', role: 'parent', gender: 'f', status: 'active', createdAt: '2026-09-02' },
    { id: 5, name: 'نورة سعد', email: 'noura@moeen.sa', password: '123456', role: 'student', gender: 'f', grade: 3, status: 'active', createdAt: '2026-09-10' },
    { id: 6, name: 'ريم خالد', email: 'reem@moeen.sa', password: '123456', role: 'student', gender: 'f', grade: 1, status: 'pending', createdAt: '2026-12-07' },
    { id: 7, name: 'أبو فهد', email: 'abufahad@moeen.sa', password: '123456', role: 'parent', gender: 'm', status: 'pending', createdAt: '2026-12-08' },
    { id: 8, name: 'فهد عبدالله', email: 'fahad@moeen.sa', password: '123456', role: 'student', gender: 'm', grade: 3, status: 'active', createdAt: '2026-10-01' },
  ],

  /* جدول parent_children: ربط ولي الأمر بأبنائه */
  parentChildren: [
    { id: 1, parentId: 4, studentId: 2 },
    { id: 2, parentId: 4, studentId: 3 },
  ],

  /* جدول subjects: المواد الدراسية (المدير يضيف ويحذف من هنا) */
  subjects: [
    { id: 1, name: 'لغتي الخالدة', icon: 'book', tone: 'pink', grades: [1, 2, 3], desc: 'القراءة والنحو والكتابة والأساليب اللغوية.' },
    { id: 2, name: 'الرياضيات', icon: 'calculator', tone: 'blue', grades: [1, 2, 3], desc: 'الأعداد والجبر والهندسة والإحصاء.' },
    { id: 3, name: 'العلوم', icon: 'flask', tone: 'green', grades: [1, 2, 3], desc: 'المادة والطاقة والخلية والأرض والفضاء.' },
    { id: 4, name: 'الدراسات الإسلامية', icon: 'moon', tone: 'amber', grades: [1, 2, 3], desc: 'التوحيد والفقه والحديث والتفسير.' },
    { id: 5, name: 'الدراسات الاجتماعية', icon: 'map', tone: 'red', grades: [1, 2, 3], desc: 'التاريخ والجغرافيا والمواطنة.' },
    { id: 6, name: 'اللغة الإنجليزية', icon: 'language', tone: 'blue', grades: [1, 2, 3], desc: 'القواعد والمفردات والقراءة والمحادثة.' },
    { id: 7, name: 'المهارات الرقمية', icon: 'monitor', tone: 'green', grades: [1, 2, 3], desc: 'الحاسب والبرمجة والأمن الرقمي.' },
    { id: 8, name: 'التفكير الناقد', icon: 'brain', tone: 'pink', grades: [3], desc: 'مهارات التحليل والاستنتاج وحل المشكلات.' },
  ],

  /* جدول exams: الاختبارات، وكل اختبار له أسئلة اختيار من متعدد
     answer = رقم الخيار الصحيح (يبدأ من 0) */
  exams: [
    { id: 1, subjectId: 2, grade: 2, title: 'الأعداد النسبية', minutes: 10, questions: [
      { q: 'أي مما يلي عدد نسبي؟', options: ['√2', '3/4', 'π', '√5'], answer: 1 },
      { q: 'ناتج 2/3 + 1/3 =', options: ['1', '3/6', '2/9', '1/3'], answer: 0 },
      { q: 'العدد 0.25 يساوي الكسر:', options: ['1/2', '1/4', '2/5', '1/5'], answer: 1 },
      { q: 'ناتج (-3) × (-4) =', options: ['-12', '7', '12', '-7'], answer: 2 },
    ] },
    { id: 2, subjectId: 3, grade: 2, title: 'الخلية وتركيبها', minutes: 8, questions: [
      { q: 'الوحدة الأساسية في بناء الكائن الحي هي:', options: ['النسيج', 'الخلية', 'العضو', 'الجهاز'], answer: 1 },
      { q: 'العضية المسؤولة عن إنتاج الطاقة:', options: ['النواة', 'الفجوة', 'الميتوكندريا', 'الجدار الخلوي'], answer: 2 },
      { q: 'توجد البلاستيدات الخضراء في الخلية:', options: ['الحيوانية', 'النباتية', 'البكتيرية', 'العصبية'], answer: 1 },
    ] },
    { id: 3, subjectId: 1, grade: 2, title: 'الأساليب اللغوية', minutes: 8, questions: [
      { q: '"ما أجملَ السماءَ!" أسلوب:', options: ['استفهام', 'تعجب', 'نداء', 'نفي'], answer: 1 },
      { q: '"يا طالبَ العلمِ اجتهد" أسلوب:', options: ['نداء', 'أمر فقط', 'شرط', 'مدح'], answer: 0 },
      { q: 'أداة الاستفهام في "متى تسافر؟":', options: ['تسافر', 'متى', 'لا يوجد', '؟'], answer: 1 },
    ] },
    { id: 4, subjectId: 6, grade: 2, title: 'Present Simple', minutes: 6, questions: [
      { q: 'She ___ to school every day.', options: ['go', 'goes', 'going', 'gone'], answer: 1 },
      { q: 'They ___ football on Fridays.', options: ['plays', 'play', 'playing', 'is play'], answer: 1 },
      { q: '___ he like milk?', options: ['Do', 'Is', 'Does', 'Are'], answer: 2 },
    ] },
    { id: 5, subjectId: 2, grade: 1, title: 'الكسور العشرية', minutes: 8, questions: [
      { q: 'ناتج 0.5 + 0.25 =', options: ['0.75', '0.30', '0.7', '7.5'], answer: 0 },
      { q: 'أكبر عدد مما يلي:', options: ['0.09', '0.9', '0.099', '0.19'], answer: 1 },
      { q: 'تقريب 3.46 لأقرب عشر:', options: ['3.4', '3.5', '3', '4'], answer: 1 },
    ] },
    { id: 6, subjectId: 3, grade: 1, title: 'المادة وخصائصها', minutes: 6, questions: [
      { q: 'حالة المادة التي لها شكل وحجم ثابتان:', options: ['السائلة', 'الغازية', 'الصلبة', 'البلازما'], answer: 2 },
      { q: 'تحول الماء إلى بخار يسمى:', options: ['تجمد', 'تبخر', 'انصهار', 'تكثف'], answer: 1 },
      { q: 'الكثافة = الكتلة ÷', options: ['الوزن', 'الحجم', 'المساحة', 'الزمن'], answer: 1 },
    ] },
    { id: 7, subjectId: 4, grade: 1, title: 'التوحيد: أنواع التوحيد', minutes: 5, questions: [
      { q: 'عدد أنواع التوحيد:', options: ['اثنان', 'ثلاثة', 'أربعة', 'خمسة'], answer: 1 },
      { q: 'إفراد الله بالعبادة هو توحيد:', options: ['الربوبية', 'الألوهية', 'الأسماء والصفات', 'لا شيء مما سبق'], answer: 1 },
    ] },
    { id: 8, subjectId: 8, grade: 3, title: 'مهارات الاستنتاج', minutes: 6, questions: [
      { q: 'كل الطيور لها ريش، والعصفور طائر، إذن:', options: ['العصفور بلا ريش', 'للعصفور ريش', 'لا يمكن الحكم', 'الريش للطيور الكبيرة فقط'], answer: 1 },
      { q: 'الحجة التي تعتمد على مثال واحد فقط تسمى:', options: ['تعميمًا متسرعًا', 'استنتاجًا صحيحًا', 'برهانًا', 'فرضية مثبتة'], answer: 0 },
    ] },
    { id: 9, subjectId: 2, grade: 3, title: 'المعادلات الخطية', minutes: 10, questions: [
      { q: 'حل المعادلة 2س + 4 = 10:', options: ['2', '3', '7', '4'], answer: 1 },
      { q: 'ميل المستقيم ص = 3س + 1:', options: ['1', '3', '4', '-3'], answer: 1 },
    ] },
  ],

  /* جدول exam_results: نتائج الطلاب في الاختبارات (score من 100) */
  examResults: [
    { id: 1, studentId: 2, examId: 1, score: 75, date: '2026-11-20' },
    { id: 2, studentId: 2, examId: 3, score: 100, date: '2026-11-24' },
    { id: 3, studentId: 2, examId: 4, score: 67, date: '2026-12-01' },
    { id: 4, studentId: 3, examId: 5, score: 100, date: '2026-11-22' },
    { id: 5, studentId: 3, examId: 6, score: 67, date: '2026-11-29' },
    { id: 6, studentId: 5, examId: 8, score: 50, date: '2026-12-02' },
  ],

  /* جدول courses: الدورات والشروحات
     type: course = دورة (عدة دروس) | lesson = شرح قصير */
  courses: [
    { id: 1, subjectId: 2, grade: 2, type: 'course', title: 'دورة تأسيس الجبر', minutes: 95, lessons: ['مقدمة في المتغيرات', 'العبارات الجبرية', 'تبسيط العبارات', 'حل المعادلات البسيطة', 'مسائل تطبيقية'] },
    { id: 2, subjectId: 3, grade: 2, type: 'lesson', title: 'شرح: أجزاء الخلية بالرسم', minutes: 14, lessons: ['أجزاء الخلية الحيوانية', 'الفرق بين الخلية النباتية والحيوانية'] },
    { id: 3, subjectId: 1, grade: 2, type: 'lesson', title: 'شرح: الأساليب اللغوية', minutes: 18, lessons: ['أسلوب التعجب', 'أسلوب النداء', 'أسلوب الاستفهام'] },
    { id: 4, subjectId: 6, grade: 2, type: 'course', title: 'English Grammar Basics', minutes: 70, lessons: ['Present Simple', 'Present Continuous', 'Past Simple', 'Questions'] },
    { id: 5, subjectId: 2, grade: 1, type: 'lesson', title: 'شرح: الكسور العشرية', minutes: 16, lessons: ['القيمة المنزلية', 'الجمع والطرح', 'التقريب'] },
    { id: 6, subjectId: 3, grade: 1, type: 'course', title: 'دورة: عالم المادة', minutes: 60, lessons: ['حالات المادة', 'الخواص الفيزيائية', 'الكثافة', 'التغيرات الكيميائية'] },
    { id: 7, subjectId: 7, grade: 1, type: 'course', title: 'دورة: البرمجة للمبتدئين', minutes: 120, lessons: ['ما هي البرمجة؟', 'الخوارزميات', 'سكراتش: أول مشروع', 'الحلقات', 'الشروط', 'مشروع ختامي'] },
    { id: 8, subjectId: 8, grade: 3, type: 'lesson', title: 'شرح: المغالطات المنطقية', minutes: 20, lessons: ['ما المغالطة؟', 'التعميم المتسرع', 'رجل القش'] },
    { id: 9, subjectId: 2, grade: 3, type: 'course', title: 'دورة: المعادلات والدوال', minutes: 110, lessons: ['المعادلات الخطية', 'الميل', 'الدوال', 'تمثيل الدوال بيانيًا'] },
  ],

  /* جدول course_progress: الدروس التي أنهاها الطالب في كل دورة */
  courseProgress: [
    { id: 1, studentId: 2, courseId: 1, done: [0, 1, 2] },
    { id: 2, studentId: 2, courseId: 3, done: [0, 1, 2] },
    { id: 3, studentId: 3, courseId: 7, done: [0, 1] },
  ],

  /* جدول tasks: مهام وواجبات الطالب */
  tasks: [
    { id: 1, studentId: 2, title: 'حل تمارين صفحة 45 رياضيات', subjectId: 2, due: '2026-12-10', done: false },
    { id: 2, studentId: 2, title: 'مراجعة درس الخلية', subjectId: 3, due: '2026-12-11', done: false },
    { id: 3, studentId: 2, title: 'كتابة تعبير عن الوطن', subjectId: 1, due: '2026-12-08', done: true },
    { id: 4, studentId: 2, title: 'حفظ كلمات الوحدة الثالثة', subjectId: 6, due: '2026-12-13', done: false },
    { id: 5, studentId: 3, title: 'مشروع سكراتش الأول', subjectId: 7, due: '2026-12-12', done: false },
    { id: 6, studentId: 3, title: 'حل واجب الكسور', subjectId: 2, due: '2026-12-09', done: true },
  ],

  /* جدول notifications: تنبيهات الجرس */
  notifications: [
    { id: 1, userId: 2, title: 'اختبار جديد', body: 'أُضيف اختبار "الخلية وتركيبها" في العلوم.', type: 'exam', read: false, date: '2026-12-08' },
    { id: 2, userId: 2, title: 'تذكير بمهمة', body: 'موعد "حل تمارين صفحة 45" غدًا.', type: 'task', read: false, date: '2026-12-09' },
    { id: 3, userId: 2, title: 'أحسنت!', body: 'حصلت على 100% في اختبار الأساليب اللغوية.', type: 'award', read: true, date: '2026-11-24' },
    { id: 4, userId: 4, title: 'نتيجة اختبار', body: 'علي حصل على 67% في اختبار Present Simple.', type: 'exam', read: false, date: '2026-12-01' },
    { id: 5, userId: 4, title: 'مهمة متأخرة', body: 'سارة لديها مهمة لم تُنجز بعد.', type: 'task', read: false, date: '2026-12-09' },
    { id: 6, userId: 4, title: 'تجديد الاشتراك', body: 'اشتراكك الشهري ينتهي بعد 12 يومًا.', type: 'sub', read: true, date: '2026-12-05' },
    { id: 7, userId: 3, title: 'دورة جديدة', body: 'أُضيفت دورة "البرمجة للمبتدئين".', type: 'course', read: false, date: '2026-12-06' },
    { id: 8, userId: 1, title: 'طلبات تسجيل جديدة', body: 'يوجد حسابان بانتظار القبول.', type: 'user', read: false, date: '2026-12-08' },
  ],

  /* جدول plans: باقات الاشتراك */
  plans: [
    { id: 1, name: 'الباقة المجانية', price: 0, period: 'دائمًا', features: ['متابعة طفل واحد', 'الاختبارات الأساسية', 'التنبيهات'] },
    { id: 2, name: 'الباقة الشهرية', price: 29, period: 'شهريًا', features: ['متابعة حتى 3 أبناء', 'كل الاختبارات والدورات', 'تقارير المستوى', 'التنبيهات الفورية'] },
    { id: 3, name: 'الباقة السنوية', price: 249, period: 'سنويًا', features: ['متابعة حتى 5 أبناء', 'كل مزايا الشهرية', 'تقرير شهري مفصل', 'خصم 28%'] },
  ],

  /* جدول subscriptions: اشتراكات أولياء الأمور */
  subscriptions: [
    { id: 1, parentId: 4, planId: 2, status: 'active', start: '2026-11-21', end: '2026-12-21' },
  ],

  /* جدول permissions: صلاحيات كل دور (المدير يعدلها) */
  permissionList: [
    { key: 'view_subjects', label: 'عرض المواد الدراسية' },
    { key: 'take_exams', label: 'حل الاختبارات' },
    { key: 'view_courses', label: 'مشاهدة الدورات والشروحات' },
    { key: 'manage_tasks', label: 'إدارة المهام الشخصية' },
    { key: 'link_children', label: 'إضافة الأبناء وربطهم' },
    { key: 'view_child_progress', label: 'متابعة مستوى الأبناء' },
    { key: 'manage_subscription', label: 'إدارة الاشتراك' },
    { key: 'manage_content', label: 'إضافة المواد والاختبارات والدورات' },
    { key: 'manage_users', label: 'قبول وحذف الحسابات' },
  ],
  rolePermissions: {
    student: ['view_subjects', 'take_exams', 'view_courses', 'manage_tasks'],
    parent: ['view_subjects', 'view_courses', 'link_children', 'view_child_progress', 'manage_subscription'],
    admin: ['view_subjects', 'take_exams', 'view_courses', 'manage_content', 'manage_users', 'manage_subscription'],
  },

  /* جدول requirements: متطلبات المنصة (يحددها المدير) */
  requirements: [
    { id: 1, category: 'التسجيل', title: 'أن يكون الطالب في المرحلة المتوسطة', desc: 'من الصف الأول حتى الثالث المتوسط.' },
    { id: 2, category: 'التسجيل', title: 'بريد إلكتروني صالح', desc: 'يُستخدم لتسجيل الدخول واستعادة الحساب.' },
    { id: 3, category: 'التسجيل', title: 'موافقة المدير على الحساب', desc: 'كل حساب جديد يبقى بانتظار القبول.' },
    { id: 4, category: 'الدراسة', title: 'نسبة النجاح في الاختبار 60%', desc: 'أقل من ذلك يظهر تنبيه لولي الأمر.' },
    { id: 5, category: 'ولي الأمر', title: 'ربط الطفل ببريده الإلكتروني', desc: 'يجب أن يكون للطفل حساب مفعّل.' },
  ],

  /* عبارات تحفيزية تظهر للزائر والطالب */
  quotes: [
    'نظّم وقتك… تصل لهدفك',
    'كل مهمة صغيرة… تقرّبك من النجاح',
    'اجتهد اليوم… لتفخر غدًا',
    'أنت قادر… على التميّز دائمًا',
    'خطوة كل يوم أفضل من قفزة كل شهر',
  ],
};
