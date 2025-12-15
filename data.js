// TODO: User must replace this with their own Firebase Config
// Get this from: Firebase Console -> Project Settings -> General -> Your apps -> Config
const firebaseConfig = {
    apiKey: "API_KEY_PLACEHOLDER",
    authDomain: "PROJECT_ID.firebaseapp.com",
    projectId: "PROJECT_ID",
    storageBucket: "PROJECT_ID.firebasestorage.app",
    messagingSenderId: "SENDER_ID",
    appId: "APP_ID"
};

// Initialize Firebase
let db = null;
let useLocalStorage = false;

try {
    // Check if config is still placeholder
    if (firebaseConfig.apiKey === "API_KEY_PLACEHOLDER") {
        console.warn("Firebase Config is placeholder. Falling back to LocalStorage.");
        useLocalStorage = true;
    } else if (typeof firebase !== 'undefined') {
        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        console.log("Firebase initialized");
    } else {
        useLocalStorage = true;
    }
} catch (e) {
    console.error("Firebase init failed. Falling back to LocalStorage.", e);
    useLocalStorage = true;
}

const defaultServices = [
    { id: 1, category: 'Hair', name: 'Hair Cut (Basic)', price: 400, description: 'Trimming and shaping.' },
    { id: 2, category: 'Hair', name: 'Hair Spa', price: 1200, description: 'Relaxing spa treatment for hair.' },
    { id: 3, category: 'Makeup', name: 'Bridal Makeup', price: 6000, description: 'Complete bridal makeover.' },
    { id: 4, category: 'Makeup', name: 'Party Makeup', price: 2500, description: 'Glam look for events.' },
    { id: 5, category: 'Facial', name: 'Gold Facial', price: 2000, description: 'Glowing skin treatment.' },
];

// --- LocalStorage Helpers ---
const LS = {
    get(key) { return JSON.parse(localStorage.getItem(key) || '[]'); },
    set(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
};

const DataManager = {
    // --- Services ---
    async getServices() {
        if (useLocalStorage) {
            let services = LS.get('lotus_services');
            if (services.length === 0) {
                services = defaultServices;
                LS.set('lotus_services', services);
            }
            return services;
        }

        if (!db) return [];
        try {
            const snapshot = await db.collection("services").orderBy("price").get();
            if (snapshot.empty) {
                await this.seedDefaults();
                // Return defaults properly formatted
                return defaultServices;
            }
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error("Error getting services:", error);
            // Fallback on error too
            useLocalStorage = true;
            return this.getServices();
        }
    },

    async addService(service) {
        if (useLocalStorage) {
            const services = LS.get('lotus_services');
            service.id = Date.now().toString();
            services.push(service);
            LS.set('lotus_services', services);
            return;
        }

        if (!db) return;
        await db.collection("services").add(service);
    },

    async deleteService(id) {
        if (useLocalStorage) {
            let services = LS.get('lotus_services');
            services = services.filter(s => s.id != id);
            LS.set('lotus_services', services);
            return;
        }

        if (!db) return;
        await db.collection("services").doc(id).delete();
    },

    async seedDefaults() {
        console.log("Seeding default services...");
        for (const s of defaultServices) {
            // Remove ID for Firestore (let it auto-gen)
            const { id, ...serviceData } = s;
            await this.addService(serviceData);
        }
    },

    // --- Bookings ---
    async getBookings() {
        if (useLocalStorage) {
            return LS.get('lotus_bookings');
        }

        if (!db) return [];
        const snapshot = await db.collection("bookings").orderBy("date", "desc").get();
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    },

    async addBooking(booking) {
        booking.createdAt = new Date().toISOString();
        booking.status = 'Pending';

        if (useLocalStorage) {
            const bookings = LS.get('lotus_bookings');
            booking.id = Date.now().toString();
            bookings.push(booking);
            LS.set('lotus_bookings', bookings);
            return;
        }

        if (!db) {
            throw new Error("No DB");
        }
        await db.collection("bookings").add(booking);
    },

    // Real-time listener helper
    listenToBookings(callback) {
        if (useLocalStorage) {
            // Mock Listener - just verify once and poll or wait for manual refresh
            // For simple demo, we just call it once. 
            // Better: Overwrite addBooking to trigger this, but simple is fine.
            callback(LS.get('lotus_bookings'));

            // Poll every 5 seconds for simulation
            setInterval(() => {
                callback(LS.get('lotus_bookings'));
            }, 5000);
            return () => { };
        }

        if (!db) return () => { };
        return db.collection("bookings").orderBy("date", "desc").onSnapshot((snapshot) => {
            const bookings = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            callback(bookings);
        }, (error) => {
            console.error("Listen failed:", error);
        });
    }
};

window.DataManager = DataManager;
