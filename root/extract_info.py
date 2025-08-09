import re
from datetime import datetime

def extract_amount(text):
    matches = re.findall(r'(?:₹|\$)?\s?(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)', text)
    if matches:
        max_amount = max(float(m.replace(",", "") ) for m in matches)
        return f"{max_amount:.2f}"  # Return plain number string without ₹ or $
    return "0.00"

def extract_vendor(text):
    lines = text.strip().split("\n")
    for line in lines:
        if any(keyword in line.lower() for keyword in ["store", "shop", "market", "mart", "bazaar", "restaurant"]):
            return line.strip()
    return lines[0].strip() if lines else "..."

def extract_date(text):
    date_patterns = [
        r"\b\d{2}/\d{2}/\d{4}\b",
        r"\b\d{4}-\d{2}-\d{2}\b",
        r"\b\d{2}-\d{2}-\d{4}\b",
        r"\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},\s+\d{4}\b",
    ]
    
    for pattern in date_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            try:
                if '/' in match.group():
                    return datetime.strptime(match.group(), "%d/%m/%Y").strftime("%d %b %Y")
                elif '-' in match.group() and len(match.group().split('-')[0]) == 4:
                    return datetime.strptime(match.group(), "%Y-%m-%d").strftime("%d %b %Y")
                elif '-' in match.group():
                    return datetime.strptime(match.group(), "%d-%m-%Y").strftime("%d %b %Y")
                else:
                    return datetime.strptime(match.group(), "%b %d, %Y").strftime("%d %b %Y")
            except ValueError:
                return match.group()
    return "Unknown Date"

def extract_category(text):
    categories = {
        "Grocery": ["grocery", "rice", "wheat", "sugar", "vegetables", "fruits", "dairy", "supermart"],
        "Food": ["burger", "pizza", "restaurant", "food", "meal", "coffee", "cafe"],
        "Electronics": ["phone", "laptop", "charger", "electronics", "gadgets", "television"],
        "Clothing": ["shirt", "jeans", "clothing", "fashion", "apparel", "jacket", "dress"],
        "Pharmacy": ["pharmacy", "medicine", "tablet", "pills", "prescription"],
        "Travel": ["travel", "flight", "hotel", "cab", "bus", "train", "uber"],
        "Utilities": ["electricity", "water", "internet", "utility"],
        "Fuel": ["petrol", "diesel", "fuel", "gas station"],
        "Books": ["book", "bookstore", "novel", "magazine"],
        "Entertainment": ["movie", "ticket", "cinema", "concert"],
    }
    
    for category, keywords in categories.items():
        if any(keyword in text.lower() for keyword in keywords):
            return category
    
    return "Miscellaneous"
