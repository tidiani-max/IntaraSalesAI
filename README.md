<div align="center">

# 💬 IntaraSalesAI

### Asynchronous WhatsApp Conversational-AI Sales, CRM & Payment Automation Platform

<p>
  <img src="https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Next.js-App_Router-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/TypeScript-Frontend-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PostgreSQL_%2B_Redis-Data-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL and Redis" />
  <img src="https://img.shields.io/badge/Docker_%2B_AWS-Cloud-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker and AWS" />
</p>

<p>
  <strong>Automate buyer chats, voice notes, receipt OCR, orders, and payment webhooks on WhatsApp.</strong><br/>
  Full-stack SaaS engineered with FastAPI, Next.js, PostgreSQL, Redis, and containerized AWS infrastructure.
</p>

[Features](#-features) • [Architecture](#-system-architecture) • [Tech Stack](#-tech-stack) • [Structure](#-repository-structure) • [Quick Start](#-quick-start) • [Roadmap](#-roadmap)

</div>

---

## 📖 Overview

**IntaraSalesAI** is an asynchronous WhatsApp conversational-AI sales and CRM platform built for customer engagement, order automation, payment webhooks, and live business analytics.

Instead of forcing buyers through rigid forms or manual chat replies, it pairs an LLM sales agent with speech-to-text transcription, OCR receipt extraction, automated order fulfillment, and real-time Stripe & Midtrans payment reconciliation—all backed by Redis caching and a containerized AWS deployment.

---

## ✨ Features

### 🧠 Conversational AI & Multimodal Pipeline
* 🤖 **AI WhatsApp Sales Assistant** — Handles buyer conversations, product discovery, recommendations, and lead qualification asynchronously.
* 🎤 **Voice Message Transcription** — Converts incoming customer voice notes into text via an async speech-to-text (STT) pipeline.
* 🖼️ **OCR Image & Receipt Processing** — Extracts order items and payment details automatically from uploaded images and transfer receipts.

### 🛒 CRM, Orders & Payment Reconciliation
* 👥 **CRM & Lead Tracking** — Centralizes customer profiles, conversation history, lead status, and automated follow-ups.
* 📦 **Order & Inventory Automation** — Syncs product catalogs and drives order creation, updates, and fulfillment workflows.
* 💳 **Stripe & Midtrans Payment Webhooks** — Verifies checkouts in real time and reconciles order statuses automatically upon payment events.

### ⚡ Performance, Analytics & Cloud Infrastructure
* 📊 **Real-Time Sales Analytics** — Tracks conversions, order volume, revenue, and engagement metrics in the Next.js admin dashboard.
* ⚡ **Redis Caching & Async Tasks** — Keeps session state fast and offloads heavy or background processing cleanly.
* ☁️ **Docker & AWS Production Ready** — Containerized with Docker Compose and structured for AWS services including **EC2**, **RDS**, and **S3**.

---

## 🏗️ System Architecture

```text
          WhatsApp Cloud API  •  Stripe & Midtrans Webhooks
                                  │
                                  ▼
                     FastAPI Backend (Python)
     ┌────────────────────────────┼────────────────────────────┐
     │                            │                            │
     ▼                            ▼                            ▼
AI & Multimodal              CRM & Orders              Webhook & Payment
(STT / OCR / LLM)               Engine                    Processor
     │                            │                            │
     └────────────────────────────┼────────────────────────────┘
                                  │
                                  ▼
                     PostgreSQL (RDS) + Redis Cache
                                  │
                                  ▼
                  Next.js Admin Dashboard (Frontend)
🛠️ Tech StackLayerTechnologiesBackend & APIsPython 3.11+, FastAPI, SQLAlchemy, Alembic, WhatsApp Cloud APIData & CachingPostgreSQL (AWS RDS), RedisAI & PaymentsSpeech-to-Text (STT), OCR Processing, Stripe & Midtrans WebhooksFrontendNext.js (App Router), React, TypeScript, Tailwind CSSDevOps & CloudDocker, Docker Compose, AWS (EC2, RDS, S3)📂 Repository StructurePlaintextIntaraSalesAI/
├── backend/
│   ├── app/            # FastAPI routes, schemas, core application logic
│   ├── alembic/        # Database schema migrations
│   ├── services/       # AI (LLM/STT/OCR), WhatsApp, CRM, order & payment services
│   └── Dockerfile      # Backend container image definition
│
├── frontend/
│   ├── app/            # Next.js App Router pages and layouts
│   ├── components/     # Reusable UI and dashboard components
│   ├── hooks/          # Custom React hooks for state and API data
│   └── public/         # Static assets
│
├── docker-compose.yml  # Multi-service local/container orchestration
├── deploy.sh           # Deployment script
├── init-db.sh          # Database initialization script
├── .env.example        # Environment variable template
└── README.md
🚀 Quick StartPrerequisitesEnsure you have the following tools installed:Docker & Docker ComposePython 3.10+ (3.11+ recommended for backend)Node.js 18+1. Clone the RepositoryBashgit clone [https://github.com/tidiani-max/IntaraSalesAI.git](https://github.com/tidiani-max/IntaraSalesAI.git)
cd IntaraSalesAI
2. Configure Environment VariablesBashcp .env.example .env
Populate .env with your WhatsApp Cloud API keys, PostgreSQL and Redis settings, AI/STT/OCR credentials, S3 bucket config, and Stripe / Midtrans webhook secrets.3. Start the ApplicationBashdocker compose up --build
4. Initialize the DatabaseBashchmod +x init-db.sh
./init-db.sh
🛣️ Roadmap[x] WhatsApp Cloud API integration[x] AI conversation engine with STT & OCR[x] CRM & order management dashboard[x] Stripe & Midtrans payment webhooks[x] Docker & AWS production deployment[ ] Multi-tenant white-label portal[ ] Native mobile companion app📄 LicenseThis project is licensed under the MIT License. See the LICENSE file for details.
<ElicitationsGroup message="How would you like to build on this README?">
  <Elicitation label="Document the environment variables in a table" query="Create a detailed Environment Variables reference table for IntaraSalesAI covering WhatsApp Cloud API, PostgreSQL, Redis, S3, AI/STT/OCR, and Stripe/Midtrans webhook keys."/>
  <Elicitation label="Add an AWS deployment walkthrough for EC2, RDS, and S3" query="Write an AWS deployment guide for IntaraSalesAI using EC2, RDS, S3, and Docker Compose based on deploy.sh and init-db.sh."/>
  <Elicitation label="Add webhook event flows and example payloads" query="Add a Webhook & Event Processing section with example Stripe, Midtrans, and WhatsApp Cloud API flows for IntaraSalesAI."/>
</ElicitationsGroup>
