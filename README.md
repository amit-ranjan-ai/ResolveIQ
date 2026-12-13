# ResolveIQ

\<p align="center">
&#x20; \<strong>AI-ASSISTED IT SUPPORT & OPERATIONS MANAGEMENT\</strong>
\</p>

\<p align="center">
&#x20; An organisation-focused platform for intelligent ticket management, operational visibility, team collaboration, and AI-assisted IT support.
\</p>

\<p align="center">
&#x20; \<a href="[https://resolve-iq-tau.vercel.app/](https://resolve-iq-tau.vercel.app/)">\<strong>Live Application\</strong>\</a> ·
&#x20; \<a href="[https://resolveiq-backend-m0lc.onrender.com/docs](https://resolveiq-backend-m0lc.onrender.com/docs)">\<strong>API Documentation\</strong>\</a> ·
&#x20; \<a href="[https://github.com/amit-ranjan-ai/ResolveIQ](https://github.com/amit-ranjan-ai/ResolveIQ)">\<strong>Source Code\</strong>\</a>
\</p>

\<p align="center">
&#x20; \<img src="[https://img.shields.io/badge/Status-Active%20Development-blue?style=for-the-badge](https://img.shields.io/badge/Status-Active%20Development-blue?style=for-the-badge)" alt="Project Status"/>
&#x20; \<img src="[https://img.shields.io/badge/Architecture-Modular%20Monolith-6366F1?style=for-the-badge](https://img.shields.io/badge/Architecture-Modular%20Monolith-6366F1?style=for-the-badge)" alt="Architecture"/>
&#x20; \<img src="[https://img.shields.io/badge/AI-Assisted-8B5CF6?style=for-the-badge](https://img.shields.io/badge/AI-Assisted-8B5CF6?style=for-the-badge)" alt="AI Assisted"/>
\</p>

\<p align="center">
&#x20; \<img src="[https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black](https://img.shields.io/badge/React-19-61DAFB?style=flat-square\&logo=react\&logoColor=black)" alt="React"/>
&#x20; \<img src="[https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square\&logo=typescript\&logoColor=white)" alt="TypeScript"/>
&#x20; \<img src="[https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square\&logo=python\&logoColor=white)" alt="Python"/>
&#x20; \<img src="[https://img.shields.io/badge/FastAPI-0.165-009688?style=flat-square&logo=fastapi&logoColor=white](https://img.shields.io/badge/FastAPI-0.165-009688?style=flat-square\&logo=fastapi\&logoColor=white)" alt="FastAPI"/>
&#x20; \<img src="[https://img.shields.io/badge/PostgreSQL-18-4169E1?style=flat-square&logo=postgresql&logoColor=white](https://img.shields.io/badge/PostgreSQL-18-4169E1?style=flat-square\&logo=postgresql\&logoColor=white)" alt="PostgreSQL"/>
&#x20; \<img src="[https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat-square\&logo=tailwindcss\&logoColor=white)" alt="Tailwind CSS"/>
\</p>

---

## Overview

**ResolveIQ** is an AI-assisted IT support and operations management platform designed to bring essential IT service workflows into one centralised application.

It helps organisations manage support tickets, coordinate teams, enforce role-based access, monitor Service Level Agreements (SLAs), maintain internal knowledge, and improve support workflows through AI-assisted capabilities.

Built with a modern React and FastAPI architecture, ResolveIQ combines structured backend services with a responsive frontend, real-time notifications, operational reporting, and locally hosted AI workflows.

The platform is designed around a simple principle:

> **Make IT support more organised, measurable, and intelligent.**

---

## Product Capabilities

