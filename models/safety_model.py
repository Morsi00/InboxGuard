# موديل وهمي: بدّل محتوى predict بالموديل المدرب
MODEL_NAME = "Dummy-Safety-Model"

def predict(subject: str, body: str) -> str:
    return ""      # القيم المتوقعة: "safe" أو "phishing"
