import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import app as bolodukaan


@pytest.fixture
def client(tmp_path, monkeypatch):
    database_path = tmp_path / "test-bolodukaan.db"
    monkeypatch.setattr(bolodukaan, "DB_PATH", str(database_path))
    bolodukaan.init_db()
    bolodukaan.app.config.update(TESTING=True)

    with bolodukaan.app.test_client() as test_client:
        yield test_client


def add_customer(client, name="Amit", voice_name="अमित"):
    response = client.post(
        "/api/customers",
        json={"name": name, "phone": "", "voice_name": voice_name},
    )
    assert response.status_code == 201
    return response.get_json()["id"]


def customer_balance(client, name="Amit"):
    customers = client.get("/api/customers").get_json()
    return next(customer["balance"] for customer in customers if customer["name"] == name)


def test_health_endpoint(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.get_json()["status"] == "ok"


def test_customer_validation_and_case_insensitive_duplicate(client):
    response = client.post("/api/customers", json={"name": "  "})
    assert response.status_code == 400

    add_customer(client)
    duplicate = client.post("/api/customers", json={"name": "amit"})
    assert duplicate.status_code == 409


def test_credit_repayment_and_balance_history(client):
    add_customer(client)

    credit = client.post("/api/udhaar", json={"name": "Amit", "amount": 300})
    assert credit.status_code == 200
    assert customer_balance(client) == pytest.approx(300)

    repayment = client.post("/api/repayment", json={"name": "Amit", "amount": 100})
    assert repayment.status_code == 200
    assert customer_balance(client) == pytest.approx(200)

    transactions = client.get("/api/transactions").get_json()
    assert len(transactions) == 2
    assert {item["type"] for item in transactions} == {"udhaar", "repayment"}


def test_repayment_cannot_make_balance_negative_or_add_history(client):
    add_customer(client)
    client.post("/api/udhaar", json={"name": "Amit", "amount": 100})

    response = client.post("/api/repayment", json={"name": "Amit", "amount": 101})
    assert response.status_code == 400
    assert customer_balance(client) == pytest.approx(100)
    assert len(client.get("/api/transactions").get_json()) == 1


@pytest.mark.parametrize(
    "amount",
    [0, -1, "not-a-number", None, True, float("nan"), float("inf"), 10000001],
)
def test_invalid_amounts_are_rejected_without_writing(amount, client):
    add_customer(client)
    response = client.post("/api/udhaar", json={"name": "Amit", "amount": amount})
    assert response.status_code == 400
    assert customer_balance(client) == pytest.approx(0)
    assert client.get("/api/transactions").get_json() == []


def test_unknown_customer_is_not_recorded(client):
    response = client.post("/api/udhaar", json={"name": "Unknown", "amount": 50})
    assert response.status_code == 404
    assert client.get("/api/transactions").get_json() == []


def test_customer_with_transaction_history_cannot_be_deleted(client):
    customer_id = add_customer(client)
    client.post("/api/udhaar", json={"name": "Amit", "amount": 10})

    response = client.delete(f"/api/customers/{customer_id}")
    assert response.status_code == 400
