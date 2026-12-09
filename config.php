<?php
/* ==========================================================
   إعدادات الاتصال بقاعدة البيانات smart_student_db
   ----------------------------------------------------------
   القيم أدناه هي الافتراضية في XAMPP (المستخدم root بدون كلمة مرور).
   إن كانت عندك قيم مختلفة: أنشئ ملف config.local.php بجانب هذا الملف
   وضع فيه نفس الأسطر بقيمك (هذا الملف لا يُرفع إلى GitHub).
   ========================================================== */

if (file_exists(__DIR__ . '/config.local.php')) {
    require __DIR__ . '/config.local.php';
}

defined('DB_HOST') || define('DB_HOST', '127.0.0.1');
defined('DB_PORT') || define('DB_PORT', 3306);
defined('DB_NAME') || define('DB_NAME', 'smart_student_db');
defined('DB_USER') || define('DB_USER', 'root');
defined('DB_PASS') || define('DB_PASS', '');

/* الجلسة: نحفظ فيها رقم المستخدم بعد تسجيل الدخول */
if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
    session_name('moeen_session');
    session_start();
}

/* الاتصال بقاعدة البيانات (PDO): نستخدمه في كل ملفات PHP عبر db() */
function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,       // أي خطأ في SQL يظهر كاستثناء
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,  // النتائج كمصفوفات بأسماء الأعمدة
            PDO::ATTR_EMULATE_PREPARES => false,               // استعلامات مُجهّزة حقيقية (حماية من SQL Injection)
        ]);
    }
    return $pdo;
}
