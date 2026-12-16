# 💬 IntaraSalesAI

### Asynchronous WhatsApp Conversational AI, Sales Automation & CRM Platform

<div align="center">

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-App_Router-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Frontend-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-Caching-DC382D?style=for-the-badge&logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Containerization-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-Cloud-232F3E?style=for-the-badge&logo=amazonaws&logoColor=white)

**Transform WhatsApp conversations into automated sales workflows.**

An AI-powered SaaS platform combining conversational intelligence, voice transcription, image recognition, customer relationship management, order processing, and automated payment reconciliation.

[Overview](#-overview) • [Features](#-key-features) • [Architecture](#️-system-architecture) • [Tech Stack](#️-technology-stack) • [Installation](#-getting-started) • [Roadmap](#-roadmap)

</div>

---

## 📖 Overview

**IntaraSalesAI** is a full-stack conversational AI and sales automation platform designed to help businesses manage customer interactions, automate sales operations, and streamline order processing directly through WhatsApp.

The platform integrates an asynchronous AI processing pipeline with the WhatsApp Cloud API, enabling businesses to handle customer conversations, understand voice messages, extract information from images and payment receipts, and automate sales workflows.

Beyond conversational AI, IntaraSalesAI provides an integrated CRM, product and inventory management, order processing, payment reconciliation, and a centralized analytics dashboard.

The system is built around a modern backend architecture using **Python, FastAPI, PostgreSQL, and Redis**, with a **Next.js and TypeScript** frontend, containerized using Docker and structured for AWS deployment.

### Core Capabilities

- AI-powered WhatsApp customer engagement.
- Asynchronous voice message transcription.
- OCR-based image and payment receipt extraction.
- Automated lead management and customer tracking.
- Product catalog, inventory, and order management.
- Stripe and Midtrans payment webhook integration.
- Sales performance monitoring and analytics.
- Containerized infrastructure and cloud deployment.

---

## ✨ Key Features

### 🧠 1. Conversational AI & Multimodal Processing

- **AI Sales Assistant:** Handles customer conversations, product inquiries, recommendations, and lead qualification through WhatsApp.
- **Voice Message Processing:** Converts incoming WhatsApp voice messages into text using an asynchronous Speech-to-Text (STT) pipeline.
- **Image & Receipt Recognition:** Uses OCR processing to extract relevant information from uploaded images, product references, and payment receipts.
- **Context-Aware Conversations:** Maintains customer conversation context to support more relevant and consistent interactions.

### 👥 2. CRM & Customer Management

- **Customer Profiles:** Centralizes customer information and interaction history.
- **Lead Tracking:** Organizes prospects and tracks their progression through the sales process.
- **Conversation Management:** Provides visibility into customer interactions and communication history.
- **Follow-Up Automation:** Supports structured customer follow-up workflows.

### 🛒 3. Order & Inventory Management

- **Product Catalog:** Manages product information and availability.
- **Automated Order Creation:** Converts customer interactions into structured orders.
- **Inventory Management:** Supports product stock tracking and inventory synchronization.
- **Order Lifecycle:** Tracks order creation, updates, payment status, and fulfillment.

### 💳 4. Payment Processing & Webhooks

- **Stripe Integration:** Processes payment events through webhook-based communication.
- **Midtrans Integration:** Supports Indonesian payment gateway workflows.
- **Payment Verification:** Processes payment notifications and reconciles transaction statuses.
- **Order Synchronization:** Automatically updates associated order statuses following verified payment events.

### 📊 5. Analytics & Business Intelligence

- Centralized administrative dashboard.
- Sales and revenue monitoring.
- Order volume and conversion tracking.
- Customer engagement insights.
- Business performance reporting.

### ⚡ 6. Performance & Infrastructure

- **Asynchronous Backend:** Uses FastAPI's asynchronous capabilities for efficient API and integration workflows.
- **Redis:** Supports caching and fast access to frequently used data.
- **PostgreSQL:** Provides persistent relational data storage.
- **Docker:** Containerizes application services for consistent development and deployment environments.
- **AWS:** Infrastructure designed around EC2, RDS, and S3 services.

---

## 🏗️ System Architecture

IntaraSalesAI follows a modular full-stack architecture that separates API handling, AI processing, business operations, data persistence, and frontend presentation.

```text
                   EXTERNAL INTEGRATIONS
       ┌──────────────────────────────────────────┐
       │                                          │
       │   WhatsApp Cloud API    Payment Gateways │
       │                         Stripe / Midtrans│
       │                                          │
       └────────────────────┬─────────────────────┘
                            │
                            ▼
                  ┌───────────────────┐
                  │                   │
                  │   FastAPI Backend │
                  │     Python 3.11+  │
                  │                   │
                  └─────────┬─────────┘
                            │
           ┌────────────────┼────────────────┐
           │                │                │
           ▼                ▼                ▼
    ┌─────────────┐  ┌─────────────┐  ┌──────────────┐
    │ AI & Media  │  │ CRM & Sales │  │   Payment    │
    │ Processing  │  │   Engine    │  │   Processor  │
    ├─────────────┤  ├─────────────┤  ├──────────────┤
    │ LLM         │  │ Customers   │  │ Stripe       │
    │ Speech-to-  │  │ Products    │  │ Midtrans     │
    │ Text        │  │ Orders      │  │ Webhooks     │
    │ OCR         │  │ Inventory   │  │ Reconciliation│
    └──────┬──────┘  └──────┬──────┘  └──────┬───────┘
           │                │                │
           └────────────────┼────────────────┘
                            │
                            ▼
               ┌────────────────────────┐
               │     Data Layer         │
               ├────────────────────────┤
               │ PostgreSQL             │
               │ Redis                  │
               └────────────┬───────────┘
                            │
                            ▼
                 ┌─────────────────────┐
                 │   Next.js Frontend  │
                 │   React + TypeScript│
                 ├─────────────────────┤
                 │ Admin Dashboard     │
                 │ CRM Interface       │
                 │ Order Management    │
                 │ Sales Analytics     │
                 └─────────────────────┘
```

### Architecture Principles

- **Separation of Concerns:** Business logic, API endpoints, integrations, and frontend components are organized into separate modules.
- **Asynchronous Processing:** Supports non-blocking operations for external API integrations and media processing.
- **Relational Data Management:** PostgreSQL provides structured and consistent data persistence.
- **Caching Strategy:** Redis reduces unnecessary database operations and supports fast application access.
- **Containerized Deployment:** Docker provides reproducible application environments.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Backend | Python 3.11+, FastAPI |
| ORM & Migrations | SQLAlchemy, Alembic |
| Database | PostgreSQL |
| Caching | Redis |
| Frontend | Next.js, React |
| Frontend Language | TypeScript |
| Styling | Tailwind CSS |
| Messaging | WhatsApp Cloud API |
| AI Processing | LLM Integration, Speech-to-Text, OCR |
| Payment Integration | Stripe, Midtrans |
| Containerization | Docker, Docker Compose |
| Cloud Infrastructure | AWS EC2, RDS, S3 |

---

## 📂 Repository Structure

```text
IntaraSalesAI/
│
├── backend/
│   ├── app/
│   │   ├── routes/          # API endpoints
│   │   ├── schemas/         # Request and response schemas
│   │   ├── models/          # Database models
│   │   ├── core/            # Application configuration
│   │   └── services/        # Business logic and integrations
│   │
│   ├── alembic/             # Database migrations
│   ├── Dockerfile           # Backend container definition
│   └── requirements.txt     # Python dependencies
│
├── frontend/
│   ├── app/                 # Next.js App Router
│   ├── components/          # Reusable UI components
│   ├── hooks/               # Custom React hooks
│   ├── public/              # Static assets
│   └── package.json         # Frontend dependencies
│
├── docker-compose.yml       # Multi-service orchestration
├── deploy.sh                # Deployment automation
├── init-db.sh               # Database initialization
├── .env.example             # Environment configuration template
│
└── README.md
```

---

## 🚀 Getting Started

Follow these instructions to set up the project locally.

### Prerequisites

Ensure the following tools are installed:

- [Docker](https://www.docker.com/)
- [Docker Compose](https://docs.docker.com/compose/)
- [Python 3.11+](https://www.python.org/)
- [Node.js 18+](https://nodejs.org/)
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/tidiani-max/IntaraSalesAI.git

cd IntaraSalesAI
```

### 2. Configure Environment Variables

Create your local environment configuration:

```bash
cp .env.example .env
```

Update `.env` with the required credentials and configuration.

Depending on the enabled integrations, this includes:

| Configuration | Purpose |
|---|---|
| PostgreSQL | Database connection |
| Redis | Cache and application state |
| WhatsApp Cloud API | Messaging integration |
| AI Services | LLM and AI processing credentials |
| Speech-to-Text | Voice message transcription |
| OCR | Image and receipt processing |
| AWS S3 | Object and media storage |
| Stripe | Payment integration |
| Midtrans | Payment gateway integration |

**Security:** Never commit `.env` files, API keys, access tokens, or webhook secrets to version control.

### 3. Build and Start the Application

Start the application services using Docker Compose:

```bash
docker compose up --build
```

To run the services in detached mode:

```bash
docker compose up --build -d
```

### 4. Initialize the Database

If database initialization is required:

```bash
chmod +x init-db.sh

./init-db.sh
```

### 5. Access the Application

Once the containers are running, access the frontend and backend using the ports configured in your Docker Compose and environment files.

For local development, the default FastAPI documentation is typically available at:

```text
http://localhost:8000/docs
```

> Note: Actual ports and service availability depend on your local configuration.

---

## 🔐 Security Considerations

Security is an important consideration for any platform processing customer conversations, business data, and financial transactions.

Key implementation considerations include:

- Store credentials and API keys in environment variables.
- Validate incoming webhook signatures before processing payment events.
- Use authenticated and authorized API endpoints.
- Apply input validation to incoming requests and uploaded media.
- Protect customer information and payment-related data.
- Use database transactions for critical order and payment operations.
- Avoid exposing internal errors or sensitive application details.
- Restrict access to administrative and business management functions.

---

## 🛣️ Roadmap

### Implemented

- [x] WhatsApp Cloud API integration
- [x] Conversational AI processing
- [x] Voice message transcription pipeline
- [x] OCR and image processing
- [x] CRM and customer management
- [x] Product and order management
- [x] Stripe payment webhook integration
- [x] Midtrans payment webhook integration
- [x] Next.js administrative dashboard
- [x] Docker-based application environment
- [x] AWS deployment infrastructure

### Planned

- [ ] Multi-tenant SaaS architecture
- [ ] White-label business workspaces
- [ ] Advanced sales analytics and reporting
- [ ] Automated customer segmentation
- [ ] Advanced workflow automation
- [ ] Native mobile companion application
- [ ] Expanded AI-powered business intelligence

---

## 🔮 Future Direction

The long-term vision of IntaraSalesAI is to provide businesses with an intelligent sales infrastructure that combines messaging, customer relationship management, AI-driven communication, and payment automation into a unified platform.

By reducing repetitive operational tasks and connecting customer interactions directly to business workflows, the platform aims to make digital sales operations more efficient, scalable, and accessible.

---

## 👨‍💻 Author

**Cheick Tidiani Diawara**

Software Engineer | Backend & Full-Stack Development

- GitHub: [@tidiani-max](https://github.com/tidiani-max)

---

## 📄 License

This project is distributed under the MIT License.

See the [LICENSE](LICENSE) file for more information.

---

<div align="center">

**IntaraSalesAI — Turning Conversations Into Business Operations.**

Built with Python, FastAPI, Next.js, PostgreSQL, Redis, and AI.

</div>
