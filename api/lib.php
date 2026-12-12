<?php
/* ==========================================================
   مكتبة الخادم المشتركة
   ----------------------------------------------------------
   1) TABLES: ربط أسماء الجداول في JavaScript بجداول MySQL وأعمدتها
   2) قراءة البيانات (read_table) وتحويلها لنفس شكل data.js
   3) الكتابة (insert_row / update_row / delete_row)
   4) الصلاحيات (authorize): من يحق له تعديل ماذا
   5) snapshot: البيانات التي تُرسل لكل مستخدم حسب دوره
   ========================================================== */

require_once __DIR__ . '/../config.php';

/* ---------- 1) خريطة الجداول ----------
   'js'  => اسم الجدول في JavaScript (مثل Store.all('examResults'))
   'sql' => اسم الجدول في MySQL
   'cols'=> اسم الخاصية في JS => اسم العمود في MySQL
   'int' / 'bool' / 'float' / 'json' => نوع القيمة لتحويلها بشكل صحيح */
const TABLES = [
    'users' => ['sql' => 'users',
        'cols' => ['name' => 'name', 'email' => 'email', 'role' => 'role', 'gender' => 'gender', 'grade' => 'grade', 'status' => 'status', 'createdAt' => 'created_at'],
        'int' => ['grade']],
    'parentChildren' => ['sql' => 'parent_children',
        'cols' => ['parentId' => 'parent_id', 'studentId' => 'student_id'],
        'int' => ['parentId', 'studentId']],
    'subjects' => ['sql' => 'subjects',
        'cols' => ['name' => 'name', 'desc' => 'description', 'icon' => 'icon', 'tone' => 'tone']],
    'exams' => ['sql' => 'exams',
        'cols' => ['kind' => 'kind', 'subjectId' => 'subject_id', 'grade' => 'grade', 'title' => 'title', 'minutes' => 'minutes'],
        'int' => ['subjectId', 'grade', 'minutes']],
    'examResults' => ['sql' => 'exam_results',
        'cols' => ['studentId' => 'student_id', 'examId' => 'exam_id', 'score' => 'score', 'date' => 'taken_at'],
        'int' => ['studentId', 'examId', 'score']],
    'courses' => ['sql' => 'courses',
        'cols' => ['subjectId' => 'subject_id', 'grade' => 'grade', 'term' => 'term', 'type' => 'type', 'title' => 'title', 'minutes' => 'minutes',
            'source' => 'source', 'playlistId' => 'playlist_id', 'examId' => 'exam_id'],
        'int' => ['subjectId', 'grade', 'term', 'minutes', 'examId']],
    'courseProgress' => ['sql' => 'course_progress',
        'cols' => ['studentId' => 'student_id', 'courseId' => 'course_id', 'done' => 'done_lessons'],
        'int' => ['studentId', 'courseId'], 'json' => ['done']],
    'tasks' => ['sql' => 'tasks',
        'cols' => ['studentId' => 'student_id', 'title' => 'title', 'subjectId' => 'subject_id', 'due' => 'due_date', 'done' => 'done'],
        'int' => ['studentId', 'subjectId'], 'bool' => ['done']],
    'notifications' => ['sql' => 'notifications',
        'cols' => ['userId' => 'user_id', 'title' => 'title', 'body' => 'body', 'type' => 'type', 'read' => 'is_read', 'date' => 'created_at'],
        'int' => ['userId'], 'bool' => ['read']],
    'plans' => ['sql' => 'plans',
        'cols' => ['name' => 'name', 'price' => 'price', 'period' => 'period', 'features' => 'features'],
        'float' => ['price'], 'json' => ['features']],
    'subscriptions' => ['sql' => 'subscriptions',
        'cols' => ['parentId' => 'parent_id', 'planId' => 'plan_id', 'status' => 'status', 'start' => 'start_date', 'end' => 'end_date'],
        'int' => ['parentId', 'planId']],
    'tutorPlans' => ['sql' => 'tutor_plans',
        'cols' => ['name' => 'name', 'price' => 'price', 'period' => 'period', 'features' => 'features', 'nationalities' => 'nationalities'],
        'float' => ['price'], 'json' => ['features', 'nationalities']],
    'tutorSubscriptions' => ['sql' => 'tutor_subscriptions',
        'cols' => ['parentId' => 'parent_id', 'children' => 'children', 'nationality' => 'nationality', 'subjectId' => 'subject_id', 'total' => 'total',
            'status' => 'status', 'payment' => 'payment_method', 'paymentRef' => 'payment_ref', 'start' => 'start_date', 'end' => 'end_date'],
        'int' => ['parentId', 'subjectId'], 'float' => ['total'], 'json' => ['children']],
    'supportTickets' => ['sql' => 'support_tickets',
        'cols' => ['userId' => 'user_id', 'category' => 'category', 'subject' => 'subject', 'message' => 'message', 'status' => 'status', 'reply' => 'reply', 'date' => 'created_at'],
        'int' => ['userId']],
    'requirements' => ['sql' => 'requirements',
        'cols' => ['category' => 'category', 'title' => 'title', 'desc' => 'description']],
];

