# FitVerse Backend API

A comprehensive fitness management backend built with Node.js, Express, Prisma, PostgreSQL, and AI integration.

## 🎯 Features

- **User Management**: Multi-role authentication (INDEPENDENT, MEMBER, TRAINER, OWNER, ADMIN)
- **Gym Management**: Create and manage gyms, memberships, and trainer assignments
- **Diet Tracking**: Log meals, track calories, and set nutritional goals with macro breakdowns
- **Progress Tracking**: Record weight, body metrics, and generate progress analytics
- **AI Integration**: OpenAI-powered food suggestions, image analysis, and workout recommendations
- **Email Notifications**: Automated welcome emails, password resets, fee reminders, and trainer assignments
- **Caching**: Redis-based caching for performance optimization
- **Security**: JWT authentication with refresh tokens, password hashing with bcryptjs, role-based authorization
- **File Uploads**: Cloudinary integration for meal photo uploads

## 🏗️ Architecture

### Folder Structure

```
src/
├── config/           # Configuration files (database, Redis, OpenAI)
├── controllers/      # Request handlers (6 controllers, 30+ endpoints)
├── middleware/       # Auth, role checking, error handling
├── routes/          # API route definitions
├── services/        # Business logic (auth, AI, nutrition, email, gym)
├── utils/           # Helpers (validators, file upload, graceful shutdown)
├── app.ts           # Express application setup
└── server.ts        # Server entry point
```

### Database Models

- **User**: Authentication and profile data
- **Gym**: Gym information and owner reference
- **Membership**: User gym memberships with status tracking
- **TrainerAssignment**: Many-to-many relationship between trainers and members
- **DietEntry**: Daily meal logs with macro tracking
- **DietEntry Feedback**: Trainer feedback on diet entries
- **ProgressEntry**: Weight and body metrics tracking
- **WorkoutEntry**: Workout session logs
- **MemberPayment**: Monthly fee payment tracking
- **AISuggestion**: Cached AI-generated suggestions

## 🚀 Getting Started

### Prerequisites

- Node.js 16+ and npm
- PostgreSQL 12+
- Redis 6+ (optional, for caching)
- OpenAI API key (for AI features)

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Setup

Copy `.env.example` to `.env.local` and configure:

```bash
cp .env.example .env.local
```

**Critical Variables:**

- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: Arbitrary string for signing access tokens
- `OPENAI_API_KEY`: OpenAI API key from https://platform.openai.com/api-keys
- `SMTP_*`: Email configuration (Gmail, SendGrid, etc.)

### 3. Database Initialization

```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run db:migrate

# (Optional) Seed with test data
npm run db:seed
```

### 4. Start Development Server

```bash
npm run dev
```

Server runs on `http://localhost:3000` by default.

## 📡 API Endpoints

### Authentication (Public)

```
POST   /api/auth/register       # Sign up
POST   /api/auth/login          # Sign in
POST   /api/auth/refresh-token  # Refresh access token
```

### Authentication (Protected)

```
POST   /api/auth/logout         # Sign out
GET    /api/auth/me             # Current user profile
PUT    /api/auth/profile        # Update profile
POST   /api/auth/change-password # Change password
```

### Diet Tracking (Protected)

```
POST   /api/diet/meals                 # Log meal
GET    /api/diet/meals                 # Get meals (filter by date)
PUT    /api/diet/meals/:id             # Update meal
DELETE /api/diet/meals/:id             # Delete meal
GET    /api/diet/nutrition             # Daily nutrition summary
POST   /api/diet/goals                 # Set daily goals (calories, macros)
POST   /api/diet/meals/:id/share       # Share meal with trainer
```

### Progress Tracking (Protected)

```
POST   /api/progress/entries           # Log progress entry (weight, metrics)
GET    /api/progress/entries           # Get progress history
PUT    /api/progress/entries/:id       # Update entry
DELETE /api/progress/entries/:id       # Delete entry
GET    /api/progress/stats             # Get progress statistics (% change, trends)
```

### AI Features (Protected)

```
POST   /api/ai/suggestions             # Get food suggestions for macros
POST   /api/ai/analyze-food            # Analyze food from image (GPT-4 Vision)
POST   /api/ai/workout-suggestions     # Get workout recommendations
```

### Gym Management (Protected, Owner/Admin)

```
POST   /api/gym/gyms                   # Create gym
GET    /api/gym/gyms/:id               # Get gym details
PUT    /api/gym/gyms/:id               # Update gym (owner only)
GET    /api/gym/gyms/:id/members       # Get gym members (owner only)
GET    /api/gym/gyms/:id/trainers      # Get gym trainers (owner only)
POST   /api/gym/gyms/:id/members       # Add member to gym
DELETE /api/gym/gyms/:id/members/:uid  # Remove member from gym
POST   /api/gym/gyms/:id/trainers      # Assign trainer to member
POST   /api/gym/gyms/:id/payments      # Record fee payment
GET    /api/gym/gyms/:id/payments      # Get payment history
```

### Trainer Features (Protected, Trainer Only)

