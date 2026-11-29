
const API = "/api";

const $ = (id) => document.getElementById(id);

function money(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value || 0));
}

function toast(message) {
    const el = $("toast");
    el.textContent = message;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 3000);
}

async function api(path, options = {}) {
    const response = await fetch(API + path, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
    }

    return data;
}

async function loadDashboard() {
    try {
        const [summary, customers, transactions] = await Promise.all([
            api("/summary"),
            api("/customers"),
            api("/transactions")
        ]);

        $("totalCustomers").textContent = summary.total_customers;
        $("totalUdhaar").textContent = money(summary.total_udhaar);
        $("totalTransactions").textContent = transactions.length;
        $("customerCount").textContent =
            `${customers.length} customers`;

        renderCustomers(customers);
        renderTransactions(transactions);
        updateCustomerSelect(customers);
    } catch (error) {
        toast(error.message);
    }
}

function renderCustomers(customers) {
    const list = $("customerList");

    if (!customers.length) {
        list.innerHTML =
            '<p class="empty-state">No customers yet. Add your first customer!</p>';
        return;
    }

    list.innerHTML = customers.map(customer => `
        <div class="customer-row">
            <div>
                <div class="customer-name">${escapeHTML(customer.name)}</div>
                <div class="customer-sub">${escapeHTML(customer.phone || "No phone number")}</div>
            </div>
            <div class="customer-balance">${money(customer.balance)}</div>
        </div>
    `).join("");
}

function renderTransactions(transactions) {
    const list = $("transactionList");

    if (!transactions.length) {
        list.innerHTML =
            '<p class="empty-state">No transactions recorded yet.</p>';
        return;
    }

    list.innerHTML = transactions.slice(0, 8).map(item => {
        const repayment = item.type === "repayment";

        return `
            <div class="transaction-row">
                <div>
                    <div class="customer-name">${escapeHTML(item.customer_name)}</div>
                    <div class="transaction-sub">
                        ${repayment ? "Repayment received" : "Udhaar added"}
                        · ${escapeHTML(item.created_at)}
                    </div>
                </div>
                <div class="transaction-amount ${repayment ? "repayment" : "credit"}">
                    ${repayment ? "+" : "−"} ${money(item.amount)}
                </div>
            </div>
        `;
    }).join("");
}

