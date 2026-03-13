/**
 * Agriculture Hub Uganda - Main JavaScript
 * Handles all interactivity for the marketplace platform
 */

// ========================================
// DOM Elements
// ========================================
const mainNav = document.getElementById('mainNav');
const productModal = document.getElementById('productModal');
const modalBody = document.getElementById('modalBody');
const alertMessage = document.getElementById('alertMessage');

// ========================================
// Navigation
// ========================================

/**
 * Toggle mobile menu
 */
function toggleMenu() {
    if (mainNav) {
        mainNav.classList.toggle('active');
    }
}

// Close mobile menu when clicking outside
document.addEventListener('click', function(event) {
    if (mainNav && !mainNav.contains(event.target) && !event.target.closest('.menu-toggle')) {
        mainNav.classList.remove('active');
    }
});

// ========================================
// Product Functions
// ========================================

/**
 * Search products
 */
function searchProducts() {
    const searchInput = document.getElementById('searchInput').value.toLowerCase();
    const products = document.querySelectorAll('.product-card');
    
    products.forEach(product => {
        const name = product.querySelector('h3').textContent.toLowerCase();
        const description = product.querySelector('.description').textContent.toLowerCase();
        const location = product.querySelector('.location').textContent.toLowerCase();
        
        if (name.includes(searchInput) || description.includes(searchInput) || location.includes(searchInput)) {
            product.style.display = 'block';
        } else {
            product.style.display = 'none';
        }
    });
}

/**
 * Filter products by category, region, and price
 */
function filterProducts() {
    const categoryFilter = document.getElementById('categoryFilter')?.value;
    const regionFilter = document.getElementById('regionFilter')?.value;
    const priceFilter = document.getElementById('priceFilter')?.value;
    
    const products = document.querySelectorAll('.product-card');
    
    products.forEach(product => {
        let showProduct = true;
        
        // Category filter
        if (categoryFilter && product.dataset.category !== categoryFilter) {
            showProduct = false;
        }
        
        // Region filter
        if (regionFilter && product.dataset.region !== regionFilter) {
            showProduct = false;
        }
        
        // Price filter
        if (priceFilter && product.dataset.price) {
            const price = parseInt(product.dataset.price);
            const [min, max] = priceFilter.split('-').map(v => v.replace('+', ''));
            
            if (max) {
                if (price < parseInt(min) || price > parseInt(max)) {
                    showProduct = false;
                }
            } else {
                if (price < parseInt(min)) {
                    showProduct = false;
                }
            }
        }
        
        product.style.display = showProduct ? 'block' : 'none';
    });
}

/**
 * Sort products
 */
function sortProducts() {
    const sortFilter = document.getElementById('sortFilter')?.value;
    const productList = document.getElementById('productList');
    
    if (!productList) return;
    
    const products = Array.from(productList.querySelectorAll('.product-card'));
    
    products.sort((a, b) => {
        const priceA = parseInt(a.dataset.price) || 0;
        const priceB = parseInt(b.dataset.price) || 0;
        
        if (sortFilter === 'price-low') {
            return priceA - priceB;
        } else if (sortFilter === 'price-high') {
            return priceB - priceA;
        }
        // For 'newest', keep original order
        return 0;
    });
    
    products.forEach(product => productList.appendChild(product));
}

// ========================================
// Product Storage Functions (localStorage)
// ========================================

/**
 * Get all products from localStorage
 */
function getProducts() {
    const products = localStorage.getItem('agrihub_products');
    return products ? JSON.parse(products) : [];
}

/**
 * Save products to localStorage
 */
function saveProducts(products) {
    localStorage.setItem('agrihub_products', JSON.stringify(products));
    console.log('Products saved to localStorage, count:', products.length);
}

/**
 * Add a new product
 */
function addProduct(productData) {
    const products = getProducts();
    const newProduct = {
        id: Date.now(),
        ...productData,
        createdAt: new Date().toISOString()
    };
    products.unshift(newProduct); // Add to beginning
    saveProducts(products);
    console.log('Product added:', newProduct);
    return newProduct;
}

/**
 * Get product by ID
 */
function getProductById(productId) {
    const products = getProducts();
    return products.find(p => p.id == productId);
}

/**
 * Load products dynamically on page load
 */
