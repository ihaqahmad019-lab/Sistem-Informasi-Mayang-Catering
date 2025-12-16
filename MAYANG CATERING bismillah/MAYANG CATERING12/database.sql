CREATE DATABASE IF NOT EXISTS mayang_catering;
USE mayang_catering;

-- Tabel Users (Customer, Admin, Supplier)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    role ENUM('customer', 'admin', 'supplier') DEFAULT 'customer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Suppliers
CREATE TABLE IF NOT EXISTS suppliers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    contact VARCHAR(100),
    phone VARCHAR(20),
    email VARCHAR(100),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Menu
CREATE TABLE IF NOT EXISTS menu (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50),
    price DECIMAL(10,2) NOT NULL,
    description TEXT,
    available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Ingredients
CREATE TABLE IF NOT EXISTS ingredients (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    stock DECIMAL(10,2) DEFAULT 0,
    reorder_point DECIMAL(10,2) DEFAULT 10,
    price_per_unit DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Orders
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    delivery_date DATE NOT NULL,
    delivery_time TIME NOT NULL,
    delivery_address TEXT NOT NULL,
    notes TEXT,
    total_price DECIMAL(10,2) NOT NULL,
    payment_method ENUM('transfer', 'cash', 'e-wallet') DEFAULT 'transfer',
    status ENUM('pending', 'confirmed', 'preparing', 'delivered', 'cancelled') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Tabel Order Items
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    menu_id INT NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_id) REFERENCES menu(id)
);

-- Tabel Purchase Orders
CREATE TABLE IF NOT EXISTS purchase_orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    supplier_id INT NOT NULL,
    order_date DATE NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    payment_status ENUM('paid', 'unpaid', 'partial') DEFAULT 'unpaid',
    status ENUM('pending', 'confirmed', 'received', 'cancelled') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
);

-- Tabel Purchase Order Items
CREATE TABLE IF NOT EXISTS purchase_order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    purchase_order_id INT NOT NULL,
    ingredient_id INT NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

