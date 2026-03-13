<?php
// ============================================
// AgriHub Uganda - Database Connection
// ============================================

$servername = "localhost";
$username = "root";
$password = "";
$dbname = "agrihub_db";

// Create connection
$conn = new mysqli($servername, $username, $password, $dbname);

// Check connection
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

// Set charset to UTF-8
$conn->set_charset("utf8mb4");

// Functions for common database operations

// Get user by Firebase UID
function getUserByFirebaseUid($firebase_uid) {
    global $conn;
    $stmt = $conn->prepare("SELECT * FROM users WHERE firebase_uid = ?");
    $stmt->bind_param("s", $firebase_uid);
    $stmt->execute();
    $result = $stmt->get_result();
    return $result->fetch_assoc();
}

// Get user by email
function getUserByEmail($email) {
    global $conn;
    $stmt = $conn->prepare("SELECT * FROM users WHERE email = ?");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();
    return $result->fetch_assoc();
}

// Create or update user (from Firebase)
function saveUser($firebase_uid, $email, $full_name, $user_type = 'buyer') {
    global $conn;
    
    // Check if user exists
    $existing = getUserByFirebaseUid($firebase_uid);
    
    if ($existing) {
        // Update
        $stmt = $conn->prepare("UPDATE users SET full_name = ?, email = ? WHERE firebase_uid = ?");
        $stmt->bind_param("sss", $full_name, $email, $firebase_uid);
    } else {
        // Insert
        $stmt = $conn->prepare("INSERT INTO users (firebase_uid, email, full_name, user_type) VALUES (?, ?, ?, ?)");
        $stmt->bind_param("ssss", $firebase_uid, $email, $full_name, $user_type);
    }
    
    $stmt->execute();
    return $stmt->insert_id ?? $existing['id'];
}

// Get all products
function getProducts($status = 'active') {
    global $conn;
    $stmt = $conn->prepare("SELECT p.*, u.full_name as farmer_name, c.name as category_name, r.name as region_name 
                           FROM products p 
                           LEFT JOIN users u ON p.farmer_id = u.id 
                           LEFT JOIN categories c ON p.category_id = c.id
                           LEFT JOIN regions r ON p.region_id = r.id
                           WHERE p.status = ? 
                           ORDER BY p.created_at DESC");
    $stmt->bind_param("s", $status);
    $stmt->execute();
    $result = $stmt->get_result();
    return $result->fetch_all(MYSQLI_ASSOC);
}

// Get products by farmer
function getProductsByFarmer($farmer_id) {
    global $conn;
    $stmt = $conn->prepare("SELECT * FROM products WHERE farmer_id = ? ORDER BY created_at DESC");
    $stmt->bind_param("i", $farmer_id);
    $stmt->execute();
    $result = $stmt->get_result();
    return $result->fetch_all(MYSQLI_ASSOC);
}

// Add product
function addProduct($farmer_id, $name, $description, $price, $unit, $quantity, $category_id, $region_id, $district, $image_url) {
    global $conn;
    $stmt = $conn->prepare("INSERT INTO products (farmer_id, name, description, price, unit, quantity, category_id, region_id, district, image_url, status) 
                           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')");
    $stmt->bind_param("isssiissss", $farmer_id, $name, $description, $price, $unit, $quantity, $category_id, $region_id, $district, $image_url);
    $stmt->execute();
    return $stmt->insert_id;
}

// Get categories
function getCategories() {
    global $conn;
    $result = $conn->query("SELECT * FROM categories ORDER BY name");
    return $result->fetch_all(MYSQLI_ASSOC);
}

// Get regions
function getRegions() {
    global $conn;
    $result = $conn->query("SELECT * FROM regions ORDER BY name");
    return $result->fetch_all(MYSQLI_ASSOC);
}

// Get cart items
function getCartItems($user_id) {
    global $conn;
    $stmt = $conn->prepare("SELECT ci.*, p.name, p.price, p.image_url, p.quantity as available_quantity 
                           FROM cart_items ci 
                           JOIN products p ON ci.product_id = p.id 
                           WHERE ci.user_id = ?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();
    return $result->fetch_all(MYSQLI_ASSOC);
}

// Add to cart
function addToCart($user_id, $product_id, $quantity) {
    global $conn;
    
    // Check if already in cart
    $stmt = $conn->prepare("SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?");
    $stmt->bind_param("ii", $user_id, $product_id);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($row = $result->fetch_assoc()) {
        // Update quantity
        $new_qty = $row['quantity'] + $quantity;
        $stmt = $conn->prepare("UPDATE cart_items SET quantity = ? WHERE id = ?");
        $stmt->bind_param("ii", $new_qty, $row['id']);
        $stmt->execute();
    } else {
        // Insert new
        $stmt = $conn->prepare("INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)");
        $stmt->bind_param("iii", $user_id, $product_id, $quantity);
        $stmt->execute();
    }
}

// Create order
function createOrder($buyer_id, $product_id, $farmer_id, $quantity, $unit_price, $total, $delivery_method, $delivery_address, $delivery_phone) {
    global $conn;
    $stmt = $conn->prepare("INSERT INTO orders (buyer_id, product_id, farmer_id, quantity, unit_price, total_amount, delivery_method, delivery_address, delivery_phone, status) 
                           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')");
    $stmt->bind_param("iiiiddsss", $buyer_id, $product_id, $farmer_id, $quantity, $unit_price, $total, $delivery_method, $delivery_address, $delivery_phone);
    $stmt->execute();
    return $stmt->insert_id;
}

// Get all users (admin)
function getAllUsers() {
    global $conn;
    $result = $conn->query("SELECT * FROM users ORDER BY created_at DESC");
    return $result->fetch_all(MYSQLI_ASSOC);
}

// Get orders for user
function getOrdersByUser($user_id, $user_type) {
    global $conn;
    
    if ($user_type === 'farmer') {
        $stmt = $conn->prepare("SELECT o.*, p.name as product_name, u.full_name as buyer_name 
                               FROM orders o 
                               JOIN products p ON o.product_id = p.id 
                               JOIN users u ON o.buyer_id = u.id 
                               WHERE o.farmer_id = ? 
                               ORDER BY o.created_at DESC");
    } else {
        $stmt = $conn->prepare("SELECT o.*, p.name as product_name, u.full_name as farmer_name 
                               FROM orders o 
                               JOIN products p ON o.product_id = p.id 
                               JOIN users u ON o.farmer_id = u.id 
                               WHERE o.buyer_id = ? 
                               ORDER BY o.created_at DESC");
    }
    
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();
    return $result->fetch_all(MYSQLI_ASSOC);
}
?>