function loadProductsOnPage() {
    const productList = document.getElementById('productList');
    if (!productList) return;
    
    const products = getProducts();
    
    if (products.length === 0) {
        // No products yet, show message
        productList.innerHTML = `
            <div style="text-align: center; padding: 3rem; grid-column: 1/-1;">
                <i class="fas fa-box-open" style="font-size: 4rem; color: var(--text-light); margin-bottom: 1rem;"></i>
                <h3>No Products Available</h3>
                <p>Be the first to list your products!</p>
                <a href="sell.html" class="btn btn-primary">Sell a Product</a>
            </div>
        `;
        return;
    }
    
    // Clear existing content and add products from localStorage
    productList.innerHTML = products.map(product => {
        const imageSrc = product.image || `https://via.placeholder.com/300x200?text=${encodeURIComponent(product.productName)}`;
        const priceFormatted = new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(product.price);
        const regionDisplay = product.region ? product.region.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) : '';
        const districtDisplay = product.district || '';
        
        return `
            <div class="product-card fade-in" data-category="${product.category || ''}" data-region="${product.region || ''}" data-price="${product.price || 0}">
                <img src="${imageSrc}" alt="${product.productName}" onerror="this.src='https://via.placeholder.com/300x200?text=${encodeURIComponent(product.productName)}'">
                <div class="product-card-content">
                    <h3>${product.productName}</h3>
                    <p class="price">${priceFormatted}/${product.unit || 'kg'}</p>
                    <p class="description">${product.description || 'No description provided.'}</p>
                    <p class="location"><i class="fas fa-map-marker-alt"></i> ${districtDisplay}, ${regionDisplay}</p>
                    <div style="display: flex; gap: 0.5rem;">
                        <button class="btn btn-success" onclick="viewProduct(${product.id})">View Details</button>
                        <button class="btn btn-primary" onclick="addToCart(${product.id})"><i class="fas fa-cart-plus"></i></button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Load products when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    loadProductsOnPage();
});

/**
 * View product details
 */
function viewProduct(productId) {
    // Get product from localStorage
    const product = getProductById(productId);
    
    if (!product) {
        modalBody.innerHTML = '<p>Product details not found.</p>';
    } else {
        const priceFormatted = new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(product.price);
        const imageSrc = product.image || `https://via.placeholder.com/400x300?text=${encodeURIComponent(product.productName)}`;
        const regionDisplay = product.region ? product.region.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) : 'N/A';
        const categoryDisplay = product.category ? product.category.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) : 'N/A';
        
        modalBody.innerHTML = `
            <div class="product-detail">
                <div class="product-detail-image">
                    <img src="${imageSrc}" alt="${product.productName}">
                </div>
                <div class="product-detail-info">
                    <h1>${product.productName}</h1>
                    <p class="price">${priceFormatted}/${product.unit || 'kg'}</p>
                    <p class="description">${product.description}</p>
                    <div class="product-meta">
                        <p><strong>Category:</strong> ${categoryDisplay}</p>
                        <p><strong>Region:</strong> ${regionDisplay}</p>
                        <p><strong>Location:</strong> ${product.district || 'N/A'}, ${regionDisplay}</p>
                        <p><strong>Available:</strong> ${product.quantity} ${product.unit || 'kg'}</p>
                        <p><strong>Quality:</strong> Seller Listed</p>
                    </div>
                    <div style="margin-top: 1rem;">
                        <p><strong>Seller:</strong> ${product.farmerName || 'N/A'}</p>
                        <p><strong>Contact:</strong> ${product.phone || 'N/A'}</p>
                    </div>
                    <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                        <button class="btn btn-primary" onclick="contactSeller('${product.phone || ''}')">
                            <i class="fas fa-phone"></i> Contact Seller
                        </button>
                        <button class="btn btn-success" onclick="orderProduct(${productId})">
                            <i class="fas fa-shopping-cart"></i> Order Now
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
    
    productModal.classList.add('active');
}

/**
 * Close product modal
 */
function closeModal() {
    if (productModal) {
        productModal.classList.remove('active');
    }
}

// ========================================
// Authentication Functions
// ========================================

/**
 * Check if user is logged in
 */
function isLoggedIn() {
    return localStorage.getItem('agrihub_logged_in') === 'true';
}

/**
 * Get current user info
 */
function getCurrentUser() {
    const user = localStorage.getItem('agrihub_user');
    return user ? JSON.parse(user) : null;
}

/**
 * Login user
 */
function loginUser(userData) {
    localStorage.setItem('agrihub_logged_in', 'true');
    localStorage.setItem('agrihub_user', JSON.stringify(userData));
    showAlert('Login successful! Redirecting...', 'success');
}

/**
 * Logout user
 */
function logoutUser() {
    localStorage.removeItem('agrihub_logged_in');
    localStorage.removeItem('agrihub_user');
    showAlert('Logged out successfully!', 'success');
    setTimeout(function() {
        window.location.href = 'home.html';
    }, 1000);
}

/**
 * Require login - redirect to login page if not logged in
 */
function requireLogin() {
    if (!isLoggedIn()) {
        showAlert('Please log in to continue. Redirecting to login page...', 'error');
        setTimeout(function() {
            window.location.href = 'login.html';
        }, 1500);
        return false;
    }
    return true;
}

// ========================================
// Notification Functions
// ========================================

/**
 * Get notifications from localStorage
 */
function getNotifications() {
    const notifications = localStorage.getItem('agrihub_notifications');
    return notifications ? JSON.parse(notifications) : [];
}

/**
 * Save notifications to localStorage
 */
function saveNotifications(notifications) {
    localStorage.setItem('agrihub_notifications', JSON.stringify(notifications));
}

/**
 * Add a notification
 */
function addNotification(notification) {
    const notifications = getNotifications();
    notifications.unshift({
        id: Date.now(),
        ...notification,
        createdAt: new Date().toISOString(),
        read: false
    });
    saveNotifications(notifications);
    updateNotificationBadge();
}

/**
 * Mark notification as read
 */
function markNotificationRead(notificationId) {
    const notifications = getNotifications();
    const index = notifications.findIndex(n => n.id === notificationId);
    if (index !== -1) {
        notifications[index].read = true;
        saveNotifications(notifications);
        updateNotificationBadge();
    }
}

/**
 * Mark all notifications as read
 */
function markAllNotificationsRead() {
    const notifications = getNotifications();
    notifications.forEach(n => n.read = true);
    saveNotifications(notifications);
    updateNotificationBadge();
}

/**
 * Get unread notification count
 */
function getUnreadCount() {
    const notifications = getNotifications();
    return notifications.filter(n => !n.read).length;
}

/**
 * Update notification badge display
 */
function updateNotificationBadge() {
    const badge = document.getElementById('notificationBadge');
    const count = getUnreadCount();
    if (badge) {
        badge.textContent = count > 0 ? count : '';
        badge.style.display = count > 0 ? 'flex' : 'none';
    }
}

/**
 * Show notification panel
 */
function showNotifications() {
    const notifications = getNotifications();
    const panel = document.getElementById('notificationPanel');
    
    if (panel) {
        if (notifications.length === 0) {
            panel.innerHTML = '<div style="padding: 1rem; text-align: center; color: var(--text-light);">No notifications yet</div>';
        } else {
            panel.innerHTML = notifications.map(n => {
                const date = new Date(n.createdAt).toLocaleString();
                const icon = n.type === 'order' ? 'fa-shopping-cart' : n.type === 'message' ? 'fa-envelope' : 'fa-bell';
                return `
                    <div style="padding: 1rem; border-bottom: 1px solid var(--border-color); cursor: pointer; background: ${n.read ? 'transparent' : 'var(--bg-light)'};" onclick="markNotificationRead(${n.id});">
                        <p style="margin: 0; font-weight: ${n.read ? 'normal' : 'bold'};"><i class="fas ${icon}"></i> ${n.message}</p>
                        <small style="color: var(--text-light);">${date}</small>
                    </div>
                `;
            }).join('');
        }
    }
}

/**
 * Notify farmer about new order
 */
function notifyFarmerOrder(productName, buyerName, quantity, amount) {
    // Add notification for farmer
    addNotification({
        type: 'order',
        title: 'New Order Received',
        message: `${buyerName} ordered ${quantity} of ${productName} for ${amount}`,
        productName: productName
    });
    showAlert('Order placed! The farmer has been notified.', 'success');
}

/**
 * Add product to cart - requires login
 */
function addToCart(productId) {
    if (!requireLogin()) {
        return;
    }
    
    const product = getProductById(productId);
    if (!product) {
        showAlert('Product not found.', 'error');
        return;
    }
    
    let cart = getCart();
    
    // Check if product already in cart
    const existingItem = cart.find(item => item.productId == productId);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            productId: product.id,
            productName: product.productName,
            price: product.price,
            quantity: 1,
            unit: product.unit,
            image: product.image,
            farmerName: product.farmerName,
            phone: product.phone
        });
    }
    
    saveCart(cart);
    updateCartCount();
    showAlert('Product added to cart!', 'success');
}

/**
 * Checkout - requires login
 */
function checkout() {
    if (!requireLogin()) {
        return;
    }
    
    const cart = getCart();
    if (cart.length === 0) {
        showAlert('Your cart is empty.', 'error');
        return;
    }
    
    // Show payment message
    alert("Please note that payments are currently made on site or upon delivery.\nWe do not support online payments at this time.\nThank you for your understanding.");
    
    const user = getCurrentUser();
    
    // Save order
    const orders = JSON.parse(localStorage.getItem('agrihub_orders') || '[]');
    const newOrder = {
        id: Date.now(),
        items: cart,
        buyerName: user ? user.name : 'Guest',
        buyerEmail: user ? user.email : '',
        total: getCartTotal(),
        status: 'pending',
        createdAt: new Date().toISOString()
    };
    orders.unshift(newOrder);
    localStorage.setItem('agrihub_orders', JSON.stringify(orders));
    
    // Clear cart
    saveCart([]);
    loadCartOnPage();
    
    showAlert('Order placed successfully! Please contact the seller for payment and delivery arrangements.', 'success');
}

/**
 * Order product - requires login
 */
function orderProduct(productId) {
    if (!requireLogin()) {
        return;
    }
    
    const buyer = getCurrentUser();
    
    // Check if user is a guest
    if (buyer && buyer.isGuest) {
        showAlert('Please register or login to complete your purchase.', 'error');
        setTimeout(function() {
            window.location.href = 'login.html';
        }, 1500);
        return;
    }
    
    const product = getProductById(productId);
    
    if (!product) {
        showAlert('Product not found.', 'error');
        return;
    }
    
    // Get existing orders or create new array
    const orders = JSON.parse(localStorage.getItem('agrihub_orders') || '[]');
    
    // Create new order
    const newOrder = {
        id: Date.now(),
        productId: productId,
        productName: product.productName,
        sellerName: product.farmerName || 'Unknown Seller',
        sellerPhone: product.phone || '',
        buyerName: buyer.name || buyer.email,
        buyerEmail: buyer.email,
        quantity: 1,
        amount: product.price,
        status: 'pending',
        createdAt: new Date().toISOString()
    };
    
    orders.push(newOrder);
    localStorage.setItem('agrihub_orders', JSON.stringify(orders));
    
    // Notify farmer
    notifyFarmerOrder(
        product.productName, 
        buyer.name || buyer.email, 
        '1 ' + (product.unit || 'kg'),
        new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(product.price)
    );
    
    // Add order notification for buyer too
    addNotification({
        type: 'order',
        title: 'Order Placed',
        message: `Your order for ${product.productName} has been placed. The farmer will contact you soon.`,
        orderId: newOrder.id
    });
    
    closeModal();
    showAlert('Order placed successfully! The farmer will contact you soon.', 'success');
}

// Close modal when clicking outside
if (productModal) {
    productModal.addEventListener('click', function(event) {
        if (event.target === productModal) {
            closeModal();
        }
    });
}

// ========================================
// Form Functions
// ========================================

/**
 * Submit product listing (sell.html)
 */
function submitProduct(event) {
    event.preventDefault();
    
    // Get form data
    const form = event.target;
    const formData = new FormData(form);
    
    // Get image file if available
    const imageInput = document.getElementById('productImage');
    const imageFile = imageInput && imageInput.files ? imageInput.files[0] : null;
    
    // Show loading
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    submitBtn.disabled = true;
    
    // If there's an image, try to upload via PHP
    if (imageFile) {
        // Check if PHP upload function exists
        if (typeof uploadImagePHP === 'function') {
            uploadImagePHP(imageFile)
                .then(result => {
                    if (result.error) {
                        console.warn('PHP upload failed, using placeholder');
                        const placeholderUrl = `https://via.placeholder.com/400x300?text=${encodeURIComponent(formData.get('productName') || 'Product')}`;
                        finalizeProductSubmission(formData, placeholderUrl);
                        return;
                    }
                    finalizeProductSubmission(formData, result.url);
                })
                .catch(err => {
                    console.warn('Image upload error:', err);
                    const placeholderUrl = `https://via.placeholder.com/400x300?text=${encodeURIComponent(formData.get('productName') || 'Product')}`;
                    finalizeProductSubmission(formData, placeholderUrl);
                });
        } else if (typeof uploadImage === 'function') {
            // Fallback to Firebase
            uploadImage(imageFile, 'products')
                .then(result => {
                    if (result.error) {
                        const placeholderUrl = `https://via.placeholder.com/400x300?text=${encodeURIComponent(formData.get('productName') || 'Product')}`;
                        finalizeProductSubmission(formData, placeholderUrl);
                        return;
                    }
                    finalizeProductSubmission(formData, result.url);
                })
                .catch(err => {
                    const placeholderUrl = `https://via.placeholder.com/400x300?text=${encodeURIComponent(formData.get('productName') || 'Product')}`;
                    finalizeProductSubmission(formData, placeholderUrl);
                });
        } else {
            // No upload function, use placeholder
            const placeholderUrl = `https://via.placeholder.com/400x300?text=${encodeURIComponent(formData.get('productName') || 'Product')}`;
            finalizeProductSubmission(formData, placeholderUrl);
        }
    } else {
        // No image, use placeholder
        const placeholderUrl = `https://via.placeholder.com/400x300?text=${encodeURIComponent(formData.get('productName') || 'Product')}`;
        finalizeProductSubmission(formData, placeholderUrl);
    }
}

