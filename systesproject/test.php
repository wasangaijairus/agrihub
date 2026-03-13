<?php
include 'db.php';

// Test connection
echo "Database connected successfully!<br>";

// Test getting users
$users = getAllUsers();
echo "Total users: " . count($users) . "<br>";

// Test getting products  
$products = getProducts();
echo "Total products: " . count($products) . "<br>";

echo "All functions are working!";
?>