/* ---------- أدوات عامة ---------- */
function json_out($data, int $code = 200): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(string $message, int $code = 400): void
{
    json_out(['error' => $message], $code);
}

/* قراءة جسم الطلب بصيغة JSON (نقبل JSON فقط: يمنع إرسال النماذج من مواقع أخرى) */
function read_json(): array
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('الطلب يجب أن يكون POST', 405);
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) fail('صيغة الطلب غير مدعومة', 415);
    $data = json_decode(file_get_contents('php://input'), true);
    if (!is_array($data)) fail('بيانات غير صالحة');
    return $data;
}

function today(): string
{
    return date('Y-m-d');
}

/* المستخدم الحالي من الجلسة (أو null للزائر) */
function current_user(): ?array
{
    if (empty($_SESSION['user_id'])) return null;
    $st = db()->prepare('SELECT * FROM users WHERE id = ? AND status = "active"');
    $st->execute([$_SESSION['user_id']]);
    $row = $st->fetch();
    return $row ? to_js('users', $row) : null;
}

/* ---------- 2) التحويل من صف MySQL إلى كائن JS ---------- */
function to_js(string $table, array $row): array
{
    $t = TABLES[$table];
    $out = ['id' => (int) $row['id']];
    foreach ($t['cols'] as $js => $col) {
        $v = $row[$col] ?? null;
        if ($v !== null) {
            if (in_array($js, $t['int'] ?? [], true)) $v = (int) $v;
            elseif (in_array($js, $t['bool'] ?? [], true)) $v = (bool) $v;
            elseif (in_array($js, $t['float'] ?? [], true)) $v = (float) $v;
            elseif (in_array($js, $t['json'] ?? [], true)) $v = json_decode($v, true) ?? [];
        }
        if ($v === null && $table === 'users' && $js === 'grade') continue; // ولي الأمر والمدير بلا صف
        $out[$js] = $v;
    }
    return $out;
}

/* قراءة جدول كامل (أو بشرط WHERE) مع البيانات المتداخلة */
function read_table(string $table, string $where = '', array $params = []): array
{
    $sql = 'SELECT * FROM ' . TABLES[$table]['sql'] . ($where ? " WHERE $where" : '') . ' ORDER BY id';
    $st = db()->prepare($sql);
    $st->execute($params);
    $rows = array_map(fn($r) => to_js($table, $r), $st->fetchAll());
    return attach_nested($table, $rows);
}

