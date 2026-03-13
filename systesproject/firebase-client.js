// ============================================
// AgriHub Uganda - Firebase Client (Compat Version)
// ============================================

// Initialize Firebase with compat libraries
firebase.initializeApp({
    apiKey: "AIzaSyCyfni0Yn_L-y1c3cyWTLu4AGuF4niKmr4",
    authDomain: "agrihub-18d07.firebaseapp.com",
    projectId: "agrihub-18d07",
    storageBucket: "agrihub-18d07.firebasestorage.app",
    messagingSenderId: "73858159821",
    appId: "1:73858159821:web:6383325ee3aa46a1b14584",
    measurementId: "G-4QVNFBY5JT"
});

// Get auth and firestore instances
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();

// ============================================
// Image Upload Function (Firebase Storage)
// ============================================

// Upload image to Firebase Storage and return the download URL
async function uploadImage(file, path = 'products') {
    try {
        // Create a unique filename
        const timestamp = Date.now();
        const filename = `${timestamp}_${file.name}`;
        const storageRef = storage.ref(`${path}/${filename}`);
        
        // Upload the file
        const snapshot = await storageRef.put(file);
        
        // Get the download URL
        const downloadURL = await snapshot.ref.getDownloadURL();
        
        console.log('Image uploaded successfully:', downloadURL);
        return { url: downloadURL, error: null };
    } catch (error) {
        console.error('Image upload error:', error);
        return { url: null, error: error.message };
    }
}

// Export function to global scope
window.uploadImage = uploadImage;

// ============================================
// PHP Image Upload Function (Alternative to Firebase)
// ============================================

// Upload image via PHP
async function uploadImagePHP(file) {
    const formData = new FormData();
    formData.append('image', file);
    
    try {
        const response = await fetch('upload.php', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.error) {
            return { url: null, error: result.error };
        }
        
        return { url: result.url, error: null };
    } catch (error) {
        console.error('PHP upload error:', error);
        return { url: null, error: error.message };
    }
}

window.uploadImagePHP = uploadImagePHP;

// Enable email verification
auth.useDeviceLanguage();

// ============================================
// Authentication Functions (Firebase)
// ============================================

// Sign up new user
async function supabaseSignUp(email, password, userData = {}) {
    try {
        console.log('Firebase signup for:', email);
        
        // Create user with Firebase Auth
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        // Send email verification
        await user.sendEmailVerification();
        
        // Sign out immediately - user must verify email first
        await auth.signOut();
        
        // Create local user record for admin dashboard
        const newUser = {
            id: user.uid,
            uid: user.uid,
            email: user.email,
            full_name: userData.full_name || userData.name || '',
            name: userData.full_name || userData.name || '',
            phone: userData.phone || '',
            user_type: userData.user_type || 'buyer',
            is_verified: false,
            created_at: new Date().toISOString()
        };
        
        // Save to localStorage for admin dashboard
        const existingUsers = JSON.parse(localStorage.getItem('agrihub_users') || '[]');
        existingUsers.push(newUser);
        localStorage.setItem('agrihub_users', JSON.stringify(existingUsers));
        console.log('User saved to localStorage:', newUser.email, 'Total users:', existingUsers.length);
        
        // Try to create user profile in Firestore, but don't fail if offline
        try {
            await db.collection('users').doc(user.uid).set({
                uid: user.uid,
                email: user.email,
                full_name: userData.full_name || userData.name || '',
                phone: userData.phone || '',
                user_type: userData.user_type || 'buyer',
                avatar_url: '',
                is_verified: false,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            });
        } catch (firestoreError) {
            console.warn('Firestore offline, user created in Auth but not in Firestore:', firestoreError.message);
        }
        
        return { 
            data: { 
                user: { id: user.uid, email: user.email },
                confirmation_sent_at: new Date().toISOString()
            }, 
            error: null 
        };
    } catch (error) {
        console.error('Signup error:', error);
        return { data: null, error: error.message };
    }
}

