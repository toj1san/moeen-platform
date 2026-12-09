<?php
/* ==========================================================
   عرض صفحة من الخادم
   ----------------------------------------------------------
   كل ملف .php في المنصة سطران فقط، مثل student/exams.php:
       require '../api/page.php';
       render_page('student', __DIR__ . '/exams.html');
   وهذه الدالة:
     1) تتحقق من تسجيل الدخول ونوع الحساب (حماية الصفحة من الخادم)
     2) تقرأ ملف الـ HTML نفسه (نفس التصميم بلا تكرار)
     3) تحقن فيه بيانات المستخدم من قاعدة البيانات
   ========================================================== */
require_once __DIR__ . '/lib.php';

function render_page(?string $role, string $htmlFile): void
{
    $me = current_user();
    $base = $role ? '../' : '';
    if ($role && (!$me || $me['role'] !== $role)) {
        header('Location: ' . $base . 'index.php#login');
        exit;
    }
    $html = file_get_contents($htmlFile);
    $boot = [
        'api' => $base . 'api/',
        'me' => $me,
        'db' => snapshot($me),
    ];
    $script = '<script>window.MOEEN_SERVER = ' . json_encode($boot, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) . ';</script>' . "\n  ";
    /* نضع البيانات قبل أول ملف JavaScript في الصفحة */
    $pos = strpos($html, '<script src=');
    $html = substr($html, 0, $pos) . $script . substr($html, $pos);
    header('Cache-Control: no-store');
    echo $html;
}
