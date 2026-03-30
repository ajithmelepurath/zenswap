const urlParams = new URLSearchParams(window.location.search);
const listingId = urlParams.get('listingId');
const orderId = urlParams.get('orderId') || 'ORD-' + Math.random().toString(36).substr(2, 9).toUpperCase();

function updateStatus(msg) {
    console.log("ZenPay Status:", msg);
    const statusEl = document.getElementById('loading-overlay').querySelector('p');
    if (statusEl) statusEl.textContent = msg;
}

function showError(msg) {
    const overlay = document.getElementById('loading-overlay');
    overlay.innerHTML = `
        <div style="text-align: center; padding: 20px;">
            <svg width="48" height="48" fill="#ef4444" viewBox="0 0 20 20" style="margin-bottom: 15px;"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path></svg>
            <p style="color: #1e293b; font-weight: 600; margin-bottom: 10px;">Payment Gateway Error</p>
            <p style="color: #64748b; font-size: 14px; margin-bottom: 20px;">${msg}</p>
            <button onclick="window.location.reload()" style="background: #6366f1; color: white; border: none; padding: 10px 20px; border-radius: 8px; font-weight: 600;">Retry</button>
        </div>
    `;
}

async function init() {
    console.log("ZenPay: Initializing for listing", listingId);

    // Safety timeout: If it takes more than 8 seconds, show what we have
    const timer = setTimeout(() => {
        const overlay = document.getElementById('loading-overlay');
        if (overlay && overlay.style.display !== 'none') {
            console.warn("ZenPay: Init timeout reached, showing UI anyway");
            overlay.style.display = 'none';
            document.getElementById('main-content').style.display = 'block';
        }
    }, 8000);

    if (!listingId || listingId === 'null' || listingId === 'undefined') {
        updateStatus("Error: Missing listingId.");
        showError('Invalid listing link. Please go back and try again.');
        clearTimeout(timer);
        return;
    }

    try {
        updateStatus("Connecting to gateway...");
        const fetchUrl = window.location.origin + `/api/listings/${listingId}/payment-info`;
        console.log("ZenPay: Fetching from", fetchUrl);
        const response = await fetch(fetchUrl);

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        updateStatus("Decrypting payment details...");
        const data = await response.json();
        console.log("ZenPay: Data received", data);
        currentPaymentData = data;

        // Populate UI
        document.getElementById('listing-title').textContent = data.title || 'Product';
        document.getElementById('listing-price').textContent = `₹${(data.price || 0).toLocaleString('en-IN')}`;
        document.getElementById('order-id').textContent = `#${orderId}`;

        const pi = data.paymentInfo || {};
        let hasMethod = false;

        if (pi.upiId || pi.mobileNumber) {
            document.getElementById('quick-pay-section').style.display = 'block';
            hasMethod = true;
        }

        if (pi.upiId) {
            document.getElementById('upi-section').style.display = 'block';
            document.getElementById('upi-id').textContent = pi.upiId;
            hasMethod = true;
        }

        if (pi.mobileNumber) {
            document.getElementById('mobile-section').style.display = 'block';
            document.getElementById('mobile-number').textContent = pi.mobileNumber;
            hasMethod = true;
        }

        if (pi.qrCodeImage) {
            document.getElementById('qr-section').style.display = 'block';
            document.getElementById('qr-image').src = pi.qrCodeImage;
            hasMethod = true;
        }

        if (!hasMethod) {
            updateStatus("No online payment methods found.");
        }

        // Success! Hide loading
        clearTimeout(timer);
        document.getElementById('loading-overlay').style.display = 'none';
        document.getElementById('main-content').style.display = 'block';

    } catch (err) {
        console.error("ZenPay Initialization Error:", err);
        clearTimeout(timer);
        showError(`Connection lost: ${err.message}. Please check if you are connected to the server's network.`);
    }
}

function copyText(id) {
    const text = document.getElementById(id).textContent;
    navigator.clipboard.writeText(text);
    const btn = document.querySelector(`#${id} + .copy-btn`);
    const originalText = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = originalText, 2000);
}

let currentPaymentData = null;

function openUPIApp() {
    if (!currentPaymentData) return;

    const pi = currentPaymentData.paymentInfo || {};

    // Priority:
    // 1. Explicit UPI ID
    // 2. Mobile Number (common handles)
    let upiId = pi.upiId;

    if (!upiId && pi.mobileNumber) {
        // Clean the number from spaces/plus
        const cleanNumber = pi.mobileNumber.replace(/\D/g, '').slice(-10);
        if (cleanNumber.length === 10) {
            // @upi is a generic handle that many apps (like Google Pay) can resolve
            upiId = `${cleanNumber}@upi`;
            console.log("Constructed fallback UPI ID:", upiId);
        }
    }

    if (!upiId) {
        alert("Seller has not provided a valid UPI ID or Mobile Number for instant payment.");
        return;
    }

    const amount = currentPaymentData.price || 0;
    const payeeName = currentPaymentData.ownerName || "ZenSwap Seller";
    const transactionNote = `Payment for ${currentPaymentData.title}`;

    // Construct UPI URI
    // pa: Payee Address, pn: Payee Name, am: Amount, cu: Currency, tn: Transaction Note
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR&tn=${encodeURIComponent(transactionNote)}`;

    console.log("ZenPay: Triggering UPI Intent:", upiUri);

    // Some browsers block immediate redirect, so we try window.location
    window.location.href = upiUri;
}

function confirmPayment() {
    alert('Payment notification sent to seller. Your order will be confirmed once the seller verifies the payment.');
    window.location.href = 'zenswap://payment-complete';
}

// Global error handler for display
window.onerror = function (msg, url, lineNo, columnNo, error) {
    showError(`Script error: ${msg} at line ${lineNo}`);
    return false;
};

init();
