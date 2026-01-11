# Gym Member Management System

A modern web application for managing gym members, check-ins, and attendance tracking. Built with React, TypeScript, Express, and Supabase.

## Features

### Phase 1 (MVP) - Current
- ✅ **Member Registration** - Add new gym members with contact info and membership plans
- ✅ **Quick Check-In** - Search and check in members by name or phone
- ✅ **Daily Attendance** - View all check-ins for any date
- ✅ **Owner Dashboard** - Stats, charts, and top members overview
- ✅ **Multi-tenant** - Data isolation per gym with RLS policies

### Phase 2 (Planned)
- 📋 QR code check-ins
- 📋 CSV exports for members and attendance
- 📋 Enhanced analytics and charts

### Phase 3 (Future)
- 📋 Member self-service portal
- 📋 Payment integration
- 📋 SMS/Email notifications

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Query
- **Backend**: Node.js, Express, TypeScript
- **Database**: Supabase (PostgreSQL)
- **Charts**: Recharts

## Project Structure

```
gym-business-app/
├── client/                 # React frontend
│   ├── src/
│   │   ├── api/           # API client functions
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Page components
│   │   ├── types/         # TypeScript types
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
├── server/                 # Express backend
│   ├── src/
│   │   ├── config/        # Database configuration
│   │   ├── middleware/    # Auth, error handling
│   │   ├── routes/        # API route handlers
│   │   ├── types/         # TypeScript types
│   │   ├── validation/    # Zod schemas
│   │   └── index.ts
│   ├── package.json
│   └── tsconfig.json
├── database/
│   └── schema.sql         # Supabase schema + RLS policies
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account (free tier works)

### 1. Set Up Supabase

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Go to SQL Editor and run the contents of `database/schema.sql`
3. Copy your project URL and keys from Settings > API

### 2. Configure Backend

```bash
cd server

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env with your Supabase credentials
# SUPABASE_URL=https://your-project.supabase.co
# SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Start development server
npm run dev
```

The backend runs at `http://localhost:3001`

### 3. Configure Frontend

```bash
cd client

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend runs at `http://localhost:5173`

## API Endpoints

### Members
- `POST /api/members` - Create a new member (with optional initial plan)
- `GET /api/members?search=...` - Search members by name or phone
- `GET /api/members/:id` - Get member details

### Check-ins
- `POST /api/check-ins` - Record a check-in
- `GET /api/check-ins?date=YYYY-MM-DD` - Get check-ins for a date

### Dashboard
- `GET /api/dashboard/summary?range=7d|30d` - Summary stats
- `GET /api/dashboard/checkins-per-day?range=30d` - Chart data
- `GET /api/dashboard/top-members` - Top members by check-ins

### Membership Plans
- `GET /api/membership-plans` - List all plans
- `POST /api/membership-plans` - Create new plan (owner only)

## Environment Variables

### Server (.env)
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
PORT=3001
NODE_ENV=development
DEV_USER_ID=22222222-2222-2222-2222-222222222222
DEV_GYM_ID=11111111-1111-1111-1111-111111111111
```

## Deployment

### Backend (Vercel/Railway/Render)
1. Push code to GitHub
2. Connect repository to your hosting provider
3. Set environment variables
4. Deploy

### Frontend (Vercel/Netlify)
1. Build: `npm run build`
2. Deploy `dist` folder
3. Set API URL in production config

## Security Notes

- Row Level Security (RLS) ensures data isolation between gyms
- All queries are scoped by `gym_id` from authenticated user context
- Use HTTPS in production
- Never expose service role key to client

## License

MIT