/* إضافة الأجزاء المتداخلة: صفوف المادة، أسئلة الاختبار، دروس الدورة */
function attach_nested(string $table, array $rows): array
{
    if (!$rows) return $rows;
    $ids = array_column($rows, 'id');
    $in = implode(',', array_map('intval', $ids));
    if ($table === 'subjects') {
        $g = [];
        foreach (db()->query("SELECT subject_id, grade FROM subject_grades WHERE subject_id IN ($in) ORDER BY grade") as $r) $g[$r['subject_id']][] = (int) $r['grade'];
        foreach ($rows as &$s) $s['grades'] = $g[$s['id']] ?? [];
    }
    if ($table === 'exams') {
        $q = [];
        foreach (db()->query("SELECT * FROM questions WHERE exam_id IN ($in) ORDER BY sort_order, id") as $r) {
            $q[$r['exam_id']][] = ['q' => $r['question'], 'options' => [$r['option_1'], $r['option_2'], $r['option_3'], $r['option_4']], 'answer' => (int) $r['correct_option'] - 1];
        }
        foreach ($rows as &$e) $e['questions'] = $q[$e['id']] ?? [];
    }
    if ($table === 'courses') {
        $l = [];
        /* كل درس: عنوانه + معرّف فيديو يوتيوب + مدته + اختبار ما بعد الدرس */
        foreach (db()->query("SELECT course_id, title, video_id, minutes, exam_id FROM lessons WHERE course_id IN ($in) ORDER BY sort_order, id") as $r) {
            $l[$r['course_id']][] = array_filter([
                'title' => $r['title'],
                'videoId' => $r['video_id'],
                'minutes' => $r['minutes'] === null ? null : (int) $r['minutes'],
                'examId' => $r['exam_id'] === null ? null : (int) $r['exam_id'],
            ], fn($v) => $v !== null);
        }
        foreach ($rows as &$c) $c['lessons'] = $l[$c['id']] ?? [];
    }
    return $rows;
}

function find_row(string $table, int $id): ?array
{
    $rows = read_table($table, 'id = ?', [$id]);
    return $rows[0] ?? null;
}

/* ---------- 3) الكتابة ---------- */
function to_sql_values(string $table, array $row): array
{
    $t = TABLES[$table];
    $vals = [];
    foreach ($t['cols'] as $js => $col) {
        if (!array_key_exists($js, $row)) continue;
        $v = $row[$js];
        if (in_array($js, $t['json'] ?? [], true)) $v = json_encode($v ?? [], JSON_UNESCAPED_UNICODE);
        elseif (in_array($js, $t['bool'] ?? [], true)) $v = $v ? 1 : 0;
        elseif ($v === '' && (in_array($js, $t['int'] ?? [], true))) $v = null;
        $vals[$col] = $v;
    }
    if ($table === 'users' && !empty($row['password'])) {
        $vals['password'] = password_hash((string) $row['password'], PASSWORD_DEFAULT);
    }
    return $vals;
}

function insert_row(string $table, array $row): array
{
    $vals = to_sql_values($table, $row);
    $cols = array_keys($vals);
    $sql = 'INSERT INTO ' . TABLES[$table]['sql'] . ' (' . implode(', ', $cols) . ') VALUES (' . implode(', ', array_fill(0, count($cols), '?')) . ')';
    db()->prepare($sql)->execute(array_values($vals));
    $id = (int) db()->lastInsertId();
    write_nested($table, $id, $row);
    return find_row($table, $id);
}

function update_row(string $table, int $id, array $changes): ?array
{
    $vals = to_sql_values($table, $changes);
    if ($vals) {
        $set = implode(', ', array_map(fn($c) => "$c = ?", array_keys($vals)));
        $st = db()->prepare('UPDATE ' . TABLES[$table]['sql'] . " SET $set WHERE id = ?");
        $st->execute([...array_values($vals), $id]);
    }
    write_nested($table, $id, $changes);
    return find_row($table, $id);
}

function delete_row(string $table, int $id): void
{
    /* الحذف المتتالي (مثل اختبارات المادة المحذوفة) تتكفل به قيود ON DELETE CASCADE */
    db()->prepare('DELETE FROM ' . TABLES[$table]['sql'] . ' WHERE id = ?')->execute([$id]);
}