function finalizeProductSubmission(formData, imageUrl) {
    // Get form data
    const productName = formData.get('productName');
    const price = formData.get('price');
    const quantity = formData.get('quantity');
    
    if (!productName || !price || !quantity) {
        showAlert('Please fill in all required fields.', 'error');
        return;
    }
    
    // Create product object - use imageUrl from Firebase Storage OR placeholder
    const productData = {
        productName: productName,
        category: formData.get('category'),
        unit: formData.get('unit'),
        price: parseInt(price),
        quantity: parseInt(quantity),
        description: formData.get('description'),
        region: formData.get('region'),
        district: formData.get('district'),
        address: formData.get('address'),
        image: imageUrl || '',  // Use Firebase URL or empty
        farmerName: formData.get('farmerName'),
        phone: formData.get('phone'),
        email: formData.get('email'),
        delivery: formData.get('delivery'),
        deliveryNote: formData.get('deliveryNote')
    };
    
    // Save to localStorage (now only stores URL, not base64)
    addProduct(productData);
    
    // Show success message and redirect to products page
    showAlert('Product listed successfully! Redirecting to products page...', 'success');
    
    // Reset form
    document.getElementById('sellProductForm').reset();
    document.getElementById('imagePreview').innerHTML = '';
    
    // Redirect to products page after short delay
    setTimeout(function() {
        window.location.href = 'products.html';
    }, 1500);
}