| Capability                 | Description                                                                               |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| 🎫 Ticket Management       | Manage incidents, requests, priorities, assignments, and ticket lifecycles.               |
| 🏢 Organisation Management | Manage organisation memberships, roles, users, and teams.                                 |
| ⏱️ SLA Monitoring          | Track response deadlines, resolution targets, and SLA compliance.                         |
| 📚 Knowledge Base          | Maintain searchable internal troubleshooting documentation.                               |
| 🤖 AI-Assisted Support     | Generate ticket classifications and suggested responses.                                  |
| 🔔 Real-Time Notifications | Deliver ticket and SLA notifications through WebSockets.                                  |
| 🔎 Global Search           | Search supported organisation resources from one interface.                               |
| 📊 Reports & Insights      | Analyse ticket trends, priority distribution, resolution performance, and SLA compliance. |

---

## Features

### 🎫 Intelligent Ticket Management

A structured ticket lifecycle designed for IT support operations.

- Unique ticket identifiers (`RIQ-XXXXXXXX`).
- Four priority levels: P1, P2, P3, and P4.
- Impact and urgency-based priority determination.
- Team and agent assignment.
- Ticket status management.
- Public comments and private internal notes.
- Ticket activity history.
- File attachment upload and download.
- Organisation-scoped ticket access.
- Ticket reopening and resolution workflows.

**Supported statuses**

`Open` · `Assigned` · `In Progress` · `Pending` · `Resolved` · `Closed` · `Reopened`

### 🏢 Organisation & Access Management

Organisation-aware application access with role-based permissions.

- JWT authentication.
- Organisation-based memberships.
- OWNER, ADMIN, AGENT, and REQUESTER roles.
- Owner-controlled user management.
- Team creation and membership management.
- Team lead assignment.
- Organisation status management.
- Protected resources and access validation.

### ⏱️ SLA Management

Monitor service performance through priority-based response and resolution targets.

| Priority | Response Target | Resolution Target |
| -------- | --------------: | ----------------: |
| P1       |      15 minutes |           4 hours |
| P2       |      30 minutes |           8 hours |
| P3       |         4 hours |          24 hours |
| P4       |         8 hours |          72 hours |

- Response and resolution deadline tracking.
- SLA compliance monitoring.
- At-risk and breached status tracking.
- SLA escalation processing.
- Organisation-level SLA metrics.
- Notification support for SLA events.

### 📚 Knowledge Management

A centralised knowledge base for internal IT support documentation.

- Create and manage knowledge articles.
- Search published knowledge.
- Publish and archive articles.
- Restore archived content.
- Organisation-specific knowledge management.
- Knowledge retrieval for assistant responses.

### 🤖 AI-Assisted Support

AI capabilities designed to assist support agents rather than replace human decision-making.

**Implemented capabilities**

- AI-assisted ticket classification.
- AI-generated reply suggestions.
- Knowledge-based assistant responses.
- Retrieval of relevant published knowledge articles.
- Contextual troubleshooting guidance.
- Relevant knowledge source references.
- Human-review indication.

**AI technology**

- Ollama for local LLM inference.
- Llama 3.2 for supported language-model workflows.
- Scikit-learn for machine learning capabilities.

> AI-generated suggestions are intended for human review. Ticket replies are not automatically sent to customers.

### 🔔 Real-Time Notification System

A notification architecture built around event distribution and authenticated WebSocket connections.

**Supported notification events**

- `TICKET_ASSIGNED`
- `TICKET_STATUS_CHANGED`
- `TICKET_COMMENT_ADDED`
- `SLA_AT_RISK`
- `SLA_BREACHED`

**Implementation highlights**

- Notification management APIs.
- User notification preferences.
- Valkey Pub/Sub event distribution.
- Authenticated WebSocket connections.
- Organisation membership validation.
- Notification recipient eligibility checks.
- Real-time frontend notification updates.

### 🔎 Global Search

A centralised search experience for supported organisation resources.

- Ticket search.
- User search.
- Knowledge article search.
- Grouped search results.
- Organisation-aware access restrictions.
- Keyboard shortcut support through `Ctrl + K`.

### 📊 Reports & Insights

An organisation-wide reporting dashboard that provides visibility into ticket activity, resolution performance, and SLA compliance.

