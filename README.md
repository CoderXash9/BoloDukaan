# 🛍️ BoloDukaan — Your Shop, Your Voice, Your Business.

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/Flask-Backend-black?style=for-the-badge&logo=flask&logoColor=white" />
  <img src="https://img.shields.io/badge/SQLite-Database-003B57?style=for-the-badge&logo=sqlite&logoColor=white" />
  <img src="https://img.shields.io/badge/Docker-Containerized-2496ED?style=for-the-badge&logo=docker&logoColor=white" />
</p>

<p align="center">
  <strong>A voice-first business assistant built to simplify everyday shop management for India's small business owners.</strong>
</p>

<p align="center">
  <a href="#-features">Features</a> •
  <a href="#-demo">Demo</a> •
  <a href="#-getting-started">Getting Started</a> •
  <a href="#-voice-commands">Voice Commands</a> •
  <a href="#-api-reference">API</a> •
  <a href="#-architecture">Architecture</a>
</p>

---

<p align="center">
  <img src="images/dashboard.png" width="900" alt="BoloDukaan Dashboard"/>
</p>

## 🌟 Overview

**BoloDukaan** is a voice-first digital assistant designed for local shopkeepers and small businesses.

Managing customer credit (*udhaar*), remembering repayments, and maintaining transaction records can be difficult when everything depends on handwritten notebooks.

BoloDukaan brings these everyday business operations into a simple digital dashboard — with the convenience of voice commands in Hindi and English.

Instead of navigating complicated menus, a shopkeeper can simply speak to manage customer records, record credit transactions, receive repayments, and check outstanding balances.

> **Our vision:** Make digital business management accessible, simple, and practical for every local shopkeeper.

---

## 🎯 The Problem We're Solving

Millions of small retailers rely on traditional methods to manage daily transactions.

| Challenge | BoloDukaan's Approach |
|---|---|
| Manual udhaar records | Digital customer credit ledger |
| Difficulty tracking repayments | Dedicated repayment recording |
| Forgetting customer balances | Instant balance queries |
| Complicated digital tools | Simple, accessible dashboard |
| Language barriers | Hindi and English voice interaction |

BoloDukaan focuses on reducing the friction between traditional shopkeeping and digital business management.

---

## ✨ Features

<table>
<tr>
<td width="50%">

### 🎙️ Voice-First Interaction
Interact using spoken Hindi and English commands through browser speech recognition.

</td>
<td width="50%">

### 👥 Customer Management
Create and maintain customer records, including phone numbers and voice names.

</td>
</tr>
<tr>
<td width="50%">

### 💰 Udhaar Management
Record customer credit transactions and maintain outstanding balances.

</td>
<td width="50%">

### 💳 Repayment Tracking
Record repayments and update customer balances through the transaction system.

</td>
</tr>
<tr>
<td width="50%">

### 📊 Business Dashboard
View customer information, outstanding credit, and transaction activity.

</td>
<td width="50%">

### 🔊 Spoken Responses
Receive spoken responses using browser text-to-speech functionality.

</td>
</tr>
<tr>
<td width="50%">

### 🐳 Docker Support
Run the application using Docker Compose with persistent database storage.

</td>
<td width="50%">

### 🔐 Financial Record Protection
Prevent deletion of customers with existing transaction history or outstanding balances.

</td>
</tr>
</table>

---

## 🎙️ Voice Commands

BoloDukaan is designed around natural, everyday shopkeeping language.

Examples:

| Intent | Example Command |
|---|---|
| Check balance | "अमित का कितना उधार है?" |
| Record repayment | "अमित ने 500 रुपये वापस किए" |
| Add udhaar | "अमित को 300 रुपये उधार दिए" |

The application uses the browser's Web Speech API for speech recognition and speech synthesis.

**Supported interaction:** Hindi and English, depending on browser speech recognition support and the selected language.

---

## 🖥️ Demo

<p align="center">
  <strong>See BoloDukaan in action.</strong>
</p>

<p align="center">
  <a href="https://youtu.be/BckX0bg3EIc">
    ▶️ Watch the BoloDukaan Demo
  </a>
</p>

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| Flask | REST API and web server |
| SQLite | Lightweight relational database |
| HTML5 | Application structure |
| CSS3 | Dashboard styling |
| JavaScript | Frontend logic and API integration |
| Web Speech API | Browser-based speech recognition |
| SpeechSynthesis API | Spoken responses |
| Docker | Application containerization |
| Docker Compose | Application orchestration |
| Gunicorn | Production WSGI server |

---

## 🏗️ Architecture

BoloDukaan follows a lightweight client-server architecture.

```mermaid
flowchart TD
    A["Shopkeeper"] --> B["Voice / Dashboard"]
    B --> C["JavaScript Frontend"]
    C --> D["Speech Recognition"]
    D --> E["Command Parser"]
    E --> F["Flask REST API"]
    C --> F
    F --> G["SQLite Database"]
    G --> F
    F --> H["JSON Response"]
    H --> C
    C --> I["Dashboard / Speech Response"]
    I --> A
```

### Application Flow

1. The shopkeeper interacts with the dashboard or microphone.
2. Browser speech recognition converts spoken commands into text.
3. JavaScript identifies the customer, transaction intent, and amount.
4. The frontend sends the appropriate request to Flask.
5. Flask validates and processes the transaction.
6. SQLite stores the updated records.
7. The dashboard refreshes and displays the result.

