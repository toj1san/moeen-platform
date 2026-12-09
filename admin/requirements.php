<?php
/* صفحة محمية: لا تفتح إلا لحساب من نوع admin (التصميم في requirements.html) */
require __DIR__ . '/../api/page.php';
render_page('admin', __DIR__ . '/requirements.html');
