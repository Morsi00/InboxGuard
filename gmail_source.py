"""قراءة الإيميلات من Gmail API (قراءة بس، مفيش إرسال ولا مسح)."""
import base64
from datetime import datetime
from email.header import decode_header, make_header
from email.message import Message
from email.utils import getaddresses, parseaddr
from pathlib import Path

BASE = Path(__file__).parent
CREDENTIALS = BASE / "API GMAIL.json"
TOKEN = BASE / "token.json"  # بيتعمل لوحده بعد أول موافقة
SCOPES = ["https://www.googleapis.com/auth/gmail.readonly"]


def connect():
    """بيرجع service جاهز، أو بيرمي Exception لو مقدرش."""
    # الـ import هنا علشان لو المكتبات مش متسطبة نرجع لـ emails.json بدل ما البرنامج يقع
    from google.auth.exceptions import RefreshError
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow
    from googleapiclient.discovery import build

    creds = Credentials.from_authorized_user_file(TOKEN, SCOPES) if TOKEN.exists() else None
    if creds and not creds.valid and creds.refresh_token:
        try:
            creds.refresh(Request())
        except RefreshError:  # التوكن انتهى أو اتلغى: نطلب موافقة من جديد
            creds = None
    if not creds or not creds.valid:
        flow = InstalledAppFlow.from_client_secrets_file(str(CREDENTIALS), SCOPES)
        # لو محدش وافق خلال دقيقتين نكمل بالملف المحلي
        creds = flow.run_local_server(port=0, timeout_seconds=120)
    TOKEN.write_text(creds.to_json(), encoding="utf-8")
    return build("gmail", "v1", credentials=creds, cache_discovery=False)


def list_ids(service, limit):
    """أرقام آخر رسايل في الـ Inbox، الأحدث الأول."""
    res = service.users().messages().list(userId="me", labelIds=["INBOX"], maxResults=limit).execute()
    return [m["id"] for m in res.get("messages", [])]


def _header(value):
    try:
        return str(make_header(decode_header(value)))
    except Exception:
        return value


def _decode(service, msg_id, part, headers):
    body = part.get("body", {})
    data = body.get("data")
    if not data and body.get("attachmentId"):  # النص الكبير بيتجاب لوحده
        data = service.users().messages().attachments().get(
            userId="me", messageId=msg_id, id=body["attachmentId"]).execute().get("data")
    if not data:
        return ""
    raw = base64.urlsafe_b64decode(data + "=" * (-len(data) % 4))
    info = Message()
    info["content-type"] = headers.get("content-type", "text/plain")
    try:
        return raw.decode(info.get_content_charset() or "utf-8", errors="replace")
    except LookupError:
        return raw.decode("utf-8", errors="replace")


def _collect(service, msg_id, part, found):
    """بيلف على أجزاء الرسالة ويجمع النص العادي والـ HTML (من غير المرفقات)."""
    mime = part.get("mimeType", "")
    if mime in ("text/plain", "text/html") and not part.get("filename"):
        headers = {h["name"].lower(): h["value"] for h in part.get("headers", [])}
        found.setdefault(mime, []).append(_decode(service, msg_id, part, headers))
    for child in part.get("parts", []):
        _collect(service, msg_id, child, found)


def fetch(service, msg_id):
    msg = service.users().messages().get(userId="me", id=msg_id, format="full").execute()
    payload = msg["payload"]
    headers = {h["name"].lower(): h["value"] for h in payload.get("headers", [])}
    found = {}
    _collect(service, msg_id, payload, found)
    # الـ HTML أولى: فيه الروابط الحقيقية المستخبية ورا الكلام، ودي مهمة في كشف التصيد
    # بنحفظ الكود زي ما هو، و html_text.py هو اللي بيقراه وقت العرض والتحليل
    body = "\n".join(found.get("text/html") or found.get("text/plain") or []).strip() or msg.get("snippet", "")
    sender = _header(headers.get("from", ""))
    return {
        "id": msg_id,
        "sender": parseaddr(sender)[1] or sender,
        "to": [a for _, a in getaddresses([_header(headers.get("to", ""))]) if a],
        "subject": _header(headers.get("subject", "")) or "(No subject)",
        "body": body,
        "date": datetime.fromtimestamp(int(msg["internalDate"]) / 1000).strftime("%b %d, %Y, %I:%M %p"),
    }
