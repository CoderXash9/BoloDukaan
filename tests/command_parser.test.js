const test = require("node:test");
const assert = require("node:assert/strict");
const { parseCommand } = require("../static/js/command_parser.js");

const oneCustomer = [{ id: 1, name: "Amit", voice_name: "अमित" }];

test("Hindi udhaar wording is classified as credit, not repayment", () => {
    assert.deepEqual(
        parseCommand("Amit ko 300 rupaye udhaar diye", oneCustomer),
        { action: "udhaar", name: "Amit", amount: 300 }
    );
});

test("Hindi repayment wording is classified as repayment", () => {
    assert.deepEqual(
        parseCommand("Amit ne 100 rupaye wapas kiye", oneCustomer),
        { action: "repayment", name: "Amit", amount: 100 }
    );
});

test("balance questions do not create a transaction", () => {
    assert.deepEqual(
        parseCommand("Amit ka kitna udhaar baki hai?", oneCustomer),
        { action: "balance", name: "Amit" }
    );
});

test("comma-formatted amounts are parsed in full", () => {
    assert.deepEqual(
        parseCommand("Amit ko 1,000 rupaye udhaar diye", oneCustomer),
        { action: "udhaar", name: "Amit", amount: 1000 }
    );
});

test("Devanagari numerals are converted to numeric amounts", () => {
    assert.deepEqual(
        parseCommand("अमित को ३०० रुपये उधार दिए", oneCustomer),
        { action: "udhaar", name: "Amit", amount: 300 }
    );
});

test("a short name does not match a longer name", () => {
    const customers = [{ name: "Ram" }];
    assert.equal(
        parseCommand("Ramesh ko 200 rupaye udhaar diye", customers).action,
        "unknown"
    );
});

test("multiple customer matches are returned as ambiguous", () => {
    const customers = [{ name: "Amit" }, { name: "Ramesh" }];
    const command = parseCommand("Amit aur Ramesh ko 500 rupaye udhaar", customers);
    assert.equal(command.action, "ambiguous");
    assert.equal(command.reason, "multiple_customers_matched");
});

test("conflicting credit and repayment intents are not processed", () => {
    const command = parseCommand(
        "Amit ko 300 rupaye udhaar aur 100 wapas",
        oneCustomer
    );
    assert.equal(command.action, "unknown");
    assert.equal(command.reason, "conflicting_transaction_intents");
});

test("missing amount or unclear intent is rejected", () => {
    assert.equal(parseCommand("Amit ko udhaar", oneCustomer).action, "unknown");
    assert.equal(parseCommand("Amit ko 300 rupaye diye", oneCustomer).action, "unknown");
});
