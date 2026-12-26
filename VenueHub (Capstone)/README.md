# VenueHub

Book a shared room, court or hall in fixed time slots. **Your slot, held**: a confirmed slot belongs to one member, and two people can never hold the same one.

| Part | Folder | Status |
|---|---|---|
| Spring Boot REST API (MySQL, JWT) | [`backend/`](backend/README.md) | Done and tested (114 API checks pass) |
| Expo mobile app (React Native, TypeScript) | `frontend/` | Next |
| Design system (colours, type, components, logo) | [`VenueHub design system/`](VenueHub%20design%20system/README.md) | Done |
| Documentation | [`docs/`](docs/README.md) | See the index below |

## Documentation index

| Document | What it answers |
|---|---|
| [docs/PRODUCT.md](docs/PRODUCT.md) | Who is it for, what is in and out of scope, epics, user stories, acceptance criteria, Definition of Ready and Done, traceability |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the parts fit together, the database (ERD), the booking workflow, security |
| [docs/API.md](docs/API.md) | Every endpoint with request and response examples and error codes |
| [docs/TESTING.md](docs/TESTING.md) | What is tested, how to run it, and the results |

## Run it (backend)

See [backend/README.md](backend/README.md). Short version:

```powershell
cd backend
.\mvnw.cmd spring-boot:run          # needs MySQL and the DB_PASSWORD environment variable
```

Then open `http://localhost:8090/swagger-ui.html`.

## Demo accounts

All use the demo password `Demo@1234`.

| Role | Email |
|---|---|
| Administrator | `mohit.bali@venuehub.com` (Mohit Bali) |
| Member | `sachin.suryawanshi@venuehub.com` (Sachin Suryawanshi), `vinod@venuehub.com` (Vinod), `sai.vivek@venuehub.com` (Sai Vivek) |
