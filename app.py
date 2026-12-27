import html, json, queue, re, threading, time, unicodedata, uuid
from datetime import datetime
from functools import lru_cache
from pathlib import Path

import joblib
import nltk
from nltk import pos_tag
from nltk.corpus import stopwords, wordnet
from nltk.stem import WordNetLemmatizer
from flask import Flask, Response, abort, jsonify, request

import gmail_source
import html_text

BASE = Path(__file__).parent
DB = BASE / "emails.json"
lock = threading.Lock()

GMAIL_LIMIT = 5   # عدد الرسايل اللي بنجيبها من Gmail
GMAIL_REFRESH = 30  # كل كام ثانية نشوف الجديد
# None = شغالين من emails.json. غير كده دي رسايل Gmail (في الذاكرة بس، مش بتتكتب على الجهاز)
gmail_emails = None

# أسماء الموديل الجديد -> نفس الأسماء القديمة
ID_TO_CATEGORY = {
    "forum": "Forum", "promotions": "Promotions", "social_media": "Social Media",
    "updates": "Updates", "verify_code": "Verify Code",
}
MODEL_PATH_CATEGORY = BASE / "models" / "category_model.joblib"
MODEL_PATH_SAFETY = BASE / "models" / "safety_model.joblib"

# Load each model independently so one missing file does not disable the other.
MODEL = None
SAFETY_MODEL = None
CATEGORY_LABELS = {}  # رقم -> اسم التصنيف

try:
    saved = joblib.load(MODEL_PATH_CATEGORY)  # dict فيه الموديل وأسماء التصنيفات
    MODEL, CATEGORY_LABELS = saved["model"], saved["labels"]
    print(f"✅ Category model loaded: {MODEL_PATH_CATEGORY.name}")
except Exception as e:
    print(f"❌ Category model loading error: {e}")

try:
    SAFETY_MODEL = joblib.load(MODEL_PATH_SAFETY)
    print(f"✅ Safety model loaded: {MODEL_PATH_SAFETY.name}")
except Exception as e:
    print(f"❌ Safety model loading error: {e}")


# ---------- أدوات التنظيف ----------
for pkg in ["stopwords", "wordnet", "omw-1.4", "averaged_perceptron_tagger", "averaged_perceptron_tagger_eng"]:
    nltk.download(pkg, quiet=True)
wordnet.ensure_loaded()  # نحمّله مرة واحدة قبل ما الـ threads تشتغل

INVISIBLE = re.compile(r"[\u200b-\u200f\u202a-\u202e\u2060\ufeff]")
# Words such as "your" and "now" are kept: they matter in phishing messages
STOP_WORDS = set(stopwords.words("english")) - {"you", "your", "not", "no", "now"}
CATEGORY_STOP_WORDS = STOP_WORDS - {"off"}  # زي نوتبوك التصنيف
lemmatize = lru_cache(maxsize=200000)(WordNetLemmatizer().lemmatize)


# ---------- المشترك ----------
def clean_common(text):
    """الحاجات اللي الموديلين محتاجينها."""
    text = html.unescape(str(text or ""))
    text = unicodedata.normalize("NFKC", text)
    text = INVISIBLE.sub("", text).lower()
    return " ".join(text.split())


def tokenize(text, stop_words):
    """الخطوات الأخيرة المشتركة في النوتبوكين."""
    text = re.sub(r"\S+@\S+", " emailtoken ", text)
    text = re.sub(r"\d+", " numtoken ", text)
    text = text.replace("!", " exclamationtoken ").replace("$", " moneytoken ")
    tokens = re.findall(r"[a-z]{2,30}", text)
    return " ".join(
        lemmatize(word, {"J": "a", "V": "v", "R": "r"}.get(tag[0], "n"))
        for word, tag in pos_tag(tokens) if word not in stop_words)