/**
 * Submit contact form
 */
function submitContact(event) {
    event.preventDefault();
    
    const form = event.target;
    const name = form.name?.value;
    const email = form.email?.value;
    const message = form.message?.value;
    
    if (!name || !email || !message) {
        showAlert('Please fill in all required fields.', 'error');
        return;
    }
    
    showAlert('Message sent successfully! We will get back to you soon.', 'success');
    form.reset();
}

/**
 * Submit login form
 */
function submitLogin(event) {
    event.preventDefault();
    
    const form = event.target;
    const email = form.email?.value;
    const password = form.password?.value;
    const userType = form.userType?.value;
    
    // Check for redirect parameter
    const urlParams = new URLSearchParams(window.location.search);
    const redirectParam = urlParams.get('redirect');
    
    if (!email || !password) {
        showAlert('Please enter your email and password.', 'error');
        return;
    }
    
    // Check if admin login
    if (email === 'admin@agrihub.ug' && (password === 'admin123' || password === 'admin')) {
        const userData = {
            email: email,
            userType: 'admin',
            name: 'Admin User'
        };
        loginUser(userData);
        window.location.href = 'admin/dashboard.html';
        return;
    }
    
    // Store user info in localStorage
    const userData = {
        email: email,
        userType: userType,
        name: email.split('@')[0]
    };
    
    loginUser(userData);
    
    // Redirect based on user type or redirect parameter
    if (redirectParam === 'admin') {
        // If trying to access admin without admin credentials
        showAlert('Invalid admin credentials. Please use admin@agrihub.ug', 'error');
        return;
    } else if (userType === 'farmer') {
        window.location.href = 'dashboard-farmer.html';
    } else {
        window.location.href = 'dashboard-buyer.html';
    }
}

/**
 * Submit registration form
 */