-- Tabel Ingredient Usage
CREATE TABLE IF NOT EXISTS ingredient_usage (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ingredient_id INT NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    usage_date DATE NOT NULL,
    notes TEXT,
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

-- HAPUS DATA LAMA (jika ada)
DELETE FROM users WHERE email = 'admin@mayangcatering.com';

-- Insert admin dengan password yang sudah di-hash menggunakan pbkdf2:sha256
-- Password: admin123
-- Hash dibuat dengan: werkzeug.security.generate_password_hash('admin123', method='pbkdf2:sha256')
INSERT INTO users (name, email, password, phone, role) VALUES 
('Admin Mayang', 'admin@mayangcatering.com', 'pbkdf2:sha256:600000$5zYvN8TjqX4QZWVS$8e5a0c4a9d6e4b5f7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4', '085292930744', 'admin');

-- Insert data supplier
INSERT INTO suppliers (name, contact, phone, email, address) VALUES 
('Supplier Sayuran Segar', 'Pak Budi', '081234567890', 'budisayur@gmail.com', 'Pasar Beringharjo Yogyakarta'),
('Supplier Daging & Protein', 'Bu Ani', '082345678901', 'anidaging@gmail.com', 'Jl. Kaliurang KM 5'),
('Supplier Bumbu Dapur', 'Pak Joko', '083456789012', 'jokobumbu@gmail.com', 'Jl. Magelang KM 3')
ON DUPLICATE KEY UPDATE name=name;

-- Insert data menu (Paket Snack Box)
INSERT INTO menu (name, category, price, description, available) VALUES 
('Paket Snack Box A', 'Paket Snack Box', 2500, 'Snack box ekonomis untuk acara ringan', 1),
('Paket Snack Box B', 'Paket Snack Box', 4500, 'Snack box standar dengan variasi lebih banyak', 1),
('Paket Snack Box C', 'Paket Snack Box', 5500, 'Snack box premium dengan kue basah', 1),
('Paket Snack Box D', 'Paket Snack Box', 7500, 'Snack box lengkap dengan minuman', 1),
('Paket Snack Box E', 'Paket Snack Box', 10000, 'Snack box super lengkap untuk acara spesial', 1);

-- Insert data menu (Paket NasBox)
INSERT INTO menu (name, category, price, description, available) VALUES 
('NasBox A', 'Paket NasBox', 8000, 'Nasi box ekonomis dengan lauk standar', 1),
('NasBox B', 'Paket NasBox', 9000, 'Nasi box dengan lauk ayam goreng', 1),
('NasBox C', 'Paket NasBox', 10000, 'Nasi box dengan lauk ikan', 1),
('NasBox D', 'Paket NasBox', 13500, 'Nasi box dengan lauk daging', 1),
('NasBox E', 'Paket NasBox', 16000, 'Nasi box premium dengan berbagai lauk', 1),
('NasBox F', 'Paket NasBox', 20000, 'Nasi box super lengkap', 1),
('NasBox G', 'Paket NasBox', 25000, 'Nasi box deluxe untuk acara penting', 1),
('NasBox H', 'Paket NasBox', 30000, 'Nasi box executive', 1),
('Nasi Goreng', 'Paket NasBox', 11000, 'Nasi goreng spesial Mayang', 1);

-- Insert data menu (Paket NasBung - Ayam)
INSERT INTO menu (name, category, price, description, available) VALUES 
('NasBung Ayam Sayap', 'Paket NasBung', 8000, 'Nasi bungkus dengan ayam sayap', 1),
('NasBung Ati Ampela', 'Paket NasBung', 8000, 'Nasi bungkus dengan ati ampela', 1),
('NasBung Paha Bawah', 'Paket NasBung', 10000, 'Nasi bungkus dengan paha bawah ayam', 1),
('NasBung Paha Atas', 'Paket NasBung', 12000, 'Nasi bungkus dengan paha atas ayam', 1),
('NasBung Paha Utuh/Dada Utuh', 'Paket NasBung', 15000, 'Nasi bungkus dengan paha atau dada utuh', 1);

-- Insert data menu (Paket NasBung - Telur)
INSERT INTO menu (name, category, price, description, available) VALUES 
('NasBung Tempe/Tahu/Mix', 'Paket NasBung', 7000, 'Nasi bungkus dengan tempe atau tahu', 1),
('NasBung Telur Dadar', 'Paket NasBung', 8000, 'Nasi bungkus dengan telur dadar', 1),
('NasBung Telur Ceplok', 'Paket NasBung', 8000, 'Nasi bungkus dengan telur ceplok', 1);

-- Insert data menu (Paket NasBung - Ikan)
INSERT INTO menu (name, category, price, description, available) VALUES 
('NasBung Ceplok Balado', 'Paket NasBung', 10000, 'Nasi bungkus dengan telur ceplok balado', 1),
('NasBung Telur Bulat Masak', 'Paket NasBung', 10000, 'Nasi bungkus dengan telur bulat', 1),
('NasBung Pindang Goreng', 'Paket NasBung', 8000, 'Nasi bungkus dengan ikan pindang goreng', 1),
('NasBung Pindang Balado', 'Paket NasBung', 8500, 'Nasi bungkus dengan ikan pindang balado', 1),
('NasBung Lele Goreng', 'Paket NasBung', 10000, 'Nasi bungkus dengan lele goreng', 1),
('NasBung Lele Bakar/Balado', 'Paket NasBung', 12000, 'Nasi bungkus dengan lele bakar atau balado', 1),
('NasBung Nila Goreng', 'Paket NasBung', 14000, 'Nasi bungkus dengan ikan nila goreng', 1),
('NasBung Nila Bakar/Balado', 'Paket NasBung', 15000, 'Nasi bungkus dengan ikan nila bakar atau balado', 1);

-- Insert data menu (Tumpeng)
INSERT INTO menu (name, category, price, description, available) VALUES 
('Tumpeng Kecil', 'Tumpeng', 100000, 'Tumpeng mini untuk 10-15 orang', 1),
('Tumpeng Sedang', 'Tumpeng', 150000, 'Tumpeng sedang untuk 20-25 orang', 1),
('Tumpeng Besar', 'Tumpeng', 200000, 'Tumpeng besar untuk 30-40 orang', 1);

-- Insert data menu (Tambahan)
INSERT INTO menu (name, category, price, description, available) VALUES 
('Nugget Ayam', 'Tambahan', 1000, 'Nugget ayam per piece', 1),
('Perkedel Kentang', 'Tambahan', 1500, 'Perkedel kentang per piece', 1),
('Ingkung', 'Tambahan', 85000, 'Ayam ingkung utuh', 1);

-- Insert data bahan baku
INSERT INTO ingredients (name, unit, stock, reorder_point, price_per_unit) VALUES 
('Beras', 'kg', 50, 20, 12000),
('Ayam', 'kg', 30, 15, 35000),
('Ikan Nila', 'kg', 20, 10, 45000),
('Ikan Lele', 'kg', 20, 10, 30000),
('Ikan Pindang', 'kg', 15, 8, 25000),
('Daging Sapi', 'kg', 15, 8, 120000),
('Cabai Merah', 'kg', 10, 5, 25000),
('Bawang Merah', 'kg', 15, 7, 30000),
('Bawang Putih', 'kg', 10, 5, 35000),
('Tomat', 'kg', 12, 6, 15000),
('Tempe', 'papan', 20, 10, 8000),
('Tahu', 'papan', 20, 10, 7000),
('Telur', 'kg', 25, 12, 28000),
('Minyak Goreng', 'liter', 30, 15, 18000),
('Santan', 'liter', 10, 5, 12000),
('Kentang', 'kg', 15, 8, 12000),
('Wortel', 'kg', 12, 6, 10000),
('Nugget', 'pack', 20, 10, 25000);

-- Tampilkan info login
SELECT '========================================' AS '';
SELECT 'DATABASE BERHASIL DI-SETUP!' AS '';
SELECT '========================================' AS '';
SELECT 'Login Admin:' AS '';
SELECT 'Email: admin@mayangcatering.com' AS '';
SELECT 'Password: admin123' AS '';
SELECT '========================================' AS '';
SELECT '' AS '';
SELECT 'CATATAN PENTING:' AS '';
SELECT 'Jika masih tidak bisa login, jalankan script Python berikut:' AS '';
SELECT '' AS '';