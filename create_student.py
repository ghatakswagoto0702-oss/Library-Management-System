from pymongo import MongoClient
from werkzeug.security import generate_password_hash

client = MongoClient("mongodb://localhost:27017/", serverSelectionTimeoutMS=5000)

db = client["library_management"]
students = db["students"]

students.update_one(
    {"student_id": "STU-2026-0421"},
    {
        "$set": {
            "student_id": "STU-2026-0421",
            "name": "Test Student",
            "password_hash": generate_password_hash("password123"),
            "active": True
        }
    },
    upsert=True
)

print("Student account created successfully!")

client.close()
