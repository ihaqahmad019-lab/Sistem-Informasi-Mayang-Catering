from flask import Flask, render_template, request, jsonify, session, redirect, url_for
import mysql.connector
from mysql.connector import Error
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta
import json
from functools import wraps

app = Flask(__name__)
app.secret_key = 'mayang_catering_secret_key_2024'

# ============= KONFIGURASI DATABASE =============
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '',
    'database': 'mayang_catering',
    'port': 3306,
    'charset': 'utf8mb4',
    'autocommit': True,
    'use_pure': True
}

def get_db_connection():
    try:
        connection = mysql.connector.connect(**DB_CONFIG)
        if connection.is_connected():
            return connection
    except Error as e:
        print(f"❌ Database error: {e}")
        return None

def test_connection():
    try:
        conn = get_db_connection()
        if conn and conn.is_connected():
            cursor = conn.cursor()
            cursor.execute("SELECT VERSION()")
            version = cursor.fetchone()
            cursor.close()
            conn.close()
            print(f"✅ MySQL Version: {version[0]}")
            print("✅ Database connected successfully!")
            return True
    except Exception as e:
        print(f"❌ Connection test failed: {e}")
        return False

def login_required(role=None):
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if 'user_id' not in session:
                return redirect(url_for('login'))
            if role and session.get('role') != role:
                return jsonify({'error': 'Unauthorized'}), 403
            return f(*args, **kwargs)
        return decorated_function
    return decorator

# ============= ROUTES =============
@app.route('/')
def index():
    return render_template('landing.html')

@app.route('/login')
def login():
    return render_template('login.html')

@app.route('/register')
def register():
    return render_template('register.html')

