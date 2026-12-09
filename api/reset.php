<?php
/* ==========================================================
   إرجاع البيانات التجريبية (زر «إعادة البيانات» في لوحة المدير)
   يعيد تنفيذ ملف database/smart_student_db.sql كاملًا.
   ========================================================== */
require_once __DIR__ . '/lib.php';

read_json();
$me = current_user();
if (($me['role'] ?? '') !== 'admin') fail('ليست لديك صلاحية', 403);

$sql = file_get_contents(__DIR__ . '/../database/smart_student_db.sql');
$conn = new mysqli(DB_HOST, DB_USER, DB_PASS, '', (int) DB_PORT);
$conn->set_charset('utf8mb4');
if (!$conn->multi_query($sql)) fail('تعذّر تنفيذ ملف القاعدة: ' . $conn->error, 500);
do {
    if ($r = $conn->store_result()) $r->free();
} while ($conn->more_results() && $conn->next_result());
if ($conn->errno) fail('خطأ أثناء الاستيراد: ' . $conn->error, 500);

/* المدير الحالي يبقى مسجلًا (رقمه 1 في البيانات التجريبية) */
json_out(['ok' => true]);