---

## 🚀 Getting Started

You can run BoloDukaan locally or through Docker.

### Prerequisites

For local development:

- Python 3.11 or newer
- Git
- A modern browser

For Docker:

- Docker Desktop
- Docker Compose

### 1. Clone the Repository

```bash
git clone https://github.com/CoderXash9/BoloDukaan.git

cd BoloDukaan
```

### 2. Create a Virtual Environment

**Windows:**

```powershell
python -m venv venv

venv\Scripts\activate
```

**Linux / macOS:**

```bash
python3 -m venv venv

source venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Start the Application

```bash
python app.py
```

Open your browser:

```text
http://localhost:3000
```

---

## 🐳 Run with Docker

Docker Compose provides a convenient way to run BoloDukaan.

### Build and Start

```bash
docker compose up --build -d
```

### Check Container Status

```bash
docker compose ps
```

### View Logs

```bash
docker compose logs -f
```

### Stop the Application

```bash
docker compose down
```

Open:

```text
http://localhost:3000
```

**Database persistence:** The Docker Compose configuration mounts the local `data` directory into the container, helping preserve SQLite records across container restarts.

---

## 🔌 API Reference

BoloDukaan exposes REST API endpoints for customer and transaction management.

### Dashboard

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/summary` | Retrieve dashboard summary |

### Customers

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/customers` | Retrieve customers |
| POST | `/api/customers` | Create a customer |
| PATCH | `/api/customers/<id>` | Update customer voice name |
| DELETE | `/api/customers/<id>` | Delete an eligible customer |

### Transactions

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/udhaar` | Record customer credit |
| POST | `/api/repayment` | Record repayment |
| GET | `/api/transactions` | Retrieve transaction history |

### Health Check

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check application health |

---

## 📁 Project Structure

```text
BoloDukaan/
│
├── app.py
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .gitignore
│
├── data/
│   └── bolodukaan.db
│
├── static/
│   ├── css/
│   │   └── style.css
│   │
│   └── js/
│       ├── app.js
│       └── command_parser.js
│
├── templates/
│   └── index.html
│
├── tests/
│   ├── test_app.py
│   └── command_parser.test.js
│
├── requirements-dev.txt
└── .github/workflows/tests.yml
```

*The SQLite database is generated and maintained locally. It is intentionally excluded from Git tracking.*

---

## 🔒 Important Notes

- Voice recognition depends on browser support, microphone permissions, and network availability.
- Chrome is recommended for testing the browser speech recognition functionality.
- Speech recognition is browser-based; the application does not require a separate speech recognition API key.
- Customer and transaction data are stored in SQLite.
- The current MVP is intended for demonstration and evaluation. Production deployment should include authentication, authorization, secure data handling, backups, and additional validation.

---

## 🧪 Automated Tests

Install the development dependencies and run the backend and voice parser suites:

```bash
pip install -r requirements-dev.txt
pytest -q
node --test tests/command_parser.test.js
```

The Flask API tests cover customer validation, credit/repayment balance changes, excess repayment protection, invalid amounts, transaction history and deletion rules. The Node.js tests exercise Hindi/English intent parsing, Hindi digits, comma-formatted currency, ambiguous customer names and conflicting commands.

GitHub Actions runs both suites on pushes and pull requests.

## 🏆 Hackathon

**Scaler × WhisperFlow Voice-First AI Hackathon (2026):** Cleared Round 1 and advanced to Round 2.

## 🗺️ Roadmap

Our vision for BoloDukaan goes beyond basic customer credit management.

- [x] Customer management
- [x] Digital udhaar ledger
- [x] Repayment tracking
- [x] Customer balance queries
- [x] Hindi and English voice interaction
- [x] Dashboard and transaction history
- [x] Docker Compose support
- [ ] Customer reminders through WhatsApp
- [ ] Multi-shop and multi-user support
- [ ] Cloud synchronization
- [ ] Advanced business analytics
- [ ] Mobile application
- [ ] AI-powered business insights

---

## 🤝 Contributing

Contributions, suggestions, and ideas are welcome!

If you would like to improve BoloDukaan:

1. Fork this repository.
2. Create a feature branch.
3. Make your changes.
4. Commit your changes.
5. Open a Pull Request.

```bash
git checkout -b feature/your-feature-name

git commit -m "Add: your feature description"

git push origin feature/your-feature-name
```

---

## 🌱 Impact

BoloDukaan is built around a simple belief:

**Technology should adapt to people, not force people to adapt to technology.**

For a local shopkeeper, managing customer credit should not require learning complicated software.

By combining familiar language, voice interaction, and simple digital records, BoloDukaan aims to make everyday business management more accessible.

---

## 👨‍💻 Author

**Ashwini Purohit**

B.Tech — Computer Science & Engineering (AI & Data Science)

- GitHub: [@CoderXash9](https://github.com/CoderXash9)
- LinkedIn: [Ashwini Purohit](https://linkedin.com/in/ashwinicodes)

---

## 📜 License

This project is currently shared for demonstration and evaluation purposes.

A formal open-source license can be added when the project is ready for public reuse.

---

<p align="center">
  <strong>Built with ❤️ for India's local shopkeepers.</strong>
  <br/>
  <em>BoloDukaan — Bolo. Manage. Grow.</em>
</p>
