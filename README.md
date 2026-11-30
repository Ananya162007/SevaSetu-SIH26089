# SevaSetu – AI-Powered Community Service Platform

SevaSetu is an AI-powered community service platform developed for Smart India Hackathon problem statement SIH26089. It connects households with local service workers through intelligent worker matching, service request management and platform-wide administration.

## Key Features

### Customer Portal
- Customer registration and login.
- Browse available services.
- Submit service requests.
- View request and booking status.
- Track service history.
- Rate and review completed services.

### Worker Portal
- Worker registration and profile management.
- Manage skills and availability.
- Receive job offers.
- Accept or reject service requests.
- Manage active and completed bookings.

### Admin Portal
- Platform-wide user and worker management.
- Worker verification.
- Service request and booking management.
- Visual analytics and performance monitoring.

## AI and Intelligent Matching

SevaSetu includes an intelligent worker allocation system that evaluates candidates using:

- Skill compatibility – 30%
- Availability – 20%
- Distance – 15%
- Reliability – 15%
- Workload – 15%
- Certification – 5%

The project also includes a baseline matching algorithm and an experimental evaluation module.

## Technology Stack

**Frontend**
- React
- Vite
- JavaScript
- Tailwind CSS

**Backend**
- Python
- FastAPI
- SQLAlchemy
- SQLite

**AI and Data Analysis**
- Scikit-learn
- Pandas
- NumPy
- Matplotlib

## Project Structure

```text
SevaSetu/
├── ai_engine/
│   ├── allocation/
│   ├── classification/
│   ├── results/
│   └── simulation/
├── backend/
│   ├── core/
│   ├── database/
│   ├── models/
│   ├── routes/
│   └── schemas/
├── frontend/
│   ├── public/
│   └── src/
├── requirements.txt
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd SevaSetu-SIH26089
```

### 2. Set up the Python environment

```bash
python -m venv .venv
```

Activate it on Windows:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Configure the JWT secret

Set a secure JWT secret before starting the backend.

PowerShell:

```powershell
$env:JWT_SECRET_KEY = "your-own-secure-secret"
```

Use your own randomly generated secret. Do not commit secrets to GitHub.

### 4. Initialize the database

```bash
python -m backend.init_db
```

### 5. Start the backend

```bash
python -m uvicorn backend.main:app --reload
```

Backend API documentation:

`http://127.0.0.1:8000/docs`

### 6. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend:

`http://localhost:5173/`

## Experimental Evaluation

The project compares the proposed matching approach with a baseline algorithm using:

- Request coverage
- Offer acceptance rate
- Mean travel distance
- Worker fairness

The repository includes generated experimental datasets, comparison results and visualization graphs.

**Important:** Experimental datasets use synthetic demonstration data. The reported results are simulation results, not results from a real-world field deployment.

## Future Scope

- PostgreSQL integration.
- Real-time GPS-based worker tracking.
- Multilingual service request classification.
- Improved fairness-aware worker allocation.
- Mobile application integration.
- Real-world deployment and evaluation.

## Project Information

**Project:** SevaSetu  
**Problem Statement:** SIH26089  
**Category:** AI-Powered Community Service Platform

Developed as an academic project.