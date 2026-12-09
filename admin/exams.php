<?php
/* صفحة محمية: لا تفتح إلا لحساب من نوع admin (التصميم في exams.html) */
require __DIR__ . '/../api/page.php';
render_page('admin', __DIR__ . '/exams.html');
