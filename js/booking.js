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
        const btn = e.target.querySelector('button[type="submit"]');
        btn.textContent = 'Processing...';
        btn.style.opacity = '0.7';

        // Gather form data
        const form = e.target;
        const patientName = form.querySelector('input[type="text"]').value;
        const phone = form.querySelector('input[type="tel"]').value;
        const date = document.getElementById('book-date').value;
        const timeSelect = form.querySelector('select');
        const time = timeSelect.value;
        const reason = form.querySelector('textarea').value;

        // Build datetime ISO string from date + time
        const [timePart, ampm] = time.split(' ');
        let [hrs, mins] = timePart.split(':').map(Number);
        if (ampm === 'PM' && hrs !== 12) hrs += 12;
        if (ampm === 'AM' && hrs === 12) hrs = 0;
        const dt = new Date(`${date}T${String(hrs).padStart(2,'0')}:${String(mins).padStart(2,'0')}:00`);

        // Create appointment object
        const appointment = {
            id: 'appt_' + Date.now(),
            doctorName: docName,
            specialty: spec,
            fee: fee,
            patientName: patientName,
            phone: phone,
            date: date,
            time: time,
            datetime: dt.toISOString(),
            reason: reason || 'General Consultation',
            status: 'upcoming',
            createdAt: new Date().toISOString()
        };

        // Save to localStorage
        const existing = JSON.parse(localStorage.getItem('cureon_appointments') || '[]');
        existing.push(appointment);
        localStorage.setItem('cureon_appointments', JSON.stringify(existing));

        setTimeout(() => {
            document.getElementById('booking-form-area').style.display = 'none';
            const successEl = document.getElementById('booking-success');
            successEl.style.display = 'block';

            // Add a "View My Appointments" link to the success state
            if (!document.getElementById('view-appts-link')) {
                const linkDiv = document.createElement('div');
                linkDiv.style.cssText = 'margin-top: 1.5rem;';
                linkDiv.innerHTML = '<a id="view-appts-link" href="appointments.html" class="btn btn--primary" style="text-decoration:none;">📅 View My Appointments</a>';
                successEl.querySelector('div[style*="display: flex"]').after(linkDiv);
            }
        }, 800);
    });
});