function submitRegister(event) {
    event.preventDefault();
    
    const form = event.target;
    const name = form.name?.value;
    const email = form.email?.value;
    const phone = form.phone?.value;
    const password = form.password?.value;
    const confirmPassword = form.confirmPassword?.value;
    const userType = form.userType?.value;
    
    if (!name || !email || !phone || !password) {
        showAlert('Please fill in all required fields.', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showAlert('Passwords do not match.', 'error');
        return;
    }
    
    if (!userType) {
        showAlert('Please select account type (Farmer or Buyer).', 'error');
        return;
    }
    
    // Get additional user data
    const userData = {
        name: name,
        phone: phone,
        user_type: userType
    };
    
    // Add farmer/buyer specific fields
    if (userType === 'farmer') {
        userData.district = form.district?.value || '';
        userData.region = form.region?.value || '';
        userData.farmType = form.farmType?.value || '';
        userData.mainCrops = form.mainCrops?.value || '';
    } else if (userType === 'buyer') {
        userData.businessType = form.businessType?.value || '';
        userData.businessName = form.businessName?.value || '';
    }
    
    // Show loading
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating account...';
    submitBtn.disabled = true;
    
    // Register with Firebase
    supabaseSignUp(email, password, userData)
        .then(result => {
            if (result.error) {
                showAlert(result.error, 'error');
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            } else {
                showAlert('Registration successful! Please check your email to verify your account, then login.', 'success');
                form.reset();
                
                // Reset user type fields
                document.getElementById('farmerFields').style.display = 'none';
                document.getElementById('buyerFields').style.display = 'none';
                
                // Redirect to login after 3 seconds
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 3000);
            }
        })
        .catch(error => {
            showAlert('Registration failed: ' + error.message, 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        });
}

// ========================================
// Helper Functions
// ========================================

/**
 * Show alert message
 */
function showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        ${message}
    `;
    
    // Add to page
    const container = document.querySelector('.container');
    if (container) {
        container.insertBefore(alertDiv, container.firstChild);
        
        // Remove after 5 seconds
        setTimeout(() => {
            alertDiv.remove();
        }, 5000);
    }
}

/**
 * Preview uploaded image
 */
function previewImage(event) {
    const file = event.target.files[0];
    const preview = document.getElementById('imagePreview');
    
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            preview.innerHTML = `<img src="${e.target.result}" style="max-width: 200px; border-radius: 8px;">`;
        };
        reader.readAsDataURL(file);
    } else {
        preview.innerHTML = '';
    }
}

/**
 * Toggle password visibility
 */
function togglePassword(fieldId) {
    const field = document.getElementById(fieldId);
    if (field) {
        field.type = field.type === 'password' ? 'text' : 'password';
    }
}

// ========================================
// Dashboard Functions
// ========================================

/**
 * Switch dashboard tabs
 */
function switchTab(tabName) {
    // Hide all tab contents
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => {
        content.style.display = 'none';
    });
    
    // Remove active class from all tabs
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Show selected tab content
    const selectedContent = document.getElementById(tabName);
    if (selectedContent) {
        selectedContent.style.display = 'block';
    }
    
    // Add active class to clicked tab
    const activeTab = document.querySelector(`[onclick="switchTab('${tabName}')"]`);
    if (activeTab) {
        activeTab.classList.add('active');
    }
}

/**
 * Update product status
 */
function updateStatus(productId, status) {
    showAlert(`Product status updated to ${status}`, 'success');
}

/**
 * Delete product
 */
function deleteProduct(productId) {
    if (confirm('Are you sure you want to delete this product?')) {
        showAlert('Product deleted successfully', 'success');
    }
}

// ========================================
// Cart Functions
// ========================================

// ========================================
// Cart Functions
// ========================================

/**
 * Get cart from localStorage
 */
function getCart() {
    const cart = localStorage.getItem('agrihub_cart');
    return cart ? JSON.parse(cart) : [];
}

/**
 * Save cart to localStorage
 */
function saveCart(cart) {
    localStorage.setItem('agrihub_cart', JSON.stringify(cart));
}

/**
 * Add product to cart
 */
function addToCart(productId) {
    const product = getProductById(productId);
    
    if (!product) {
        showAlert('Product not found.', 'error');
        return;
    }
    
    let cart = getCart();
    
    // Check if product already in cart
    const existingItem = cart.find(item => item.productId == productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            productId: productId,
            productName: product.productName,
            price: product.price,
            unit: product.unit,
            image: product.image,
            quantity: 1
        });
    }
    
    saveCart(cart);
    showAlert(`${product.productName} added to cart!`, 'success');
}

/**
 * Remove product from cart
 */
function removeFromCart(productId) {
    let cart = getCart();
    cart = cart.filter(item => item.productId != productId);
    saveCart(cart);
    loadCartOnPage();
    showAlert('Item removed from cart.', 'success');
}

/**
 * Update cart item quantity
 */
function updateCartQuantity(productId, change) {
    let cart = getCart();
    const item = cart.find(item => item.productId == productId);
    
    if (item) {
        item.quantity += change;
        if (item.quantity < 1) {
            item.quantity = 1;
        }
        saveCart(cart);
        loadCartOnPage();
    }
}

/**
 * Clear cart
 */
function clearCart() {
    if (confirm('Are you sure you want to clear the cart?')) {
        saveCart([]);
        loadCartOnPage();
        showAlert('Cart cleared.', 'success');
    }
}

/**
 * Get cart total
 */
function getCartTotal() {
    const cart = getCart();
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
}

/**
 * Load cart on page
 */
function loadCartOnPage() {
    const cartItemsContainer = document.getElementById('cartItems');
    const cartSummaryContainer = document.getElementById('cartSummary');
    
    if (!cartItemsContainer) return;
    
    const cart = getCart();
    
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `
            <div style="text-align: center; padding: 3rem;">
                <i class="fas fa-shopping-cart" style="font-size: 4rem; color: var(--text-light); margin-bottom: 1rem;"></i>
                <h3>Your Cart is Empty</h3>
                <p>Browse products and add items to your cart.</p>
                <a href="products.html" class="btn btn-primary">Browse Products</a>
            </div>
        `;
        if (cartSummaryContainer) {
            cartSummaryContainer.innerHTML = '';
        }
        return;
    }
    
    cartItemsContainer.innerHTML = cart.map(item => {
        const imageSrc = item.image || `https://via.placeholder.com/100x100?text=${encodeURIComponent(item.productName)}`;
        const priceFormatted = new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(item.price);
        const subtotal = item.price * item.quantity;
        const subtotalFormatted = new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(subtotal);
        
        return `
            <div class="cart-item">
                <img src="${imageSrc}" alt="${item.productName}" onerror="this.src='https://via.placeholder.com/100x100?text=${encodeURIComponent(item.productName)}'">
                <div class="cart-item-details">
                    <h4>${item.productName}</h4>
                    <p class="price">${priceFormatted}/${item.unit || 'kg'}</p>
                    <div class="quantity-control">
                        <button class="btn btn-sm" onclick="updateCartQuantity(${item.productId}, -1)">-</button>
                        <span>${item.quantity}</span>
                        <button class="btn btn-sm" onclick="updateCartQuantity(${item.productId}, 1)">+</button>
                    </div>
                </div>
                <div class="cart-item-actions">
                    <p class="subtotal">${subtotalFormatted}</p>
                    <button class="btn btn-danger btn-sm" onclick="removeFromCart(${item.productId})">
                        <i class="fas fa-trash"></i> Remove
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    // Update cart summary
    if (cartSummaryContainer) {
        const total = getCartTotal();
        const totalFormatted = new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(total);
        
        cartSummaryContainer.innerHTML = `
            <h4>Order Summary</h4>
            <div class="summary-row">
                <span>Items (${cart.reduce((sum, item) => sum + item.quantity, 0)})</span>
                <span>${totalFormatted}</span>
            </div>
            <div class="summary-row total">
                <span>Total</span>
                <span>${totalFormatted}</span>
            </div>
            <button class="btn btn-success" style="width: 100%; margin-top: 1rem;" onclick="checkout()">
                <i class="fas fa-check"></i> Proceed to Checkout
            </button>
            <button class="btn btn-outline" style="width: 100%; margin-top: 0.5rem;" onclick="clearCart()">
                Clear Cart
            </button>
        `;
    }
}

/**
 * Checkout
 */
function checkout() {
    const user = getCurrentUser();
    
    // Check if user is a guest
    if (user && user.isGuest) {
        showAlert('Please register or login to complete your purchase.', 'error');
        setTimeout(function() {
            window.location.href = 'login.html';
        }, 1500);
        return;
    }
    
    if (!requireLogin()) {
        return;
    }
    
    const cart = getCart();
    if (cart.length === 0) {
        showAlert('Your cart is empty.', 'error');
        return;
    }
    
    // Show payment message
    alert("Please note that payments are currently made on site or upon delivery.\nWe do not support online payments at this time.\nThank you for your understanding.");
    
    // Save order
    const orders = JSON.parse(localStorage.getItem('agrihub_orders') || '[]');
    const newOrder = {
        id: Date.now(),
        items: cart,
        buyerName: user ? user.name : 'Guest',
        buyerEmail: user ? user.email : '',
        total: getCartTotal(),
        status: 'pending',
        createdAt: new Date().toISOString()
    };
    orders.unshift(newOrder);
    localStorage.setItem('agrihub_orders', JSON.stringify(orders));
    
    // Clear cart
    saveCart([]);
    loadCartOnPage();
    
    showAlert('Order placed successfully! Please contact the seller for payment and delivery arrangements.', 'success');
}

// Load cart when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    loadCartOnPage();
});

// ========================================
// Order Management Functions
// ========================================

/**
 * Get orders from localStorage
 */
function getOrders() {
    const orders = localStorage.getItem('agrihub_orders');
    return orders ? JSON.parse(orders) : [];
}

/**
 * Load buyer orders on dashboard
 */
function loadBuyerOrders() {
    const ordersList = document.getElementById('buyerOrdersList');
    if (!ordersList) return;
    
    const user = getCurrentUser();
    if (!user) return;
    
    const orders = getOrders();
    const buyerOrders = orders.filter(order => 
        order.buyerEmail === user.email || 
        order.buyerName === user.name ||
        (order.items && order.buyerEmail === user.email)
    );
    
    if (buyerOrders.length === 0) {
        ordersList.innerHTML = '<div style="text-align: center; padding: 2rem;"><i class="fas fa-shopping-cart" style="font-size: 3rem; color: var(--text-light); margin-bottom: 1rem;"></i><p>No orders yet. Browse products to make your first order!</p></div>';
        return;
    }
    
    ordersList.innerHTML = buyerOrders.map(order => {
        const date = new Date(order.createdAt).toLocaleDateString();
        const statusClass = order.status === 'pending' ? 'status-pending' : order.status === 'completed' ? 'status-completed' : 'status-cancelled';
        
        let itemsHtml = '';
        if (order.items && order.items.length > 0) {
            // Cart checkout order
            itemsHtml = order.items.map(item => 
                `<div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                    <span>${item.productName} x${item.quantity}</span>
                    <span>${new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(item.price * item.quantity)}</span>
                </div>`
            ).join('');
        } else {
            // Single product order
            itemsHtml = `<div style="display: flex; justify-content: space-between; padding: 0.5rem 0;">
                <span>${order.productName} x${order.quantity || 1}</span>
                <span>${new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(order.amount)}</span>
            </div>`;
        }
        
        const total = order.total || (order.amount || 0);
        
        return `<div class="order-card" style="background: var(--white); border-radius: var(--border-radius); padding: 1.5rem; margin-bottom: 1rem; box-shadow: var(--shadow);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                <h4 style="margin: 0;">Order #${order.id}</h4>
                <span class="${statusClass}" style="padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.85rem; background: ${order.status === 'pending' ? '#fff3cd' : order.status === 'completed' ? '#d4edda' : '#f8d7da'}; color: ${order.status === 'pending' ? '#856404' : order.status === 'completed' ? '#155724' : '#721c24'};">${order.status.charAt(0).toUpperCase() + order.status.slice(1)}</span>
            </div>
            <div style="margin-bottom: 1rem;">
                ${itemsHtml}
            </div>
            <div style="display: flex; justify-content: space-between; border-top: 1px solid var(--border-color); padding-top: 1rem;">
                <span><strong>Total:</strong></span>
                <span style="font-size: 1.2rem; color: var(--primary-color); font-weight: bold;">${new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(total)}</span>
            </div>
            <div style="margin-top: 1rem; font-size: 0.9rem; color: var(--text-light);">
                <p style="margin: 0;"><i class="fas fa-calendar"></i> ${date}</p>
            </div>
        </div>`;
    }).join('');
    
    // Update order counts
    updateOrderCounts(buyerOrders);
}

/**
 * Update order counts on dashboard
 */
function updateOrderCounts(orders) {
    const pendingEl = document.getElementById('pendingOrdersCount');
    const completedEl = document.getElementById('completedOrdersCount');
    
    if (pendingEl || completedEl) {
        const pending = orders.filter(o => o.status === 'pending').length;
        const completed = orders.filter(o => o.status === 'completed').length;
        
        if (pendingEl) pendingEl.textContent = pending;
        if (completedEl) completedEl.textContent = completed;
    }
}

/**
 * Load farmer orders on dashboard
 */
function loadFarmerOrders() {
    const ordersList = document.getElementById('farmerOrdersList');
    if (!ordersList) return;
    
    const user = getCurrentUser();
    if (!user) return;
    
    const orders = getOrders();
    const farmerOrders = orders.filter(order => 
        order.sellerName === user.name || 
        order.sellerEmail === user.email
    );
    
    if (farmerOrders.length === 0) {
        ordersList.innerHTML = '<div style="text-align: center; padding: 2rem;"><i class="fas fa-shopping-cart" style="font-size: 3rem; color: var(--text-light); margin-bottom: 1rem;"></i><p>No orders yet. Your products will appear here when customers order them.</p></div>';
        return;
    }
    
    ordersList.innerHTML = farmerOrders.map(order => {
        const date = new Date(order.createdAt).toLocaleDateString();
        const statusClass = order.status === 'pending' ? 'status-pending' : order.status === 'completed' ? 'status-completed' : 'status-cancelled';
        
        let itemsHtml = '';
        if (order.items && order.items.length > 0) {
            itemsHtml = order.items.map(item => 
                `<div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                    <span>${item.productName} x${item.quantity}</span>
                    <span>${new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(item.price * item.quantity)}</span>
                </div>`
            ).join('');
        } else {
            itemsHtml = `<div style="display: flex; justify-content: space-between; padding: 0.5rem 0;">
                <span>${order.productName} x${order.quantity || 1}</span>
                <span>${new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(order.amount)}</span>
            </div>`;
        }
        
        const total = order.total || (order.amount || 0);
        
        return `<div class="order-card" style="background: var(--white); border-radius: var(--border-radius); padding: 1.5rem; margin-bottom: 1rem; box-shadow: var(--shadow);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                <h4 style="margin: 0;">Order #${order.id}</h4>
                <span class="${statusClass}" style="padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.85rem; background: ${order.status === 'pending' ? '#fff3cd' : order.status === 'completed' ? '#d4edda' : '#f8d7da'}; color: ${order.status === 'pending' ? '#856404' : order.status === 'completed' ? '#155724' : '#721c24'};">${order.status.charAt(0).toUpperCase() + order.status.slice(1)}</span>
            </div>
            <div style="margin-bottom: 1rem;">
                <p><strong>Buyer:</strong> ${order.buyerName || 'N/A'}</p>
                <p><strong>Contact:</strong> ${order.buyerEmail || 'N/A'}</p>
                ${itemsHtml}
            </div>
            <div style="display: flex; justify-content: space-between; border-top: 1px solid var(--border-color); padding-top: 1rem;">
                <span><strong>Total:</strong></span>
                <span style="font-size: 1.2rem; color: var(--primary-color); font-weight: bold;">${new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(total)}</span>
            </div>
            <div style="margin-top: 1rem; display: flex; gap: 0.5rem;">
                ${order.status === 'pending' ? `<button class="btn btn-success" onclick="completeOrder(${order.id})" style="padding: 0.5rem 1rem; font-size: 0.9rem;"><i class="fas fa-check"></i> Mark Complete</button>` : ''}
            </div>
            <div style="margin-top: 1rem; font-size: 0.9rem; color: var(--text-light);">
                <p style="margin: 0;"><i class="fas fa-calendar"></i> ${date}</p>
            </div>
        </div>`;
    }).join('');
    
    // Update farmer order counts
    const pendingEl = document.getElementById('pendingOrdersCount');
    const completedEl = document.getElementById('completedOrdersCount');
    
    if (pendingEl || completedEl) {
        const pending = farmerOrders.filter(o => o.status === 'pending').length;
        const completed = farmerOrders.filter(o => o.status === 'completed').length;
        
        if (pendingEl) pendingEl.textContent = pending;
        if (completedEl) completedEl.textContent = completed;
    }
}

/**
 * Complete an order (for farmers)
 */
function completeOrder(orderId) {
    const orders = getOrders();
    const orderIndex = orders.findIndex(o => o.id === orderId);
    
    if (orderIndex !== -1) {
        orders[orderIndex].status = 'completed';
        localStorage.setItem('agrihub_orders', JSON.stringify(orders));
        
        // Notify buyer
        const order = orders[orderIndex];
        addNotification({
            type: 'order',
            title: 'Order Completed',
            message: `Your order #${orderId} has been completed. Thank you for your purchase!`,
            orderId: orderId
        });
        
        showAlert('Order marked as completed!', 'success');
        loadFarmerOrders();
    }
}

