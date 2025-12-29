# RAVAS - VAT Tax Collection & E-Receipt System

## Overview

RAVAS is a VAT tax collection and e-receipt system designed for government and merchant use. The platform provides:

- **Government Dashboard**: Oversight of merchants, VAT reporting, and audit logs
- **Merchant Portal**: Inventory management, Point of Sale (POS), sales tracking, and receipt generation
- **Customer Verification**: Public receipt verification portal
- **Payment Integration**: Chapa payment collection support
- **Notifications**: SMS notifications via Twilio (planned)

The system is built as a full-stack TypeScript application with a React frontend and Express backend, using PostgreSQL for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **UI Components**: Shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens (primary color: #617be7)
- **Build Tool**: Vite with HMR support

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API Design**: REST endpoints defined in `shared/routes.ts` with Zod validation
- **Session Management**: Express-session with PostgreSQL store (connect-pg-simple)
- **Authentication**: Custom session-based auth with bcrypt password hashing

### Data Storage
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Migrations**: Drizzle Kit for schema migrations (`db:push` command)
- **Key Tables**: users, sessions, merchants, categories, items, sales, saleLines, payments, receiptDocuments, auditLogs

### Role-Based Access Control
- **gov_admin**: Government administrators with full system access
- **merchant_owner**: Merchant business owners
- **merchant_cashier**: Merchant staff with POS access

### Project Structure
```
├── client/           # React frontend
│   └── src/
│       ├── components/   # UI components
│       ├── hooks/        # Custom React hooks
│       ├── pages/        # Route pages (Auth, merchant/*, gov/*, public/*)
│       └── lib/          # Utilities and query client
├── server/           # Express backend
│   ├── index.ts      # Server entry point
│   ├── routes.ts     # API route definitions
│   ├── storage.ts    # Database operations
│   ├── auth.ts       # Authentication logic
│   └── db.ts         # Database connection
├── shared/           # Shared code between client/server
│   ├── schema.ts     # Drizzle database schema
│   ├── routes.ts     # API route contracts with Zod
│   └── models/       # Shared type definitions
└── migrations/       # Database migrations
```

## External Dependencies

### Database
- **PostgreSQL**: Primary database (connection via DATABASE_URL environment variable)
- **Drizzle ORM**: Type-safe database queries and schema management

### Authentication & Sessions
- **express-session**: Session management
- **connect-pg-simple**: PostgreSQL session store
- **bcryptjs**: Password hashing

### Payment Processing (Planned)
- **Chapa**: Ethiopian payment gateway integration

### Notifications (Planned)
- **Twilio**: SMS notifications for receipts and alerts

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Secret for session encryption
- `REPL_ID`: Replit environment identifier (auto-set in Replit)

### Key NPM Packages
- `@tanstack/react-query`: Server state management
- `zod`: Runtime validation for API contracts
- `drizzle-orm` / `drizzle-kit`: Database ORM and migrations
- `date-fns`: Date manipulation
- Full Radix UI component suite for accessible UI primitives