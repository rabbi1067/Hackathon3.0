-- Shared guidance only. Flyway runs this once, so removed notices stay removed.
INSERT INTO exam_notices (title, body, exam_level, published)
SELECT title, body, 'ALL', TRUE
FROM (VALUES
  ('পরীক্ষার আবেদন শুরুর আগে', 'পরীক্ষার নাম, বিষয়, তারিখ, সময় ও কেন্দ্রের তথ্য প্রস্তুত রাখুন। জমা দেওয়ার আগে সব তথ্য মিলিয়ে নিন।'),
  ('শ্রুতিলেখক হিসেবে শুরু করুন', 'প্রোফাইলে শ্রেণি ও বিষয় যাচাই করুন। অনুরোধ গ্রহণের আগে পরীক্ষার সময় আপনার অন্য কোনো দায়িত্ব আছে কি না দেখুন।'),
  ('অ্যাকাউন্টের নিরাপত্তা', 'পাসওয়ার্ড ও সম্মতির ব্যক্তিগত লিংক কাউকে দেবেন না। শেয়ার করা ডিভাইস ব্যবহার শেষে সাইন আউট করুন।')
) AS guidance(title, body)
WHERE NOT EXISTS (SELECT 1 FROM exam_notices n WHERE n.title = guidance.title);
