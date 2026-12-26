from flask import Flask, render_template, request, jsonify
import sqlite3
import os
import math
from contextlib import contextmanager

app = Flask(__name__)

DB_PATH = os.path.join("data", "bolodukaan.db")


# ---------------- DATABASE ----------------


@contextmanager
def get_db():
    database_dir = os.path.dirname(DB_PATH)
    if database_dir:
        os.makedirs(database_dir, exist_ok=True)

    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")

    try:
        yield conn
        conn.commit()
    except BaseException:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    with get_db() as conn:

        conn.execute("""
            CREATE TABLE IF NOT EXISTS customers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL COLLATE NOCASE UNIQUE,
                phone TEXT DEFAULT '',
                balance REAL NOT NULL DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_id INTEGER NOT NULL,
                type TEXT NOT NULL,
                amount REAL NOT NULL,
                note TEXT DEFAULT '',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(customer_id) REFERENCES customers(id)
            )
        """)

        # Migration: add voice_name to existing databases
        columns = [
            row["name"]
            for row in conn.execute("PRAGMA table_info(customers)").fetchall()
        ]

        if "voice_name" not in columns:
            conn.execute("""
                ALTER TABLE customers
                ADD COLUMN voice_name TEXT DEFAULT ''
            """)


# ---------------- HOME ----------------


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/health")
def health():
    return jsonify({"status": "ok", "app": "BoloDukaan"})


# ---------------- SUMMARY ----------------


@app.route("/api/summary")
def summary():
    with get_db() as conn:
        result = conn.execute("""
            SELECT COUNT(*) AS total_customers,
                   COALESCE(SUM(balance), 0) AS total_udhaar
            FROM customers
        """).fetchone()

    return jsonify(dict(result))


# ---------------- CUSTOMERS ----------------


@app.route("/api/customers", methods=["GET"])
def get_customers():
    with get_db() as conn:
        rows = conn.execute("""
            SELECT * FROM customers
            ORDER BY name
        """).fetchall()

    return jsonify([dict(row) for row in rows])


@app.route("/api/customers", methods=["POST"])
def add_customer():
    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    phone = str(data.get("phone", "")).strip()
    voice_name = str(data.get("voice_name", "")).strip()

    if not name:
        return jsonify({"error": "Customer name is required"}), 400

    try:
        with get_db() as conn:
            cursor = conn.execute(
                """
                INSERT INTO customers (name, phone, voice_name)
                VALUES (?, ?, ?)
            """,
                (name, phone, voice_name),
            )

            customer_id = cursor.lastrowid

        return (
            jsonify({"message": "Customer added successfully", "id": customer_id}),
            201,
        )

    except sqlite3.IntegrityError:
        return jsonify({"error": "Customer already exists"}), 409


# UPDATE CUSTOMER VOICE NAME
@app.route("/api/customers/<int:customer_id>", methods=["PATCH"])
def update_customer(customer_id):
    data = request.get_json(silent=True) or {}

    voice_name = str(data.get("voice_name", "")).strip()

    with get_db() as conn:
        customer = conn.execute(
            """
            SELECT id FROM customers
            WHERE id = ?
        """,
            (customer_id,),
        ).fetchone()

        if customer is None:
            return jsonify({"error": "Customer not found"}), 404

        conn.execute(
            """
            UPDATE customers
            SET voice_name = ?
            WHERE id = ?
        """,
            (voice_name, customer_id),
        )

    return jsonify(
        {"message": "Voice name updated successfully", "voice_name": voice_name}
    )


# DELETE CUSTOMER
@app.route("/api/customers/<int:customer_id>", methods=["DELETE"])
def delete_customer(customer_id):
    with get_db() as conn:

        customer = conn.execute(
            """
            SELECT * FROM customers
            WHERE id = ?
        """,
            (customer_id,),
        ).fetchone()

        if customer is None:
            return jsonify({"error": "Customer not found"}), 404

        history = conn.execute(
            """
            SELECT COUNT(*) AS total
            FROM transactions
            WHERE customer_id = ?
        """,
            (customer_id,),
        ).fetchone()["total"]

        if history > 0 or customer["balance"] != 0:
            return (
                jsonify(
                    {
                        "error": "Cannot delete customer with transaction history or outstanding balance"
                    }
                ),
                400,
            )

        conn.execute(
            """
            DELETE FROM customers
            WHERE id = ?
        """,
            (customer_id,),
        )

    return jsonify({"message": "Customer deleted successfully"})


# ---------------- TRANSACTIONS ----------------


def record_transaction(data, transaction_type):
    data = data or {}

    name = str(data.get("name", "")).strip()
    raw_amount = data.get("amount", 0)

    if isinstance(raw_amount, bool):
        return jsonify({"error": "Invalid amount"}), 400

    try:
        amount = float(raw_amount)
    except (ValueError, TypeError):
        return jsonify({"error": "Invalid amount"}), 400

    if (
        transaction_type not in {"udhaar", "repayment"}
        or not name
        or not math.isfinite(amount)
        or not 0 < amount <= 10000000
    ):
        return jsonify({"error": "Enter a valid name and amount"}), 400

    with get_db() as conn:
        customer = conn.execute(
            """
            SELECT id, name, balance FROM customers
            WHERE name = ? COLLATE NOCASE
            """,
            (name,),
        ).fetchone()

        if customer is None:
            return jsonify({"error": "Customer not found"}), 404

        if transaction_type == "repayment":
            # Put the balance check in the UPDATE predicate. This makes the
            # check-and-decrement one atomic database operation and prevents
            # concurrent repayments from taking the balance below zero.
            cursor = conn.execute(
                """
                UPDATE customers
                SET balance = balance - ?
                WHERE id = ? AND balance >= ?
                """,
                (amount, customer["id"], amount),
            )
            if cursor.rowcount != 1:
                return (
                    jsonify({"error": "Repayment exceeds outstanding balance"}),
                    400,
                )
        else:
            conn.execute(
                """
                UPDATE customers
                SET balance = balance + ?
                WHERE id = ?
                """,
                (amount, customer["id"]),
            )

        conn.execute(
            """
            INSERT INTO transactions
            (customer_id, type, amount, note)
            VALUES (?, ?, ?, ?)
            """,
            (
                customer["id"],
                transaction_type,
                amount,
                str(data.get("note", "")).strip(),
            ),
        )

    return jsonify(
        {
            "message": "Transaction recorded successfully",
            "customer": customer["name"],
            "amount": amount,
            "type": transaction_type,
        }
    )

@app.route("/api/udhaar", methods=["POST"])
def add_udhaar():
    return record_transaction(request.get_json(silent=True), "udhaar")


@app.route("/api/repayment", methods=["POST"])
def add_repayment():
    return record_transaction(request.get_json(silent=True), "repayment")


# ---------------- TRANSACTION HISTORY ----------------


@app.route("/api/transactions")
def get_transactions():
    with get_db() as conn:
        rows = conn.execute("""
            SELECT t.*, c.name AS customer_name
            FROM transactions t
            JOIN customers c ON c.id = t.customer_id
            ORDER BY t.created_at DESC, t.id DESC
            LIMIT 100
        """).fetchall()

    return jsonify([dict(row) for row in rows])


# ---------------- START APPLICATION ----------------

init_db()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=3000, debug=False)