**Reporting capabilities**

- **Ticket Trends:** Compare incoming and resolved tickets across the selected reporting period.
- **Priority Distribution:** View the current distribution of tickets across P1, P2, P3, and P4.
- **Resolution Performance:** Monitor average resolution time and resolution trends.
- **SLA Performance:** Track response and resolution compliance percentages.
- **SLA Priority Breakdown:** Analyse on-track, at-risk, breached, and met targets by priority.
- **Operational Intelligence:** Display rule-based insights about workload, SLA risks, priority distribution, and resolution performance.
- **CSV Export:** Export reporting data for further analysis.

**Reporting controls**

- 7-day, 30-day, and 90-day reporting periods.
- Custom date-range filtering.
- Reporting data refresh.
- Organisation-scoped reporting.
- Loading, error, and empty states.
- CSV export functionality.

**Backend implementation**

- Organisation-scoped reporting API.
- Database-level aggregations.
- Reporting time buckets.
- Date-range validation.
- Resolution performance calculations.
- Reuse of existing SLA dashboard calculations.

---

## Technology Stack

### Frontend

| Technology          | Implementation                    |
| ------------------- | --------------------------------- |
| React 19            | Component-based UI                |
| TypeScript          | Static typing                     |
| Vite 8              | Development and production builds |
| Tailwind CSS 4      | Utility-first styling             |
| shadcn/ui & Base UI | Interface components              |
| React Router 7      | Routing                           |
| TanStack Query      | Server-state management           |
| TanStack Table      | Data tables                       |
| Axios               | API communication                 |
| Recharts            | Data visualisation                |
| React Hook Form     | Form management                   |
| Zod                 | Schema validation                 |
| Motion              | UI animations                     |
| Lucide React        | Icons                             |
| Oxlint              | Code quality                      |

### Backend & Infrastructure

| Technology    | Implementation                  |
| ------------- | ------------------------------- |
| Python 3.12   | Backend language                |
| FastAPI       | REST API                        |
| SQLAlchemy 2  | ORM                             |
| PostgreSQL 18 | Relational database             |
| Psycopg 3     | Database driver                 |
| Alembic       | Database migrations             |
| Pydantic 2    | Data validation                 |
| PyJWT         | Authentication                  |
| Argon2        | Password hashing                |
| pgvector      | Vector database extension       |
| Scikit-learn  | Machine learning                |
| Valkey        | Pub/Sub and login rate limiting |
| Ollama        | Local AI inference              |
| Llama 3.2     | Language model                  |
| Pytest        | Automated testing               |
| Ruff          | Python linting                  |

---

## System Architecture

ResolveIQ follows a **Modular Monolith Architecture**, separating application responsibilities into structured backend modules while maintaining a unified deployment model.

```mermaid
flowchart TB
    U[Users] --> FE[React + TypeScript Frontend]

    FE --> API[FastAPI REST API]

    API --> AUTH[Authentication & RBAC]
    API --> SERVICES[Application Services]

    SERVICES --> TICKET[Ticket Management]
    SERVICES --> ORG[Organisation & Teams]
    SERVICES --> SLA[SLA Management]
    SERVICES --> KB[Knowledge Base]
    SERVICES --> AI[AI-Assisted Services]
    SERVICES --> REPORTS[Reports & Insights]

    TICKET --> DB[(PostgreSQL)]
    ORG --> DB
    SLA --> DB
    KB --> DB
    REPORTS --> DB

    AI --> ML[Scikit-learn]
    AI --> LLM[Ollama / Llama 3.2]
    AI --> VDB[(pgvector)]

    SERVICES --> VALKEY[Valkey Pub/Sub]
    VALKEY --> WS[WebSocket Listener]
    WS --> FE

    AUTH --> LIMITER[Login Rate Limiter]
    LIMITER --> VALKEY
```

### Architecture Principles