// Sign in user
async function supabaseSignIn(email, password) {
    try {
        console.log('Firebase login for:', email);
        
        // Sign in with Firebase Auth
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        // Check if email is verified
        if (!user.emailVerified) {
            await auth.signOut();
            return { data: null, error: 'Please verify your email address before logging in.' };
        }
        
        // Try to get user profile from Firestore, but don't fail if offline
        let userData = {
            uid: user.uid,
            email: user.email,
            user_type: 'buyer'
        };
        
        try {
            const userDoc = await db.collection('users').doc(user.uid).get();
            
            if (userDoc.exists) {
                userData = { ...userData, ...userDoc.data() };
            } else {
                // Create basic profile if doesn't exist
                await db.collection('users').doc(user.uid).set({
                    uid: user.uid,
                    email: user.email,
                    full_name: '',
                    phone: '',
                    user_type: 'buyer',
                    avatar_url: '',
                    is_verified: true,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                });
            }
        } catch (firestoreError) {
            console.warn('Firestore offline, using basic user data:', firestoreError.message);
            // Continue with basic user data even if Firestore is unavailable
        }
        
        // Store session info
        localStorage.setItem('firebase_current_user', JSON.stringify(userData));
        
        // Get ID token
        const idToken = await user.getIdToken();
        
        return { 
            data: { 
                user: userData,
                access_token: idToken
            }, 
            error: null 
        };
    } catch (error) {
        console.error('Login error:', error);
        let errorMessage = error.message;
        
        // Map Firebase error codes to user-friendly messages
        if (error.code === 'auth/invalid-email') {
            errorMessage = 'Invalid email address';
        } else if (error.code === 'auth/user-not-found') {
            errorMessage = 'No account found with this email';
        } else if (error.code === 'auth/wrong-password') {
            errorMessage = 'Invalid password';
        } else if (error.code === 'auth/invalid-credential') {
            errorMessage = 'Invalid email or password';
        } else if (error.code === 'auth/too-many-requests') {
            errorMessage = 'Too many failed attempts. Please try again later';
        }
        
        return { data: null, error: errorMessage };
    }
}

// Sign out user
async function supabaseSignOut(accessToken) {
    try {
        await auth.signOut();
        localStorage.removeItem('firebase_current_user');
        return { error: null };
    } catch (error) {
        return { error: error.message };
    }
}

