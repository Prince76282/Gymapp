# Backend Setup Guide

Complete guide for setting up the FitVerse backend API locally for development.

## Prerequisites

Before starting, ensure you have:

- **Node.js 16+**: Download from https://nodejs.org/
- **npm 8+** or **yarn**: Comes with Node.js
- **PostgreSQL 12+**: Install from https://www.postgresql.org/download/
- **Redis 6+** (optional): Download from https://redis.io/download or use Docker

Verify installations:

```bash
node --version      # v16.0.0 or higher
npm --version       # 8.0.0 or higher
psql --version      # psql (PostgreSQL) 12 or higher
redis-cli --version # redis-cli 6.0.0 or higher
```

## Step-by-Step Setup

### 1. Install Project Dependencies

```bash
cd backend
npm install
```

This installs all packages from `package.json`:

- **Express**: HTTP server framework
- **Prisma**: ORM for database management
- **PostgreSQL**: Relational database
- **Redis**: Caching and token management
- **bcryptjs**: Password hashing
- **jsonwebtoken**: JWT authentication
- **Nodemailer**: Email notifications
- **OpenAI**: AI suggestions and analysis
- **TypeScript**: Type-safe JavaScript

### 2. Configure Environment Variables

#### Create `.env.local`

```bash
cp .env.example .env.local
```

#### Set Up PostgreSQL Connection

**Option A: Local PostgreSQL**

```bash
# Create database
createdb FitVerse_db

# Update .env.local with:
DATABASE_URL=postgresql://postgres:password@localhost:5432/FitVerse_db
```

**Option B: Cloud PostgreSQL (Neon Example)**

1. Sign up at https://console.neon.tech
2. Create new project and database
3. Copy connection string from "Connection Details"
4. Update `.env.local`:

```
DATABASE_URL=postgresql://user:password@ep-xxxxx.neon.tech/FitVerse_db
```

#### Configure Required Keys

Edit `.env.local` with these critical settings:

**JWT Secrets** (use strong random strings in production):

```
JWT_SECRET=your-super-secret-jwt-key-min-32-chars-recommended
JWT_REFRESH_SECRET=your-refresh-secret-key-min-32-chars-recommended
```

Generate random secrets:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**OpenAI API Key** (for AI features):

1. Go to https://platform.openai.com/api-keys
2. Create new secret key
3. Update `.env.local`:

```
OPENAI_API_KEY=sk-xxxxxxxxxxxxx
```

**Email Configuration** (Gmail example):

```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-16-char-app-password
EMAIL_FROM=noreply@FitVerse.com
```

For Gmail:

1. Enable "2-Step Verification"
2. Generate "App Password" for Gmail
3. Use the 16-character password in `SMTP_PASSWORD`
4. Visit https://myaccount.google.com/apppasswords

**Optional: Redis** (for caching):

```bash
# Local Redis
REDIS_URL=redis://localhost:6379

# Cloud Redis (Upstash example)
REDIS_URL=redis://default:password@host:6379
```

**Optional: Cloudinary** (for file uploads):

```bash
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

### 3. Initialize Database

#### Generate Prisma Client

```bash
npm run prisma:generate
```

This reads `prisma/schema.prisma` and generates TypeScript types.

#### Create Database Tables

```bash
npm run db:migrate
```

Or for development with automatic migration:

```bash
npx prisma migrate dev --name init
```

You should see:

```
✅ Migration (init) created successfully
✅ Prisma schema updated
✅ Database schema updated
```

#### Seed Test Data

```bash
npm run db:seed
```

This creates test users for all roles:

- **Owner**: owner@FitVerse.com (manages gyms, trainers, members, fees)
- **Trainer**: trainer@FitVerse.com (coaches members, provides feedback)
- **Member**: member@FitVerse.com (logs diet, tracks progress, assigned to trainer)
- **Independent**: independent@FitVerse.com (personal tracking, no gym affiliation)

**All use password**: `Password123`

Verify seeding:

```bash
psql FitVerse_db -c "SELECT email, role FROM \"User\";"
```

### 4. Start Development Server

```bash
npm run dev
```

You should see:

```
🚀 Server running on http://localhost:3000
📝 Environment: development
✅ Database connected
✅ Redis connected (if configured)
```

Test health check:

```bash
curl http://localhost:3000/health
# Response: { "status": "ok" }
```

## Testing the API

### 1. Login with Test Account

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "member@FitVerse.com",
    "password": "Password123"
  }'
```

Response includes:

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

### 2. Get Current User (Protected Endpoint)

```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer <accessToken>"
```

### 3. Log a Meal

```bash
curl -X POST http://localhost:3000/api/diet/meals \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{
    "mealType": "breakfast",
    "foodName": "Scrambled Eggs with Toast",
    "quantity": "2 eggs + 2 slices",
    "calories": 350,
    "protein": 15,
    "carbs": 30,
    "fat": 18
  }'
```

### 4. Get Daily Nutrition Summary