# ============= API REGISTER =============
@app.route('/api/register', methods=['POST'])
def api_register():
    conn = None
    cursor = None
    try:
        data = request.json
        name = data.get('name', '').strip()
        email = data.get('email', '').strip()
        password = data.get('password', '')
        phone = data.get('phone', '').strip()
        address = data.get('address', '').strip()
        role = data.get('role', 'customer')
        
        print(f"🔍 Register attempt: {email} as {role}")
        
        if not all([name, email, password, phone]):
            return jsonify({'success': False, 'message': 'Semua field harus diisi'})
        
        conn = get_db_connection()
        if not conn:
            return jsonify({'success': False, 'message': 'Database tidak terhubung'})
        
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
        if cursor.fetchone():
            return jsonify({'success': False, 'message': 'Email sudah terdaftar'})
        
        hashed_password = generate_password_hash(password, method='pbkdf2:sha256')
        
        query = "INSERT INTO users (name, email, password, phone, address, role) VALUES (%s, %s, %s, %s, %s, %s)"
        cursor.execute(query, (name, email, hashed_password, phone, address, role))
        conn.commit()
        
        user_id = cursor.lastrowid
        print(f"✅ User registered: ID={user_id}, Email={email}")
        
        return jsonify({
            'success': True, 
            'message': 'Registrasi berhasil! Silakan login.',
            'user_id': user_id
        })
        
    except Exception as e:
        print(f"❌ Register error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

# ============= API LOGIN =============
@app.route('/api/login', methods=['POST'])
def api_login():
    conn = None
    cursor = None
    try:
        data = request.json
        email = data.get('email', '').strip()
        password = data.get('password', '')
        
        print(f"🔍 Login attempt: {email}")
        
        if not email or not password:
            return jsonify({'success': False, 'message': 'Email dan password harus diisi'})
        
        conn = get_db_connection()
        if not conn:
            return jsonify({'success': False, 'message': 'Database tidak terhubung'})
        
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
        user = cursor.fetchone()
        
        if not user:
            print(f"❌ User not found: {email}")
            return jsonify({'success': False, 'message': 'Email tidak terdaftar'})
        
        if check_password_hash(user['password'], password):
            session['user_id'] = user['id']
            session['name'] = user['name']
            session['email'] = user['email']
            session['role'] = user['role']
            session['phone'] = user.get('phone', '')
            session['address'] = user.get('address', '')
            
            print(f"✅ Login success: {email} as {user['role']}")
            
            return jsonify({
                'success': True,
                'role': user['role'],
                'redirect': f"/{user['role']}_dashboard",
                'name': user['name']
            })
        else:
            print(f"❌ Wrong password: {email}")
            return jsonify({'success': False, 'message': 'Password salah'})
            
    except Exception as e:
        print(f"❌ Login error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/logout')
def api_logout():
    session.clear()
    return redirect(url_for('index'))

# ============= API PROFILE (CUSTOMER & SUPPLIER) =============
@app.route('/api/profile', methods=['GET'])
@login_required()
def api_get_profile():
    """Get current user profile"""
    return jsonify({
        'success': True,
        'data': {
            'id': session.get('user_id'),
            'name': session.get('name'),
            'email': session.get('email'),
            'phone': session.get('phone', ''),
            'address': session.get('address', ''),
            'role': session.get('role')
        }
    })

@app.route('/api/profile', methods=['PUT'])
@login_required()
def api_update_profile():
    """Update user profile"""
    conn = None
    cursor = None
    try:
        data = request.json
        user_id = session['user_id']
        
        name = data.get('name', '').strip()
        phone = data.get('phone', '').strip()
        address = data.get('address', '').strip()
        
        if not name or not phone:
            return jsonify({'success': False, 'message': 'Nama dan telepon harus diisi'})
        
        conn = get_db_connection()
        if not conn:
            return jsonify({'success': False, 'message': 'Database tidak terhubung'})
        
        cursor = conn.cursor(dictionary=True)
        
        # Update profile
        cursor.execute("""
            UPDATE users 
            SET name = %s, phone = %s, address = %s 
            WHERE id = %s
        """, (name, phone, address, user_id))
        conn.commit()
        
        # Update session
        session['name'] = name
        session['phone'] = phone
        session['address'] = address
        
        print(f"✅ Profile updated: User ID={user_id}")
        
        return jsonify({
            'success': True,
            'message': 'Profil berhasil diperbarui!',
            'data': {
                'name': name,
                'phone': phone,
                'address': address
            }
        })
        
    except Exception as e:
        print(f"❌ Update profile error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/profile/password', methods=['PUT'])
@login_required()
def api_change_password():
    """Change user password"""
    conn = None
    cursor = None
    try:
        data = request.json
        user_id = session['user_id']
        
        old_password = data.get('old_password', '')
        new_password = data.get('new_password', '')
        confirm_password = data.get('confirm_password', '')
        
        if not all([old_password, new_password, confirm_password]):
            return jsonify({'success': False, 'message': 'Semua field harus diisi'})
        
        if new_password != confirm_password:
            return jsonify({'success': False, 'message': 'Password baru tidak cocok'})
        
        if len(new_password) < 6:
            return jsonify({'success': False, 'message': 'Password minimal 6 karakter'})
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Verify old password
        cursor.execute("SELECT password FROM users WHERE id = %s", (user_id,))
        user = cursor.fetchone()
        
        if not check_password_hash(user['password'], old_password):
            return jsonify({'success': False, 'message': 'Password lama salah'})
        
        # Update password
        hashed_password = generate_password_hash(new_password, method='pbkdf2:sha256')
        cursor.execute("UPDATE users SET password = %s WHERE id = %s", (hashed_password, user_id))
        conn.commit()
        
        print(f"✅ Password changed: User ID={user_id}")
        
        return jsonify({
            'success': True,
            'message': 'Password berhasil diubah!'
        })
        
    except Exception as e:
        print(f"❌ Change password error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

# ============= CUSTOMER DASHBOARD =============
@app.route('/customer_dashboard')
@login_required(role='customer')
def customer_dashboard():
    return render_template('customer_dashboard.html')

@app.route('/api/menu')
def api_menu():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        if not conn:
            return jsonify({'success': False, 'message': 'Database error'})
        
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM menu WHERE available = 1 ORDER BY category, price")
        menus = cursor.fetchall()
        
        menu_list = []
        for menu in menus:
            menu_list.append({
                'id': menu['id'],
                'name': menu['name'],
                'category': menu['category'],
                'price': float(menu['price']),
                'description': menu.get('description', ''),
                'available': menu['available']
            })
        
        return jsonify({'success': True, 'data': menu_list})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/order', methods=['POST'])
@login_required(role='customer')
def api_order():
    conn = None
    cursor = None
    try:
        data = request.json
        user_id = session['user_id']
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        total = 0
        items = data.get('items', [])
        for item in items:
            cursor.execute("SELECT price FROM menu WHERE id = %s", (item['menu_id'],))
            menu = cursor.fetchone()
            if menu:
                total += float(menu['price']) * item['quantity']
        
        cursor.execute("""
            INSERT INTO orders (user_id, delivery_date, delivery_time, delivery_address, 
                              notes, total_price, payment_method, status) 
            VALUES (%s, %s, %s, %s, %s, %s, %s, 'pending')
        """, (user_id, data['delivery_date'], data['delivery_time'], 
              data['delivery_address'], data.get('notes', ''), total, 
              data.get('payment_method', 'transfer')))
        
        order_id = cursor.lastrowid
        
        for item in items:
            cursor.execute("SELECT price FROM menu WHERE id = %s", (item['menu_id'],))
            menu = cursor.fetchone()
            if menu:
                price = float(menu['price'])
                subtotal = price * item['quantity']
                cursor.execute("""
                    INSERT INTO order_items (order_id, menu_id, quantity, price, subtotal) 
                    VALUES (%s, %s, %s, %s, %s)
                """, (order_id, item['menu_id'], item['quantity'], price, subtotal))
        
        conn.commit()
        return jsonify({'success': True, 'order_id': order_id})
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/customer/orders')
@login_required(role='customer')
def api_customer_orders():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM orders WHERE user_id = %s ORDER BY created_at DESC", 
                      (session['user_id'],))
        orders = cursor.fetchall()
        
        order_list = []
        for o in orders:
            order_list.append({
                'id': o['id'],
                'delivery_date': str(o['delivery_date']),
                'delivery_time': str(o['delivery_time']),
                'total_price': float(o['total_price']),
                'status': o['status'],
                'created_at': str(o['created_at'])
            })
        
        return jsonify({'success': True, 'data': order_list})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

# ============= ADMIN DASHBOARD =============
@app.route('/admin_dashboard')
@login_required(role='admin')
def admin_dashboard():
    return render_template('admin_dashboard.html')

@app.route('/api/admin/stats')
@login_required(role='admin')
def api_admin_stats():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT COUNT(*) as c, COALESCE(SUM(total_price), 0) as r FROM orders WHERE DATE(created_at) = CURDATE()")
        today = cursor.fetchone()
        
        cursor.execute("SELECT COUNT(*) as c FROM orders WHERE status = 'pending'")
        pending = cursor.fetchone()
        
        cursor.execute("SELECT COUNT(*) as c FROM ingredients WHERE stock < reorder_point")
        low = cursor.fetchone()
        
        return jsonify({
            'success': True,
            'data': {
                'today_orders': today['c'],
                'today_revenue': float(today['r']),
                'pending_orders': pending['c'],
                'low_stock': low['c']
            }
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/admin/orders')
@login_required(role='admin')
def api_admin_orders():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT o.*, u.name as customer_name
            FROM orders o JOIN users u ON o.user_id = u.id
            ORDER BY o.created_at DESC LIMIT 50
        """)
        orders = cursor.fetchall()
        
        order_list = []
        for o in orders:
            order_list.append({
                'id': o['id'],
                'customer_name': o['customer_name'],
                'delivery_date': str(o['delivery_date']),
                'delivery_time': str(o['delivery_time']),
                'total_price': float(o['total_price']),
                'status': o['status'],
                'created_at': str(o['created_at'])
            })
        
        return jsonify({'success': True, 'data': order_list})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/admin/menu', methods=['GET', 'POST', 'PUT', 'DELETE'])
@login_required(role='admin')
def api_admin_menu():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        if request.method == 'GET':
            cursor.execute("SELECT * FROM menu ORDER BY category, name")
            menus = cursor.fetchall()
            menu_list = []
            for m in menus:
                menu_list.append({
                    'id': m['id'],
                    'name': m['name'],
                    'category': m['category'],
                    'price': float(m['price']),
                    'description': m.get('description', ''),
                    'available': m['available']
                })
            return jsonify({'success': True, 'data': menu_list})
        
        elif request.method == 'POST':
            data = request.json
            cursor.execute("""
                INSERT INTO menu (name, category, price, description, available)
                VALUES (%s, %s, %s, %s, %s)
            """, (data['name'], data['category'], data['price'], 
                  data.get('description', ''), data.get('available', 1)))
            conn.commit()
            return jsonify({'success': True, 'message': 'Menu berhasil ditambahkan'})
        
        elif request.method == 'PUT':
            data = request.json
            cursor.execute("""
                UPDATE menu SET name=%s, category=%s, price=%s, description=%s, available=%s
                WHERE id=%s
            """, (data['name'], data['category'], data['price'], 
                  data.get('description', ''), data.get('available', 1), data['id']))
            conn.commit()
            return jsonify({'success': True, 'message': 'Menu berhasil diupdate'})
        
        elif request.method == 'DELETE':
            menu_id = request.args.get('id')
            cursor.execute("DELETE FROM menu WHERE id = %s", (menu_id,))
            conn.commit()
            return jsonify({'success': True, 'message': 'Menu berhasil dihapus'})
            
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/admin/ingredients')
@login_required(role='admin')
def api_admin_ingredients():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM ingredients ORDER BY name")
        ingredients = cursor.fetchall()
        
        ing_list = []
        for i in ingredients:
            weekly_forecast = float(i['stock']) * 0.3
            ing_list.append({
                'id': i['id'],
                'name': i['name'],
                'unit': i['unit'],
                'stock': float(i['stock']),
                'reorder_point': float(i['reorder_point']),
                'price_per_unit': float(i['price_per_unit']),
                'weekly_forecast': round(weekly_forecast, 2),
                'needs_reorder': float(i['stock']) < float(i['reorder_point'])
            })
        
        return jsonify({'success': True, 'data': ing_list})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/admin/suppliers')
@login_required(role='admin')
def api_admin_suppliers():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM suppliers ORDER BY name")
        suppliers = cursor.fetchall()
        
        return jsonify({'success': True, 'data': suppliers})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/admin/purchase_orders')
@login_required(role='admin')
def api_admin_purchase_orders():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT po.*, s.name as supplier_name
            FROM purchase_orders po
            JOIN suppliers s ON po.supplier_id = s.id
            ORDER BY po.created_at DESC
        """)
        orders = cursor.fetchall()
        
        po_list = []
        for o in orders:
            po_list.append({
                'id': o['id'],
                'supplier_name': o['supplier_name'],
                'order_date': str(o['order_date']),
                'total_price': float(o['total_price']),
                'payment_status': o['payment_status'],
                'status': o['status']
            })
        
        return jsonify({'success': True, 'data': po_list})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/admin/purchase_order', methods=['POST'])
@login_required(role='admin')
def api_admin_create_po():
    conn = None
    cursor = None
    try:
        data = request.json
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        total = sum(item['price'] * item['quantity'] for item in data['items'])
        
        cursor.execute("""
            INSERT INTO purchase_orders (supplier_id, order_date, total_price, payment_status, status)
            VALUES (%s, CURDATE(), %s, 'unpaid', 'pending')
        """, (data['supplier_id'], total))
        
        po_id = cursor.lastrowid
        
        for item in data['items']:
            cursor.execute("""
                INSERT INTO purchase_order_items (purchase_order_id, ingredient_id, quantity, price, subtotal)
                VALUES (%s, %s, %s, %s, %s)
            """, (po_id, item['ingredient_id'], item['quantity'], item['price'], 
                  item['price'] * item['quantity']))
        
        conn.commit()
        return jsonify({'success': True, 'po_id': po_id})
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/admin/order/<int:order_id>', methods=['PUT'])
@login_required(role='admin')
def api_admin_update_order(order_id):
    conn = None
    cursor = None
    try:
        data = request.json
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("UPDATE orders SET status = %s WHERE id = %s", 
                      (data['status'], order_id))
        conn.commit()
        
        return jsonify({'success': True, 'message': 'Status updated'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

# ============= SUPPLIER DASHBOARD =============
@app.route('/supplier_dashboard')
@login_required(role='supplier')
def supplier_dashboard():
    return render_template('supplier_dashboard.html')

@app.route('/api/supplier/ingredients', methods=['GET', 'POST'])
@login_required(role='supplier')
def api_supplier_ingredients():
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        if request.method == 'GET':
            cursor.execute("SELECT * FROM ingredients ORDER BY name")
            ingredients = cursor.fetchall()
            
            ing_list = []
            for i in ingredients:
                ing_list.append({
                    'id': i['id'],
                    'name': i['name'],
                    'unit': i['unit'],
                    'price_per_unit': float(i['price_per_unit'])
                })
            
            return jsonify({'success': True, 'data': ing_list})
        
        elif request.method == 'POST':
            data = request.json
            cursor.execute("""
                INSERT INTO ingredients (name, unit, stock, reorder_point, price_per_unit) 
                VALUES (%s, %s, 0, %s, %s)
            """, (data['name'], data['unit'], data.get('reorder_point', 10), data['price_per_unit']))
            conn.commit()
            
            return jsonify({'success': True, 'message': 'Bahan baku ditambahkan'})
            
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/supplier/purchase_orders')
@login_required(role='supplier')
def api_supplier_orders():
    return jsonify({'success': True, 'data': []})
# Tambahkan routes ini ke app.py yang sudah ada

# ============= API REORDER POINT & FORECAST =============
@app.route('/api/admin/ingredients/reorder-analysis')
@login_required(role='admin')
def api_ingredient_reorder_analysis():
    """Analisis bahan yang perlu reorder dengan forecast"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Get all ingredients
        cursor.execute("SELECT * FROM ingredients ORDER BY name")
        ingredients = cursor.fetchall()
        
        # Get usage history (30 hari terakhir)
        cursor.execute("""
            SELECT ingredient_id, SUM(quantity) as total_used
            FROM ingredient_usage
            WHERE usage_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
            GROUP BY ingredient_id
        """)
        usage_history = {row['ingredient_id']: row['total_used'] for row in cursor.fetchall()}
        
        analysis = []
        for ing in ingredients:
            stock = float(ing['stock'])
            reorder_point = float(ing['reorder_point'])
            needs_reorder = stock < reorder_point
            
            # Hitung forecast berdasarkan usage history
            total_used_30days = float(usage_history.get(ing['id'], 0))
            daily_usage = total_used_30days / 30 if total_used_30days > 0 else 0
            weekly_forecast = daily_usage * 7
            
            # Hitung berapa hari lagi stok habis
            days_until_empty = (stock / daily_usage) if daily_usage > 0 else 999
            
            # Recommended order quantity (untuk 2 minggu)
            shortfall = max(0, reorder_point - stock)
            recommended_order = int(shortfall + (daily_usage * 14))  # Order untuk 2 minggu
            
            analysis.append({
                'id': ing['id'],
                'name': ing['name'],
                'unit': ing['unit'],
                'stock': stock,
                'reorder_point': reorder_point,
                'price_per_unit': float(ing['price_per_unit']),
                'needs_reorder': needs_reorder,
                'daily_usage': round(daily_usage, 2),
                'weekly_forecast': round(weekly_forecast, 2),
                'days_until_empty': int(days_until_empty),
                'shortfall': round(shortfall, 2),
                'recommended_order': recommended_order,
                'order_cost': recommended_order * float(ing['price_per_unit']),
                'urgency': 'critical' if days_until_empty < 3 else ('high' if days_until_empty < 7 else 'medium')
            })
        
        # Sort by urgency
        analysis.sort(key=lambda x: (not x['needs_reorder'], x['days_until_empty']))
        
        return jsonify({'success': True, 'data': analysis})
        
    except Exception as e:
        print(f"❌ Reorder analysis error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

# ============= API INGREDIENT MANAGEMENT =============
@app.route('/api/admin/ingredients', methods=['POST'])
@login_required(role='admin')
def api_admin_add_ingredient():
    """Tambah bahan baku baru"""
    conn = None
    cursor = None
    try:
        data = request.json
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            INSERT INTO ingredients (name, unit, stock, reorder_point, price_per_unit)
            VALUES (%s, %s, %s, %s, %s)
        """, (data['name'], data['unit'], data.get('stock', 0), 
              data.get('reorder_point', 10), data['price_per_unit']))
        
        conn.commit()
        
        return jsonify({'success': True, 'message': 'Bahan baku berhasil ditambahkan'})
        
    except Exception as e:
        print(f"❌ Add ingredient error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/admin/ingredients/<int:ing_id>', methods=['PUT'])
@login_required(role='admin')
def api_admin_update_ingredient(ing_id):
    """Update stok bahan baku"""
    conn = None
    cursor = None
    try:
        data = request.json
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            UPDATE ingredients 
            SET stock = %s, reorder_point = %s, price_per_unit = %s
            WHERE id = %s
        """, (data['stock'], data['reorder_point'], data['price_per_unit'], ing_id))
        
        conn.commit()
        
        return jsonify({'success': True, 'message': 'Stok berhasil diupdate'})
        
    except Exception as e:
        print(f"❌ Update ingredient error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/admin/ingredients/usage', methods=['POST'])
@login_required(role='admin')
def api_record_ingredient_usage():
    """Catat penggunaan bahan baku"""
    conn = None
    cursor = None
    try:
        data = request.json
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Record usage
        cursor.execute("""
            INSERT INTO ingredient_usage (ingredient_id, quantity, usage_date, notes)
            VALUES (%s, %s, CURDATE(), %s)
        """, (data['ingredient_id'], data['quantity'], data.get('notes', '')))
        
        # Update stock
        cursor.execute("""
            UPDATE ingredients 
            SET stock = stock - %s
            WHERE id = %s
        """, (data['quantity'], data['ingredient_id']))
        
        conn.commit()
        
        return jsonify({'success': True, 'message': 'Penggunaan bahan dicatat'})
        
    except Exception as e:
        print(f"❌ Record usage error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

# ============= API SUPPLIER MANAGEMENT =============
@app.route('/api/admin/suppliers', methods=['POST'])
@login_required(role='admin')
def api_admin_add_supplier():
    """Tambah supplier baru"""
    conn = None
    cursor = None
    try:
        data = request.json
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            INSERT INTO suppliers (name, contact, phone, email, address)
            VALUES (%s, %s, %s, %s, %s)
        """, (data['name'], data.get('contact', ''), data.get('phone', ''),
              data.get('email', ''), data.get('address', '')))
        
        conn.commit()
        
        return jsonify({'success': True, 'message': 'Supplier berhasil ditambahkan'})
        
    except Exception as e:
        print(f"❌ Add supplier error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/admin/suppliers/<int:supplier_id>', methods=['PUT', 'DELETE'])
@login_required(role='admin')
def api_admin_manage_supplier(supplier_id):
    """Update atau hapus supplier"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        if request.method == 'PUT':
            data = request.json
            cursor.execute("""
                UPDATE suppliers 
                SET name = %s, contact = %s, phone = %s, email = %s, address = %s
                WHERE id = %s
            """, (data['name'], data.get('contact', ''), data.get('phone', ''),
                  data.get('email', ''), data.get('address', ''), supplier_id))
            
            conn.commit()
            return jsonify({'success': True, 'message': 'Supplier berhasil diupdate'})
            
        elif request.method == 'DELETE':
            cursor.execute("DELETE FROM suppliers WHERE id = %s", (supplier_id,))
            conn.commit()
            return jsonify({'success': True, 'message': 'Supplier berhasil dihapus'})
            
    except Exception as e:
        print(f"❌ Manage supplier error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

# ============= API PURCHASE ORDER (dengan auto update stock) =============
@app.route('/api/admin/purchase_order/<int:po_id>/receive', methods=['PUT'])
@login_required(role='admin')
def api_receive_purchase_order(po_id):
    """Terima barang dari PO dan update stok"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Get PO items
        cursor.execute("""
            SELECT ingredient_id, quantity 
            FROM purchase_order_items 
            WHERE purchase_order_id = %s
        """, (po_id,))
        items = cursor.fetchall()
        
        # Update stock untuk setiap item
        for item in items:
            cursor.execute("""
                UPDATE ingredients 
                SET stock = stock + %s
                WHERE id = %s
            """, (item['quantity'], item['ingredient_id']))
        
        # Update PO status
        cursor.execute("""
            UPDATE purchase_orders 
            SET status = 'received'
            WHERE id = %s
        """, (po_id,))
        
        conn.commit()
        
        return jsonify({
            'success': True, 
            'message': f'Barang PO #{po_id} diterima. Stok telah diupdate.'
        })
        
    except Exception as e:
        print(f"❌ Receive PO error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/admin/purchase_order/<int:po_id>/payment', methods=['PUT'])
@login_required(role='admin')
def api_update_po_payment(po_id):
    """Update status pembayaran PO"""
    conn = None
    cursor = None
    try:
        data = request.json
        payment_status = data.get('payment_status', 'paid')
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            UPDATE purchase_orders 
            SET payment_status = %s
            WHERE id = %s
        """, (payment_status, po_id))
        
        conn.commit()
        
        return jsonify({'success': True, 'message': 'Status pembayaran diupdate'})
        
    except Exception as e:
        print(f"❌ Update payment error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

# ============= API REPORTS =============
@app.route('/api/admin/reports/sales')
@login_required(role='admin')
def api_sales_report():
    """Laporan penjualan"""
    conn = None
    cursor = None
    try:
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Total penjualan
        cursor.execute("""
            SELECT 
                COUNT(*) as total_orders,
                SUM(total_price) as total_revenue,
                AVG(total_price) as avg_order_value
            FROM orders
            WHERE DATE(created_at) BETWEEN %s AND %s
        """, (start_date, end_date))
        summary = cursor.fetchone()
        
        # Penjualan per hari
        cursor.execute("""
            SELECT 
                DATE(created_at) as date,
                COUNT(*) as orders,
                SUM(total_price) as revenue
            FROM orders
            WHERE DATE(created_at) BETWEEN %s AND %s
            GROUP BY DATE(created_at)
            ORDER BY date
        """, (start_date, end_date))
        daily = cursor.fetchall()
        
        # Menu terlaris
        cursor.execute("""
            SELECT 
                m.name,
                SUM(oi.quantity) as total_sold,
                SUM(oi.subtotal) as total_revenue
            FROM order_items oi
            JOIN menu m ON oi.menu_id = m.id
            JOIN orders o ON oi.order_id = o.id
            WHERE DATE(o.created_at) BETWEEN %s AND %s
            GROUP BY m.id, m.name
            ORDER BY total_sold DESC
            LIMIT 10
        """, (start_date, end_date))
        top_menu = cursor.fetchall()
        
        return jsonify({
            'success': True,
            'data': {
                'summary': {
                    'total_orders': summary['total_orders'],
                    'total_revenue': float(summary['total_revenue'] or 0),
                    'avg_order_value': float(summary['avg_order_value'] or 0)
                },
                'daily': [{
                    'date': str(row['date']),
                    'orders': row['orders'],
                    'revenue': float(row['revenue'])
                } for row in daily],
                'top_menu': [{
                    'name': row['name'],
                    'total_sold': row['total_sold'],
                    'total_revenue': float(row['total_revenue'])
                } for row in top_menu]
            }
        })
        
    except Exception as e:
        print(f"❌ Sales report error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

@app.route('/api/admin/reports/inventory')
@login_required(role='admin')
def api_inventory_report():
    """Laporan stok dan nilai inventori"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT 
                name,
                stock,
                unit,
                reorder_point,
                price_per_unit,
                (stock * price_per_unit) as inventory_value
            FROM ingredients
            ORDER BY inventory_value DESC
        """)
        inventory = cursor.fetchall()
        
        total_value = sum(float(row['inventory_value']) for row in inventory)
        low_stock_count = sum(1 for row in inventory if float(row['stock']) < float(row['reorder_point']))
        
        return jsonify({
            'success': True,
            'data': {
                'total_inventory_value': total_value,
                'low_stock_count': low_stock_count,
                'items': [{
                    'name': row['name'],
                    'stock': float(row['stock']),
                    'unit': row['unit'],
                    'reorder_point': float(row['reorder_point']),
                    'price_per_unit': float(row['price_per_unit']),
                    'inventory_value': float(row['inventory_value'])
                } for row in inventory]
            }
        })
        
    except Exception as e:
        print(f"❌ Inventory report error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()

# ============= DASHBOARD STATS (Enhanced) =============
@app.route('/api/admin/stats/detailed')
@login_required(role='admin')
def api_admin_stats_detailed():
    """Statistik dashboard yang lebih detail"""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Orders this month
        cursor.execute("""
            SELECT COUNT(*) as c, COALESCE(SUM(total_price), 0) as r 
            FROM orders 
            WHERE MONTH(created_at) = MONTH(CURDATE())
            AND YEAR(created_at) = YEAR(CURDATE())
        """)
        month = cursor.fetchone()
        
        # Growth comparison
        cursor.execute("""
            SELECT COUNT(*) as c, COALESCE(SUM(total_price), 0) as r 
            FROM orders 
            WHERE MONTH(created_at) = MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))
            AND YEAR(created_at) = YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))
        """)
        last_month = cursor.fetchone()
        
        # Calculate growth
        order_growth = ((month['c'] - last_month['c']) / last_month['c'] * 100) if last_month['c'] > 0 else 0
        revenue_growth = ((float(month['r']) - float(last_month['r'])) / float(last_month['r']) * 100) if last_month['r'] > 0 else 0
        
        return jsonify({
            'success': True,
            'data': {
                'month_orders': month['c'],
                'month_revenue': float(month['r']),
                'order_growth': round(order_growth, 1),
                'revenue_growth': round(revenue_growth, 1)
            }
        })
        
    except Exception as e:
        print(f"❌ Stats error: {e}")
        return jsonify({'success': False, 'message': str(e)})
    finally:
        if cursor:
            cursor.close()
        if conn and conn.is_connected():
            conn.close()
            

# ============= MAIN =============
if __name__ == '__main__':
    print("\n" + "="*70)
    print("🍱 MAYANG CATERING SYSTEM - SERVER LOKAL")
    print("="*70)
    
    if test_connection():
        print("✅ Status: READY")
    else:
        print("❌ Status: DATABASE ERROR")
    
    print("\n🌐 URL: http://127.0.0.1:5000")
    print("📝 Register: http://127.0.0.1:5000/register")
    print("🔐 Login: http://127.0.0.1:5000/login")
    print("\n👤 Admin: admin@mayangcatering.com / admin123@123")
    print("\n✅ Press CTRL+C to quit")
    print("="*70 + "\n")

    app.run(debug=True, host='0.0.0.0', port=5000)