- **Modularity:** Separate responsibilities across API, service, repository, and data layers.
- **Organisation isolation:** Enforce organisation-aware resource access.
- **Security:** Apply authentication and role-based authorisation.
- **Maintainability:** Keep business logic separate from API routing.
- **Extensibility:** Support additional AI and IT operations capabilities.
- **Real-time communication:** Distribute eligible notification events through Valkey and WebSockets.
- **Operational visibility:** Provide organisation-scoped reporting and SLA insights.

---

## Project Structure

```text
ResolveIQ/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── repositories/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── tasks/
│   │   ├── utils/
│   │   └── main.py
│   │
│   ├── migrations/
│   ├── tests/
│   ├── .env.example
│   ├── alembic.ini
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   │
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.ts
│
└── README.md
```

---

## Getting Started

### Prerequisites

- Git
- Python 3.12
- Node.js and npm
- PostgreSQL
- Valkey
- Ollama (for local AI functionality)

### Clone Repository

```cmd
git clone https://github.com/amit-ranjan-ai/ResolveIQ.git
cd ResolveIQ
```

### Backend Setup

Execute these commands from the repository root:

```cmd
cd backend

python -m venv .venv

.venv\Scripts\activate

python -m pip install -r requirements.txt

copy .env.example .env
```

Configure your PostgreSQL credentials and required environment variables in `backend/.env`.

Run database migrations:

```cmd
alembic upgrade head
```

Start the backend:

```cmd
python -m uvicorn app.main:app --reload
```

Backend:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### Frontend Setup

Open another terminal:

```cmd
cd frontend

npm install
```

Configure the frontend API URL in the appropriate environment file:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Start the frontend:

```cmd
npm run dev
```

Create a production build:

```cmd
npm run build
```

### Infrastructure

Ensure PostgreSQL and Valkey are running.

For local AI functionality, install Ollama and configure the required Llama 3.2 model.

---

## Environment Configuration

Backend environment template:

`backend/.env.example`

Example configuration:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=resolveiq_db
DB_USER=resolveiq_app
DB_PASSWORD=your_database_password_here

JWT_SECRET_KEY=your_generated_secret
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

VALKEY_URL=valkey://127.0.0.1:6379/0
```

The login rate limiter uses Valkey. An optional `LOGIN_RATE_LIMIT_REDIS_URL` can be configured separately; otherwise, the limiter falls back to `VALKEY_URL`.

Generate a secure JWT secret:

```cmd
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Configure additional AI and infrastructure settings according to the environment template.

**Never commit credentials, secrets, or local `.env` files.**

---

## Testing & Code Quality

Quality and reliability are maintained through automated tests and static analysis.

### Backend Tests

Run the backend test suite from the `backend` directory with the virtual environment activated:

```cmd
python -m pytest -q
```

\<details>
&#x20; \<summary>Latest verified backend test results\</summary>

**495 passed, 4 skipped**

\</details>

\<p align="center">
&#x20; \<img src="[https://img.shields.io/badge/Backend%20Tests-495%20Passed-success?style=for-the-badge&logo=pytest](https://img.shields.io/badge/Backend%20Tests-495%20Passed-success?style=for-the-badge\&logo=pytest)" alt="495 Backend Tests Passed"/>
&#x20; \<img src="[https://img.shields.io/badge/Skipped-4-lightgrey?style=for-the-badge](https://img.shields.io/badge/Skipped-4-lightgrey?style=for-the-badge)" alt="4 Tests Skipped"/>
\</p>

### Backend Linting

Run from the `backend` directory:

```cmd
python -m ruff check .
```

### Frontend Linting

Run from the `frontend` directory:

```cmd
npm run lint
```

Latest verified frontend lint result:

- 56 files checked.
- 0 warnings.
- 0 errors.

### Frontend Production Build

Run from the `frontend` directory:

```cmd
npm run build
```

The latest verified TypeScript validation and Vite production build completed successfully.

