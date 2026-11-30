// ============================================
// BOLODUKAAN - MAIN JAVASCRIPT
// Voice-first business management for India
// ============================================

const API = "/api";

const $ = (id) => document.getElementById(id);

// ============================================
// 1. UTILITY FUNCTIONS
// ============================================

function money(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value || 0));
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function toast(message) {
    const el = $("toast");

    if (!el) {
        console.log(message);
        return;
    }

    el.textContent = message;
    el.classList.add("show");

    setTimeout(() => {
        el.classList.remove("show");
    }, 3000);
}

// ============================================
// 2. API CONNECTION
// ============================================

async function api(path, options = {}) {
    const response = await fetch(API + path, {
        ...options,
        headers: {
            ...(options.body ? {
                "Content-Type": "application/json"
            } : {}),
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
    }

    return data;
}

// ============================================
// 3. DASHBOARD
// ============================================

async function loadDashboard() {
    try {
        const [summary, customers, transactions] =
            await Promise.all([
                api("/summary"),
                api("/customers"),
                api("/transactions")
            ]);

        $("totalCustomers").textContent =
            summary.total_customers;

        $("totalUdhaar").textContent =
            money(summary.total_udhaar);

        $("totalTransactions").textContent =
            transactions.length;

        if ($("customerCount")) {
            $("customerCount").textContent =
                `${customers.length} customers`;
        }

        renderCustomers(customers);
        renderTransactions(transactions);
        updateCustomerSelect(customers);

    } catch (error) {
        console.error("Dashboard error:", error);
        toast(error.message);
    }
}

// ============================================
// 4. CUSTOMER MANAGEMENT
// ============================================

function renderCustomers(customers) {
    const list = $("customerList");

    if (!list) return;

    if (!customers.length) {
        list.innerHTML = `
            <p class="empty-state">
                No customers yet. Add your first customer!
            </p>
        `;
        return;
    }

    list.innerHTML = customers.map(customer => `
        <div class="customer-row">
            <div>
                <div class="customer-name">
                    ${escapeHTML(customer.name)}
                </div>

                <div class="customer-sub">
                    ${escapeHTML(customer.phone || "No phone number")}
                </div>
            </div>

            <div class="customer-actions">
                <div class="customer-balance">
                    ${money(customer.balance)}
                </div>

                <button
                    class="delete-customer-btn"
                    onclick="deleteCustomer(${customer.id}, '${escapeHTML(customer.name).replace(/'/g, '&#39;')}')"
                    title="Delete customer"
                >
                    Delete
                </button>
            </div>
        </div>
    `).join("");
}

async function deleteCustomer(id, name) {
    const confirmed = confirm(
        `Are you sure you want to delete ${name}?`
    );

    if (!confirmed) return;

    try {
        await api(`/customers/${id}`, {
            method: "DELETE"
        });

        toast(`${name} deleted successfully!`);

        await loadDashboard();

    } catch (error) {
        toast(error.message);
    }
}

function updateCustomerSelect(customers) {
    const select = $("transactionCustomer");

    if (!select) return;

    const previous = select.value;

    select.innerHTML = `
        <option value="">Select customer</option>
    `;

    customers.forEach(customer => {
        const option = document.createElement("option");

        option.value = customer.name;
        option.textContent = customer.name;

        select.appendChild(option);
    });

    select.value = previous;
}

// Add customer

$("customerForm")?.addEventListener(
    "submit",
    async event => {
        event.preventDefault();

        const name = $("customerName").value.trim();
        const phone = $("customerPhone").value.trim();
        const voice_name = $("customerVoiceName").value.trim();

        if (!name) {
            toast("Please enter a customer name.");
            return;
        }

        try {
            await api("/customers", {
                method: "POST",
                body: JSON.stringify({
                    name,
                    phone,
                    voice_name
                })
            });

            $("customerForm").reset();

            toast("Customer added successfully!");

            await loadDashboard();

        } catch (error) {
            toast(error.message);
        }
    }
);

// ============================================
// 5. TRANSACTION HISTORY
// ============================================

function renderTransactions(transactions) {
    const list = $("transactionList");

    if (!list) return;

    if (!transactions.length) {
        list.innerHTML = `
            <p class="empty-state">
                No transactions recorded yet.
            </p>
        `;
        return;
    }

    list.innerHTML = transactions
        .slice(0, 8)
        .map(item => {

            const repayment = item.type === "repayment";

            return `
                <div class="transaction-row">
                    <div>
                        <div class="customer-name">
                            ${escapeHTML(item.customer_name)}
                        </div>
                        <div class="transaction-sub">
                            ${repayment
                    ? "Repayment received"
                    : "Udhaar added"}
                            · ${escapeHTML(item.created_at)}
                        </div>
                    </div>

                    <div class="transaction-amount
                        ${repayment ? "repayment" : "credit"}">
                        ${repayment ? "+" : "−"}
                        ${money(item.amount)}
                    </div>
                </div>
            `;
        }).join("");
}

// ============================================
// 6. MANUAL TRANSACTIONS
// ============================================

async function manualTransaction() {
    const name = $("transactionCustomer").value;

    const amount = Number(
        $("transactionAmount").value
    );

    const type = $("transactionType").value;

    if (!name || !Number.isFinite(amount) || amount <= 0) {
        toast("Select a customer and enter a valid amount.");
        return;
    }

    const action = type === "udhaar"
        ? "add udhaar to"
        : "record repayment for";

    if (!confirm(`Confirm ₹${amount} ${action} ${name}?`)) {
        return;
    }

    try {
        const endpoint = type === "udhaar"
            ? "/udhaar"
            : "/repayment";

        await api(endpoint, {
            method: "POST",
            body: JSON.stringify({
                name,
                amount
            })
        });

        $("transactionAmount").value = "";

        toast("Transaction saved successfully!");

        await loadDashboard();

    } catch (error) {
        toast(error.message);
    }
}

// ============================================
// 7. TEXT TO SPEECH
// ============================================

function speak(text) {
    if (!("speechSynthesis" in window)) {
        return;
    }

    window.speechSynthesis.cancel();

    const utterance =
        new SpeechSynthesisUtterance(text);

    utterance.lang = $("language")?.value || "hi-IN";
    utterance.rate = 0.9;

    window.speechSynthesis.speak(utterance);
}

// ============================================
// 8. DYNAMIC VOICE COMMAND PARSER
// ============================================

function parseCommand(text, customers) {
    const normalized = String(text || "")
        .toLowerCase()
        .replace(/[₹,]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    // Alternative Hindi spellings that Chrome may recognize for Amesh.
    const extraAliases = {
        "amesh": ["अमेश", "अमीश", "अमिश", "अमिष"]
    };

    const customer = [...customers]
        .sort((a, b) => {
            const aNames = [
                a.name || "",
                a.voice_name || "",
                ...(extraAliases[(a.name || "").toLowerCase()] || [])
            ];

            const bNames = [
                b.name || "",
                b.voice_name || "",
                ...(extraAliases[(b.name || "").toLowerCase()] || [])
            ];

            const aLength = Math.max(...aNames.map(n => n.length), 0);
            const bLength = Math.max(...bNames.map(n => n.length), 0);

            return bLength - aLength;
        })
        .find(c => {
            const names = [
                c.name,
                c.voice_name,
                ...(extraAliases[(c.name || "").toLowerCase()] || [])
            ]
                .filter(Boolean)
                .map(name => name.toLowerCase().trim());

            return names.some(name => normalized.includes(name));
        });

    if (!customer) {
        return {
            action: "unknown",
            recognizedText: text
        };
    }

    // Extract English or Hindi numbers.
    const amountMatch = normalized.match(
        /[0-9०-९]+(?:\.[0-9०-९]+)?/
    );

    let amount = null;

    if (amountMatch) {
        const englishDigits = amountMatch[0].replace(
            /[०-९]/g,
            digit => "०१२३४५६७८९".indexOf(digit)
        );

        amount = Number(englishDigits);
    }

    const balanceWords =
        /kitna|kitne|baaki|balance|pending|owed|कितना|कितने|बाकी|बकाया|कुल उधार|कितना बाकी/i;

    const repaymentWords =
        /wapas|jama|mila|mile|diye|received|repayment|paid|returned|लौट|जमा|वापस|मिले|दिए|चुका|करें|करे|किया|किए|कर दिया|कर दिए|वापस करें|वापस किया|वापस कर दिए|दे दिए|दे दिया/i;

    const creditWords =
        /udhaar|udhar|उधार|क्रेडिट|credit|diya|liye|add|borrowed|दो|दिया|देना है/i;

    if (balanceWords.test(normalized)) {
        return {
            action: "balance",
            name: customer.name
        };
    }

    if (repaymentWords.test(normalized) && amount > 0) {
        return {
            action: "repayment",
            name: customer.name,
            amount
        };
    }

    if (creditWords.test(normalized) && amount > 0) {
        return {
            action: "udhaar",
            name: customer.name,
            amount
        };
    }

    return {
        action: "unknown",
        name: customer.name,
        amount,
        recognizedText: text
    };
}

// ============================================
// 9. PROCESS VOICE COMMAND
// ============================================

async function processCommand(text) {
    $("recognizedText").textContent = text;

    try {
        const customers = await api("/customers");

        const command = parseCommand(text, customers);

        if (command.action === "unknown") {
            toast("Sorry, I couldn't understand that command.");
            speak("Sorry, please repeat your command.");
            return;
        }

        if (command.action === "balance") {
            const customer = customers.find(
                c => c.name.toLowerCase() ===
                    command.name.toLowerCase()
            );

            if (!customer) {
                toast("Customer not found.");
                return;
            }

            const message =
                `${customer.name} ka outstanding balance ${money(customer.balance)} hai.`;

            toast(message);
            speak(message);

            return;
        }

        const actionLabel = command.action === "udhaar"
            ? "add udhaar to"
            : "record repayment for";

        const confirmed = confirm(
            `Confirm ₹${command.amount} ${actionLabel} ${command.name}?`
        );

        if (!confirmed) {
            speak("Transaction cancelled.");
            return;
        }

        const endpoint = command.action === "udhaar"
            ? "/udhaar"
            : "/repayment";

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
        console.error("Voice processing error:", error);

        toast(error.message);
        speak(error.message);
    }
}

// ============================================
// 10. BROWSER SPEECH RECOGNITION
// ============================================

function startVoice() {
    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        toast("Speech recognition is not supported. Try Google Chrome.");
        return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = $("language")?.value || "hi-IN";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    const button = $("micButton");

    recognition.onstart = () => {
        button?.classList.add("listening");

        $("voiceStatus").textContent =
            "Listening... Speak now";
    };

    recognition.onresult = event => {
        const text = event.results[0][0].transcript;

        $("voiceStatus").textContent =
            "Processing your command...";

        processCommand(text);
    };

    recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);

        if (event.error === "network") {
            toast("Voice unavailable. Please check your connection.");
        } else {
            toast(`Voice error: ${event.error}`);
        }
    };

    recognition.onend = () => {
        button?.classList.remove("listening");

        $("voiceStatus").textContent =
            "Tap the microphone to speak";
    };

    try {
        recognition.start();
    } catch (error) {
        toast("Unable to start microphone. Try again.");
    }
}

// ============================================
// 11. EXAMPLE COMMANDS
// ============================================

function useExample(text) {
    if ($("recognizedText")) {
        $("recognizedText").textContent = text;
    }

    processCommand(text);
}

// ============================================
// 12. INITIALIZE APPLICATION
// ============================================

document.addEventListener("DOMContentLoaded", () => {
    console.log("BoloDukaan initialized successfully!");

    loadDashboard();
});