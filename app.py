"""
Smart Pharmacy System — Flask Backend API (Port 5000)
Implements First-Expiry-First-Out (FEFO) inventory management, user authentication,
auto-generated unique batch codes, and date-range / periodic sales reporting.
"""

import hashlib
import os
import re
from datetime import date, datetime
from flask import Flask, jsonify, request
from flask_cors import CORS
import mysql.connector
from mysql.connector import Error

app = Flask(__name__)
CORS(app)



def get_db_connection():
    """Create and return a MySQL database connection."""
    return mysql.connector.connect(
        host=os.environ.get("MYSQL_HOST", "127.0.0.1"),
        port=int(os.environ.get("MYSQL_PORT", "3307")),
        user=os.environ.get("MYSQL_USER", "root"),
        password=os.environ.get("MYSQL_PASSWORD", "ravi2007"),
        database=os.environ.get("MYSQL_DATABASE", "smart_pharmacy_db"),
    )


def hash_password(raw_password):
    """Hash passwords using SHA-256."""
    return hashlib.sha256(raw_password.encode("utf-8")).hexdigest()


def serialize_row(row):
    """Convert Decimal, date, and datetime fields to JSON-serializable values."""
    if not row:
        return row
    out = {}
    for key, val in row.items():
        if isinstance(val, (datetime, date)):
            out[key] = val.isoformat()
        elif hasattr(val, "is_finite"):
            out[key] = float(val)
        else:
            out[key] = val
    return out


def generate_next_batch_code(cursor, medicine_id, medicine_name):
    """Generate a unique non-repeating batch code for the specified medicine."""
    clean_prefix = re.sub(r"[^A-Za-z]", "", (medicine_name or "MED")).upper()[:3] or "MED"
    cursor.execute("SELECT batch_code FROM Batch WHERE medicine_id = %s", (medicine_id,))
    existing_for_med = {row["batch_code"] for row in cursor.fetchall()}

    cursor.execute("SELECT batch_code FROM Batch")
    all_existing = {row["batch_code"] for row in cursor.fetchall()}

    seq = len(existing_for_med) + 1
    while True:
        candidate = f"B-{clean_prefix}-{seq:03d}"
        if candidate not in all_existing:
            return candidate
        seq += 1


