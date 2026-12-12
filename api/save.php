<?php
/* ==========================================================
   حفظ البيانات: إضافة / تعديل / حذف
   يُستدعى من Store.insert / Store.update / Store.remove في store.js:
     { "action": "insert", "table": "tasks", "row": {...} }
     { "action": "update", "table": "tasks", "id": 5, "row": {...} }
     { "action": "remove", "table": "tasks", "id": 5 }
     { "action": "setPermissions", "rolePermissions": {...} }   (المدير فقط)
   كل طلب يمر على authorize() في lib.php للتحقق من الصلاحية.
   ========================================================== */
require_once __DIR__ . '/lib.php';

$in = read_json();
$me = current_user();
$action = $in['action'] ?? '';

/* توزيع الصلاحيات على الأدوار (صفحة الصلاحيات في لوحة المدير) */
if ($action === 'setPermissions') {
    if (($me['role'] ?? '') !== 'admin') fail('ليست لديك صلاحية', 403);
    $valid = db()->query('SELECT perm_key FROM permissions')->fetchAll(PDO::FETCH_COLUMN);
    $pdo = db();
    $pdo->beginTransaction();
    $pdo->exec('DELETE FROM role_permissions');
    $st = $pdo->prepare('INSERT INTO role_permissions (role, perm_key) VALUES (?, ?)');
    foreach (['student', 'parent', 'admin'] as $role) {
        foreach ((array) ($in['rolePermissions'][$role] ?? []) as $key) {
            if (in_array($key, $valid, true)) $st->execute([$role, $key]);
        }
    }
    $pdo->commit();
    json_out(['rolePermissions' => role_permissions()]);
}

$table = $in['table'] ?? '';
if (!isset(TABLES[$table])) fail('جدول غير معروف');
if (!in_array($action, ['insert', 'update', 'remove'], true)) fail('إجراء غير معروف');

$id = (int) ($in['id'] ?? 0);
$old = $action === 'insert' ? null : find_row($table, $id);
if ($action !== 'insert' && !$old) fail('العنصر غير موجود', 404);

$row = authorize($me, $action, $table, (array) ($in['row'] ?? []), $old);

/* كل عملية حفظ داخل معاملة واحدة: إن فشل أي جزء (مثل درس واحد) يُلغى كل شيء ولا تضيع البيانات القديمة */
$pdo = db();
try {
    $pdo->beginTransaction();
    if ($action === 'insert') {
        $saved = insert_row($table, $row);
        /* تسجيل زائر جديد: ننبّه المديرين بوجود طلب بانتظار القبول */
        if ($table === 'users' && !$me) {
            $st = db()->prepare('INSERT INTO notifications (user_id, title, body, type, is_read, created_at) SELECT id, ?, ?, "user", 0, ? FROM users WHERE role = "admin"');
            $st->execute(['طلب تسجيل جديد', $saved['name'] . ' يطلب الانضمام للمنصة.', today()]);
            $saved = ['id' => $saved['id'], 'name' => $saved['name']];   // الزائر لا يحتاج باقي البيانات
        }
        /* تذكرة دعم جديدة: ننبّه المديرين */
        if ($table === 'supportTickets' && ($me['role'] ?? '') !== 'admin') {
            $st = db()->prepare('INSERT INTO notifications (user_id, title, body, type, is_read, created_at) SELECT id, ?, ?, "user", 0, ? FROM users WHERE role = "admin"');
            $st->execute(['تذكرة دعم جديدة', $me['name'] . ': ' . $saved['subject'], today()]);
        }
        $pdo->commit();
        json_out(['row' => $saved]);
    }
    if ($action === 'update') {
        $saved = update_row($table, $id, $row);
        $pdo->commit();
        json_out(['row' => $saved]);
    }
    delete_row($table, $id);
    $pdo->commit();
    json_out(['ok' => true]);
} catch (PDOException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    /* أشهر الأخطاء: قيمة مكررة أو مرجع غير موجود */
    fail($e->getCode() === '23000' ? 'تعذّر الحفظ: البيانات مكررة أو مرتبطة بعنصر غير موجود' : 'خطأ في قاعدة البيانات', 400);
}
