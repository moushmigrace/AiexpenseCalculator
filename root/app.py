from flask import Flask, request, jsonify
import pytesseract
from PIL import Image
from flask_cors import CORS
from extract_info import extract_vendor, extract_amount, extract_date, extract_category
from datetime import datetime

pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

app = Flask(__name__)
CORS(app)

@app.route('/')
def home():
    return "Hello, Flask is working!"

@app.route("/ocr", methods=["POST"])
def ocr_image():
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files["file"]
    image = Image.open(file.stream)

    text = pytesseract.image_to_string(image)

    vendor = extract_vendor(text)

    raw_amount = extract_amount(text)
    print(f"Raw amount extracted: {raw_amount!r}")
    try:
        # Clean and convert amount string to float
        clean_amount_str = raw_amount.replace('₹', '').replace('$', '').replace(',', '').strip()
        amount = float(clean_amount_str)
    except (ValueError, AttributeError):
        amount = None

    raw_date = extract_date(text)
    try:
        date_obj = datetime.strptime(raw_date, "%d %b %Y")
        date = date_obj.strftime("%Y-%m-%d")
    except (ValueError, TypeError):
        date = raw_date

    category = extract_category(text)

    print("\n=== OCR Extracted Details ===")
    print(f"Vendor   : {vendor}")
    print(f"Amount   : {amount}")
    print(f"Date     : {date}")
    print(f"Category : {category}")
    print("=============================\n")

    return jsonify({
        "vendor": vendor,
        "amount": amount,
        "expense_date": date,
        "category": category
    })

if __name__ == "__main__":
    app.run(debug=True)