```
GET    /api/trainer/members            # Get assigned members
POST   /api/trainer/feedback           # Provide feedback on diet entry
GET    /api/trainer/members/:id/diet   # Get member's diet entries
GET    /api/trainer/members/:id/progress # Get member's progress entries
```

## 🔐 Authentication & Authorization

### JWT Flow

1. User registers/logs in → receives `accessToken` (24h) + `refreshToken` (7d)
2. Client sends `Authorization: Bearer <accessToken>` in headers
3. Middleware verifies token and extracts user info (id, email, role)
4. User logs out → token added to Redis blacklist (7d expiry)
5. Expired access token → client calls `/refresh-token` with refresh token
6. New access token issued or 401 if refresh token expired/blacklisted

### Roles & Permissions

- **INDEPENDENT**: Personal diet/progress tracking, no gym affiliation
- **MEMBER**: Gym membership, trainer assignments, diet/progress tracking
- **TRAINER**: Assigned members, provide feedback, view member metrics (coach role)
- **OWNER**: Gym management, fee tracking, trainer assignment, member management
- **ADMIN**: System-wide access (placeholder for future)

## 🧪 Testing Endpoints

Use the seeded test accounts:

```
Owner:       owner@FitVerse.com / Password123
Trainer:     trainer@FitVerse.com / Password123
Member:      member@FitVerse.com / Password123
Independent: independent@FitVerse.com / Password123
```

### Example: Login & Diet Log

```bash
# 1. Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"member@FitVerse.com","password":"Password123"}'

# Response includes: accessToken, refreshToken

# 2. Log meal (using accessToken)
curl -X POST http://localhost:3000/api/diet/meals \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{
    "mealType":"breakfast",
    "foodName":"Chicken & Rice",
    "quantity":"300g",
    "calories":450,
    "protein":40,
    "carbs":50,
    "fat":8
  }'

# 3. Get daily nutrition summary
curl -X GET http://localhost:3000/api/diet/nutrition \
  -H "Authorization: Bearer <accessToken>"
```

## 🛠️ Development Commands

```bash
npm run dev              # Start with hot reload
npm run build           # Compile TypeScript
npm run start           # Run production build
npm run start:prod      # Run with NODE_ENV=production
npm run db:migrate      # Create new migration
npm run db:seed         # Seed test data
npm run prisma:generate # Generate Prisma client
npm run lint            # Run ESLint
npm run lint:fix        # Fix linting issues
npm run format          # Format code with Prettier
npm run type-check      # Check TypeScript types
```

## 📊 Database Schema

### User Model

```
- id: UUID (PK)
- email: String (unique)
- passwordHash: String
- name: String
- role: Enum (INDEPENDENT, MEMBER, TRAINER, OWNER, ADMIN)
- goalCalories, goalProtein, goalCarbs, goalFats: Int
- createdAt, updatedAt: DateTime
```

### Gym Model

```
- id: UUID (PK)
- name: String
- address: String
- phone, email: String
- feeAmount: Float (monthly fee)
- feeBillingCycle: Enum (monthly, quarterly, annual)
- feeDueDay: Int (1-28 for day of month)
- ownerId: UUID (FK to User)
- createdAt, updatedAt: DateTime
```

**Full schema**: See [prisma/schema.prisma](prisma/schema.prisma)

## 🔌 Integration Tips

### Frontend (Expo App)

Update API base URL in `components/constants/index.ts`:

```typescript
export const API_URL = 'http://your-backend-url:3000/api';
```

### Email Configuration (Gmail Example)

1. Enable "Less Secure App Access" or use App Password
2. Set env variables:
   ```
   SMTP_USER=your-email@gmail.com
   SMTP_PASSWORD=your-16-char-app-password
   ```

### OpenAI Configuration

1. Get API key from https://platform.openai.com/api-keys
2. Set `OPENAI_API_KEY` in `.env.local`
3. Uses GPT-3.5 for text, GPT-4 Vision for image analysis

### Redis Configuration

- Default: `redis://localhost:6379` (local)
- Production: Use managed service (AWS ElastiCache, Upstash, Redis Cloud)

## ⚠️ Troubleshooting

### "Cannot find module 'prisma'"

```bash
npm install prisma --save-dev
npm run prisma:generate
```

### "ECONNREFUSED" on localhost:5432

- PostgreSQL not running. Start with `brew services start postgresql` (macOS) or Windows Services
- Check `DATABASE_URL` format: `postgresql://user:password@localhost:5432/dbname`

### "OPENAI_API_KEY not found"

- Ensure `.env.local` file exists (not `.env.example`)
- Verify key format: starts with `sk-`
- Check key has API access enabled in OpenAI dashboard

### Migrations failing

```bash
# Reset dev database (BE CAREFUL - deletes all data)
npx prisma migrate reset
npm run db:seed
```

## 📝 Next Steps

- [ ] Set up Docker for containerized deployment
- [ ] Add API documentation (Swagger/OpenAPI)
- [ ] Implement unit & integration tests with Jest
- [ ] Add rate limiting for API endpoints
- [ ] Implement scheduled jobs (Bullmq/node-cron for fee reminders)
- [ ] Set up CI/CD pipeline (GitHub Actions)
- [ ] Deploy to cloud (Heroku, Railway, Vercel)

## 📄 License

ISC
