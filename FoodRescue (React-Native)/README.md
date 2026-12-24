# FoodRescue

Surplus food donation and reservation. Donors publish food, recipient organisations reserve it, and the backend guarantees that **two organisations can never reserve the same donation** (the second one gets HTTP 409).

| Part | Folder | Technology | Guide |
| --- | --- | --- | --- |
| Backend REST API | [`backend/`](backend/README.md) | Java 17, Spring Boot, JPA, MySQL, JWT | tables, ER diagram, endpoints with sample JSON |
| Mobile app | [`frontend/`](frontend/README.md) | React Native (Expo), TypeScript | screens, folder structure, demo script |

## Quick start

Prerequisites: Java 17, MySQL 8, Node.js, Expo Go on an Android phone.

```powershell
# 1. Backend (terminal 1). Set DB_PASSWORD to your MySQL root password.
cd backend
$env:DB_PASSWORD = "<your MySQL password>"
.\mvnw spring-boot:run          # creates the database, tables and demo data
```

```powershell
# 2. App (terminal 2)
cd frontend
npm install
copy .env.example .env.local     # set EXPO_PUBLIC_API_URL to http://<your PC IP>:8080
npx expo start --port 8083       # scan the QR code with Expo Go
```

Swagger for the API: `http://localhost:8080/swagger-ui.html`.

## Demo accounts (password `Demo@1234`)

`donor@foodrescue.com`, `foodbank@foodrescue.com`, `shelter@foodrescue.com`, `operator@foodrescue.com`.

## The business workflow

1. A donor creates a donation (quantity, unit, pickup place, available for 2 to 24 hours).
2. Organisations browse **Discover** (filter by category) and open the details.
3. An organisation **reserves** it. The backend checks inside one transaction, with a row lock, that it is still available. A second attempt returns 409.
4. The app shows a confirmation with a reference (for example `FR-000001`) and pickup instructions.
5. The organisation finds it under **Reservations**. The donor sees the status under **My donations**.
6. The operator marks the donation **collected**; donation and reservation become Completed together.

## Scope

In scope: login with roles (JWT), the workflow above, validation in the backend and the app, readable errors.
Out of scope: payments, push notifications, image uploads, deployment, delivery logistics, food-safety certification.
