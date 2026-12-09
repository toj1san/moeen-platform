<?php
/* ==========================================================
   تصحيح الاختبار على الخادم
   ----------------------------------------------------------
   المتصفح يرسل اختيارات الطالب فقط:
     { "examId": 2, "answers": [1, 2, 0] }   (رقم الخيار لكل سؤال، يبدأ من 0)
   والخادم:
     1) يقرأ الإجابات الصحيحة من جدول questions (لا تصل للمتصفح قبل التسليم)
     2) يحسب الدرجة بنفسه
     3) يحفظ النتيجة في exam_results وينبّه ولي الأمر
     4) يرجع الدرجة والإجابات الصحيحة لعرض التصحيح للطالب
   ========================================================== */
require_once __DIR__ . '/lib.php';

$in = read_json();
$me = current_user();
if (($me['role'] ?? '') !== 'student') fail('الاختبارات للطلاب فقط', 403);

$exam = find_row('exams', (int) ($in['examId'] ?? 0));
if (!$exam) fail('الاختبار غير موجود', 404);
if ($exam['grade'] !== ($me['grade'] ?? null)) fail('هذا الاختبار ليس لصفّك الدراسي', 403);

$questions = $exam['questions'];
$answers = array_values((array) ($in['answers'] ?? []));
if (!$questions) fail('لا توجد أسئلة في هذا الاختبار');
if (count($answers) !== count($questions)) fail('أجب عن جميع الأسئلة');

/* المقارنة وحساب الدرجة */
$correct = 0;
$key = [];
foreach ($questions as $i => $q) {
    $key[] = $q['answer'];
    if ((int) $answers[$i] === $q['answer']) $correct++;
}
$score = (int) round($correct / count($questions) * 100);

/* حفظ النتيجة */
$result = insert_row('examResults', ['studentId' => $me['id'], 'examId' => $exam['id'], 'score' => $score, 'date' => today()]);

/* تنبيه كل ولي أمر مرتبط بالطالب */
$st = db()->prepare('INSERT INTO notifications (user_id, title, body, type, is_read, created_at)
                     SELECT parent_id, ?, ?, "exam", 0, ? FROM parent_children WHERE student_id = ?');
$st->execute(['نتيجة اختبار', "{$me['name']} حصل على {$score}% في اختبار {$exam['title']}.", today(), $me['id']]);

json_out([
    'score' => $score,
    'correct' => $correct,
    'total' => count($questions),
    'key' => $key,          // الإجابات الصحيحة: تُرسل بعد التسليم فقط لعرض التصحيح
    'result' => $result,
]);