// Get current user
async function supabaseGetUser(accessToken) {
    try {
        const user = auth.currentUser;
        
        if (!user) {
            // Check localStorage for session
            const storedUser = localStorage.getItem('firebase_current_user');
            if (storedUser) {
                return { data: JSON.parse(storedUser), error: null };
            }
            return { data: null, error: 'No session' };
        }
        
        // Refresh user data from Firestore
        const userDoc = await db.collection('users').doc(user.uid).get();
        
        if (userDoc.exists) {
            const userData = userDoc.data();
            localStorage.setItem('firebase_current_user', JSON.stringify(userData));
            return { data: userData, error: null };
        }
        
        return { data: { uid: user.uid, email: user.email }, error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Send password reset email
async function supabaseResetPassword(email) {
    try {
        await auth.sendPasswordResetEmail(email);
        return { data: { message: 'Password reset email sent. Check your inbox.' }, error: null };
    } catch (error) {
        console.error('Password reset error:', error);
        return { data: null, error: error.message };
    }
}

// Update user profile
async function supabaseUpdateUser(uid, userData, accessToken) {
    try {
        await db.collection('users').doc(uid).update({
            ...userData,
            updated_at: new Date().toISOString()
        });
        
        const updatedDoc = await db.collection('users').doc(uid).get();
        return { data: updatedDoc.data(), error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Get all users (for admin/stats)
async function supabaseGetAllUsers() {
    try {
        const querySnapshot = await db.collection('users').get();
        
        let users = [];
        querySnapshot.forEach((doc) => {
            users.push({ id: doc.id, ...doc.data() });
        });
        
        return { data: users, error: null };
    } catch (error) {
        console.error('Get all users error:', error);
        return { data: null, error: error.message };
    }
}

// ============================================
// Database Functions (Firestore)
// ============================================

// Get all products
async function supabaseGetProducts(filters = {}) {
    try {
        let query = db.collection('products');
        const querySnapshot = await query.get();
        
        let products = [];
        querySnapshot.forEach((doc) => {
            products.push({ id: doc.id, ...doc.data() });
        });
        
        // Filter by status
        products = products.filter(p => p.status === 'active' && p.is_approved);
        
        if (filters.category) {
            products = products.filter(p => p.category_id === filters.category);
        }
        if (filters.region) {
            products = products.filter(p => p.region_id === filters.region);
        }
        if (filters.farmer_id) {
            products = products.filter(p => p.farmer_id === filters.farmer_id);
        }
        
        // Sort by created_at desc
        products.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        
        return { data: products, error: null };
    } catch (error) {
        console.error('Get products error:', error);
        return { data: null, error: error.message };
    }
}

// Get single product
async function supabaseGetProduct(id) {
    try {
        const docRef = db.collection('products').doc(id);
        const docSnap = await docRef.get();
        
        if (docSnap.exists) {
            return { data: [{ id: docSnap.id, ...docSnap.data() }], error: null };
        }
        return { data: [], error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Create product
async function supabaseCreateProduct(productData, accessToken) {
    try {
        const user = auth.currentUser;
        if (!user) {
            return { data: null, error: 'Authentication required' };
        }
        
        const newProduct = {
            ...productData,
            farmer_id: user.uid,
            status: 'pending',
            is_approved: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        
        const docRef = await db.collection('products').add(newProduct);
        
        return { data: [{ id: docRef.id, ...newProduct }], error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Update product
async function supabaseUpdateProduct(id, productData, accessToken) {
    try {
        const user = auth.currentUser;
        if (!user) {
            return { data: null, error: 'Authentication required' };
        }
        
        await db.collection('products').doc(id).update({
            ...productData,
            updated_at: new Date().toISOString()
        });
        
        const updatedDoc = await db.collection('products').doc(id).get();
        return { data: [{ id: updatedDoc.id, ...updatedDoc.data() }], error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Delete product
async function supabaseDeleteProduct(id, accessToken) {
    try {
        const user = auth.currentUser;
        if (!user) {
            return { data: null, error: 'Authentication required' };
        }
        
        await db.collection('products').doc(id).delete();
        
        return { data: null, error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Get all orders
async function supabaseGetOrders(accessToken, userId = null, userType = null) {
    try {
        let query = db.collection('orders');
        
        const querySnapshot = await query.get();
        let orders = [];
        querySnapshot.forEach((doc) => {
            orders.push({ id: doc.id, ...doc.data() });
        });
        
        if (userType === 'farmer' && userId) {
            orders = orders.filter(o => o.farmer_id === userId);
        } else if (userType === 'buyer' && userId) {
            orders = orders.filter(o => o.buyer_id === userId);
        }
        
        orders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        
        return { data: orders, error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Create order
async function supabaseCreateOrder(orderData, accessToken) {
    try {
        const user = auth.currentUser;
        if (!user) {
            return { data: null, error: 'Authentication required' };
        }
        
        const newOrder = {
            ...orderData,
            buyer_id: user.uid,
            status: 'pending',
            payment_status: 'pending',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        
        const docRef = await db.collection('orders').add(newOrder);
        
        return { data: [{ id: docRef.id, ...newOrder }], error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Update order
async function supabaseUpdateOrder(id, orderData, accessToken) {
    try {
        await db.collection('orders').doc(id).update({
            ...orderData,
            updated_at: new Date().toISOString()
        });
        
        const updatedDoc = await db.collection('orders').doc(id).get();
        return { data: [{ id: updatedDoc.id, ...updatedDoc.data() }], error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Get notifications
async function supabaseGetNotifications(userId, accessToken) {
    try {
        const querySnapshot = await db.collection('notifications').get();
        let notifications = [];
        
        querySnapshot.forEach((doc) => {
            const notif = doc.data();
            if (notif.user_id === userId) {
                notifications.push({ id: doc.id, ...notif });
            }
        });
        
        notifications.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        return { data: notifications, error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Create notification
async function supabaseCreateNotification(notificationData, accessToken) {
    try {
        const newNotification = {
            ...notificationData,
            created_at: new Date().toISOString()
        };
        
        const docRef = await db.collection('notifications').add(newNotification);
        
        return { data: [{ id: docRef.id, ...newNotification }], error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Get cart items
async function supabaseGetCart(userId, accessToken) {
    try {
        const querySnapshot = await db.collection('cart').get();
        let cart = [];
        
        querySnapshot.forEach((doc) => {
            const item = doc.data();
            if (item.user_id === userId) {
                cart.push({ id: doc.id, ...item });
            }
        });
        
        // Get product details for each cart item
        for (let item of cart) {
            if (item.product_id) {
                const productDoc = await db.collection('products').doc(item.product_id).get();
                if (productDoc.exists) {
                    item.products = { id: productDoc.id, ...productDoc.data() };
                }
            }
        }
        
        return { data: cart, error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Add to cart
async function supabaseAddToCart(cartData, accessToken) {
    try {
        const user = auth.currentUser;
        if (!user) {
            return { data: null, error: 'Authentication required' };
        }
        
        // Check if item already exists in cart
        const querySnapshot = await db.collection('cart').get();
        let existingItem = null;
        
        querySnapshot.forEach((doc) => {
            const item = doc.data();
            if (item.user_id === cartData.user_id && item.product_id === cartData.product_id) {
                existingItem = { id: doc.id, ...item };
            }
        });
        
        if (existingItem) {
            // Update quantity
            const newQuantity = existingItem.quantity + (cartData.quantity || 1);
            await db.collection('cart').doc(existingItem.id).update({
                quantity: newQuantity
            });
        } else {
            // Add new item
            const newCartItem = {
                ...cartData,
                user_id: user.uid,
                quantity: cartData.quantity || 1,
                created_at: new Date().toISOString()
            };
            
            await db.collection('cart').add(newCartItem);
        }
        
        return { data: [], error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Remove from cart
async function supabaseRemoveFromCart(cartId, accessToken) {
    try {
        await db.collection('cart').doc(cartId).delete();
        return { data: null, error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Update cart item quantity
async function supabaseUpdateCartItem(cartId, quantity, accessToken) {
    try {
        if (quantity <= 0) {
            await db.collection('cart').doc(cartId).delete();
        } else {
            await db.collection('cart').doc(cartId).update({ quantity });
        }
        return { data: null, error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Clear cart
async function supabaseClearCart(userId, accessToken) {
    try {
        const querySnapshot = await db.collection('cart').get();
        
        const deletePromises = [];
        querySnapshot.forEach((doc) => {
            const item = doc.data();
            if (item.user_id === userId) {
                deletePromises.push(db.collection('cart').doc(doc.id).delete());
            }
        });
        
        await Promise.all(deletePromises);
        
        return { data: null, error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// ============================================
// Categories and Regions (Static Data)
// ============================================

// Get categories
async function supabaseGetCategories() {
    try {
        const categories = [
            { id: 'cat_1', name: 'Vegetables', description: 'Fresh vegetables', icon: 'carrot' },
            { id: 'cat_2', name: 'Fruits', description: 'Fresh fruits', icon: 'apple' },
            { id: 'cat_3', name: 'Cereals', description: 'Grains and cereals', icon: 'wheat' },
            { id: 'cat_4', name: 'Livestock', description: 'Animal products', icon: 'paw' },
            { id: 'cat_5', name: 'Dairy', description: 'Milk and dairy products', icon: 'cheese' }
        ];
        return { data: categories, error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// Get regions
async function supabaseGetRegions() {
    try {
        const regions = [
            { id: 'reg_1', name: 'Central', description: 'Central Region' },
            { id: 'reg_2', name: 'Eastern', description: 'Eastern Region' },
            { id: 'reg_3', name: 'Western', description: 'Western Region' },
            { id: 'reg_4', name: 'Northern', description: 'Northern Region' },
            { id: 'reg_5', name: 'Kampala', description: 'Kampala District' }
        ];
        return { data: regions, error: null };
    } catch (error) {
        return { data: null, error: error.message };
    }
}

// ============================================
// Auth State Observer
// ============================================

// Listen for auth state changes
auth.onAuthStateChanged(async (user) => {
    if (user) {
        console.log('User logged in:', user.email);
        // Update localStorage with current user
        try {
            const userDoc = await db.collection('users').doc(user.uid).get();
            if (userDoc.exists) {
                localStorage.setItem('firebase_current_user', JSON.stringify(userDoc.data()));
            }
        } catch (error) {
            console.error('Error syncing user data:', error);
        }
    } else {
        console.log('User logged out');
        localStorage.removeItem('firebase_current_user');
    }
});

// ============================================
// Google OAuth Login
// ============================================

// Sign in with Google
async function signInWithGoogle() {
    try {
        const provider = new firebase.auth.GoogleAuthProvider();
        const result = await auth.signInWithPopup(provider);
        
        // Check if user profile exists, create if not
        const userDoc = await db.collection('users').doc(result.user.uid).get();
        
        if (!userDoc.exists) {
            await db.collection('users').doc(result.user.uid).set({
                uid: result.user.uid,
                email: result.user.email,
                full_name: result.user.displayName || '',
                phone: result.user.phoneNumber || '',
                user_type: 'buyer',
                avatar_url: result.user.photoURL || '',
                is_verified: true,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            });
        }
        
        const idToken = await result.user.getIdToken();
        
        return { 
            data: { 
                user: { 
                    uid: result.user.uid, 
                    email: result.user.email,
                    full_name: result.user.displayName,
                    avatar_url: result.user.photoURL
                },
                access_token: idToken
            }, 
            error: null 
        };
    } catch (error) {
        console.error('Google sign in error:', error);
        return { data: null, error: error.message };
    }
}

// ============================================
// Initialize Firebase App
// ============================================

// Make Firebase available globally
window.firebaseApp = firebase.app();
window.firebaseAuth = auth;
window.firebaseDb = db;

// Export functions for use in other files
window.supabaseSignUp = supabaseSignUp;
window.supabaseSignIn = supabaseSignIn;
window.supabaseSignOut = supabaseSignOut;
window.supabaseGetUser = supabaseGetUser;
window.supabaseResetPassword = supabaseResetPassword;
window.supabaseUpdateUser = supabaseUpdateUser;
window.supabaseGetAllUsers = supabaseGetAllUsers;
window.supabaseGetProducts = supabaseGetProducts;
window.supabaseGetProduct = supabaseGetProduct;
window.supabaseCreateProduct = supabaseCreateProduct;
window.supabaseUpdateProduct = supabaseUpdateProduct;
window.supabaseDeleteProduct = supabaseDeleteProduct;
window.supabaseGetOrders = supabaseGetOrders;
window.supabaseCreateOrder = supabaseCreateOrder;
window.supabaseUpdateOrder = supabaseUpdateOrder;
window.supabaseGetNotifications = supabaseGetNotifications;
window.supabaseCreateNotification = supabaseCreateNotification;
window.supabaseGetCart = supabaseGetCart;
window.supabaseAddToCart = supabaseAddToCart;
window.supabaseRemoveFromCart = supabaseRemoveFromCart;
window.supabaseUpdateCartItem = supabaseUpdateCartItem;
window.supabaseClearCart = supabaseClearCart;
window.supabaseGetCategories = supabaseGetCategories;
window.supabaseGetRegions = supabaseGetRegions;
window.signInWithGoogle = signInWithGoogle;

console.log('Firebase initialized successfully (Compat version)');
