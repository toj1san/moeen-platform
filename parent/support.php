<?php
/* صفحة محمية: لا تفتح إلا لحساب من نوع parent (التصميم في support.html) */
require __DIR__ . '/../api/page.php';
render_page('parent', __DIR__ . '/support.html');
