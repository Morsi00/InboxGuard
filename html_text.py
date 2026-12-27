"""بيقرا كود HTML ويطلّع منه الكلام اللي المستخدم بيشوفه، والروابط اللي وراه."""
import re
from html.parser import HTMLParser

IS_HTML = re.compile(r"<(!doctype|html|head|body|meta|style|div|p|br|table|tr|td|a|span|img|font|h[1-6]|ul|ol|li|b|strong|center)(?=[\s/>])[^<>]*>", re.I)
SKIP = {"script", "style", "title", "template", "noscript"}
BLOCK = {"p", "div", "br", "tr", "li", "table", "ul", "ol", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "hr"}
INVISIBLE = re.compile(r"[\u00ad\u034f\u200b-\u200f\u202a-\u202e\u2060\ufeff]")


URL = re.compile(r"""https?://[^\s<>"')\]]+""", re.I)


class _Reader(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts, self.links, self.skipping = [], [], 0

    def handle_starttag(self, tag, attrs):
        if tag in SKIP:
            self.skipping += 1
        elif tag in BLOCK:
            self.parts.append("\n")
        elif tag == "td":
            self.parts.append(" ")
        if tag == "a":
            href = (dict(attrs).get("href") or "").strip()
            if href.lower().startswith(("http://", "https://")) and href not in self.links:
                self.links.append(href)

    def handle_endtag(self, tag):
        if tag in SKIP:
            self.skipping = max(0, self.skipping - 1)
        elif tag in BLOCK:
            self.parts.append("\n")

    def handle_data(self, data):
        if not self.skipping:
            self.parts.append(re.sub(r"\s+", " ", data))


def extract(body):
    """بيرجع (النص المقروء، الروابط)."""
    text, links = body or "", []
    if IS_HTML.search(text):
        reader = _Reader()
        reader.feed(text)
        reader.close()
        text, links = "".join(reader.parts), reader.links

    # الروابط الطويلة المكتوبة وسط الكلام بتتنقل لقايمة الروابط (حتى في الرسايل العادية)
    for url in URL.findall(text):
        url = url.rstrip(".,;:!?")
        if url not in links:
            links.append(url)
    text = INVISIBLE.sub("", URL.sub("", text))
    lines = (" ".join(line.split()) for line in text.split("\n"))
    return "\n".join(line for line in lines if line), links
