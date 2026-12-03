![Python](https://img.shields.io/badge/Python-3.11-blue)

![FastAPI](https://img.shields.io/badge/FastAPI-009688)

![Docker](https://img.shields.io/badge/Docker-2496ED)

![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1)

![MIT](https://img.shields.io/badge/License-MIT-green)
#  IntaraSalesAI

> An AI-powered WhatsApp sales automation platform for customer engagement, CRM, order management, and business analytics.

IntaraSalesAI is a full-stack SaaS platform that helps businesses automate sales conversations on WhatsApp using AI. It combines intelligent chat automation, customer relationship management, analytics, and workflow automation into a single platform.

---

##  Features

- 🤖 AI-powered WhatsApp assistant
- 💬 Automated customer conversations
- 📦 Order and inventory management
- 👥 Customer Relationship Management (CRM)
- 📊 Real-time sales analytics dashboard
- 🎤 Voice message transcription
- 🖼️ OCR-based image processing
- 🔔 WhatsApp Cloud API integration
- ⚡ Redis caching for high performance
- 🐳 Dockerized deployment

---

##  System Architecture

```text
                 WhatsApp Cloud API
                         │
                         ▼
                FastAPI Backend (Python)
     ┌───────────────┬───────────────┬───────────────┐
     │               │               │
     ▼               ▼               ▼
 AI Services      CRM Engine     Message Processor
     │               │               │
     └───────────────┴───────────────┘
                     │
                     ▼
          PostgreSQL + Redis Cache
                     │
                     ▼
       Next.js Admin Dashboard (Frontend)
```

---

## 🛠 Tech Stack

### Backend

- Python
- FastAPI
- SQLAlchemy
- Alembic
- PostgreSQL
- Redis
- Docker
- WhatsApp Cloud API
- OCR Processing
- Speech Recognition
- AI Automation

### Frontend

- Next.js (App Router)
- React
- TypeScript
- Tailwind CSS

---

## 📂 Repository Structure

```
IntaraSalesAI/
├── backend/
│   ├── app/
│   ├── alembic/
│   ├── services/
│   └── Dockerfile
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── hooks/
│   └── public/
│
├── docker-compose.yml
├── README.md
└── .env.example
```

---

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- Python 3.10+
- Node.js 18+

### Clone the repository

```bash
git clone https://github.com/tidiani-max/IntaraSalesAI.git
cd IntaraSalesAI
```

### Configure environment variables

```bash
cp .env.example .env
```

Update the environment variables with your credentials.

### Start the application

```bash
docker compose up --build
```

### Initialize the database

```bash
chmod +x init-db.sh
./init-db.sh
```

---

## 📸 Screenshots

> Coming soon

- Login page
- Dashboard
- CRM
- Analytics
- AI Chat Interface

---

## 🛣 Roadmap

- [x] WhatsApp integration
- [x] AI conversation engine
- [x] CRM dashboard
- [x] Analytics
- [x] Docker deployment
- [ ] Multi-tenant architecture
- [ ] Mobile application
- [ ] Stripe subscriptions
- [ ] Advanced AI reporting

---

## 📄 License

This project is licensed under the MIT License.