# ---------- موديل الأمان ----------
def clean_safety_text(text):
    """بياخد نص عدى على clean_common."""
    text = text[:20000]
    text = re.sub(r"<[^<>]{0,500}>", " ", text)                                # HTML
    text = re.sub(r"(https?\s?:\s?/\s?/|www\s?\.)\s?\S+", " urltoken ", text)   # links, also "http : / /"
    return tokenize(text, STOP_WORDS)


def predict_safety(text):
    """بيرجع safe أو phishing."""
    text = clean_safety_text(clean_common(text))
    if not text:
        return "error"
    return "phishing" if SAFETY_MODEL.predict([text])[0] == 1 else "safe"


# ---------- موديل التصنيف ----------
def predict_category(text):
    """بيرجع اسم التصنيف، أو Unknown لو الموديل مش متأكد."""
    if MODEL is None:
        return "Unknown"

    text = tokenize(re.sub(r"\{\w+\}", " ", text), CATEGORY_STOP_WORDS)
    if len(text.split()) < 3:
        return "Unknown"

    scores = MODEL.decision_function([text])[0]  # درجة لكل تصنيف
    best = scores.argmax()
    if scores[best] < 0:
        return "Unknown"
    return ID_TO_CATEGORY[CATEGORY_LABELS[MODEL.classes_[best]]]


# ---------- السيرفر ----------
app = Flask(__name__)
subscribers = set()  # طابور لكل صفحة فاتحة اتصال


def publish(email):  # لازم تتنادى وإنت ماسك الـ lock
    for q in subscribers:
        q.put(present(email))


def present(email):
    """نسخة للعرض: كلام مقروء بدل كود HTML، والروابط لوحدها."""
    text, links = html_text.extract(email["body"])
    raw = email["body"] if html_text.IS_HTML.search(email["body"]) else None
    status = str(email.get("status", "")).lower()  # رسايل قديمة اتحفظت "Safe"
    return {**email, "status": status, "body": text, "links": links, "html": raw}  # html: للعرض زي Gmail


def load_local():
    return json.loads(DB.read_text(encoding="utf-8")) if DB.exists() else []


def save_local(emails):
    DB.write_text(json.dumps(emails, ensure_ascii=False, indent=2), encoding="utf-8")


def load():  # لازم تتنادى وإنت ماسك الـ lock
    return load_local() if gmail_emails is None else gmail_emails


def update(email_id, **fields):
    with lock:
        local = load_local()
        match = next((e for e in local if e["id"] == email_id), None)
        if match:  # رسالة اتكتبت من Compose أو من الملف
            match.update(fields)
            save_local(local)
        if gmail_emails is not None:
            match = next((e for e in gmail_emails if e["id"] == email_id), None)
            if match:
                match.update(fields)
        if match:
            publish(dict(match))


def find(email_id):
    with lock:
        return next((dict(e) for e in load() if e["id"] == email_id), None) or abort(404)


def analyze(email_id, subject, body):
    time.sleep(2)  # عشان تظهر حالة Analyzing (احذفها بعدين)
    try:
        start = time.perf_counter()
        text, links = html_text.extract(body)

        text = clean_common(text)
        links = [clean_common(link) for link in links]

        status = predict_safety(" ".join([text, *links]))  # الأمان بيشوف الروابط كمان
        category = predict_category(text)

        ms = round((time.perf_counter() - start) * 1000, 2)
        update(
            email_id,
            status=status,
            category=category,
            time_ms=ms,
        )
    except Exception:
        app.logger.exception("Model analysis failed")
        update(email_id, status="error", category="Unknown")


def start_analysis(email):
    threading.Thread(target=analyze, args=(email["id"], email["subject"], email["body"]), daemon=True).start()


# ---------- Gmail ----------
def new_analysis():
    return {
        "status": "analyzing",
        "category": None,
        "time_ms": None,
        "safety_model": MODEL_PATH_SAFETY.name,
        "category_model": MODEL_PATH_CATEGORY.name,
    }