@app.route("/api/auth/register", methods=["POST"])
def register_user():
    """Register a new pharmacy account."""
    data = request.get_json(silent=True) or {}
    full_name = (data.get("full_name") or "").strip()
    username = (data.get("username") or "").strip()
    email = (data.get("email") or "").strip().lower()
    pharmacy_name = (data.get("pharmacy_name") or "Smart Pharmacy").strip()
    role = (data.get("role") or "Pharmacist").strip()
    password = data.get("password") or ""

    if not full_name or not username or not email or len(password) < 6:
        return jsonify({
            "error": "full_name, username, email, and a password of at least 6 characters are required"
        }), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT user_id FROM Users WHERE username = %s OR email = %s",
            (username, email),
        )
        if cursor.fetchone():
            return jsonify({"error": "An account with that username or email already exists"}), 409

        cursor.execute(
            """
            INSERT INTO Users (full_name, username, email, pharmacy_name, role, password_hash)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            (full_name, username, email, pharmacy_name, role, hash_password(password)),
        )
        conn.commit()
        return jsonify({
            "message": "Account created successfully",
            "user": {
                "user_id": cursor.lastrowid,
                "full_name": full_name,
                "username": username,
                "email": email,
                "pharmacy_name": pharmacy_name,
                "role": role,
            },
        }), 201
    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"error": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.route("/api/auth/login", methods=["POST"])
def login_user():
    """Authenticate an existing pharmacy user by username or email."""
    data = request.get_json(silent=True) or {}
    identifier = (data.get("username") or data.get("email") or "").strip()
    password = data.get("password") or ""

    if not identifier or not password:
        return jsonify({"error": "Username/email and password are required"}), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT user_id, full_name, username, email, pharmacy_name, role, password_hash
            FROM Users
            WHERE username = %s OR email = %s
            LIMIT 1
            """,
            (identifier, identifier.lower()),
        )
        user = cursor.fetchone()
        if not user or user["password_hash"] != hash_password(password):
            return jsonify({"error": "Invalid username/email or password"}), 401

        user.pop("password_hash", None)
        return jsonify({"message": "Login successful", "user": user}), 200
    except Error as err:
        return jsonify({"error": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.route("/api/inventory", methods=["GET"])
def get_inventory():
    """
    Fetch all medicines joined with their total non-expired stock
    (SUM of batch quantities where expiry_date >= CURDATE()).
    """
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        query = """
            SELECT
                m.medicine_id,
                CONCAT('MED', LPAD(m.medicine_id, 3, '0')) AS code,
                m.name,
                m.category,
                m.manufacturer,
                m.selling_price,
                m.min_level,
                COALESCE(SUM(
                    CASE
                        WHEN b.expiry_date >= CURDATE() THEN b.quantity
                        ELSE 0
                    END
                ), 0) AS total_stock,
                MIN(
                    CASE
                        WHEN b.expiry_date >= CURDATE() AND b.quantity > 0 THEN b.expiry_date
                        ELSE NULL
                    END
                ) AS nearest_expiry
            FROM Medicine m
            LEFT JOIN Batch b ON m.medicine_id = b.medicine_id
            GROUP BY
                m.medicine_id,
                m.name,
                m.category,
                m.manufacturer,
                m.selling_price,
                m.min_level
            ORDER BY m.medicine_id ASC;
        """
        cursor.execute(query)
        rows = [serialize_row(r) for r in cursor.fetchall()]
        for r in rows:
            r["total_stock"] = int(r["total_stock"] or 0)
        return jsonify({"medicines": rows}), 200
    except Error as err:
        return jsonify({"error": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.route("/api/medicines", methods=["POST"])
def create_medicine():
    """Create a new medicine record (and optional initial batch with unique auto-generated batch_code)."""
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    category = (data.get("category") or "").strip()
    manufacturer = (data.get("manufacturer") or "").strip()
    selling_price = data.get("selling_price")
    min_level = int(data.get("min_level") or 20)

    if not name or not category or not manufacturer or selling_price is None:
        return jsonify({"error": "name, category, manufacturer, and selling_price are required"}), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        conn.start_transaction()

        cursor.execute(
            """
            INSERT INTO Medicine (name, category, manufacturer, selling_price, min_level)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (name, category, manufacturer, float(selling_price), min_level),
        )
        medicine_id = cursor.lastrowid

        initial_qty = data.get("initial_quantity")
        expiry_date = data.get("expiry_date")
        batch_code = (data.get("batch_code") or "").strip()
        if initial_qty and int(initial_qty) > 0 and expiry_date:
            if not batch_code:
                batch_code = generate_next_batch_code(cursor, medicine_id, name)
            cursor.execute(
                """
                INSERT INTO Batch (batch_code, medicine_id, quantity, expiry_date)
                VALUES (%s, %s, %s, %s)
                """,
                (batch_code, medicine_id, int(initial_qty), expiry_date),
            )

        conn.commit()
        return jsonify({"message": "Medicine added successfully", "medicine_id": medicine_id}), 201
    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"error": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.route("/api/medicines/<int:medicine_id>", methods=["PUT"])
def update_medicine(medicine_id):
    """Update an existing medicine's details."""
    data = request.get_json(silent=True) or {}
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            UPDATE Medicine
            SET name = %s,
                category = %s,
                manufacturer = %s,
                selling_price = %s,
                min_level = %s
            WHERE medicine_id = %s
            """,
            (
                data.get("name"),
                data.get("category"),
                data.get("manufacturer"),
                float(data.get("selling_price", 0)),
                int(data.get("min_level", 20)),
                medicine_id,
            ),
        )
        conn.commit()
        return jsonify({"message": "Medicine updated successfully"}), 200
    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"error": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.route("/api/medicines/<int:medicine_id>", methods=["DELETE"])
def delete_medicine(medicine_id):
    """Delete a medicine record by ID."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM Medicine WHERE medicine_id = %s", (medicine_id,))
        conn.commit()
        return jsonify({"message": "Medicine deleted successfully"}), 200
    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"error": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.route("/api/batches/next-code", methods=["GET"])
def get_next_batch_code():
    """Return an auto-generated unique batch code for the selected medicine."""
    medicine_id = request.args.get("medicine_id", type=int)
    if not medicine_id:
        return jsonify({"error": "medicine_id query parameter is required"}), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT name FROM Medicine WHERE medicine_id = %s", (medicine_id,))
        med = cursor.fetchone()
        if not med:
            return jsonify({"error": "Medicine not found"}), 404
        code = generate_next_batch_code(cursor, medicine_id, med["name"])
        return jsonify({"batch_code": code}), 200
    except Error as err:
        return jsonify({"error": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.route("/api/batches", methods=["GET", "POST"])
def handle_batches():
    """List all batches with expiry classification, or add a new batch with unique auto-generated batch_code."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        if request.method == "POST":
            data = request.get_json(silent=True) or {}
            medicine_id = int(data.get("medicine_id"))
            quantity = int(data.get("quantity", 0))
            expiry_date = data.get("expiry_date")
            batch_code = (data.get("batch_code") or "").strip()

            if quantity <= 0 or not expiry_date:
                return jsonify({"error": "medicine_id, positive quantity, and expiry_date are required"}), 400

            cursor.execute("SELECT name FROM Medicine WHERE medicine_id = %s", (medicine_id,))
            med = cursor.fetchone()
            if not med:
                return jsonify({"error": "Selected medicine not found"}), 404

            # Auto-generate unique batch code if omitted or if already in use
            cursor.execute("SELECT batch_id FROM Batch WHERE batch_code = %s", (batch_code,))
            if not batch_code or cursor.fetchone():
                batch_code = generate_next_batch_code(cursor, medicine_id, med["name"])

            cursor.execute(
                """
                INSERT INTO Batch (batch_code, medicine_id, quantity, expiry_date)
                VALUES (%s, %s, %s, %s)
                """,
                (batch_code, medicine_id, quantity, expiry_date),
            )
            conn.commit()
            return jsonify({
                "message": "Batch added successfully",
                "batch_id": cursor.lastrowid,
                "batch_code": batch_code,
            }), 201

        cursor.execute(
            """
            SELECT
                b.batch_id,
                b.batch_code,
                b.medicine_id,
                m.name AS medicine_name,
                m.category,
                m.min_level,
                b.quantity,
                b.expiry_date,
                DATEDIFF(b.expiry_date, CURDATE()) AS days_to_expiry,
                CASE
                    WHEN b.expiry_date < CURDATE() THEN 'Expired'
                    WHEN DATEDIFF(b.expiry_date, CURDATE()) <= 60 THEN 'Expiring Soon'
                    ELSE 'Safe'
                END AS expiry_status
            FROM Batch b
            JOIN Medicine m ON b.medicine_id = m.medicine_id
            ORDER BY b.expiry_date ASC, b.batch_id ASC;
            """
        )
        rows = [serialize_row(r) for r in cursor.fetchall()]
        return jsonify({"batches": rows}), 200
    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"error": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.route("/api/batches/expired", methods=["DELETE"])
def remove_all_expired_batches():
    """Remove all expired batches from active stock (delete if unreferenced, or zero out if referenced in Sale_Items)."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        conn.start_transaction()

        cursor.execute(
            "SELECT batch_id FROM Batch WHERE expiry_date < CURDATE() AND quantity > 0"
        )
        expired_rows = cursor.fetchall()

        removed_count = 0
        for row in expired_rows:
            b_id = int(row["batch_id"])
            cursor.execute(
                "SELECT COUNT(*) AS cnt FROM Sale_Items WHERE batch_id = %s",
                (b_id,),
            )
            ref_count = int(cursor.fetchone()["cnt"])
            if ref_count == 0:
                cursor.execute("DELETE FROM Batch WHERE batch_id = %s", (b_id,))
            else:
                cursor.execute("UPDATE Batch SET quantity = 0 WHERE batch_id = %s", (b_id,))
            removed_count += 1

        conn.commit()
        return jsonify({
            "message": f"Removed {removed_count} expired batch(es)",
            "removed_count": removed_count,
        }), 200
    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"error": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.route("/api/batches/<int:batch_id>", methods=["DELETE"])
def delete_or_dispose_batch(batch_id):
    """Remove an expired or unneeded batch (deletes row if no sales reference it, otherwise disposes quantity to 0)."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        conn.start_transaction()

        cursor.execute(
            "SELECT batch_id, batch_code FROM Batch WHERE batch_id = %s",
            (batch_id,),
        )
        batch = cursor.fetchone()
        if not batch:
            conn.rollback()
            return jsonify({"error": "Batch not found"}), 404

        cursor.execute(
            "SELECT COUNT(*) AS cnt FROM Sale_Items WHERE batch_id = %s",
            (batch_id,),
        )
        ref_count = int(cursor.fetchone()["cnt"])

        if ref_count == 0:
            cursor.execute("DELETE FROM Batch WHERE batch_id = %s", (batch_id,))
            action = "deleted"
        else:
            cursor.execute("UPDATE Batch SET quantity = 0 WHERE batch_id = %s", (batch_id,))
            action = "disposed"

        conn.commit()
        return jsonify({
            "message": f"Batch {batch['batch_code']} {action} successfully",
            "batch_id": batch_id,
            "action": action,
        }), 200
    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"error": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.route("/api/sell", methods=["POST"])
def sell_medicine_fefo():
    """
    Implements First-Expiry-First-Out (FEFO) sale deduction.
    Accepts either:
      - Multi-item cart: { "items": [ { "medicine_id": int, "quantity": int }, ... ] }
      - Single medicine: { "medicine_id": int, "quantity": int }
    Creates ONE Sale record with the combined total_amount and links all FEFO
    batch deductions to that sale_id via Sale_Items.
    """
    data = request.get_json(silent=True) or {}
    raw_items = data.get("items")
    is_single_legacy = raw_items is None

    if is_single_legacy:
        raw_items = [{
            "medicine_id": data.get("medicine_id"),
            "quantity": data.get("quantity"),
        }]

    if not isinstance(raw_items, list) or len(raw_items) == 0:
        return jsonify({"error": "At least one medicine item is required"}), 400

    merged_quantities = {}
    ordered_medicine_ids = []
    for entry in raw_items:
        if not isinstance(entry, dict):
            return jsonify({"error": "Invalid item payload"}), 400
        med_id = entry.get("medicine_id")
        qty = entry.get("quantity")
        if med_id is None or qty is None:
            return jsonify({"error": "medicine_id and quantity are required for each item"}), 400
        try:
            med_id = int(med_id)
            qty = int(qty)
        except (TypeError, ValueError):
            return jsonify({"error": "medicine_id and quantity must be integers"}), 400
        if qty <= 0:
            return jsonify({"error": "quantity must be greater than 0"}), 400
        if med_id not in merged_quantities:
            merged_quantities[med_id] = 0
            ordered_medicine_ids.append(med_id)
        merged_quantities[med_id] += qty

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        conn.start_transaction()

        item_plans = []
        grand_total = 0.0

        for med_id in ordered_medicine_ids:
            requested_qty = merged_quantities[med_id]
            cursor.execute(
                "SELECT medicine_id, name, selling_price FROM Medicine WHERE medicine_id = %s",
                (med_id,),
            )
            medicine = cursor.fetchone()
            if not medicine:
                conn.rollback()
                return jsonify({"error": f"Medicine ID {med_id} not found"}), 404

            cursor.execute(
                """
                SELECT batch_id, batch_code, quantity, expiry_date
                FROM Batch
                WHERE medicine_id = %s
                  AND quantity > 0
                  AND expiry_date >= CURDATE()
                ORDER BY expiry_date ASC, batch_id ASC
                FOR UPDATE
                """,
                (med_id,),
            )
            batches = cursor.fetchall()

            total_available = sum(int(b["quantity"]) for b in batches)
            if total_available < requested_qty:
                conn.rollback()
                return jsonify({
                    "error": f"Insufficient non-expired stock for {medicine['name']}. Available: {total_available}, Requested: {requested_qty}"
                }), 400

            remaining = requested_qty
            allocations = []

            for batch in batches:
                available = int(batch["quantity"])
                if remaining <= 0:
                    allocations.append({
                        "batch_id": batch["batch_id"],
                        "batch_code": batch["batch_code"],
                        "expiry_date": batch["expiry_date"].isoformat(),
                        "available_before": available,
                        "allocated": 0,
                        "remaining_after": available,
                    })
                    continue

                take = min(available, remaining)
                remaining -= take
                allocations.append({
                    "batch_id": batch["batch_id"],
                    "batch_code": batch["batch_code"],
                    "expiry_date": batch["expiry_date"].isoformat(),
                    "available_before": available,
                    "allocated": take,
                    "remaining_after": available - take,
                })

            unit_price = float(medicine["selling_price"])
            item_subtotal = round(unit_price * requested_qty, 2)
            grand_total = round(grand_total + item_subtotal, 2)

            item_plans.append({
                "medicine_id": med_id,
                "medicine_name": medicine["name"],
                "requested_quantity": requested_qty,
                "unit_price": unit_price,
                "subtotal": item_subtotal,
                "allocations": allocations,
            })

        cursor.execute(
            "INSERT INTO Sale (date, total_amount) VALUES (NOW(), %s)",
            (grand_total,),
        )
        sale_id = cursor.lastrowid

        for plan in item_plans:
            for alloc in plan["allocations"]:
                if alloc["allocated"] > 0:
                    batch_subtotal = round(plan["unit_price"] * alloc["allocated"], 2)
                    cursor.execute(
                        """
                        INSERT INTO Sale_Items (sale_id, medicine_id, batch_id, quantity, unit_price, subtotal)
                        VALUES (%s, %s, %s, %s, %s, %s)
                        """,
                        (
                            sale_id,
                            plan["medicine_id"],
                            alloc["batch_id"],
                            alloc["allocated"],
                            plan["unit_price"],
                            batch_subtotal,
                        ),
                    )

        conn.commit()
        response_payload = {
            "message": "FEFO Applied Successfully!",
            "sale_id": sale_id,
            "total_amount": grand_total,
            "items": item_plans,
        }
        if len(item_plans) == 1:
            first = item_plans[0]
            response_payload.update({
                "medicine_id": first["medicine_id"],
                "medicine_name": first["medicine_name"],
                "requested_quantity": first["requested_quantity"],
                "unit_price": first["unit_price"],
                "allocations": first["allocations"],
            })
        return jsonify(response_payload), 200

    except Error as err:
        if conn:
            conn.rollback()
        return jsonify({"error": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.route("/api/reports", methods=["GET"])
def get_sales_reports():
    """
    Generate sales report aggregated by monthly, quarterly, yearly, or custom date range.
    Query params: period (monthly|quarterly|yearly|custom), year, start_date, end_date
    """
    period = (request.args.get("period") or "monthly").lower()
    year = request.args.get("year", type=int) or datetime.now().year
    start_date = request.args.get("start_date")
    end_date = request.args.get("end_date")

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        where_clauses = []
        params = []

        if period == "custom" and start_date and end_date:
            where_clauses.append("DATE(s.date) BETWEEN %s AND %s")
            params.extend([start_date, end_date])
        elif period in ("monthly", "quarterly"):
            where_clauses.append("YEAR(s.date) = %s")
            params.append(year)

        where_sql = f"WHERE {' AND '.join(where_clauses)}" if where_clauses else ""

        if period == "quarterly":
            group_sql = """
                SELECT
                    CONCAT('Q', QUARTER(s.date)) AS label,
                    QUARTER(s.date) AS sort_key,
                    COALESCE(SUM(s.total_amount), 0) AS sales,
                    COUNT(*) AS orders
                FROM Sale s
                {where_sql}
                GROUP BY QUARTER(s.date)
                ORDER BY sort_key ASC
            """.format(where_sql=where_sql)
        elif period == "yearly":
            group_sql = """
                SELECT
                    CAST(YEAR(s.date) AS CHAR) AS label,
                    YEAR(s.date) AS sort_key,
                    COALESCE(SUM(s.total_amount), 0) AS sales,
                    COUNT(*) AS orders
                FROM Sale s
                {where_sql}
                GROUP BY YEAR(s.date)
                ORDER BY sort_key ASC
            """.format(where_sql=where_sql)
        elif period == "all":
            group_sql = """
                SELECT
                    DATE_FORMAT(s.date, '%b %Y') AS label,
                    DATE_FORMAT(s.date, '%Y-%m') AS sort_key,
                    COALESCE(SUM(s.total_amount), 0) AS sales,
                    COUNT(*) AS orders
                FROM Sale s
                {where_sql}
                GROUP BY DATE_FORMAT(s.date, '%Y-%m'), DATE_FORMAT(s.date, '%b %Y')
                ORDER BY sort_key ASC
            """.format(where_sql=where_sql)
        elif period == "custom":
            group_sql = """
                SELECT
                    DATE_FORMAT(s.date, '%d %b') AS label,
                    DATE(s.date) AS sort_key,
                    COALESCE(SUM(s.total_amount), 0) AS sales,
                    COUNT(*) AS orders
                FROM Sale s
                {where_sql}
                GROUP BY DATE(s.date), DATE_FORMAT(s.date, '%d %b')
                ORDER BY sort_key ASC
            """.format(where_sql=where_sql)
        else:
            group_sql = """
                SELECT
                    DATE_FORMAT(s.date, '%b') AS label,
                    MONTH(s.date) AS sort_key,
                    COALESCE(SUM(s.total_amount), 0) AS sales,
                    COUNT(*) AS orders
                FROM Sale s
                {where_sql}
                GROUP BY MONTH(s.date), DATE_FORMAT(s.date, '%b')
                ORDER BY sort_key ASC
            """.format(where_sql=where_sql)

        cursor.execute(group_sql, tuple(params))
        series = [serialize_row(r) for r in cursor.fetchall()]

        cursor.execute(
            f"""
            SELECT
                COALESCE(SUM(s.total_amount), 0) AS total_revenue,
                COUNT(*) AS total_orders
            FROM Sale s
            {where_sql}
            """,
            tuple(params),
        )
        summary_row = serialize_row(cursor.fetchone())
        total_rev = float(summary_row.get("total_revenue") or 0)
        total_orders = int(summary_row.get("total_orders") or 0)

        cursor.execute(
            f"""
            SELECT COALESCE(SUM(si.quantity), 0) AS total_units
            FROM Sale_Items si
            JOIN Sale s ON si.sale_id = s.sale_id
            {where_sql}
            """,
            tuple(params),
        )
        total_units = int(cursor.fetchone()["total_units"] or 0)

        cursor.execute(
            f"""
            SELECT
                si.medicine_id,
                m.name,
                m.category,
                SUM(si.quantity) AS units_sold,
                SUM(si.subtotal) AS revenue
            FROM Sale_Items si
            JOIN Sale s ON si.sale_id = s.sale_id
            JOIN Medicine m ON si.medicine_id = m.medicine_id
            {where_sql}
            GROUP BY si.medicine_id, m.name, m.category
            ORDER BY units_sold DESC
            LIMIT 8
            """,
            tuple(params),
        )
        top_selling = [serialize_row(r) for r in cursor.fetchall()]

        cursor.execute(
            f"""
            SELECT
                s.sale_id,
                s.date,
                s.total_amount
            FROM Sale s
            {where_sql}
            ORDER BY s.date DESC, s.sale_id DESC
            LIMIT 500
            """,
            tuple(params),
        )
        transactions = [serialize_row(r) for r in cursor.fetchall()]

        if transactions:
            tx_sale_ids = [int(t["sale_id"]) for t in transactions]
            placeholders = ", ".join(["%s"] * len(tx_sale_ids))
            cursor.execute(
                f"""
                SELECT
                    si.sale_id,
                    si.medicine_id,
                    m.name AS medicine_name,
                    SUM(si.quantity) AS quantity,
                    si.unit_price,
                    SUM(si.subtotal) AS subtotal
                FROM Sale_Items si
                JOIN Medicine m ON si.medicine_id = m.medicine_id
                WHERE si.sale_id IN ({placeholders})
                GROUP BY si.sale_id, si.medicine_id, m.name, si.unit_price
                ORDER BY si.sale_id DESC, m.name ASC
                """,
                tuple(tx_sale_ids),
            )
            tx_items_by_sale = {}
            for row in cursor.fetchall():
                s_row = serialize_row(row)
                tx_items_by_sale.setdefault(int(s_row["sale_id"]), []).append(s_row)
            for tx in transactions:
                tx_items = tx_items_by_sale.get(int(tx["sale_id"]), [])
                tx["items"] = tx_items
                tx["medicine_count"] = len(tx_items)
                tx["total_units"] = sum(int(it.get("quantity") or 0) for it in tx_items)

        return jsonify({
            "period": period,
            "summary": {
                "total_revenue": total_rev,
                "total_orders": total_orders,
                "total_units": total_units,
                "avg_order_value": round(total_rev / total_orders, 2) if total_orders > 0 else 0,
            },
            "series": series,
            "top_selling": top_selling,
            "transactions": transactions,
        }), 200
    except Error as err:
        return jsonify({"error": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


@app.route("/api/dashboard", methods=["GET"])
def get_dashboard():
    """Return real-time dashboard KPIs, monthly sales chart data, activities, and alerts."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT COUNT(*) AS total_medicines FROM Medicine")
        total_medicines = int(cursor.fetchone()["total_medicines"])

        cursor.execute(
            "SELECT COALESCE(SUM(quantity), 0) AS total_stock FROM Batch WHERE expiry_date >= CURDATE()"
        )
        total_stock = int(cursor.fetchone()["total_stock"])

        cursor.execute(
            "SELECT COALESCE(SUM(total_amount), 0) AS today_sales FROM Sale WHERE DATE(date) = CURDATE()"
        )
        today_sales = float(cursor.fetchone()["today_sales"])

        cursor.execute(
            """
            SELECT COUNT(*) AS low_stock_count FROM (
                SELECT m.medicine_id, m.min_level
                FROM Medicine m
                LEFT JOIN Batch b ON m.medicine_id = b.medicine_id
                GROUP BY m.medicine_id, m.min_level
                HAVING COALESCE(SUM(CASE WHEN b.expiry_date >= CURDATE() THEN b.quantity ELSE 0 END), 0) < m.min_level
            ) t
            """
        )
        low_stock_count = int(cursor.fetchone()["low_stock_count"])

        cursor.execute(
            """
            SELECT COUNT(*) AS expiring_soon_count
            FROM Batch
            WHERE quantity > 0
              AND expiry_date >= CURDATE()
              AND DATEDIFF(expiry_date, CURDATE()) <= 60
            """
        )
        expiring_soon_count = int(cursor.fetchone()["expiring_soon_count"])

        cursor.execute(
            """
            SELECT COUNT(*) AS expired_count
            FROM Batch
            WHERE quantity > 0 AND expiry_date < CURDATE()
            """
        )
        expired_count = int(cursor.fetchone()["expired_count"])

        cursor.execute(
            """
            SELECT
                DATE_FORMAT(date, '%b') AS month,
                MONTH(date) AS month_num,
                COALESCE(SUM(total_amount), 0) AS sales
            FROM Sale
            WHERE YEAR(date) = YEAR(CURDATE())
            GROUP BY MONTH(date), DATE_FORMAT(date, '%b')
            ORDER BY month_num ASC
            """
        )
        monthly_sales = [serialize_row(r) for r in cursor.fetchall()]

        cursor.execute(
            """
            SELECT sale_id, date, total_amount
            FROM Sale
            ORDER BY date DESC, sale_id DESC
            LIMIT 5
            """
        )
        recent_sales = [serialize_row(r) for r in cursor.fetchall()]

        if recent_sales:
            sale_ids = [int(s["sale_id"]) for s in recent_sales]
            placeholders = ", ".join(["%s"] * len(sale_ids))
            cursor.execute(
                f"""
                SELECT
                    si.sale_id,
                    si.medicine_id,
                    m.name AS medicine_name,
                    SUM(si.quantity) AS quantity,
                    si.unit_price,
                    SUM(si.subtotal) AS subtotal
                FROM Sale_Items si
                JOIN Medicine m ON si.medicine_id = m.medicine_id
                WHERE si.sale_id IN ({placeholders})
                GROUP BY si.sale_id, si.medicine_id, m.name, si.unit_price
                ORDER BY si.sale_id DESC, m.name ASC
                """,
                tuple(sale_ids),
            )
            items_by_sale = {}
            for row in cursor.fetchall():
                s_row = serialize_row(row)
                items_by_sale.setdefault(int(s_row["sale_id"]), []).append(s_row)
            for sale in recent_sales:
                sale["items"] = items_by_sale.get(int(sale["sale_id"]), [])

        cursor.execute(
            """
            SELECT
                si.medicine_id,
                m.name,
                SUM(si.quantity) AS units_sold,
                SUM(si.subtotal) AS revenue
            FROM Sale_Items si
            JOIN Medicine m ON si.medicine_id = m.medicine_id
            GROUP BY si.medicine_id, m.name
            ORDER BY units_sold DESC
            LIMIT 5
            """
        )
        top_selling = [serialize_row(r) for r in cursor.fetchall()]

        return jsonify({
            "stats": {
                "total_medicines": total_medicines,
                "total_stock": total_stock,
                "today_sales": today_sales,
                "low_stock": low_stock_count,
                "expiring_soon": expiring_soon_count,
                "expired": expired_count,
            },
            "monthly_sales": monthly_sales,
            "recent_sales": recent_sales,
            "top_selling": top_selling,
        }), 200
    except Error as err:
        return jsonify({"error": str(err)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
