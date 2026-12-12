from flask import Flask, request, jsonify, session, redirect, render_template
from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError
from werkzeug.security import check_password_hash, generate_password_hash
from datetime import timedelta
import os

app = Flask(__name__, static_folder="assets", static_url_path="/assets")

# Session configuration
app.secret_key = os.environ.get(
    "FLASK_SECRET_KEY",
    "change-this-to-a-random-secret-key"
)
app.permanent_session_lifetime = timedelta(hours=2)

# MongoDB connection
client = MongoClient(
    os.environ.get("MONGODB_URI", "mongodb://localhost:27017/"),
    serverSelectionTimeoutMS=10000
)

db = client["library_management"]
students = db["students"]

# Prevent duplicate Student ID and Email
students.create_index("student_id", unique=True)
students.create_index("email", unique=True, sparse=True)


@app.route("/")
def home():
    return redirect("/student-login")


@app.route("/student-login")
def student_login():
    return render_template("student-login.html")


# Registration page
@app.route("/student-register")
def student_register():
    return render_template("student-register.html")


# Student Registration API
@app.route("/api/student/register", methods=["POST"])
def student_register_api():

    data = request.get_json(silent=True) or {}

    student_id = str(data.get("student_id") or "").strip().upper()
    name = str(data.get("name") or "").strip()
    email = str(data.get("email") or "").strip().lower()
    phone = str(data.get("phone") or "").strip()
    department = str(data.get("department") or "").strip()
    semester = str(data.get("semester") or "").strip()
    password = str(data.get("password") or "")

    if not all([student_id, name, email, phone,
                department, semester, password]):
        return jsonify({
            "success": False,
            "message": "Please fill in all fields."
        }), 400

    if len(password) < 8:
        return jsonify({
            "success": False,
            "message": "Password must be at least 8 characters."
        }), 400

    if "@" not in email or "." not in email:
        return jsonify({
            "success": False,
            "message": "Please enter a valid email address."
        }), 400

    if students.find_one({
        "$or": [
            {"student_id": student_id},
            {"email": email}
        ]
    }):
        return jsonify({
            "success": False,
            "message": "Student ID or Email already registered."
        }), 409

    student = {
        "student_id": student_id,
        "name": name,
        "email": email,
        "phone": phone,
        "department": department,
        "semester": semester,
        "password_hash": generate_password_hash(password),
        "active": True
    }

    try:
        students.insert_one(student)
    except DuplicateKeyError:
        return jsonify({
            "success": False,
            "message": "Student ID or Email already registered."
        }), 409

    return jsonify({
        "success": True,
        "message": "Registration successful! You can now login."
    }), 201


# Student Login API
@app.route("/api/student/login", methods=["POST"])
def student_login_api():

    data = request.get_json(silent=True) or {}

    student_id = str(data.get("student_id") or "").strip().upper()
    password = str(data.get("password") or "")

    if not student_id or not password:
        return jsonify({
            "success": False,
            "message": "Please enter Student ID and Password."
        }), 400

    student = students.find_one({"student_id": student_id})

    if (
        not student
        or not student.get("password_hash")
        or not check_password_hash(student["password_hash"], password)
    ):
        return jsonify({
            "success": False,
            "message": "Invalid Student ID or Password."
        }), 401

    if student.get("active", True) is not True:
        return jsonify({
            "success": False,
            "message": "Your student account is inactive."
        }), 403

    session.clear()
    session.permanent = True
    session["student_id"] = student["student_id"]
    session["student_name"] = student.get("name", "Student")
    session["role"] = "student"

    return jsonify({
        "success": True,
        "message": "Login successful!",
        "redirect": "/student-dashboard"
    })


@app.route("/student-dashboard")
def student_dashboard():

    if session.get("role") != "student":
        return redirect("/student-login")

    student = students.find_one(
        {"student_id": session["student_id"]},
        {"_id": 0, "password_hash": 0}
    )

    if not student:
        session.clear()
        return redirect("/student-login")

    return render_template(
        "student-dashboard.html",
        student=student
    )


@app.route("/student-logout")
def student_logout():
    session.clear()
    return redirect("/student-login")


if __name__ == "__main__":
    app.run(debug=True, port=5000)