def pull_gmail(service):
    """بيضيف الرسايل الجديدة بس ويبعتها للتحليل."""
    global gmail_emails
    with lock:
        known = {e["id"] for e in gmail_emails or []}
    new = []
    for msg_id in gmail_source.list_ids(service, GMAIL_LIMIT):
        if msg_id in known:
            continue
        try:
            email = gmail_source.fetch(service, msg_id)
            new.append({**email, **new_analysis()})
        except Exception:
            app.logger.exception("could not read message %s", msg_id)
    with lock:
        gmail_emails = new + (gmail_emails or [])
        for email in reversed(new):  # الأقدم الأول علشان الأحدث يطلع فوق
            publish(dict(email))
    for email in new:
        start_analysis(email)


def watch_gmail(service):
    while True:
        time.sleep(GMAIL_REFRESH)
        try:
            pull_gmail(service)
        except Exception as e:  # النت قطع مثلاً: نسيب اللي معانا ونحاول تاني
            print(f"⚠️ Gmail refresh failed: {e}")


def init_source():
    """نجرب Gmail الأول، ولو منفعش نشتغل من emails.json."""
    try:
        service = gmail_source.connect()
        pull_gmail(service)
    except Exception as e:
        print(f"⚠️ Gmail unavailable, using emails.json instead: {type(e).__name__}: {e}")
        return
    print(f"✅ Loaded {len(gmail_emails)} emails from Gmail.")
    threading.Thread(target=watch_gmail, args=(service,), daemon=True).start()


# ---------- الصفحات ----------
# كل الروابط بترجع نفس الهيكل، و app.js بيحمّل محتوى الصفحة من static/pages
@app.get("/")
@app.get("/compose")
@app.get("/dashboard")
@app.get("/sent")
@app.get("/threats")
@app.get("/models")
@app.get("/settings")
@app.get("/email/<email_id>")
def shell(email_id=None):
    return app.send_static_file("index.html")


# ---------- API ----------
@app.get("/api/emails")
def list_emails():
    with lock:
        return jsonify([present(e) for e in load()])


@app.get("/api/stream")
def stream():
    q = queue.Queue()
    with lock:
        subscribers.add(q)

    def events():
        try:
            yield "retry: 2000\n\n"
            while True:
                try:
                    yield f"data: {json.dumps(q.get(timeout=15))}\n\n"
                except queue.Empty:
                    yield ": ping\n\n"  # يحافظ على الاتصال
        finally:
            with lock:
                subscribers.discard(q)

    return Response(events(), mimetype="text/event-stream",
                    headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.post("/api/emails")
def send_email():
    data = request.get_json(silent=True) or {}
    to = data.get("to") or []
    subject = str(data.get("subject", "")).strip()
    body = str(data.get("body", "")).strip()
    if not to or not (subject or body):
        return jsonify(error="Add a recipient and a subject or message."), 400
    email = {
        "id": uuid.uuid4().hex[:8], "sender": str(data.get("from", "")), "to": to,
        "subject": subject or "(No subject)", "body": body,
        "date": datetime.now().strftime("%b %d, %Y, %I:%M %p"),
        **new_analysis(),
    }
    with lock:
        save_local([email] + load_local())
        if gmail_emails is not None:
            gmail_emails.insert(0, dict(email))
        publish(dict(email))
    start_analysis(email)
    return jsonify(email), 201


@app.get("/api/emails/<email_id>")
def get_email(email_id):
    return jsonify(present(find(email_id)))


@app.post("/api/emails/<email_id>/analyze")
def rerun(email_id):
    email = find(email_id)
    update(email_id, status="analyzing")
    start_analysis(email)
    return jsonify(ok=True), 202


if __name__ == "__main__":
    print(f"PhishGuard v3 (HTML view) - {BASE.resolve()}")  # علشان تتأكد إنت مشغل أنهي نسخة
    init_source()
    # من غير reloader علشان مايفتحش تسجيل دخول Google مرتين
    app.run(debug=True, use_reloader=False)