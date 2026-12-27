# 🛡️ PhishGuard AI

A web app that displays your emails, scans them for phishing attempts and categorizes each message. It runs locally on your machine and can connect to your Gmail account.

![PhishGuard AI inbox](docs/inbox.png)

## 📑 Contents
- [Features](#-features)
- [Getting Started](#-getting-started)
- [Connecting Gmail](#-connecting-gmail)
- [Project Structure](#-project-structure)
- [Models](#-models)
- [Security and Privacy](#-security-and-privacy)
- [Troubleshooting](#-troubleshooting)

## ✨ Features
- **Phishing detection:** every email is marked `Safe` or `Phishing`, and suspicious ones are highlighted in red.
- **Automatic categorization:** for example `Social Media` and `Forum`, with `Unknown` for uncategorized emails.
- **Quick summary:** counts of safe emails and blocked phishing attempts.
- **Search and filters:** All / Safe / Phishing tabs, search by sender, subject or content, and a category filter.
- **Arabic and English** emails are both displayed.

### Interface
The sidebar has a **Compose Email** button and these sections:

`Dashboard` · `Inbox` · `Sent Emails` · `Threat Center` · `AI Models` · `Settings`

## 🚀 Getting Started

### Requirements
- Python 3 and `pip`
- A web browser
- A Google account and a Google Cloud project (optional, for Gmail)

### Installation
From the project folder:

```bash
# 1) Create a virtual environment (recommended)
python -m venv venv

# 2) Activate it
venv\Scripts\activate        # Windows
source venv/bin/activate     # Linux / macOS

# 3) Install the dependencies
pip install -r requirements.txt

# 4) Run the app
python app.py
```

Then open <http://127.0.0.1:5000>

## 📧 Connecting Gmail
The app tries to read from Gmail first. If that fails, it reads from `emails.json`.

1. In [Google Cloud Console](https://console.cloud.google.com/), select the project that `API GMAIL.json` belongs to.
2. Enable the **Gmail API**.
3. On the **OAuth consent** screen, add your email under **Test users**.
4. Run `python app.py` and grant access in the browser.

You only need to approve the first time. The token is then saved to `token.json`.

> ⚠️ While the project is in **Testing** mode, Google revokes the token every 7 days and you will need to approve again.

## 📁 Project Structure
```text
.
├── app.py              # Application entry point
├── gmail_source.py     # Gmail integration
├── html_text.py        # HTML-to-text handling
├── requirements.txt    # Dependencies
├── static/             # Frontend files
├── models/             # Models and prediction code
├── docs/               # Documentation images
├── emails.json         # Fallback emails when Gmail is unavailable
├── API GMAIL.json      # OAuth credentials (secret)
└── token.json          # Created after approval (secret)
```

## 🤖 Models
The detection and categorization models live in `models/` and are called through `predict(subject, body)`.

To swap in a different model, keep the same function name, parameters and return format.

## 🔒 Security and Privacy
Never push secrets or personal emails to GitHub. Add these to `.gitignore`:

```gitignore
API GMAIL.json
token.json
emails.json
venv/
__pycache__/
```

If a secret was already pushed, deleting the file is not enough: reset the Client Secret in Google Cloud.

## 🛠️ Troubleshooting
| Problem | Solution |
|---|---|
| Emails come from `emails.json` instead of Gmail | Check that `API GMAIL.json` exists and the Gmail API is enabled |
| Google blocks the sign-in | Add your email under **Test users** |
| Token expired | Delete `token.json` and run the app again |
| `ModuleNotFoundError` | Activate the virtual environment and run `pip install -r requirements.txt` |