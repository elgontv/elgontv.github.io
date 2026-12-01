import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore, doc, setDoc, serverTimestamp }
    from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyAQNL1x_Z1xyavWjS-WAGKyWDsXa2iz4yo",
    authDomain: "elgon-tv.firebaseapp.com",
    projectId: "elgon-tv",
    storageBucket: "elgon-tv.firebasestorage.app",
    messagingSenderId: "340913517478",
    appId: "1:340913517478:web:bbf15e740e3afc5185d567"
};

const db = getFirestore(initializeApp(firebaseConfig));

// ELGON TV SUBSCRIPTION PRICES
const packages = {
    "VIP 1": { "3 MONTHS": 70000, "6 MONTHS": 125000, "12 MONTHS": 250000 },
    "VIP 2": { "3 MONTHS": 78000, "6 MONTHS": 150000, "12 MONTHS": 280000 },
    "CAS SERVICE": { "1 MONTH": 15000, "3 MONTHS": 45000, "6 MONTHS": 85000 }
};

const plan = document.getElementById("plan");
const duration = document.getElementById("duration");
const price = document.getElementById("price");

let selectedPrice = 0;

function formatUGX(amount) {
    return "UGX " + amount.toLocaleString("en-US");
}

function show(el, text, type) {
    el.textContent = text;
    el.className = "message " + (type || "");
}

plan.addEventListener("change", function () {
    duration.innerHTML = '<option value="">Choose duration</option>';
    duration.disabled = !plan.value;
    price.textContent = "UGX 0";
    selectedPrice = 0;

    if (!plan.value) return;

    for (const period in packages[plan.value]) {
        const option = document.createElement("option");
        option.value = period;
        option.textContent = period;
        duration.appendChild(option);
    }
});

duration.addEventListener("change", function () {
    selectedPrice = 0;
    if (plan.value && duration.value) {
        selectedPrice = packages[plan.value][duration.value];
    }
    price.textContent = formatUGX(selectedPrice);
});

function validDecoder(number) {
    return /^[0-9]{12}$/.test(number);
}

function validPhone(number) {
    return /^(07[0-9]{8}|01[0-9]{8}|\+256[17][0-9]{8}|256[17][0-9]{8})$/.test(number);
}

// RENEWAL FORM
const renewalForm = document.getElementById("renewalForm");
const paymentMessage = document.getElementById("paymentMessage");

renewalForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const decoder = document.getElementById("decoder").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const payment = document.querySelector('input[name="payment"]:checked');
    const txnId = document.getElementById("txnId").value
        .trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

    if (!selectedPrice || !duration.value) {
        show(paymentMessage, "Choose a plan and duration.", "error");
        return;
    }
    if (!validDecoder(decoder)) {
        show(paymentMessage, "The decoder number must have exactly 12 digits.", "error");
        return;
    }
    if (!validPhone(phone)) {
        show(paymentMessage, "Enter a valid Ugandan mobile money number.", "error");
        return;
    }
    if (!payment) {
        show(paymentMessage, "Choose MTN MoMo or Airtel Money.", "error");
        return;
    }
    if (txnId.length < 6) {
        show(paymentMessage, "Enter the transaction ID from your payment SMS.", "error");
        return;
    }

    const btn = renewalForm.querySelector("button[type=submit]");
    btn.disabled = true;
    show(paymentMessage, "Submitting...", "");

    const planKey = plan.value === "CAS SERVICE" ? "CAS" : plan.value;
    const dur = duration.value.replace("MONTHS", "Months").replace("MONTH", "Month");

    try {
        // Transaction ID is the document ID, so the same ID cannot be used twice
        await setDoc(doc(db, "orders", txnId), {
            seq: Date.now(),
            decoder: decoder,
            phone: phone,
            txnId: txnId,
            paymentMethod: payment.value,
            pkg: planKey + " - " + dur,
            amount: selectedPrice,
            status: "Pending",
            activatedDate: "",
            createdAt: serverTimestamp()
        });

        renewalForm.reset();
        duration.disabled = true;
        price.textContent = "UGX 0";
        selectedPrice = 0;
        show(paymentMessage, "Payment received. We will confirm it and activate your decoder shortly.", "ok");
    } catch (error) {
        console.error(error);
        show(paymentMessage, "Could not submit. This transaction ID may already be used, or check your connection.", "error");
    }

    btn.disabled = false;
});

// STATUS FORM
const statusForm = document.getElementById("statusForm");
const statusMessage = document.getElementById("statusMessage");

statusForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const decoder = document.getElementById("statusDecoder").value.trim();

    if (!validDecoder(decoder)) {
        show(statusMessage, "Enter a valid 12-digit decoder number.", "error");
        return;
    }

    show(statusMessage,
        "Status checking is not available yet. Contact us to confirm your renewal.", "");
});
