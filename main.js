// Main Frontend Logic
// DataManager is available on window

document.addEventListener('DOMContentLoaded', async () => {
    // Load Services on Home Page
    const servicesGrid = document.getElementById('services-grid');
    const serviceSelect = document.getElementById('serviceSelect');

    if (servicesGrid) {
        servicesGrid.innerHTML = '<p style="text-align:center; width:100%;">Loading services...</p>';

        const services = await DataManager.getServices();

        servicesGrid.innerHTML = '';
        serviceSelect.innerHTML = '<option value="">-- Choose Service --</option>';

        if (services.length === 0) {
            servicesGrid.innerHTML = '<div style="text-align:center; width:100%; padding: 2rem;"><h3>Connecting to Database...</h3><p>If this persists, please check your Firebase Config in <code>js/data.js</code>.</p></div>';
        }

        services.forEach(s => {
            // Populate Grid
            const card = document.createElement('div');
            card.className = 'service-card';
            card.innerHTML = `
                <div class="icon-box"><i class="ph ph-sparkle"></i></div>
                <h3>${s.name}</h3>
                <p>${s.description}</p>
                <div class="price">₹${s.price}</div>
                <button class="btn btn-outline book-trigger" data-id="${s.id}">Book Now</button>
            `;
            servicesGrid.appendChild(card);

            // Populate Dropdown
            const option = document.createElement('option');
            option.value = s.id;
            // Use dataset to store price for easy access
            option.dataset.price = s.price;
            option.dataset.name = s.name;
            option.textContent = `${s.name} - ₹${s.price}`;
            serviceSelect.appendChild(option);
        });

        // Event delegation for dynamically created buttons
        servicesGrid.addEventListener('click', (e) => {
            if (e.target.classList.contains('book-trigger')) {
                openBookingModal(e.target.dataset.id);
            }
        });
    }

    // Modal Handling
    window.openBookingModal = (serviceId = null) => {
        document.getElementById('bookingModal').style.display = 'flex';
        if (serviceId) {
            serviceSelect.value = serviceId;
        }
    };

    window.closeBookingModal = () => {
        document.getElementById('bookingModal').style.display = 'none';
        document.getElementById('bookingForm').reset();
    };

    // Close modal on outside click
    window.onclick = (event) => {
        const modal = document.getElementById('bookingModal');
        if (event.target == modal) {
            closeBookingModal();
        }
    };

    // Booking Form Submission
    const bookingForm = document.getElementById('bookingForm');
    if (bookingForm) {
        bookingForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const btn = bookingForm.querySelector('button[type="submit"]');
            const originalText = btn.textContent;
            btn.textContent = 'Processing...';
            btn.disabled = true;

            try {
                const serviceId = document.getElementById('serviceSelect').value;
                const date = document.getElementById('dateInput').value;
                const time = document.getElementById('timeInput').value;
                const type = document.querySelector('input[name="locationType"]:checked').value;
                const customerName = document.getElementById('nameInput').value;
                const phone = document.getElementById('phoneInput').value;

                // Get details from selected option dataset
                const selectedOption = serviceSelect.options[serviceSelect.selectedIndex];
                const serviceName = selectedOption.dataset.name || 'Unknown Service';
                const servicePrice = selectedOption.dataset.price || 0;

                const booking = {
                    serviceName,
                    servicePrice,
                    date,
                    time,
                    type,
                    customerName,
                    phone
                };

                await DataManager.addBooking(booking);

                alert(`Booking Confirmed!\nWe will see you on ${booking.date}!`);
                closeBookingModal();
            } catch (err) {
                console.error(err);
                // Already alerted in DataManager if DB missing
            } finally {
                btn.textContent = originalText;
                btn.disabled = false;
            }
        });
    }
});
