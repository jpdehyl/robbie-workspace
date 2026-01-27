---
name: construction-crm
description: Guide for developing construction management software (CRM) like Procore. Covers modules, features, database design, and implementation for demolition/restoration companies.
---

# Construction CRM Development Guide

Reference guide for building construction management software for demolition, restoration, and general construction companies.

## Industry Leaders (Research)

### Procore (Enterprise)
- **Modules:** Preconstruction, Project Execution, Resource Management, Financials, AI/Analytics
- **Target:** Large GCs, Owners, Subcontractors
- **Pricing:** Enterprise ($$$)

### Buildertrend (SMB)
- **Modules:** Project Management, Scheduling, Financials, Customer Portal
- **Target:** Residential builders, remodelers
- **Pricing:** Mid-range

### CoConstruct
- **Modules:** Estimates, Selections, Scheduling, Financials
- **Target:** Custom home builders
- **Pricing:** Mid-range

### Jobber (Field Service)
- **Modules:** Quoting, Scheduling, Invoicing, Client Hub
- **Target:** Home service businesses
- **Pricing:** Affordable

---

## Core Modules for DeHyl-style Company

### 1. 🔐 Authentication & Roles

**Users:**
| Role | Access |
|------|--------|
| Admin | Everything |
| Project Manager | All projects, financials |
| Field Staff | Assigned projects, daily logs, photos |
| Client | Their projects only (limited view) |
| Subcontractor | Their assigned work only |

**Features:**
- Supabase Auth or Clerk
- Magic link login (field-friendly)
- Role-based permissions
- Invite system for clients/subs

### 2. 📁 Project Management

**Project Lifecycle:**
```
Lead → Bid → Won → Active → Completed → Closed
      └→ Lost
```

**Project Record:**
```typescript
interface Project {
  id: string;
  code: string;           // "2601007"
  name: string;           // "PetroCan Kamloops"
  client: Client;
  status: ProjectStatus;
  
  // Location
  address: string;
  city: string;
  province: string;
  postalCode: string;
  coordinates?: { lat, lng };
  
  // Dates
  startDate: Date;
  endDate: Date;
  
  // Financial
  contractAmount: number;
  estimatedCost: number;
  actualCost: number;
  billedAmount: number;
  
  // Team
  projectManager: User;
  fieldSupervisor: User;
  crew: User[];
  
  // Related
  documents: Document[];
  photos: Photo[];
  dailyLogs: DailyLog[];
  invoices: Invoice[];
  bills: Bill[];
}
```

### 3. 📋 Daily Logs / Field Reports

**Critical for field operations:**

```typescript
interface DailyLog {
  id: string;
  projectId: string;
  date: Date;
  createdBy: User;
  
  // Time tracking
  crewMembers: {
    user: User;
    hoursWorked: number;
    role: string;
  }[];
  
  // Work performed
  workDescription: string;
  areasWorked: string[];
  
  // Conditions
  weather: string;
  temperature: number;
  delays: string;
  
  // Materials
  materialsUsed: {
    item: string;
    quantity: number;
    unit: string;
  }[];
  
  // Equipment
  equipmentUsed: string[];
  
  // Safety
  incidentsReported: boolean;
  incidentDetails?: string;
  safetyMeetingHeld: boolean;
  
  // Visitors
  visitors: {
    name: string;
    company: string;
    purpose: string;
  }[];
  
  // Photos
  photos: Photo[];
  
  // Notes
  notes: string;
  privateNotes: string; // Internal only
}
```

### 4. 📸 Photo Management

**Features:**
- Upload from mobile (camera/gallery)
- GPS tagging (auto)
- Timestamp (auto)
- Categorization: Before/During/After/Safety/Equipment
- Link to: Project, Room, Daily Log, Issue
- Annotation (draw on photos)
- Gallery view with filters

```typescript
interface Photo {
  id: string;
  projectId: string;
  url: string;
  thumbnailUrl: string;
  
  // Metadata
  filename: string;
  takenAt: Date;
  uploadedBy: User;
  
  // Location
  latitude?: number;
  longitude?: number;
  
  // Categorization
  category: 'before' | 'during' | 'after' | 'safety' | 'damage' | 'equipment';
  tags: string[];
  
  // Relations
  dailyLogId?: string;
  roomId?: string;
  issueId?: string;
  
  // Description
  caption: string;
}
```

### 5. 💰 Financial Management

**Invoicing (Receivables):**
- Create invoices from app
- Progress billing (% complete)
- Change order tracking
- Link to projects
- Email to clients
- Payment tracking
- Aging reports

**Bills (Payables):**
- Enter bills manually
- Sync from QuickBooks
- Link to projects
- Approval workflow
- Payment scheduling

**Budget Tracking:**
```typescript
interface ProjectBudget {
  projectId: string;
  
  // Revenue
  contractAmount: number;
  changeOrders: ChangeOrder[];
  totalRevenue: number;
  
  // Costs
  laborBudget: number;
  materialsBudget: number;
  equipmentBudget: number;
  subcontractorBudget: number;
  overheadBudget: number;
  totalBudget: number;
  
  // Actuals
  laborActual: number;
  materialsActual: number;
  equipmentActual: number;
  subcontractorActual: number;
  overheadActual: number;
  totalActual: number;
  
  // Margins
  grossMargin: number;
  grossMarginPercent: number;
}
```

