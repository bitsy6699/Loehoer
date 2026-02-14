document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('salesForm');
    const submitBtn = document.getElementById('submitBtn');
    const statsContainer = document.getElementById('statsContainer');
    const grandTotalEl = document.getElementById('grandTotal');
    const personListEl = document.getElementById('personList');
    const notification = document.getElementById('notification');

    // !!! REPLACE THIS WITH YOUR GOOGLE APPS SCRIPT WEB APP URL !!!
    // Instructions:
    // 1. Go to your Google Sheet > Extensions > Apps Script
    // 2. Paste the code from google_apps_script.js
    // 3. Click Deploy > New Deployment
    // 4. Select type: Web app
    // 5. Set 'Who has access' to 'Anyone'
    // 6. Click Deploy and copy the Web App URL
    // 7. Paste it below
    const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzgHYIDQ2M8b-u5Vr8jhkjWPONsfdMG0YfaxMsNmOb8wOI8BKA5yzpE3KCUQtWbz4G_2A/exec'; 

    // Cursor Glow Effect
    const cursorGlow = document.getElementById('cursorGlow');
    
    document.addEventListener('mousemove', (e) => {
        const x = e.clientX;
        const y = e.clientY;
        
        // Orange glow that follows cursor
        cursorGlow.style.background = `radial-gradient(600px at ${x}px ${y}px, rgba(234, 88, 12, 0.15), transparent 80%)`;
    });

    // Multi-voucher logic
    const amountCards = document.querySelectorAll('.amount-card');
    const calculatedTotalEl = document.getElementById('calculatedTotal');
    let totalAmount = 0;

    amountCards.forEach(card => {
        const minusBtn = card.querySelector('.minus');
        const plusBtn = card.querySelector('.plus');
        const input = card.querySelector('.qty-input');
        const denomination = parseInt(card.dataset.value);

        plusBtn.addEventListener('click', () => {
            input.value = parseInt(input.value) + 1;
            updateCardState(card, input, minusBtn);
            calculateTotal();
        });

        minusBtn.addEventListener('click', () => {
            const currentValue = parseInt(input.value);
            if (currentValue > 0) {
                input.value = currentValue - 1;
                updateCardState(card, input, minusBtn);
                calculateTotal();
            }
        });
    });

    function updateCardState(card, input, minusBtn) {
        const val = parseInt(input.value);
        minusBtn.disabled = val === 0;
        
        if (val > 0) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    }

    function calculateTotal() {
        totalAmount = 0;
        amountCards.forEach(card => {
            const count = parseInt(card.querySelector('.qty-input').value);
            const value = parseInt(card.dataset.value);
            totalAmount += count * value;
        });
        calculatedTotalEl.textContent = formatRupiah(totalAmount);
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        if (totalAmount === 0) {
            alert('Mohon pilih minimal satu voucher.');
            return;
        }

        const formData = new FormData(form);
        const data = {
            name: formData.get('name'),
            amount: totalAmount // Send the calculated total
        };

        // Loading state
        submitBtn.classList.add('loading');
        submitBtn.disabled = true;

        // Use simple request to avoid preflight OPTIONS that fail on Safari with GAS
        // Sending as text/plain ensures browser treats it as a simple request
        fetch(SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
                'Content-Type': 'text/plain;charset=utf-8',
            },
            body: JSON.stringify(data)
        })
        .then(() => {
            // Since we use no-cors, response is opaque. We assume success if no network error.
            showNotification();
            saveName(data.name); // Save name for autocomplete
            resetForm();
            updateLocalStats(data);
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Something went wrong. Please check your internet connection.');
        })
        .finally(() => {
            submitBtn.classList.remove('loading');
            submitBtn.disabled = false;
        });
    });

    // Autocomplete Logic
    const savedNamesList = document.getElementById('savedNames');
    
    function loadSavedNames() {
        const names = JSON.parse(localStorage.getItem('oehoer_saved_names') || '[]');
        savedNamesList.innerHTML = '';
        names.forEach(name => {
            const option = document.createElement('option');
            option.value = name;
            savedNamesList.appendChild(option);
        });
    }

    function saveName(name) {
        let names = JSON.parse(localStorage.getItem('oehoer_saved_names') || '[]');
        if (!names.includes(name)) {
            names.push(name);
            names.sort(); // Keep it tidy
            localStorage.setItem('oehoer_saved_names', JSON.stringify(names));
            loadSavedNames(); // Update the list immediately
        }
    }

    // Load names on startup
    loadSavedNames();

    function showNotification() {
        notification.classList.remove('hidden');
        setTimeout(() => {
            notification.classList.add('hidden');
        }, 3000);
    }

    function resetForm() {
        form.reset();
        totalAmount = 0;
        calculatedTotalEl.textContent = formatRupiah(0);
        amountCards.forEach(card => {
            card.classList.remove('active');
            card.querySelector('.minus').disabled = true;
            // Inputs are reset by form.reset()
        });
    }

    // Local state to simulate the "database" since we can't easily read back from GAS without auth
    let localTotal = 0;
    let localPeople = {};

    function updateLocalStats(data) {
        const amount = parseInt(data.amount);
        const name = data.name;

        // Update local state
        localTotal += amount;
        
        if (!localPeople[name]) {
            localPeople[name] = 0;
        }
        localPeople[name] += amount;

        // Update UI
        grandTotalEl.textContent = formatRupiah(localTotal);
        
        // Render list
        personListEl.innerHTML = '';
        Object.entries(localPeople).forEach(([person, total]) => {
            const li = document.createElement('li');
            li.innerHTML = `
                <span>${person}</span>
                <span style="font-weight: 600; color: #fff;">${formatRupiah(total)}</span>
            `;
            personListEl.appendChild(li);
        });

        statsContainer.classList.remove('hidden');
    }

    function formatRupiah(number) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(number);
    }
    

});
