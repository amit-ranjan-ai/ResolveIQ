# ResolveIQ

**AI-Assisted IT Support and Operations Management Platform**

ResolveIQ is a company-focused IT support and operations management platform designed to help organisations manage support tickets, coordinate teams, monitor Service Level Agreements (SLAs), maintain internal knowledge, and improve support workflows.

Built with **React, TypeScript, Python, FastAPI, and PostgreSQL**, ResolveIQ brings essential IT support operations into one centralised application.

> **Project Status:** Active Development

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Backend Setup](#backend-setup)
- [Frontend Setup](#frontend-setup)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Testing and Code Quality](#testing-and-code-quality)
- [Deployment](#deployment)
- [Development Roadmap](#development-roadmap)
- [Security](#security)
- [Contributing](#contributing)
- [Author](#author)

---

## Overview

IT support teams need a reliable way to track incidents, manage requests, coordinate agents, and monitor service performance.

ResolveIQ provides a centralised platform for these activities through organisation-based access control, ticket management, SLA monitoring, knowledge management, and AI-assisted support.

The project is built around four main objectives:

1. **Efficient Support Management** — organise and manage IT support tickets throughout their lifecycle.
2. **Team Collaboration** — support organisation-based roles, teams, and ticket assignments.
3. **Operational Visibility** — monitor ticket activity and service-level performance.
4. **Knowledge-Assisted Support** — make internal troubleshooting information accessible through knowledge articles and an assistant.

## Key Features

### 1. Authentication and Access Control

- User authentication using JWT.
- Organisation-based membership.
- Role-based access control.
- Support for OWNER, ADMIN, AGENT, and REQUESTER roles.
- User profile retrieval and updates.
- Organisation-aware resource access restrictions.
- Owner-controlled organisation user management.

### 2. Ticket Management

- Create and manage support tickets.
- Unique ticket identification.
- Four priority levels: P1, P2, P3, and P4.
- Priority determination based on impact and urgency.
- Assign tickets to teams and agents.
- Ticket status management.
- Public comments and internal notes.
- Ticket activity history.
- File attachment upload and download.
- Organisation-scoped ticket access.
- Ticket lifecycle management, including reopening and resolution.

### 3. Organisation and Team Management

- Organisation management.
- Organisation membership management.
- Team creation and retrieval.
- Team updates.
- Team membership management.
- Team lead assignment.
- Organisation-specific membership and access rules.
- Active and inactive organisation handling.

### 4. SLA Management

- SLA policies.
- Ticket SLA tracking.
- Response and resolution deadlines.
- Response and resolution compliance.
- SLA status summaries.
- On-track, at-risk, breached, and met status information.
- SLA escalation processing.
- Organisation-level SLA dashboard metrics.

### 5. Knowledge Base

- Create and manage knowledge articles.
- Search knowledge articles.
- Publish and archive articles.
- Restore archived articles.
- Organisation-specific knowledge management.
- Access to published knowledge content.

### 6. Global Search

- Search across supported organisation resources.
- Search tickets, users, and knowledge articles.
- Group search results by resource type.
- Organisation-aware search access restrictions.
- Frontend search interaction and keyboard shortcuts.

### 7. AI-Assisted Support

- Knowledge article-based assistant responses.
- Retrieval of relevant published knowledge articles.
- Relevant knowledge sources in assistant responses.
- Built-in troubleshooting guidance when relevant articles are unavailable.
- Human review indication.

**Current implementation:** The assistant currently uses knowledge retrieval and built-in troubleshooting guidance. It is not yet a fully generative LLM-based conversational assistant.

### 8. Notifications and Real-Time Updates

- Notification management APIs.
- Notification preferences.
- Ticket assignment notifications.
- Ticket status change notifications.
- Ticket comment notifications.
- SLA-related notification support.
- Real-time notification delivery through WebSockets.
- Valkey Pub/Sub-based notification event distribution.
- Notification recipient eligibility and access validation.

**Architecture:** Backend notification events are published through Valkey Pub/Sub. The WebSocket listener distributes eligible notifications to connected organisation members.

### 9. Dashboard and Reporting

- Organisation selection.
- Ticket-related SLA metrics.
- Response compliance information.
- Resolution compliance information.
- SLA status breakdowns.
- Dashboard visualisations.

**Development note:** Some dashboard content, reports, analytics, and management screens still use static or placeholder content and require further integration with real backend data.

---

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React 19 | User interface |
| TypeScript | Type-safe application development |
| Vite 8 | Development server and build tool |
| Tailwind CSS 4 | Styling |
| shadcn/ui and Base UI | UI components |
| React Router 7 | Application routing |
| TanStack Query | Server-state management |
| TanStack Table | Data table functionality |
| Axios | HTTP requests |
| Recharts | Charts and data visualisation |
| React Hook Form | Form management |
| Zod | Schema validation |
| Lucide React | Icons |
| Motion | UI animations |
| Oxlint | Frontend linting |

### Backend

| Technology | Purpose |
|---|---|
| Python 3.12 | Backend programming language |
| FastAPI | REST API framework |
| SQLAlchemy 2 | ORM and database operations |
| PostgreSQL | Relational database |
| Psycopg 3 | PostgreSQL driver |
| Alembic | Database migrations |
| Pydantic 2 | Data validation |
| Pydantic Settings | Environment configuration |
| PyJWT | JWT authentication |
| pwdlib with Argon2 | Password hashing |
| Scikit-learn | Machine learning capabilities |
| Valkey | Pub/Sub infrastructure |
| Pytest | Backend testing |
| Ruff | Python linting |

---

## Architecture

ResolveIQ follows a **Modular Monolith Architecture**.

The frontend communicates with the FastAPI backend through REST APIs. The backend separates API routing, business logic, data validation, and database operations into dedicated modules.

### High-Level Architecture

```text
                    ResolveIQ
                        |
             +----------+----------+
             |                     |
          Frontend               Backend
       React + TypeScript         FastAPI
             |                     |
             |                 API Routes
             |                     |
             |                  Schemas
             |                     |
             |                  Services
             |                     |
             |                SQLAlchemy
             |                     |
             +---------------------+
                        |
                    PostgreSQL

                Notification Events
                        |
                      Valkey
                    Pub/Sub
                        |
                   WebSockets
                        |
                Connected Clients
```

### Application Flow

1. Users interact with the React frontend.
2. The frontend communicates with the backend using HTTP requests.
3. FastAPI routes validate incoming requests and enforce access rules.
4. Service modules handle application business logic.
5. SQLAlchemy manages database operations.
6. PostgreSQL stores application data.
7. Valkey distributes notification events to the WebSocket listener.
8. WebSocket connections deliver real-time notifications to eligible clients.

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
│   ├── requirements.txt
│   └── pytest.ini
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
│   ├── vite.config.ts
│   └── ...
│
└── README.md
```

The structure will evolve as new application modules and features are introduced.

---

## Getting Started

Follow these instructions to run ResolveIQ locally on Windows.

### Prerequisites

Install the following:

- Git
- Python 3.12
- Node.js and npm
- PostgreSQL
- Valkey
- A terminal such as Windows CMD or PowerShell

Valkey is required for the notification Pub/Sub functionality.

### Clone the Repository

```cmd
git clone https://github.com/amit-ranjan-ai/ResolveIQ.git
cd ResolveIQ
```

---

## Backend Setup

All backend commands below should be executed from:

```text
ResolveIQ/backend
```

### 1. Create a Virtual Environment

```cmd
cd backend
python -m venv .venv
```

### 2. Activate the Virtual Environment

```cmd
.venv\Scripts\activate
```

### 3. Install Backend Dependencies

```cmd
python -m pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create your local environment file:

```cmd
copy .env.example .env
```

Edit `backend/.env` and provide the correct PostgreSQL credentials and other required configuration values.

### 5. Configure PostgreSQL

Create a PostgreSQL database and application role, then configure the credentials in `.env`.

The database name, username, and password must match your environment configuration.

### 6. Run Database Migrations

```cmd
alembic upgrade head
```

This applies all database migrations.

### 7. Start the Backend Server

```cmd
python -m uvicorn app.main:app --reload
```

The backend will be available at:

```text
http://127.0.0.1:8000
```

---

## Frontend Setup

Open a separate terminal.

All frontend commands should be executed from:

```text
ResolveIQ/frontend
```

### 1. Navigate to Frontend

```cmd
cd frontend
```

### 2. Install Dependencies

```cmd
npm install
```

### 3. Configure the API Base URL

Create or update the frontend environment file as required by your local configuration.

Example:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

### 4. Start the Development Server

```cmd
npm run dev
```

Vite will display the local frontend URL in the terminal.

### 5. Create a Production Build

```cmd
npm run build
```

### 6. Preview the Production Build

```cmd
npm run preview
```

---

## Environment Configuration

The backend uses environment variables to configure database connectivity, authentication, and infrastructure.

The template is located at:

```text
backend/.env.example
```

### Available Environment Variables

| Variable | Description |
|---|---|
| DB_HOST | PostgreSQL host |
| DB_PORT | PostgreSQL port |
| DB_NAME | PostgreSQL database name |
| DB_USER | PostgreSQL username |
| DB_PASSWORD | PostgreSQL password |
| JWT_SECRET_KEY | Secret used for JWT signing |
| JWT_ALGORITHM | JWT signing algorithm |
| ACCESS_TOKEN_EXPIRE_MINUTES | Access token expiration time |
| VALKEY_URL | Valkey connection URL |

### Example Configuration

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

Generate a secure JWT secret using:

```cmd
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Use the generated value for `JWT_SECRET_KEY`.

Never commit actual secrets or local `.env` files.

---

## Running the Application

For local development, run the backend and frontend in separate terminals. Ensure PostgreSQL and Valkey are available.

| Component | Command | Default URL |
|---|---|---|
| Backend | `python -m uvicorn app.main:app --reload` | http://127.0.0.1:8000 |
| Frontend | `npm run dev` | Vite terminal URL |
| Swagger UI | Browser | http://127.0.0.1:8000/docs |
| ReDoc | Browser | http://127.0.0.1:8000/redoc |

The frontend requires the appropriate API base URL configuration to communicate with the backend.

---

## API Documentation

ResolveIQ uses FastAPI to provide interactive API documentation.

When the backend is running locally:

- **Swagger UI:** http://127.0.0.1:8000/docs
- **ReDoc:** http://127.0.0.1:8000/redoc

The application API is organised under the `/api/v1` prefix.

---

## Testing and Code Quality

ResolveIQ includes automated backend tests and frontend build and lint checks.

### Backend Tests

Run from the backend directory:

```cmd
python -m pytest -q
```

### Backend Linting

Run from the backend directory:

```cmd
python -m ruff check .
```

### Frontend Linting

Run from the frontend directory:

```cmd
npm run lint
```

### Frontend Production Build

Run from the frontend directory:

```cmd
npm run build
```

Run the relevant checks after making significant changes to the application.

---

## Deployment

ResolveIQ currently has deployed frontend and backend applications.

| Component | Deployment |
|---|---|
| Frontend | https://resolve-iq-tau.vercel.app/ |
| Backend | https://resolveiq-backend-m0lc.onrender.com |
| API Documentation | https://resolveiq-backend-m0lc.onrender.com/docs |

Deployment configuration and availability may change as development continues.

---

## Development Roadmap

ResolveIQ is actively evolving. The following roadmap identifies areas for improvement and future development.

### Current Development Priorities

- Complete frontend integration for organisation and team management.
- Improve functional user management workflows.
- Connect reports and analytics to real backend data.
- Improve dashboard operational insights.
- Expand notification preference and delivery workflows.
- Improve frontend loading, error, and empty states.
- Expand integration and security testing.
- Improve assistant response quality and conversation handling.

### Planned Enhancements

- Persistent assistant conversations and follow-up context.
- More advanced knowledge retrieval.
- LLM-based conversational assistance.
- AI-assisted ticket classification.
- Intelligent priority recommendations.
- Intelligent ticket assignment recommendations.
- Advanced analytics and reporting.
- Additional IT operations automation.
- Expanded AI-assisted troubleshooting.

These items are planned enhancements and should not be interpreted as completed functionality.

---

## Security

Security is an important part of ResolveIQ.

Current security-related implementation includes:

- JWT-based authentication.
- Argon2 password hashing.
- Role-based access control.
- Organisation-aware resource access.
- Request validation through Pydantic.
- Restricted access to internal ticket notes.
- File attachment access controls.
- Notification recipient eligibility checks.
- WebSocket authentication and organisation membership validation.
- Configurable JWT expiration and signing secret.

Security improvements and access-control reviews remain part of ongoing development.

**Important:** Never commit `.env` files, credentials, JWT secrets, database passwords, or other sensitive configuration to the repository.

---

## Contributing

ResolveIQ is an actively developed project.

When contributing or extending the application:

1. Preserve existing functionality.
2. Follow the existing modular project structure.
3. Maintain organisation-level data isolation.
4. Apply appropriate authentication and authorisation.
5. Add or update tests for changed functionality.
6. Run backend and frontend quality checks.
7. Update this README when features, setup instructions, or architecture change.

---

## Author

**Amit Ranjan**

- GitHub: https://github.com/amit-ranjan-ai
- Project Repository: https://github.com/amit-ranjan-ai/ResolveIQ

---

**ResolveIQ — Building smarter IT support and operations workflows.**