### 6. 👥 Client Portal

**Client access (limited):**
- View their projects
- See progress photos
- View daily updates (filtered)
- Access documents
- See invoices
- Make payments
- Request changes
- Communication log

**NOT visible to clients:**
- Internal notes
- Cost information
- Other clients
- Crew details

### 7. 👷 Crew / Resource Management

**Features:**
- Employee directory
- Certifications tracking (expiry alerts)
- Availability calendar
- Assignment to projects
- Time tracking
- Payroll integration

```typescript
interface CrewMember {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: 'superintendent' | 'foreman' | 'laborer' | 'driver';
  
  // HR
  hireDate: Date;
  hourlyRate: number; // PRIVATE
  
  // Certifications
  certifications: {
    name: string;
    number: string;
    expiryDate: Date;
    document?: string;
  }[];
  
  // Emergency
  emergencyContact: string;
  emergencyPhone: string;
}
```

### 8. 📅 Scheduling

**Features:**
- Project timeline (Gantt-style)
- Crew scheduling
- Equipment booking
- Calendar integration
- Conflict detection
- Mobile-friendly view

### 9. 📄 Document Management

**Document types:**
- Contracts
- Permits
- Drawings
- Safety docs (FLHA, SDS)
- Inspection reports
- Photos
- Correspondence

**Features:**
- Folder structure by project
- Version control
- Sharing with clients/subs
- Search
- Templates

### 10. 🔔 Notifications & Alerts

**Alert types:**
- Invoice overdue
- Bill due soon
- Certification expiring
- Project milestone
- Daily log reminder
- Weather warning
- Client message

**Channels:**
- In-app
- Email
- SMS/WhatsApp
- Push notification

---

## Database Schema (Supabase)

```sql
-- Core tables
create table users (
  id uuid primary key,
  email text unique,
  name text,
  phone text,
  role text, -- admin, pm, field, client, sub
  avatar_url text,
  created_at timestamptz
);

create table organizations (
  id uuid primary key,
  name text,
  -- ... company details
);

create table projects (
  id uuid primary key,
  org_id uuid references organizations,
  code text,
  name text,
  status text,
  client_id uuid references clients,
  -- ... all project fields
);

create table daily_logs (
  id uuid primary key,
  project_id uuid references projects,
  date date,
  created_by uuid references users,
  work_description text,
  weather text,
  notes text,
  created_at timestamptz
);

create table photos (
  id uuid primary key,
  project_id uuid references projects,
  daily_log_id uuid references daily_logs,
  url text,
  category text,
  caption text,
  taken_at timestamptz,
  latitude float,
  longitude float
);

create table time_entries (
  id uuid primary key,
  daily_log_id uuid references daily_logs,
  user_id uuid references users,
  hours decimal,
  role text,
  notes text
);

-- ... more tables
```

---

## Tech Stack Recommendation

| Layer | Technology | Why |
|-------|------------|-----|
| Frontend | Next.js 15 | SSR, App Router, great DX |
| Mobile | React Native or PWA | Field-friendly |
| Styling | Tailwind CSS | Rapid development |
| UI | shadcn/ui | Accessible, customizable |
| Database | Supabase | PostgreSQL, Auth, Storage, Realtime |
| Auth | Supabase Auth | Simple, supports magic links |
| Storage | Supabase Storage | Photos, documents |
| Hosting | Vercel | Easy Next.js deploy |
| Integrations | QuickBooks, Google Drive | Financial sync |

---

## Implementation Phases

### Phase 1: Foundation (MVP)
- [ ] User auth with roles
- [ ] Project CRUD
- [ ] Basic daily logs
- [ ] Photo upload
- [ ] Dashboard

### Phase 2: Field Operations
- [ ] Mobile-optimized daily log entry
- [ ] Time tracking
- [ ] GPS photo capture
- [ ] Offline support

### Phase 3: Financial
- [ ] Invoice creation
- [ ] Budget tracking
- [ ] QuickBooks sync (non-destructive)
- [ ] Reports

### Phase 4: Client Portal
- [ ] Client login
- [ ] Project view (limited)
- [ ] Photo gallery
- [ ] Document access

### Phase 5: Advanced
- [ ] Scheduling/calendar
- [ ] Crew management
- [ ] Certifications
- [ ] Notifications

---

## Prompt Template for Claude Code

```
# Construction CRM Feature: [FEATURE NAME]

## Context
Building a construction management platform for a demolition/restoration company.
Tech stack: Next.js 15, Supabase, Tailwind, shadcn/ui

## Requirements
[Specific requirements for this feature]

## Database Changes
[Any new tables or columns needed]

## UI Components
[Pages and components to create]

## API Endpoints
[API routes needed]

## Acceptance Criteria
- [ ] Criteria 1
- [ ] Criteria 2
- [ ] Works on mobile
- [ ] No TypeScript errors

## Reference
See SKILL.md: /home/ubuntu/clawd/skills/construction-crm/SKILL.md
```