/**
 * Update cart quantity (for quantity input fields)
 */
function updateQuantity(productId, change) {
    const input = document.getElementById(`quantity-${productId}`);
    if (input) {
        let quantity = parseInt(input.value) + change;
        if (quantity < 1) quantity = 1;
        input.value = quantity;
    }
}

/**
 * Remove from cart
 */
function removeFromCart(productId) {
    if (confirm('Are you sure you want to remove this item from your cart?')) {
        let cart = getCart();
        cart = cart.filter(item => item.productId != productId);
        saveCart(cart);
        loadCartOnPage();
        showAlert('Item removed from cart.', 'success');
    }
}

/**
 * Checkout
 */
function checkout() {
    if (!requireLogin()) {
        return;
    }
    
    const cart = getCart();
    if (cart.length === 0) {
        showAlert('Your cart is empty.', 'error');
        return;
    }
    
    // Show payment message
    alert("Please note that payments are currently made on site or upon delivery.\nWe do not support online payments at this time.\nThank you for your understanding.");
    
    const user = getCurrentUser();
    
    // Save order
    const orders = JSON.parse(localStorage.getItem('agrihub_orders') || '[]');
    const newOrder = {
        id: Date.now(),
        items: cart,
        buyerName: user ? user.name : 'Guest',
        buyerEmail: user ? user.email : '',
        total: getCartTotal(),
        status: 'pending',
        createdAt: new Date().toISOString()
    };
    orders.unshift(newOrder);
    localStorage.setItem('agrihub_orders', JSON.stringify(orders));
    
    // Clear cart
    saveCart([]);
    loadCartOnPage();
    
    showAlert('Order placed successfully! Please contact the seller for payment and delivery arrangements.', 'success');
}

