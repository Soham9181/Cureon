document.addEventListener('DOMContentLoaded', () => {
    // Parse URL params
    const urlParams = new URLSearchParams(window.location.search);
    const docName = urlParams.get('doc') || 'Specialist';
    const spec = urlParams.get('spec') || 'General';
    const fee = parseInt(urlParams.get('fee')) || 1000;

    // Populate DOM
    document.getElementById('disp-doc').textContent = docName;
    document.getElementById('disp-spec').textContent = spec;
    document.getElementById('disp-fee').textContent = `₹${fee}`;
    document.getElementById('disp-total').textContent = `₹${fee + 49}`;

    document.getElementById('success-doc').textContent = docName;

    // Set min date to today for calendar
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('book-date').setAttribute('min', today);

    // Handle form submission
    document.getElementById('bookingForm').addEventListener('submit', (e) => {
        e.preventDefault();
        // Simulate an API call latency
        const btn = e.target.querySelector('button[type="submit"]');
        const originalText = btn.textContent;
        btn.textContent = 'Processing...';
        btn.style.opacity = '0.7';
        
        setTimeout(() => {
            document.getElementById('booking-form-area').style.display = 'none';
            document.getElementById('booking-success').style.display = 'block';
        }, 800);
    });
});
