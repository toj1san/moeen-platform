<?php
/* ==========================================================
   تسجيل الدخول والخروج + البحث عن طالب بالبريد (لولي الأمر)
   يُستدعى من assets/js/store.js بطلب POST بصيغة JSON:
     { "action": "login", "email": "...", "password": "..." }
     { "action": "logout" }
     { "action": "findStudent", "email": "..." }
   ========================================================== */
require_once __DIR__ . '/lib.php';

$in = read_json();
$action = $in['action'] ?? '';

if ($action === 'login') {
    $st = db()->prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)');
    $st->execute([trim((string) ($in['email'] ?? ''))]);
    $row = $st->fetch();
    /* password_verify تقارن كلمة المرور المدخلة بالنسخة المشفّرة في القاعدة */
    if (!$row || !password_verify((string) ($in['password'] ?? ''), $row['password'])) {
        fail('البريد الإلكتروني أو كلمة المرور غير صحيحة', 401);
    }
    if ($row['status'] !== 'active') fail('حسابك بانتظار موافقة مدير النظام', 403);
    session_regenerate_id(true);           // رقم جلسة جديد بعد الدخول (حماية)
    $_SESSION['user_id'] = (int) $row['id'];
    json_out(['user' => to_js('users', $row)]);
}

if ($action === 'logout') {
    $_SESSION = [];
    session_destroy();
    json_out(['ok' => true]);
}

if ($action === 'findStudent') {
    $me = current_user();
    if (!$me || !in_array($me['role'], ['parent', 'admin'], true)) fail('ليست لديك صلاحية', 403);
    $st = db()->prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?) AND role = "student"');
    $st->execute([trim((string) ($in['email'] ?? ''))]);
    $row = $st->fetch();
    json_out(['user' => $row ? to_js('users', $row) : null]);
}

fail('إجراء غير معروف');
