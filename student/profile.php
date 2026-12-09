<?php
/* صفحة محمية: لا تفتح إلا لحساب من نوع student (التصميم في profile.html) */
require __DIR__ . '/../api/page.php';
render_page('student', __DIR__ . '/profile.html');
