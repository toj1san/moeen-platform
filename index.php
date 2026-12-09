<?php
/* الصفحة الرئيسية من الخادم: نفس index.html مع بيانات قاعدة البيانات */
require __DIR__ . '/api/page.php';
render_page(null, __DIR__ . '/index.html');