/* حفظ الأجزاء المتداخلة: نحذف القديم ونضيف الجديد */
function write_nested(string $table, int $id, array $row): void
{
    $pdo = db();
    if ($table === 'subjects' && isset($row['grades'])) {
        $pdo->prepare('DELETE FROM subject_grades WHERE subject_id = ?')->execute([$id]);
        $st = $pdo->prepare('INSERT INTO subject_grades (subject_id, grade) VALUES (?, ?)');
        foreach (array_unique(array_map('intval', $row['grades'])) as $g) $st->execute([$id, $g]);
    }
    if ($table === 'exams' && isset($row['questions'])) {
        $pdo->prepare('DELETE FROM questions WHERE exam_id = ?')->execute([$id]);
        $st = $pdo->prepare('INSERT INTO questions (exam_id, question, option_1, option_2, option_3, option_4, correct_option, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        foreach (array_values($row['questions']) as $i => $q) {
            $o = array_pad(array_values($q['options'] ?? []), 4, '');
            $st->execute([$id, $q['q'] ?? '', $o[0], $o[1], $o[2], $o[3], ((int) ($q['answer'] ?? 0)) + 1, $i]);
        }
    }
    if ($table === 'courses' && isset($row['lessons'])) {
        /* الاختبارات المسموح ربطها: اختبارات قصيرة (quiz) من صف الوحدة ومادتها فقط */
        $cs = $pdo->prepare('SELECT grade, subject_id FROM courses WHERE id = ?');
        $cs->execute([$id]);
        $course = $cs->fetch();
        $qs = $pdo->prepare("SELECT id FROM exams WHERE kind = 'quiz' AND grade = ? AND subject_id = ?");
        $qs->execute([$course['grade'] ?? 0, $course['subject_id'] ?? 0]);
        $allowed = array_map('intval', $qs->fetchAll(PDO::FETCH_COLUMN));
        $pdo->prepare('DELETE FROM lessons WHERE course_id = ?')->execute([$id]);
        $st = $pdo->prepare('INSERT INTO lessons (course_id, title, video_id, minutes, exam_id, sort_order) VALUES (?, ?, ?, ?, ?, ?)');
        foreach (array_values($row['lessons']) as $i => $l) {
            if (!is_array($l)) $l = ['title' => (string) $l];   // دعم الصيغة القديمة: عنوان فقط
            $title = mb_substr(trim((string) ($l['title'] ?? '')), 0, 150);
            if ($title === '') continue;
            $video = youtube_id((string) ($l['videoId'] ?? ''));
            $mins = min(600, max(0, (int) ($l['minutes'] ?? 0))) ?: null;   // مدة الدرس بالدقائق (حد أعلى معقول)
            $exam = (int) ($l['examId'] ?? 0);
            if ($exam && !in_array($exam, $allowed, true)) $exam = 0;   // غير موجود أو ليس اختبار درس لهذه الوحدة
            $st->execute([$id, $title, $video, $mins, $exam ?: null, $i]);
        }
    }
}

/* استخراج معرّف فيديو يوتيوب (11 حرفًا) من رابط أو معرّف، وإلا null
   يقبل: https://www.youtube.com/watch?v=ID ، https://youtu.be/ID ، /embed/ID ، أو ID مباشرة */
function youtube_id(string $s): ?string
{
    $s = trim($s);
    if (preg_match('~^[\w-]{11}$~', $s)) return $s;
    if (preg_match('~(?:v=|youtu\.be/|/embed/|/shorts/|/live/)([\w-]{11})~', $s, $m)) return $m[1];
    return null;
}

/* ---------- 4) الصلاحيات ----------
   ترجع الصف بعد ضبطه (مثلًا نفرض رقم الطالب الحالي)، أو توقف الطلب برسالة خطأ.
   المدير: كل شيء. الباقون: بياناتهم فقط. */
function linked(int $parentId, int $studentId): bool
{
    $st = db()->prepare('SELECT 1 FROM parent_children WHERE parent_id = ? AND student_id = ?');
    $st->execute([$parentId, $studentId]);
    return (bool) $st->fetchColumn();
}

function only_keys(array $row, array $keys): array
{
    return array_intersect_key($row, array_flip($keys));
}

