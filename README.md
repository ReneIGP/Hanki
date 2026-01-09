# ASL Hand-Sign Recognition System

A real-time American Sign Language (ASL) alphabet recognition and learning platform using AI and computer vision. This system combines interactive learning with advanced machine learning to help users practice and master ASL hand signs.

**Live Deployment:** http://34.88.161.175/

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Key Features](#key-features)
3. [System Architecture](#system-architecture)
4. [Technology Stack](#technology-stack)
5. [Project Setup](#project-setup)
6. [Running the Application](#running-the-application)
7. [Project Structure](#project-structure)
8. [Development Guide](#development-guide)
9. [Testing](#testing)
10. [Deployment](#deployment)
11. [Target Users](#target-users)

---

## Project Overview

The ASL Hand-Sign Recognition System is a full-stack web application designed to recognize and teach American Sign Language signs using real-time hand tracking and deep learning. The system utilizes Google's MediaPipe HandLandmarker for robust hand detection across diverse lighting conditions and skin tones, combined with an LSTM-based neural network for sign classification.

### Core Objectives

- Recognize all types of ASL hand signs (alphabet, numbers, and common phrases)
- Provide interactive learning mode with real-time feedback
- Enable administrators to train, retrain, and deploy ML models
- Support manual data collection for model improvement
- Ensure accessibility and inclusive communication

---

Target Users
------------
- ASL Learners: practice and receive instant feedback for the ASL alphabet
- Educators: provide interactive exercises and track student progress
- Hearing Individuals: understand basic ASL alphabet signs in real-time
- Accessibility Advocates: tools for inclusive communication support

Key Features
------------
- Real-time ASL alphabet recognition via webcam
- Web UI for practice, testing and model-management (retraining, upload)
- Admin pages for collecting labeled data and monitoring model performance
- Retraining pipeline and model versioning

System Architecture
-------------------
The application is split into three main parts:
- Frontend: React + TypeScript app located in the `web/` folder; handles the webcam, user interactions and visualization.
- Backend: Django REST API located in the `server/` folder; serves APIs, stores metadata and manages uploaded datasets and trained model references.
- Machine Learning: training and inference utilities in the `ml/` folder; models are saved to `ml/models/` and served or used by the backend as needed.

Technical Stack
---------------
- Programming Language: Python 3.9+
- Web Framework: Django (backend) + React (frontend)
- Machine Learning: scikit-learn, TensorFlow / Keras (modeling and training)
- Computer Vision: OpenCV (preprocessing, landmark handling)
- Database: SQLite (development / lightweight storage)
- Containerization: Docker
- Orchestration: Kubernetes (intended for GKE deployment)
- Version Control: Git (GitLab)

Repository Layout (high level)
-----------------------------
- `web/` — React frontend (TypeScript)
- `server/` — Django backend, APIs and migrations
- `ml/` — Training scripts, model files and utilities
- `k8s/` — Kubernetes manifests and deploy helpers
- `insomnia/` — API tests and example requests

Quickstart — Docker Compose (recommended)
----------------------------------------
From the project root, build and run the full stack (backend + frontend):

```bash
docker compose up --build
```

Stop and remove containers:

```bash
docker compose down
```

Local development
-----------------
Backend (Python / Django)

1. Create a Python 3.9+ virtual environment and activate it.
2. Install requirements:

```bash
cd server
pip install -r requirements.txt
```

3. Apply migrations and run the development server (or use the provided run scripts):

```bash
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

Alternatively, the repository includes `run.sh` for containerized runs and uses `daphne` for ASGI hosting in production/test setups: `daphne dit826.asgi:application`.

Frontend (React)

1. Install Node.js (recommended Node 16+ / 18+) and npm.
2. Install dependencies and run dev server:

```bash
cd web
npm install
npm run dev
```

3. Production build:

```bash
npm run build
```

Machine Learning / Training
--------------------------
- Training scripts and helpers live in `ml/` (see `ml/train.py`, `ml/train_utils.py`).
- Training data is stored in `training_data/` and `server/media/training_data/` depending on workflow.
- Trained models are saved under `ml/models/` (example: `gesture_lstm_1classes_12epochs_2025-12-11_17-25-09.pt`).
- For dataset format and preprocessing see `ml/landmarks.csv` and `server/api/fixtures` for example landmarks.

To retrain or run experiments, inspect `ml/train.py` and the utilities in `ml/`. Exact CLI usage is in the script header and `ml/README.md`.

API & Endpoints
----------------
- API routes are defined in the `server/api/` package. See `server/api/urls.py` and `server/api/views.py` for available endpoints (predictions, model management, data upload).
- Insomnia examples are included in the `insomnia/` directory for quick testing.

Data Collection
---------------
- The app supports collecting labeled webcam landmark data via the admin/data collection UI in the frontend. Collected CSVs and JSON fixtures are stored in `server/media/training_data/` and `server/api/fixtures/` for reference.

Deployment (Kubernetes)
-----------------------
- `k8s/` contains Kubernetes manifests for deployments and services and a small `deploy.sh` helper to apply resources.
- The project was developed with GKE in mind; adjust image names and secrets for your cloud provider and container registry.

Environment & Configuration
---------------------------
- The Django app respects standard environment configuration variables (e.g., `DJANGO_SETTINGS_MODULE`, `SECRET_KEY`, `DATABASE_URL`) — configure them for production deployments.
- For local development the default SQLite DB is used (see `server/db.sqlite3`).

Testing
-------
- Backend tests live in `server/test/` and `server/api/tests.py`. Run Django tests with:

```bash
cd server
python manage.py test
```

Contributing
------------
- Please follow the repository coding style and add tests for new functionality.
- Open issues and merge requests should target the `main` branch; provide reproducible steps and any sample data required.

Where to look next
------------------
- Frontend entry: `web/src/main.tsx` and `web/src/App.tsx`
- Backend entry: `server/manage.py` and `server/dit826/settings.py`
- ML utilities: `ml/train.py`, `ml/collect.py`, `ml/app.py`

License & Contact
-----------------
This project is developed by Team 7. For questions, reach out to the project maintainers via the repository issue tracker or emails.
The project is licensed under the MIT license.

Acknowledgements
----------------
This system combines open-source libraries (Django, React, TensorFlow/Keras, OpenCV) and was designed to be extendable for new datasets, labels and model architectures.

--
Updated README — actionable steps to run and develop are included above.