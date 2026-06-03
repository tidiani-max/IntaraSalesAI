# IntaraSalesAI 🚀

An advanced AI-powered WhatsApp SaaS platform designed for automation, customer relationships, order processing, and sales optimization. Built with a modular architecture separating a robust Python backend and a lightning-fast Next.js frontend.

---

## 🏗️ Project Architecture

The repository is structured into two main applications:

* **`backend/`**: Built with Python & FastAPI. Handles AI services, OCR extraction, audio/speech processing, Redis caching, WhatsApp webhook handlers, and PostgreSQL database connections through Alembic migrations.
* **`frontend/`**: Built with React, Next.js (App Router), TypeScript, and TailwindCSS. Offers an admin portal and comprehensive sales analytics/management dashboards.

---

## 🛠️ Tech Stack

### Backend
* **Framework:** FastAPI
* **Database ORM & Migrations:** Alembic / SQLAlchemy
* **Cache & Message Broker:** Redis (`dump.rdb`)
* **Core Systems:** AI Automation Services, Message Processor, OCR Processing, Speech Engine, WhatsApp Cloud API Integration.

### Frontend
* **Framework:** Next.js (App Router)
* **Language:** TypeScript
* **Styling:** TailwindCSS
* **State Management / Hooks:** Custom React Hooks (`useAuth`, etc.)

---

## 🚀 Getting Started

### Prerequisites
* Docker & Docker Compose
* Python 3.10+
* Node.js 18+

### Setup Instructions

1.  **Clone the repository & navigate inside:**
    ```bash
    git clone [https://github.com/tidiani-max/IntaraSalesAI.git](https://github.com/tidiani-max/IntaraSalesAI.git)
    cd IntaraSalesAI
    ```

2.  **Environment Variables:**
    Configure your environment values by creating a `.env` file in the root directory following the `.env.example` format.

3.  **Run with Docker Compose:**
    ```bash
    docker-compose up --build
    ```

4.  **Database Initialization:**
    If you need to seed or initialize your database setups, run:
    ```bash
    chmod +x init-db.sh
    ./init-db.sh
    ```