function authorize(?array $me, string $action, string $table, array $row, ?array $old): array
{
    $deny = fn() => fail('ليست لديك صلاحية لهذا الإجراء', 403);
    $role = $me['role'] ?? 'visitor';

    if ($role === 'admin') return $row;

    /* تسجيل حساب جديد (زائر أو ولي أمر ينشئ حساب طفله) */
    if ($table === 'users' && $action === 'insert' && in_array($role, ['visitor', 'parent'], true)) {
        $row = only_keys($row, ['name', 'email', 'password', 'role', 'gender', 'grade']);
        if (!filter_var($row['email'] ?? '', FILTER_VALIDATE_EMAIL)) fail('البريد الإلكتروني غير صحيح');
        if (strlen((string) ($row['password'] ?? '')) < 6) fail('كلمة المرور 6 أحرف على الأقل');
        if (trim((string) ($row['name'] ?? '')) === '') fail('أدخل الاسم');
        $st = db()->prepare('SELECT 1 FROM users WHERE LOWER(email) = LOWER(?)');
        $st->execute([$row['email']]);
        if ($st->fetchColumn()) fail('هذا البريد مسجل مسبقًا');
        if ($role === 'parent') {               // الحساب الذي ينشئه ولي الأمر لطفله يُفعّل مباشرة
            $row['role'] = 'student';
            $row['status'] = 'active';
        } else {                                // التسجيل العام ينتظر موافقة المدير
            if (!in_array($row['role'] ?? '', ['student', 'parent'], true)) $deny();
            $row['status'] = 'pending';
        }
        if ($row['role'] === 'student') {
            if (!in_array((int) ($row['grade'] ?? 0), [1, 2, 3], true)) fail('اختر الصف الدراسي');
        } else {
            unset($row['grade']);
        }
        $row['createdAt'] = today();
        return $row;
    }
    if ($role === 'visitor') $deny();
    $myId = $me['id'];

    /* التنبيهات: كل مستخدم يقرأ ويحذف تنبيهاته فقط */
    if ($table === 'notifications') {
        if ($action === 'insert') {
            $to = (int) ($row['userId'] ?? 0);
            $ok = ($role === 'student' && linked($to, $myId)) || ($role === 'parent' && linked($myId, $to));
            if (!$ok) $deny();
            return only_keys($row, ['userId', 'title', 'body', 'type']) + ['read' => false, 'date' => today()];
        }
        if (!$old || $old['userId'] !== $myId) $deny();
        return only_keys($row, ['read']);
    }

    /* الدعم الفني: الطالب وولي الأمر يرسلان تذاكرهما فقط، والرد للمدير */
    if ($table === 'supportTickets') {
        if ($action !== 'insert') $deny();
        $cats = ['مشكلة تقنية', 'الحساب وكلمة المرور', 'الاشتراك والدفع', 'المحتوى والدروس', 'اقتراح أو ملاحظة'];
        $subject = trim((string) ($row['subject'] ?? ''));
        $message = trim((string) ($row['message'] ?? ''));
        if (!in_array($row['category'] ?? '', $cats, true)) fail('اختر نوع المشكلة');
        if ($subject === '' || $message === '') fail('اكتب عنوان التذكرة وتفاصيلها');
        return ['userId' => $myId, 'category' => $row['category'], 'subject' => mb_substr($subject, 0, 120), 'message' => mb_substr($message, 0, 1000),
            'status' => 'open', 'reply' => '', 'date' => today()];
    }

    if ($role === 'student') {
        switch ($table) {
            case 'tasks':
                if ($action !== 'insert' && (!$old || $old['studentId'] !== $myId)) $deny();
                return only_keys($row, ['title', 'subjectId', 'due', 'done']) + ($action === 'insert' ? ['studentId' => $myId] : []);
            /* examResults: لا يحفظها الطالب مباشرة؛ الخادم يصححها في api/exam.php */
            case 'courseProgress':
                if ($action === 'remove' || ($action === 'update' && (!$old || $old['studentId'] !== $myId))) $deny();
                $courseId = $action === 'insert' ? (int) ($row['courseId'] ?? 0) : (int) $old['courseId'];
                $cnt = db()->prepare('SELECT COUNT(*) FROM lessons WHERE course_id = ?');
                $cnt->execute([$courseId]);
                $n = (int) $cnt->fetchColumn();
                /* نقبل فقط أرقام دروس موجودة فعلًا (0 .. عدد الدروس - 1) */
                $done = array_values(array_filter(array_unique(array_map('intval', (array) ($row['done'] ?? []))), fn ($i) => $i >= 0 && $i < $n));
                return $action === 'insert' ? ['studentId' => $myId, 'courseId' => $courseId, 'done' => $done] : ['done' => $done];
            case 'users':
                if ($action !== 'update' || !$old || $old['id'] !== $myId) $deny();
                return only_keys($row, ['name', 'grade']);
        }
    }

    if ($role === 'parent') {
        switch ($table) {
            case 'parentChildren':
                if ($action === 'remove') {
                    if (!$old || $old['parentId'] !== $myId) $deny();
                    return [];
                }
                if ($action !== 'insert') $deny();
                $kid = find_row('users', (int) ($row['studentId'] ?? 0));
                if (!$kid || $kid['role'] !== 'student') fail('لا يوجد طالب بهذا البريد');
                if ($kid['status'] !== 'active') fail('حساب الطفل لم يُفعّل بعد من المدير');
                if (linked($myId, $kid['id'])) fail('هذا الطفل مرتبط بحسابك مسبقًا');
                return ['parentId' => $myId, 'studentId' => $kid['id']];
            case 'subscriptions':
                if ($action !== 'insert') $deny();
                $plan = find_row('plans', (int) ($row['planId'] ?? 0));
                if (!$plan) fail('الباقة غير موجودة');
                return ['parentId' => $myId, 'planId' => $plan['id'], 'status' => 'active', 'start' => today(),
                    'end' => date('Y-m-d', strtotime($plan['period'] === 'سنويًا' ? '+1 year' : '+1 month'))];
            case 'tutorSubscriptions':
                /* الإلغاء: ولي الأمر يوقف اشتراكه فقط */
                if ($action === 'update') {
                    if (!$old || $old['parentId'] !== $myId || ($row['status'] ?? '') !== 'ended') $deny();
                    return ['status' => 'ended'];
                }
                if ($action !== 'insert') $deny();
                $plan = read_table('tutorPlans')[0] ?? null;
                if (!$plan) fail('باقة المدرس الخصوصي غير متاحة');
                $st = db()->prepare("SELECT 1 FROM tutor_subscriptions WHERE parent_id = ? AND status = 'active'");
                $st->execute([$myId]);
                if ($st->fetchColumn()) fail('لديك اشتراك مدرس خصوصي فعّال');
                $kids = array_values(array_unique(array_map('intval', (array) ($row['children'] ?? []))));
                if (!$kids) fail('اختر طفلًا واحدًا على الأقل');
                foreach ($kids as $k) if (!linked($myId, $k)) fail('أحد الأبناء غير مرتبط بحسابك');
                if (!in_array($row['nationality'] ?? '', $plan['nationalities'], true)) fail('اختر جنسية المدرس');
                $subject = (int) ($row['subjectId'] ?? 0);
                if ($subject && !find_row('subjects', $subject)) fail('المادة غير موجودة');
                /* السعر يُحسب هنا لا في المتصفح: الطفلان الأول والثاني كاملًا، والثالث فما بعده بالنصف */
                $total = 0;
                foreach ($kids as $i => $k) $total += $i >= 2 ? $plan['price'] / 2 : $plan['price'];
                return ['parentId' => $myId, 'children' => $kids, 'nationality' => $row['nationality'], 'subjectId' => $subject ?: null,
                    'total' => $total, 'status' => 'active', 'payment' => 'apple_pay',   // Apple Pay هي طريقة الدفع الوحيدة (محاكاة)
                    'paymentRef' => 'AP-' . strtoupper(bin2hex(random_bytes(4))), 'start' => today(), 'end' => date('Y-m-d', strtotime('+1 month'))];
        }
    }
    $deny();
    return [];
}