/**
 * Close payment modal
 */
function closePaymentModal() {
    const paymentModal = document.getElementById('paymentModal');
    if (paymentModal) {
        paymentModal.classList.remove('active');
    }
}

// Close payment modal when clicking outside
document.addEventListener('click', function(event) {
    const paymentModal = document.getElementById('paymentModal');
    if (paymentModal && paymentModal.classList.contains('active')) {
        if (event.target === paymentModal) {
            closePaymentModal();
        }
    }
});

// ========================================
// Initialize
// ========================================

// Add event listeners when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Search on Enter key
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchProducts();
            }
        });
    }
    
    // Load products on dashboard pages
    loadDashboardProducts();
});

/**
 * Load products on dashboard pages
 */
function loadDashboardProducts() {
    const featuredList = document.getElementById('featuredProductsList');
    const recommendedList = document.getElementById('recommendedProductsList');
    const browseList = document.getElementById('browseProductsList');
    const farmerProductsList = document.getElementById('farmerProductsList');
    
    const products = getProducts();
    
    // If no products, show empty state message
    const emptyMessage = `
        <div style="text-align: center; padding: 2rem; grid-column: 1/-1;">
            <i class="fas fa-box-open" style="font-size: 3rem; color: var(--text-light); margin-bottom: 1rem;"></i>
            <h3>No Products Available</h3>
            <p>Products uploaded by farmers will appear here.</p>
        </div>
    `;
    
    // Featured products for home page
    if (featuredList) {
        if (products.length === 0) {
            featuredList.innerHTML = emptyMessage;
        } else {
            featuredList.innerHTML = products.slice(0, 4).map(product => {
                const imageSrc = product.image || `https://via.placeholder.com/300x200?text=${encodeURIComponent(product.productName)}`;
                const priceFormatted = new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(product.price);
                const regionDisplay = product.region ? product.region.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) : '';
                
                return `
                    <div class="product-card fade-in">
                        <img src="${imageSrc}" alt="${product.productName}" onerror="this.src='https://via.placeholder.com/300x200?text=${encodeURIComponent(product.productName)}'">
                        <div class="product-card-content">
                            <h3>${product.productName}</h3>
                            <p class="price">${priceFormatted}/${product.unit || 'kg'}</p>
                            <p class="description">${product.description || ''}</p>
                            <p class="location"><i class="fas fa-map-marker-alt"></i> ${product.district || ''}, ${regionDisplay}</p>
                            <a href="products.html" class="btn btn-success">View Details</a>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }
    
    if (recommendedList) {
        if (products.length === 0) {
            recommendedList.innerHTML = emptyMessage;
        } else {
            // Show first 3 products as recommendations
            recommendedList.innerHTML = products.slice(0, 3).map(product => {
                const imageSrc = product.image || `https://via.placeholder.com/300x200?text=${encodeURIComponent(product.productName)}`;
                const priceFormatted = new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(product.price);
                const regionDisplay = product.region ? product.region.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) : '';
                
                return `
                    <div class="product-card">
                        <img src="${imageSrc}" alt="${product.productName}" onerror="this.src='https://via.placeholder.com/300x200?text=${encodeURIComponent(product.productName)}'">
                        <div class="product-card-content">
                            <h3>${product.productName}</h3>
                            <p class="price">${priceFormatted}/${product.unit || 'kg'}</p>
                            <p class="location"><i class="fas fa-map-marker-alt"></i> ${product.district || ''}, ${regionDisplay}</p>
                            <button class="btn btn-success" style="width: 100%;" onclick="viewProduct(${product.id})">View Details</button>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }
    
    if (browseList) {
        if (products.length === 0) {
            browseList.innerHTML = emptyMessage;
        } else {
            browseList.innerHTML = products.map(product => {
                const imageSrc = product.image || `https://via.placeholder.com/300x200?text=${encodeURIComponent(product.productName)}`;
                const priceFormatted = new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(product.price);
                const regionDisplay = product.region ? product.region.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) : '';
                
                return `
                    <div class="product-card">
                        <img src="${imageSrc}" alt="${product.productName}" onerror="this.src='https://via.placeholder.com/300x200?text=${encodeURIComponent(product.productName)}'">
                        <div class="product-card-content">
                            <h3>${product.productName}</h3>
                            <p class="price">${priceFormatted}/${product.unit || 'kg'}</p>
                            <p class="description">${product.quantity} ${product.unit || 'kg'} available</p>
                            <p class="location"><i class="fas fa-map-marker-alt"></i> ${product.district || ''}, ${regionDisplay}</p>
                            <div style="display: flex; gap: 0.5rem;">
                                <button class="btn btn-success" style="flex: 1;" onclick="addToCart(${product.id})">Order</button>
                                <button class="btn btn-secondary"><i class="fas fa-heart"></i></button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }
    
    if (farmerProductsList) {
        if (products.length === 0) {
            farmerProductsList.innerHTML = emptyMessage;
        } else {
            farmerProductsList.innerHTML = products.map(product => {
                const imageSrc = product.image || `https://via.placeholder.com/300x200?text=${encodeURIComponent(product.productName)}`;
                const priceFormatted = new Intl.NumberFormat('en-UG', { style: 'currency', currency: 'UGX' }).format(product.price);
                
                return `
                    <div class="product-card">
                        <img src="${imageSrc}" alt="${product.productName}" onerror="this.src='https://via.placeholder.com/300x200?text=${encodeURIComponent(product.productName)}'">
                        <div class="product-card-content">
                            <h3>${product.productName}</h3>
                            <p class="price">${priceFormatted}/${product.unit || 'kg'}</p>
                            <p class="description">${product.quantity} ${product.unit || 'kg'} available</p>
                            <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
                                <button class="btn btn-success" style="flex: 1;">Edit</button>
                                <button class="btn btn-secondary" style="flex: 1;">Active</button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }
}

// ========================================
// Message/Chat System
// ========================================

/**
 * Send message
 */
function sendMessage(event) {
    event.preventDefault();
    
    const messageInput = document.getElementById('messageInput');
    const message = messageInput?.value;
    
    if (!message) return;
    
    // In a real app, this would send to server
    const chatMessages = document.getElementById('chatMessages');
    if (chatMessages) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message sent';
        messageDiv.innerHTML = `
            <p>${message}</p>
            <span class="time">${new Date().toLocaleTimeString()}</span>
        `;
        chatMessages.appendChild(messageDiv);
        messageInput.value = '';
    }
}

/**
 * Open chat
 */
function openChat(sellerId) {
    showAlert('Opening chat with seller...', 'success');
}

// Export functions for use in other scripts
window.toggleMenu = toggleMenu;
window.searchProducts = searchProducts;
window.filterProducts = filterProducts;
window.sortProducts = sortProducts;
window.viewProduct = viewProduct;
window.closeModal = closeModal;
window.addToCart = addToCart;
window.contactSeller = contactSeller;
window.orderProduct = orderProduct;
window.submitProduct = submitProduct;
window.submitContact = submitContact;
window.submitLogin = submitLogin;
window.submitRegister = submitRegister;
window.showAlert = showAlert;
window.previewImage = previewImage;
window.togglePassword = togglePassword;
window.switchTab = switchTab;
window.updateStatus = updateStatus;
window.deleteProduct = deleteProduct;
window.updateQuantity = updateQuantity;
window.removeFromCart = removeFromCart;
window.checkout = checkout;
window.closePaymentModal = closePaymentModal;
window.loadDashboardProducts = loadDashboardProducts;
window.sendMessage = sendMessage;
window.openChat = openChat;
window.isLoggedIn = isLoggedIn;
window.getCurrentUser = getCurrentUser;
window.loginUser = loginUser;
window.logoutUser = logoutUser;
window.requireLogin = requireLogin;
window.getNotifications = getNotifications;
window.addNotification = addNotification;
window.markNotificationRead = markNotificationRead;
window.markAllNotificationsRead = markAllNotificationsRead;
window.getUnreadCount = getUnreadCount;
window.updateNotificationBadge = updateNotificationBadge;
window.showNotificationPanel = showNotificationPanel;
window.notifyFarmerOrder = notifyFarmerOrder;
window.toggleNotificationPanel = function() {
    var panel = document.getElementById('notificationPanel');
    if (panel) {
        panel.style.display = panel.style.display === 'none' || panel.style.display === '' ? 'block' : 'none';
        if (panel.style.display === 'block') {
            showNotificationPanel();
        }
    }
};
window.getOrders = getOrders;
window.loadBuyerOrders = loadBuyerOrders;
window.loadFarmerOrders = loadFarmerOrders;
window.completeOrder = completeOrder;
window.updateOrderCounts = updateOrderCounts;
