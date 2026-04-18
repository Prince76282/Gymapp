# FitVerse Backend API - Quick Reference

## Quick Start

```bash
cp .env.example .env.local          # Configure environment
npm install                         # Install dependencies
npm run prisma:generate             # Generate Prisma types
npm run db:migrate                  # Create database tables
npm run db:seed                     # (Optional) Load test data
npm run dev                         # Start dev server
```

Then test: `curl http://localhost:3000/health`

## Test Accounts (after seeding)

| Role        | Email                    | Password    |
| ----------- | ------------------------ | ----------- |
| Owner       | owner@FitVerse.com       | Password123 |
| Trainer     | trainer@FitVerse.com     | Password123 |
| Member      | member@FitVerse.com      | Password123 |
| Independent | independent@FitVerse.com | Password123 |

## API Endpoints Summary

### Public

- `POST /api/auth/register` - Sign up
- `POST /api/auth/login` - Sign in
- `POST /api/auth/refresh-token` - Get new access token

### Protected (All)

- `GET  /api/auth/me` - Current user
- `PUT  /api/auth/profile` - Update profile
- `POST /api/auth/logout` - Sign out
- `POST /api/auth/change-password` - Change password

### Diet (Protected)

- `POST /api/diet/meals` - Log meal
- `GET  /api/diet/meals` - Get meals (filterable by date)
- `PUT  /api/diet/meals/:id` - Edit meal
- `DELETE /api/diet/meals/:id` - Delete meal
- `GET  /api/diet/nutrition` - Daily summary
- `POST /api/diet/goals` - Set daily targets

### Progress (Protected)

- `POST /api/progress/entries` - Log weight/metrics
- `GET  /api/progress/entries` - History
- `PUT  /api/progress/entries/:id` - Edit entry
- `DELETE /api/progress/entries/:id` - Delete entry
- `GET  /api/progress/stats` - Statistics

### AI (Protected)

- `POST /api/ai/suggestions` - Food suggestions for macros
- `POST /api/ai/analyze-food` - Identify food from image
- `POST /api/ai/workout-suggestions` - Workout recommendations

### Gym Management (Protected, Owner/Admin)

- `POST /api/gym/gyms` - Create gym
- `GET /api/gym/gyms/:id` - Get details
- `PUT /api/gym/gyms/:id` - Update gym
- `GET /api/gym/gyms/:id/members` - List members
- `GET /api/gym/gyms/:id/trainers` - List trainers
- `POST /api/gym/gyms/:id/members` - Add member
- `DELETE /api/gym/gyms/:id/members/:userId` - Remove member
- `POST /api/gym/gyms/:id/trainers` - Assign trainer to member
- `POST /api/gym/gyms/:id/payments` - Record fee payment
- `GET /api/gym/gyms/:id/payments` - Payment history

### Trainer (Protected, Trainer Only)

- `GET /api/trainer/members` - Assigned members
- `POST /api/trainer/feedback` - Feedback on diet entry
- `GET /api/trainer/members/:id/diet` - Member's meals
- `GET /api/trainer/members/:id/progress` - Member's progress

## Environment Variables Required

```bash
# Server
PORT=3000
NODE_ENV=development

# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/FitVerse_db

# JWT (generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
JWT_SECRET=...
JWT_REFRESH_SECRET=...

# OpenAI (get from https://platform.openai.com/api-keys)
OPENAI_API_KEY=sk-...

# Email (Gmail example)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password

# API URLs
APP_URL=http://localhost:3000
CLIENT_URL=http://localhost:8081

# Optional
REDIS_URL=redis://localhost:6379
```

## Database Models

**User** → Gyms, DietEntries, ProgressEntries, TrainerAssignments
**Gym** → Memberships, Trainers, Members, Payments
**Membership** → User + Gym (status: ACTIVE, PENDING, SUSPENDED, EXPIRED)
**TrainerAssignment** → Trainer + Member (many-to-many)
**DietEntry** → User, date, macros, meals
**ProgressEntry** → User, date, weight, metrics
**TrainerFeedback** → Trainer feedback on DietEntry
**MemberPayment** → Fee tracking and payment history

See `prisma/schema.prisma` for complete schema.

## npm Scripts

```bash
npm run dev              # Dev server with hot reload
npm run build            # Compile TypeScript to dist/
npm run start            # Run compiled server
npm run start:prod       # Production mode
npm run db:push          # Quick schema sync (dev only)
npm run db:migrate       # Create migration
npm run db:seed          # Load test data
npm run prisma:generate  # Regenerate types
npm run lint             # Check code style
npm run lint:fix         # Fix style issues
npm run format           # Format with Prettier
npm run type-check       # Validate TypeScript
```

## Troubleshooting

| Issue                         | Solution                                                   |
| ----------------------------- | ---------------------------------------------------------- |
| `ECONNREFUSED 127.0.0.1:5432` | Start PostgreSQL: `brew services start postgresql`         |
| `Cannot find module 'prisma'` | `npm install prisma --save-dev && npm run prisma:generate` |
| `OPENAI_API_KEY not found`    | Create `.env.local` (not `.env.example`), add key          |
| Port 3000 in use              | `PORT=3001 npm run dev` or kill process on 3000            |
| Migration failed              | `npx prisma migrate reset` (resets DB - use carefully)     |

## Deployment

```bash
npm run build              # Creates dist/
npm start                  # Starts from dist/server.js
# or
npm run start:prod         # NODE_ENV=production
```

Deploy via Docker, Railway, Vercel, or cloud platform.

## Frontend Integration

Update in frontend (my-expo-app):

```typescript
// constants/index.ts or config
export const API_URL = 'http://your-backend-url:3000/api';
```

Frontend will auto-include JWT tokens in all requests.

## Documentation

- Full setup: See [SETUP_GUIDE.md](SETUP_GUIDE.md)
- Feature details: See [README.md](README.md)
- Database schema: See [prisma/schema.prisma](prisma/schema.prisma)
