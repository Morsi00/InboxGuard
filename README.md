# PhishGuard AI

1. ملفات الواجهة موجودة في `static/`
2. `pip install -r requirements.txt`
3. `python app.py`
4. افتح http://127.0.0.1:5000

الموديلات في `models/`: حط كود التحميل والتنبؤ مكان الكود الوهمي مع الحفاظ على دالة `predict(subject, body)`.


## ربط Gmail

البرنامج بيجرب Gmail الأول، ولو منفعش بيقرا من `emails.json`.

1. في Google Cloud Console (نفس مشروع `API GMAIL.json`): فعّل **Gmail API**.
2. في شاشة OAuth consent ضيف إيميلك في **Test users**.
3. شغّل `python app.py` ووافق في المتصفح (أول مرة بس، وبعدها بيتحفظ `token.json`).

لو المشروع في وضع Testing، Google بتلغي التوكن كل 7 أيام وهيطلب الموافقة تاني.
ماترفعش `API GMAIL.json` ولا `token.json` على GitHub.