/* الاختبارات بدون الإجابات الصحيحة (لغير المدير): التصحيح يتم في api/exam.php */
function exams_without_answers(): array
{
    return array_map(function ($e) {
        $e['questions'] = array_map(fn($q) => ['q' => $q['q'], 'options' => $q['options']], $e['questions']);
        return $e;
    }, read_table('exams'));
}

/* ---------- 5) البيانات التي يستلمها كل مستخدم ----------
   لا نرسل كلمات المرور أبدًا، ولا نرسل بيانات مستخدمين آخرين إلا للمدير،
   ولا نرسل الإجابات الصحيحة إلا للمدير. */
function snapshot(?array $me): array
{
    $common = [
        'grades' => array_map(fn($g) => ['id' => (int) $g['id'], 'name' => $g['name']], db()->query('SELECT * FROM grades ORDER BY id')->fetchAll()),
        'subjects' => read_table('subjects'),
        'courses' => read_table('courses'),
        'plans' => read_table('plans'),
        'tutorPlans' => read_table('tutorPlans'),
        'requirements' => read_table('requirements'),
        'quotes' => db()->query('SELECT text FROM quotes ORDER BY id')->fetchAll(PDO::FETCH_COLUMN),
        'permissionList' => array_map(fn($p) => ['key' => $p['perm_key'], 'label' => $p['label']], db()->query('SELECT * FROM permissions')->fetchAll()),
        'rolePermissions' => role_permissions(),
    ];
    $empty = ['users' => [], 'parentChildren' => [], 'exams' => [], 'examResults' => [], 'courseProgress' => [], 'tasks' => [], 'notifications' => [], 'subscriptions' => [], 'tutorSubscriptions' => [], 'supportTickets' => []];
    if (!$me) {
        /* الزائر: محتوى عام فقط (الاختبارات بدون أسئلتها) */
        $exams = array_map(fn($e) => ['questions' => []] + $e, read_table('exams'));
        return ['exams' => $exams] + $common + $empty;
    }
    $id = $me['id'];
    if ($me['role'] === 'admin') {
        $all = [];
        foreach (array_keys(TABLES) as $t) $all[$t] = read_table($t);
        return $all + $common;
    }
    if ($me['role'] === 'student') {
        $links = read_table('parentChildren', 'student_id = ?', [$id]);
        $parents = $links ? read_table('users', 'id IN (' . implode(',', array_column($links, 'parentId')) . ')') : [];
        return [
            'users' => array_merge([$me], $parents),
            'parentChildren' => $links,
            'exams' => exams_without_answers(),
            'examResults' => read_table('examResults', 'student_id = ?', [$id]),
            'courseProgress' => read_table('courseProgress', 'student_id = ?', [$id]),
            'tasks' => read_table('tasks', 'student_id = ?', [$id]),
            'notifications' => read_table('notifications', 'user_id = ?', [$id]),
            'subscriptions' => [],
            'tutorSubscriptions' => [],
            'supportTickets' => read_table('supportTickets', 'user_id = ?', [$id]),
        ] + $common;
    }
    /* ولي الأمر: نفسه + أبناؤه وبياناتهم */
    $links = read_table('parentChildren', 'parent_id = ?', [$id]);
    $kids = array_map('intval', array_column($links, 'studentId'));
    $in = $kids ? implode(',', $kids) : '0';
    return [
        'users' => array_merge([$me], $kids ? read_table('users', "id IN ($in)") : []),
        'parentChildren' => $links,
        'exams' => exams_without_answers(),
        'examResults' => read_table('examResults', "student_id IN ($in)"),
        'courseProgress' => read_table('courseProgress', "student_id IN ($in)"),
        'tasks' => read_table('tasks', "student_id IN ($in)"),
        'notifications' => read_table('notifications', 'user_id = ?', [$id]),
        'subscriptions' => read_table('subscriptions', 'parent_id = ?', [$id]),
        'tutorSubscriptions' => read_table('tutorSubscriptions', 'parent_id = ?', [$id]),
        'supportTickets' => read_table('supportTickets', 'user_id = ?', [$id]),
    ] + $common;
}

function role_permissions(): array
{
    $rp = ['student' => [], 'parent' => [], 'admin' => []];
    foreach (db()->query('SELECT role, perm_key FROM role_permissions') as $r) $rp[$r['role']][] = $r['perm_key'];
    return $rp;
}