*Test and build results describe the latest verified development checks and may change as the project evolves.*

---

## Deployment

| Service                   | URL                                                                                                  |
| ------------------------- | ---------------------------------------------------------------------------------------------------- |
| **Live Frontend**         | [https://resolve-iq-tau.vercel.app/](https://resolve-iq-tau.vercel.app/)                             |
| **Backend API**           | [https://resolveiq-backend-m0lc.onrender.com](https://resolveiq-backend-m0lc.onrender.com)           |
| **Swagger Documentation** | [https://resolveiq-backend-m0lc.onrender.com/docs](https://resolveiq-backend-m0lc.onrender.com/docs) |

**Deployment Platforms**

- Vercel — Frontend hosting.
- Render — Backend hosting.
- PostgreSQL — Application database.
- Valkey-compatible service — Rate limiting and notification event distribution.

Deployment availability and configuration may change during development.

---

## Security

Security is integrated into the application architecture.

### Authentication & Access Control

- JWT-based authentication.
- Argon2 password hashing.
- Role-based access control.
- Organisation-scoped resource access.
- Owner-controlled user provisioning.
- Pydantic request validation.
- JWT required-claim validation.
- Configurable token expiration.

### Login Rate Limiting

- Valkey-backed login rate limiting.
- Configurable request limits and failure cooldowns.
- IP and email identifiers hashed before use in rate-limit keys.
- Atomic rate-limit operations using Lua scripts.
- Optional dedicated Redis-compatible connection for login rate limiting.

### Application Security

- Internal note access restrictions.
- File attachment access controls.
- WebSocket authentication.
- Organisation membership validation.
- Notification recipient eligibility checks.

Security reviews and additional hardening remain ongoing development priorities.

---

## Development Roadmap

### Current Priorities

- Complete organisation and team management frontend workflows.
- Improve end-to-end user management.
- Improve notification workflows.
- Strengthen frontend error and loading states.
- Expand integration and security testing.
- Improve assistant conversation handling.

### Planned Enhancements

- Persistent AI assistant conversations.
- Advanced knowledge retrieval.
- Context-aware LLM conversations.
- Intelligent priority recommendations.
- Intelligent ticket assignment recommendations.
- Additional IT operations automation.

*Roadmap items are planned enhancements and are not represented as completed features.*

---

## Contributing

ResolveIQ is actively developed.

Contributions and improvements should follow these principles:

1. Preserve existing application functionality.
2. Follow the modular architecture.
3. Maintain organisation-level data isolation.
4. Enforce authentication and authorisation.
5. Add tests for new and modified functionality.
6. Run backend and frontend quality checks.
7. Document meaningful architectural or functional changes.

---

## Author

**Amit Ranjan**

AI Engineer | Python Developer | Full Stack Developer

\<p>   \<a href="[https://github.com/amit-ranjan-ai](https://github.com/amit-ranjan-ai)">     \<img src="[https://img.shields.io/badge/GitHub-amit--ranjan--ai-181717?style=for-the-badge&logo=github](https://img.shields.io/badge/GitHub-amit--ranjan--ai-181717?style=for-the-badge\&logo=github)" alt="GitHub"/>   \</a>   \<a href="[https://github.com/amit-ranjan-ai/ResolveIQ](https://github.com/amit-ranjan-ai/ResolveIQ)">     \<img src="[https://img.shields.io/badge/Project-ResolveIQ-6366F1?style=for-the-badge&logo=github](https://img.shields.io/badge/Project-ResolveIQ-6366F1?style=for-the-badge\&logo=github)" alt="ResolveIQ Repository"/>   \</a> \</p>

---

\<p align="center">
&#x20; \<strong>ResolveIQ\</strong>
&#x20; \<br/>
&#x20; Building intelligent, secure, and scalable IT support operations.
&#x20; \<br/>\<br/>
&#x20; \<sub>Designed and developed by Amit Ranjan\</sub>
\</p>

