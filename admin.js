// Admin Logic
// DataManager is global

document.addEventListener('DOMContentLoaded', () => {
    const loginOverlay = document.getElementById('loginOverlay');
    const adminPanel = document.getElementById('adminPanel');
    const loginBtn = document.getElementById('loginBtn');
    const passcodeInput = document.getElementById('passcodeInput');
    const logoutBtn = document.getElementById('logoutBtn');

    // Simple Auth
    const checkAuth = () => {
        if (sessionStorage.getItem('lotus_admin_auth') === 'true') {
            loginOverlay.style.display = 'none';
            adminPanel.style.display = 'block';
            initDashboard();
        }
    };

    loginBtn.addEventListener('click', () => {
        if (passcodeInput.value === 'admin123') {
            sessionStorage.setItem('lotus_admin_auth', 'true');
            checkAuth();
        } else {
            alert('Incorrect Passcode!');
        }
    });

    logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem('lotus_admin_auth');
        window.location.reload();
    });

    const initDashboard = () => {
        // Setup Real-time listener for bookings
        DataManager.listenToBookings((bookings) => {
            renderBookings(bookings);
        });

        // Initial load for services
        renderServices();
    };

    const renderBookings = (bookings) => {
        const list = document.getElementById('bookingList');
        list.innerHTML = '';
        if (bookings.length === 0) {
            list.innerHTML = '<p>No bookings found.</p>';
            return;
        }

        bookings.forEach(b => {
            const li = document.createElement('li');
            li.className = 'list-item';
            li.innerHTML = `
                <div>
                    <strong>${b.date} at ${b.time}</strong> - ${b.serviceName}<br>
                    <small>${b.customerName} (${b.phone})</small> <br>
                    <span style="color: ${b.type === 'Home Service' ? 'var(--color-primary)' : 'black'}">📍 ${b.type}</span>
                </div>
                <div>
                   <span class="badge">${b.status || 'Pending'}</span>
                </div>
            `;
            list.appendChild(li);
        });
    };

    const renderServices = async () => {
        const list = document.getElementById('serviceList');
        list.innerHTML = '<p>Loading services...</p>';
        const services = await DataManager.getServices();
        list.innerHTML = '';

        if (services.length === 0) {
            list.innerHTML = '<p>No services or DB not connected.</p>';
        }

        services.forEach(s => {
            const li = document.createElement('li');
            li.className = 'list-item';
            li.innerHTML = `
                <div>
                    <strong>${s.name}</strong> (${s.category})<br>
                    ₹${s.price}
                </div>
                <button class="btn btn-delete request-delete" data-id="${s.id}" style="background: #ffcccc; color: red;">Delete</button>
            `;
            list.appendChild(li);
        });
    };

    // Event delegation for actions
    document.addEventListener('click', async (e) => {
        // Delete Service
        if (e.target.classList.contains('request-delete')) {
            const id = e.target.dataset.id;
            if (confirm('Are you sure you want to delete this service?')) {
                await DataManager.deleteService(id);
                renderServices(); // Refresh list
            }
        }
    });

    // Expose addService to global scope
    window.addService = async () => {
        const name = prompt("Service Name:");
        if (!name) return;
        const price = Number(prompt("Price (INR):"));
        const category = prompt("Category (Hair/Makeup/Spa):");

        await DataManager.addService({ name, price, category, description: 'Added via Admin' });
        renderServices();
    };

    // Check auth on load
    checkAuth();
});