function updateCustomerSelect(customers) {
    const select = $("transactionCustomer");
    const previous = select.value;

    select.innerHTML = '<option value="">Select customer</option>';

    customers.forEach(customer => {
        const option = document.createElement("option");
        option.value = customer.name;
        option.textContent = customer.name;
        select.appendChild(option);
    });

    select.value = previous;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Add a new customer
$("customerForm").addEventListener("submit", async event => {
    event.preventDefault();

    try {
        await api("/customers", {
            method: "POST",
            body: JSON.stringify({
                name: $("customerName").value.trim(),
                phone: $("customerPhone").value.trim()
            })
        });

        $("customerForm").reset();
        toast("Customer added successfully!");
        await loadDashboard();
    } catch (error) {
        toast(error.message);
    }
});

// Manual udhaar or repayment
async function manualTransaction() {
    const name = $("transactionCustomer").value;
    const amount = Number($("transactionAmount").value);
    const type = $("transactionType").value;

    if (!name || !Number.isFinite(amount) || amount <= 0) {
        toast("Please select a customer and enter a valid amount.");
        return;
    }

    const action = type === "udhaar" ? "add udhaar to" : "record repayment for";

    if (!confirm(`Confirm ₹${amount} ${action} ${name}?`)) return;

    try {
        const endpoint = type === "udhaar" ? "/udhaar" : "/repayment";

        await api(endpoint, {
            method: "POST",
            body: JSON.stringify({ name, amount })
        });

        $("transactionAmount").value = "";
        toast("Transaction saved successfully!");
        await loadDashboard();
    } catch (error) {
        toast(error.message);
    }
}

// Text-to-speech
function speak(text) {
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = $("language").value;
    utterance.rate = 0.9;

    window.speechSynthesis.speak(utterance);
}

// Hindi / English command parser
function parseCommand(text) {
    const normalized = text.toLowerCase()
        .replace(/[₹,]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    // Extract amount
    const amountMatch = normalized.match(/\b\d+(?:\.\d+)?\b/);
    const amount = amountMatch ? Number(amountMatch[0]) : null;

    // Extract customer name
    const patterns = [
        /(?:ramesh|suresh|mohan|raju|amit|rahul|priya|seema|neha|pooja)/i
    ];

    let name = null;

    for (const pattern of patterns) {
        const match = normalized.match(pattern);
        if (match) {
            name = match[0];
            break;
        }
    }

    if (!name) {
        const nameMatch = normalized.match(
            /(?:ko|ka|ke|ki|for|to|from)\s+([a-z\u0900-\u097f]+)/i
        );
        if (nameMatch) name = nameMatch[1];
    }

    if (!name) {
        return { action: "unknown" };
    }

    const repaymentWords =
        /wapas|jama|mil[eai]|diye|received|repayment|paid|returned|लौट|जमा|वापस/i;

    const balanceWords =
        /kitna|kitne|baaki|balance|pending|owed|कितना|बाकी/i;

    const creditWords =
        /udhaar|उधार|credit|diya|liye|jodo|add|borrowed/i;

    if (balanceWords.test(normalized)) {
        return { action: "balance", name };
    }

    if (repaymentWords.test(normalized) && amount) {
        return { action: "repayment", name, amount };
    }

    if (creditWords.test(normalized) && amount) {
        return { action: "udhaar", name, amount };
    }

    return { action: "unknown" };
}

async function processCommand(text) {
    $("recognizedText").textContent = text;

    const command = parseCommand(text);

    if (command.action === "unknown") {
        toast("Sorry, I couldn't understand that command.");
        speak("Sorry, I could not understand. Please try again.");
        return;
    }

    try {
        if (command.action === "balance") {
            const customers = await api("/customers");

            const customer = customers.find(
                c => c.name.toLowerCase() === command.name.toLowerCase()
            );

            if (!customer) throw new Error("Customer not found");

            const message =
                `${customer.name} ka outstanding balance ${money(customer.balance)} hai.`;

            toast(message);
            speak(message);
            return;
        }

        const actionLabel =
            command.action === "udhaar" ? "add udhaar to" : "record repayment for";

        if (!confirm(
            `Confirm: ₹${command.amount} ${actionLabel} ${command.name}?`
        )) {
            return;
        }

        const endpoint =
            command.action === "udhaar" ? "/udhaar" : "/repayment";

        await api(endpoint, {
            method: "POST",
            body: JSON.stringify({
                name: command.name,
                amount: command.amount
            })
        });

        const message =
            `₹${command.amount} transaction recorded for ${command.name}.`;

        toast(message);
        speak(message);
        await loadDashboard();

    } catch (error) {
        toast(error.message);
        speak(error.message);
    }
}

// Browser voice recognition
function startVoice() {
    const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        toast("Speech recognition is not supported in this browser. Try Chrome.");
        return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = $("language").value;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    const button = $("micButton");

    recognition.onstart = () => {
        button.classList.add("listening");
        $("voiceStatus").textContent = "Listening... Speak now";
    };

    recognition.onresult = event => {
        const text = event.results[0][0].transcript;
        $("voiceStatus").textContent = "Processing your command...";
        processCommand(text);
    };

    recognition.onerror = event => {
        $("voiceStatus").textContent = "Couldn't hear you. Try again.";
        toast("Voice error: " + event.error);
    };

    recognition.onend = () => {
        button.classList.remove("listening");
        $("voiceStatus").textContent = "Tap the microphone to speak";
    };

    recognition.start();
}

// Example command buttons
function useExample(text) {
    $("recognizedText").textContent = text;
    processCommand(text);
}

loadDashboard();
