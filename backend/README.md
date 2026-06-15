# SmartSplit Backend

SmartSplit is a full-stack collaborative fintech web application designed to simplify shared financial management inside groups such as trips, flatmates, office teams, or events.

This is the Django-based backend application. It features token authentication (JWT), group management, expense tracking, comments, and the **Deferred Smart Settlement System** featuring a Minimum Cash Flow Algorithm optimized to resolve debts. It also supports real-time notifications via WebSockets (Django Channels).

---

## Technical Stack & Features
1. **Core:** Django 6.0 & Django REST Framework (DRF)
2. **Real-time Broadcasts:** Django Channels (WebSocket) with in-memory fallback for local development
3. **Database:** SQLite (local development) / PostgreSQL (production)
4. **Authentication:** SimpleJWT (JSON Web Tokens)
5. **Deferred Smart Settlement:** Minimizes cash transactions within groups using a Minimum Cash Flow Algorithm. It processes expenses across all group members (even those with $0 contribution) to produce a simplified repayment plan.

---

## Setup & Installation

### 1. Prerequisites
- Python 3.10+
- Virtual environment tool (`venv`)

### 2. Installation Steps
Clone or open the workspace directory, then navigate to `backend/` and run:

```powershell
# Create virtual environment (if not already created)
python -m venv venv

# Activate virtual environment
# On Windows (PowerShell):
venv\Scripts\Activate.ps1
# On Windows (CMD):
venv\Scripts\activate.bat
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Run Migrations
Generate and apply database migrations to setup the SQLite DB:
```bash
python manage.py makemigrations
python manage.py migrate
```

### 4. Run Development Server
To launch the Django development server:
```bash
python manage.py runserver
```
The API will be available at `http://127.0.0.1:8000/`.

---

## Running Tests
Run the Django test suite to execute all backend unit tests:
```bash
python manage.py test
```

---

## API Documentation

### 1. Authentication (`api/auth/`)
- `POST /api/auth/register/` - Register a new user and receive JWT tokens.
- `POST /api/auth/login/` - Login and get JWT tokens.
- `POST /api/auth/logout/` - Blacklist refresh token and logout.
- `GET/PATCH /api/auth/profile/` - View/update user profile.

### 2. Group Management (`api/groups/`)
- `GET /api/groups/` - List groups the authenticated user belongs to.
- `POST /api/groups/create/` - Create a group (creator becomes Admin).
- `GET/PATCH/DELETE /api/groups/<group_id>/` - Retrieve, update, or delete a group.
- `POST /api/groups/<group_id>/add-member/` - Add a member to a group by email.
- `DELETE /api/groups/<group_id>/remove-member/<user_id>/` - Remove a group member.

### 3. Expense Tracking (`api/expenses/`)
- `POST /api/expenses/` - Log a new expense inside a group.
- `GET /api/expenses/group/<group_id>/` - Retrieve the expense feed for a group.
- `GET/PATCH/DELETE /api/expenses/<expense_id>/` - Retrieve, update, or delete an expense (deletes allowed only by the payer).

### 4. Settlement & Optimization (`api/settlements/`)
- `POST /api/settlements/generate/<group_id>/` - Runs the Minimum Cash Flow Algorithm to produce an optimized settlement flow. It creates database records and sends real-time notifications to debtors.
- `GET /api/settlements/group/<group_id>/` - List settlement status. Supports `?status=pending|paid` filters.
- `GET /api/settlements/history/<group_id>/` - List historical settlement snapshot logs.
- `PATCH /api/settlements/<settlement_id>/mark-paid/` - Mark a single transaction as paid (sends real-time notification to the creditor).

### 5. Comments (`api/comments/`)
- `POST /api/comments/` - Add a comment to an expense.
- `GET /api/comments/list/?expense=<expense_id>` - List comments for an expense.
- `GET/PATCH/DELETE /api/comments/<comment_id>/` - View, update, or delete a comment.

### 6. Notifications (`api/notifications/`)
- **WebSocket Route:** `ws://127.0.0.1:8000/ws/notifications/?token=<jwt_token>` (real-time stream of notifications).
- `GET /api/notifications/` - List notifications for the authenticated user.
- `PATCH /api/notifications/<notification_id>/read/` - Mark a specific notification as read.
- `POST /api/notifications/read-all/` - Mark all notifications as read.