```bash
curl -X GET http://localhost:3000/api/diet/nutrition \
  -H "Authorization: Bearer <accessToken>"
```

### 5. Get AI Food Suggestions for Macros

```bash
curl -X POST http://localhost:3000/api/ai/suggestions \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{
    "targetCalories": 500,
    "targetProtein": 40,
    "targetCarbs": 50,
    "targetFat": 15
  }'
```

## Database Inspection

### View Database with Prisma Studio

```bash
npx prisma studio
```

Opens interactive GUI at http://localhost:5555 to browse and edit data.

### Query Database Directly

```bash
# Connect to PostgreSQL
psql FitVerse_db

# View all users
SELECT id, email, role FROM "User";

# View all gyms
SELECT id, name, "ownerId" FROM "Gym";

# View gym members and their fees
SELECT u.email, m."status", m."feePaidUntil"
FROM "Membership" m
JOIN "User" u ON m."userId" = u.id;

# Exit
\q
```

## Development Workflow

### File Structure

- **Controllers** (`src/controllers/`): Handle HTTP requests
- **Services** (`src/services/`): Business logic (auth, emails, AI)
- **Routes** (`src/routes/`): Define endpoints
- **Middleware** (`src/middleware/`): Auth, error handling
- **Database** (`prisma/schema.prisma`): Data models

### Making Changes

**Add new database field:**

1. Update `prisma/schema.prisma`
2. Run `npx prisma migrate dev --name add_field_name`
3. Restart server (`npm run dev`)

**Add new API endpoint:**

1. Create controller method in `src/controllers/`
2. Add route in `src/routes/`
3. Import route in `src/app.ts`
4. Test with curl or Postman

**Example - Add new gym endpoint:**

File: `src/controllers/gymController.ts`

```typescript
export const getGymStats = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const stats = await prisma.gym.findUnique({
    where: { id },
    include: {
      _count: { select: { memberships: true } },
    },
  });
  res.json(stats);
});
```

File: `src/routes/gymRoutes.ts`

```typescript
router.get('/:id/stats', requireRole(['OWNER']), getGymStats);
```

### Code Formatting

```bash
npm run format     # Fix code style
npm run lint:fix   # Fix linting issues
npm run type-check # Check TypeScript types
```

## Troubleshooting

### "Error: connect ECONNREFUSED 127.0.0.1:5432"

**Problem:** PostgreSQL not running or connection string wrong

**Solution:**

```bash
# Start PostgreSQL (macOS with Homebrew)
brew services start postgresql

# Or check connection string
echo $DATABASE_URL
# Should be: postgresql://user:password@localhost:5432/FitVerse_db
```

### "error: invalid DATABASE_URL"

**Problem:** Database URL format incorrect

**Solution:** Use correct format:

```
postgresql://[user[:password]@][netloc][:port][/dbname]
```

Examples:

```
postgresql://postgres:password@localhost:5432/FitVerse_db
postgresql://postgres@localhost/FitVerse_db
postgresql://user:pass@db.cloud.com:5432/FitVerse_db
```

### "Cannot find module 'prisma'"

```bash
npm install prisma --save-dev
npm run prisma:generate
npm run dev
```

### "OPENAI_API_KEY is not set"

```bash
# Check .env.local exists (not .env.example)
ls -la .env.local

# Verify key is set
grep OPENAI_API_KEY .env.local
```

### Migration conflicts

```bash
# Reset dev database (⚠️ DELETES ALL DATA)
npx prisma migrate reset

# Recreate database
npm run db:seed
```

### Port 3000 already in use

```bash
# Change port in .env.local
PORT=3001

# Or kill existing process
# macOS/Linux
lsof -ti :3000 | xargs kill -9

# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

## Deployment Checklist

- [ ] Create `.env` for production
- [ ] Use strong JWT secrets (run `npm run generate:random-secrets`)
- [ ] Configure production database (Neon, AWS RDS, etc.)
- [ ] Set up Redis cache (Upstash, AWS ElastiCache)
- [ ] Configure email service (SendGrid, AWS SES)
- [ ] Get OpenAI API key with usage limits
- [ ] Set `NODE_ENV=production`
- [ ] Enable CORS for frontend domain only
- [ ] Set up monitoring and logging
- [ ] Deploy via Docker or cloud platform

## Next Steps

1. **Test All Endpoints**: Use postman collection or curl scripts
2. **Connect Frontend**: Update API_URL in frontend constants
3. **Set Up Payments**: Integrate Stripe/Razorpay for fee collection
4. **Add Tests**: Create test suite with Jest
5. **Deploy**: Docker container to cloud platform

## Additional Resources

- [Prisma Documentation](https://www.prisma.io/docs/)
- [Express Guide](https://expressjs.com/en/guide/routing.html)
- [OpenAI API Docs](https://platform.openai.com/docs/guides/gpt)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
- [PostgreSQL Manual](https://www.postgresql.org/docs/current/)
