// AgriHub Service Worker
const CACHE_NAME = 'agrihub-v1';
const STATIC_CACHE = 'agrihub-static-v1';
const DYNAMIC_CACHE = 'agrihub-dynamic-v1';
const IMAGE_CACHE = 'agrihub-images-v1';

// Assets to cache immediately on install
const STATIC_ASSETS = [
  '/',
  '/home.html',
  '/manifest.json',
  '/images/agrihublogo.png',
  '/style.css',
  '/script.js',
  '/offline.html'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing Service Worker ...');
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        console.log('[Service Worker] Caching Static Assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => self.skipWaiting())
      .catch((err) => console.log('[Service Worker] Install Failed: ', err))
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating Service Worker ....');
  event.waitUntil(
    caches.keys()
      .then((keyList) => {
        return Promise.all(keyList.map((key) => {
          if (key !== STATIC_CACHE && key !== DYNAMIC_CACHE && key !== IMAGE_CACHE) {
            console.log('[Service Worker] Removing old cache.', key);
            return caches.delete(key);
          }
        }));
      })
      .then(() => self.clients.claim())
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Skip cross-origin requests except for images
  if (url.origin !== location.origin && !url.href.includes('images/')) {
    return;
  }

  // Handle different types of requests
  if (event.request.destination === 'image' || url.href.includes('images/')) {
    // Handle image requests - Cache First strategy
    event.respondWith(imageCacheStrategy(event.request));
  } else if (event.request.method === 'GET') {
    // Handle HTML and other requests - Network First with Cache Fallback
    event.respondWith(networkFirstWithCacheFallback(event.request));
  } else {
    // Handle other requests (POST, PUT, etc.) - Network Only
    event.respondWith(fetch(event.request));
  }
});

// Network First with Cache Fallback strategy
async function networkFirstWithCacheFallback(request) {
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    console.log('[Service Worker] Fetch Failed, falling back to cache');
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    // Return offline page if available
    const offlinePage = await caches.match('/offline.html');
    if (offlinePage) {
      return offlinePage;
    }
    return new Response('You are offline', { 
      status: 503, 
      statusText: 'Service Unavailable',
      headers: new Headers({ 'Content-Type': 'text/plain' })
    });
  }
}

// Cache First with Network Fallback for images
async function imageCacheStrategy(request) {
  const cachedResponse = await caches.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(IMAGE_CACHE);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    // Return a placeholder or empty response for images
    return new Response('', { status: 404 });
  }
}

// Handle background sync for offline actions
self.addEventListener('sync', (event) => {
  console.log('[Service Worker] Background Sync', event.tag);
  if (event.tag === 'sync-cart') {
    event.waitUntil(syncCart());
  }
  if (event.tag === 'sync-products') {
    event.waitUntil(syncProducts());
  }
});

// Sync cart data when back online
async function syncCart() {
  // Implementation depends on your cart sync logic
  console.log('[Service Worker] Syncing cart data');
}

// Sync product data when back online
async function syncProducts() {
  console.log('[Service Worker] Syncing product data');
}

// Handle push notifications (optional)
self.addEventListener('push', (event) => {
  const options = {
    body: event.data ? event.data.text() : 'New notification from AgriHub',
    icon: '/images/agrihublogo.png',
    badge: '/images/agrihublogo.png',
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    },
    actions: [
      { action: 'view', title: 'View' },
      { action: 'close', title: 'Close' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification('AgriHub', options)
  );
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'view') {
    event.waitUntil(
      clients.openWindow('/home.html')
    );
  }
});

console.log('[Service Worker] Loaded');
