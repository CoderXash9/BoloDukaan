(function (root, factory) {
    const parserApi = factory();
    if (typeof module !== "undefined" && module.exports) module.exports = parserApi;
    if (root) root.BoloCommandParser = parserApi;
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict";

    function escapeRegExp(value) {
        const slash = String.fromCharCode(92);
        const specialCharacters = slash + "^$.*+?()[]{}|";
        return Array.from(value, character =>
            specialCharacters.includes(character) ? slash + character : character
        ).join("");
    }

    function containsWholeName(text, name) {
        const normalizedName = String(name || "").toLowerCase().normalize("NFC").trim();
        if (!normalizedName) return false;
        const expression = normalizedName.split(/\s+/).map(escapeRegExp).join("\\s+");
        const pattern = new RegExp(
            "(^|[^\\p{L}\\p{N}])" + expression + "(?=$|[^\\p{L}\\p{N}])",
            "u"
        );
        return pattern.test(text);
    }

    function parseCommand(text, customers) {
        const originalText = String(text || "");
        const normalized = originalText.toLowerCase().normalize("NFC")
            .replace(/₹/g, " ")
            .replace(/\s+/g, " ")
            .trim();

        const extraAliases = {
            amesh: ["अमेश", "अमीश", "अमिश", "अमिष"]
        };

        const matchedCustomers = (Array.isArray(customers) ? customers : []).filter(customer => {
            const aliases = [
                customer.name,
                customer.voice_name,
                ...(extraAliases[String(customer.name || "").toLowerCase()] || [])
            ].filter(Boolean);
            return aliases.some(alias => containsWholeName(normalized, alias));
        });

        if (matchedCustomers.length === 0) {
            return { action: "unknown", reason: "customer_not_found", recognizedText: originalText };
        }

        if (matchedCustomers.length > 1) {
            return {
                action: "ambiguous",
                reason: "multiple_customers_matched",
                candidates: matchedCustomers.map(customer => customer.name),
                recognizedText: originalText
            };
        }

        const customer = matchedCustomers[0];
        const amountMatch = normalized.match(/[0-9०-९]+(?:,[0-9०-९]{2,3})*(?:\.[0-9०-९]+)?/u);
        let amount = null;

        if (amountMatch) {
            const asciiDigits = amountMatch[0].replace(/,/g, "")
                .replace(/[०-९]/g, digit => "०१२३४५६७८९".indexOf(digit));
            amount = Number(asciiDigits);
        }

        const balanceWords = /kitna|kitne|baaki|balance|pending|owed|कितना|कितने|बाकी|बकाया|शेष/iu;
        const repaymentWords = /(?:^|[^\p{L}\p{N}])(?:wapas|jama|received|repayment|paid|returned|repaid)(?=$|[^\p{L}\p{N}])|वापस|जमा|लौट|भुगतान/iu;
        const creditWords = /(?:^|[^\p{L}\p{N}])(?:udhaar|udhar|credit|lent|borrowed)(?=$|[^\p{L}\p{N}])|उधार|क्रेडिट/iu;

        const hasBalanceIntent = balanceWords.test(normalized);
        const hasRepaymentIntent = repaymentWords.test(normalized);
        const hasCreditIntent = creditWords.test(normalized);

        if (hasBalanceIntent && !hasRepaymentIntent && !hasCreditIntent) {
            return { action: "balance", name: customer.name };
        }

        if (hasCreditIntent && hasRepaymentIntent) {
            return {
                action: "unknown",
                reason: "conflicting_transaction_intents",
                name: customer.name,
                amount,
                recognizedText: originalText
            };
        }

        if (hasCreditIntent && Number.isFinite(amount) && amount > 0) {
            return { action: "udhaar", name: customer.name, amount };
        }

        if (hasRepaymentIntent && Number.isFinite(amount) && amount > 0) {
            return { action: "repayment", name: customer.name, amount };
        }

        return {
            action: "unknown",
            reason: hasBalanceIntent ? "conflicting_transaction_intents" : "intent_or_amount_not_recognized",
            name: customer.name,
            amount,
            recognizedText: originalText
        };
    }

    return Object.freeze({ parseCommand });
}));
