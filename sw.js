// Service Worker for ExpenseApp - Modern Expense Tracker v4.5.0
const CACHE_NAME = 'expenseapp-v4.5.0';
const RUNTIME_CACHE = 'expenseapp-runtime';

// Assets to cache on install
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/allexpense.html',
    '/analytics.html',
    '/admin.html',
    '/backup.html',
    '/manifest.json',
    '/css/main.css',
    '/css/components.css',
    '/css/dashboard.css',
    '/css/allexpense.css',
    '/css/analytics.css',
    '/css/admin.css',
    '/css/backup.css',
    '/js/config.js',
    '/js/config-sync.js',
    '/js/utils.js',
    '/js/auto-restore.js',
    '/js/expense-tracker.js',
    '/js/expense-operations.js',
    '/js/dashboard.js',
    '/js/allexpense.js',
    '/js/analytics.js',
    '/js/admin-manager.js',
    '/js/admin-extended.js',
    '/js/backup.js',
    '/assets/icon.svg',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

// Install event - cache static assets
globalThis.addEventListener('install', (event) => {
    console.log('[SW] Installing Service Worker v4.5.0...');
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('[SW] Caching static assets');
                return cache.addAll(STATIC_ASSETS);
            })
            .then(() => globalThis.skipWaiting())
            .catch(err => console.error('[SW] Cache failed:', err))
    );
});

// Activate event - clean up old caches
globalThis.addEventListener('activate', (event) => {
    console.log('[SW] Activating Service Worker v4.5.0...');
    event.waitUntil(
        caches.keys()
            .then(cacheNames => {
                return Promise.all(
                    cacheNames
                        .filter(name => name !== CACHE_NAME && name !== RUNTIME_CACHE)
                        .map(name => {
                            console.log('[SW] Deleting old cache:', name);
                            return caches.delete(name);
                        })
                );
            })
            .then(() => globalThis.clients.claim())
    );
});

// Fetch event - network first for API, cache first for assets
globalThis.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Skip cross-origin requests
    if (url.origin !== location.origin) {
        return;
    }

    // Network first for API/data requests
    if (request.method !== 'GET') {
        return;
    }

    event.respondWith(
        caches.match(request)
            .then(cachedResponse => {
                // Return cached response if found
                if (cachedResponse) {
                    return cachedResponse;
                }

                // Otherwise fetch from network
                return fetch(request)
                    .then(response => {
                        // Don't cache invalid responses
                        if (response?.status === 200 && response.type !== 'error') {
                            const responseToCache = response.clone();
                            caches.open(RUNTIME_CACHE)
                                .then(cache => {
                                    cache.put(request, responseToCache);
                                });
                        }

                        return response;
                    })
                    .catch(() => {
                        // Return offline page if available
                        return caches.match('/index.html');
                    });
            })
    );
});

// Message handler for cache updates
globalThis.addEventListener('message', (event) => {
    if (event.origin && event.origin !== globalThis.location.origin) {
        return;
    }

    if (!event.source || typeof event.source !== 'object') {
        return;
    }

    if (event.data?.type === 'SKIP_WAITING') {
        globalThis.skipWaiting();
    }
    
    if (event.data?.type === 'CACHE_URLS') {
        event.waitUntil(
            caches.open(RUNTIME_CACHE)
                .then(cache => cache.addAll(event.data.urls))
        );
    }
});
