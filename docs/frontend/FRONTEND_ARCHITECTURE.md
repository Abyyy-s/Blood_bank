# Life Link — Frontend Technical Architecture

> **Document Type**: Technical Architecture & System Design Specification  
> **Status**: APPROVED / READY FOR IMPLEMENTATION  
> **Baseline Stack**: React 19, TypeScript 5.7, Vite 6, React Router 7, TanStack Query v5

---

## 1. System Architecture & Communication Flow

Life Link operates as a Single-Page Application (SPA) communicating over HTTPS with the existing Python/Flask REST backend:

```
┌────────────────────────────────────────────────────────────────────────┐
│                          LIFE LINK CLIENT SPA                          │
│                                                                        │
│  ┌──────────────────────┐  ┌─────────────────────┐  ┌───────────────┐  │
│  │   React Router 7     │  │ TanStack Query v5   │  │   React Hook  │  │
│  │  (Layouts & Guards)  │  │ (Server State Cache)│  │   Form + Zod  │  │
│  └──────────┬───────────┘  └──────────┬──────────┘  └───────┬───────┘  │
│             │                         │                     │          │
│             └─────────────────────────┼─────────────────────┘          │
│                                       ▼                                │
│                        ┌─────────────────────────────┐                 │
│                        │     Central API Client      │                 │
│                        │  (CSRF, Cookies, Envelopes) │                 │
│                        └──────────────┬──────────────┘                 │
└───────────────────────────────────────┼────────────────────────────────┘
                                        │
                 HTTPS / JSON REST      │ SameSite=Lax Cookie
                 X-CSRFToken Header     │ credentials: 'include'
                                        ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        FLASK REST API SERVER                           │
│                              (/api/v1/)                                │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │  /auth  /donors  /donations  /inventory  /units  /lab  /requests │  │
│  │  /allocations  /audit  /notifications  /reports                  │  │
│  └──────────────────────────────────┬───────────────────────────────┘  │
│                                     │                                  │
│                                     ▼                                  │
│                       ┌───────────────────────────┐                    │
│                       │   MariaDB 11.8 (InnoDB)   │                    │
│                       └───────────────────────────┘                    │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Rendering & Build Pipeline

1. **Build Tool**: **Vite 6** using `@vitejs/plugin-react` and `esbuild` for instant Hot Module Replacement (HMR) during development and `Rollup` for tree-shaken, production builds.
2. **Output Artifact**: Pure static directory (`dist/`) containing `index.html`, hashed JavaScript chunks (`assets/index-[hash].js`), and CSS (`assets/index-[hash].css`).
3. **Deployment Topology**:
   - In Development: Vite dev server proxies `/api/v1/` to Flask at `http://localhost:5000`.
   - In Production: Flask serves the compiled `dist/` bundle as static assets or Nginx serves `dist/` directly while reverse-proxying `/api/v1/` to Gunicorn/Flask.

---

## 3. Client Routing & Navigation Architecture

Life Link uses **React Router 7** structured in a nested hierarchy with declarative Protected Route boundaries:

```
<Routes>
  {/* 1. Public Experience */}
  <Route element={<PublicLayout />}>
    <Route path="/" element={<LandingPage />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="/eligibility" element={<EligibilityGuidePage />} />
    <Route path="/hospitals" element={<HospitalPartnerPage />} />
    <Route path="/contact" element={<ContactPage />} />
    <Route path="/faq" element={<FAQPage />} />
  </Route>

  {/* 2. Authentication Entry Stage */}
  <Route element={<GuestOnlyGuard />}>
    <Route path="/login" element={<LoginPage />} />
  </Route>

  {/* 3. Authenticated App Shell */}
  <Route element={<RequireAuthGuard />}>
    <Route element={<AppShellLayout />}>
      
      {/* Admin Protected Workspace */}
      <Route element={<RequireRoleGuard allowedRoles={['Admin']} />}>
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/audit" element={<AuditTrailPage />} />
        <Route path="/admin/audit/:id" element={<AuditDetailPage />} />
        <Route path="/admin/users" element={<UserManagementPage />} />
        <Route path="/admin/reports" element={<ExecutiveReportsPage />} />
        <Route path="/admin/notifications" element={<BroadcastNotificationPage />} />
      </Route>

      {/* Staff Protected Workspace */}
      <Route element={<RequireRoleGuard allowedRoles={['Staff', 'Admin']} />}>
        <Route path="/staff/dashboard" element={<StaffDashboardPage />} />
        <Route path="/staff/donors" element={<DonorsDirectoryPage />} />
        <Route path="/staff/donors/:id" element={<DonorProfilePage />} />
        <Route path="/staff/screening" element={<ScreeningWorkspacePage />} />
        <Route path="/staff/donations" element={<DonationIntakeWorkspacePage />} />
        <Route path="/staff/laboratory" element={<LabTTIGatePage />} />
        <Route path="/staff/inventory" element={<InventoryManagementPage />} />
        <Route path="/staff/units/:id" element={<PhysicalUnitDetailPage />} />
        <Route path="/staff/requisitions" element={<RequisitionTriageWorkspacePage />} />
        <Route path="/staff/allocations/:id" element={<FIFOAllocationExecutionPage />} />
        <Route path="/staff/returns" element={<ColdChainReturnWorkspacePage />} />
      </Route>

      {/* Hospital Protected Workspace */}
      <Route element={<RequireRoleGuard allowedRoles={['Hospital']} />}>
        <Route path="/hospital/dashboard" element={<HospitalDashboardPage />} />
        <Route path="/hospital/requests" element={<HospitalRequisitionsPage />} />
        <Route path="/hospital/requests/new" element={<SubmitRequisitionWizardPage />} />
        <Route path="/hospital/requests/:id" element={<RequisitionLiveTrackerPage />} />
        <Route path="/hospital/inventory" element={<HospitalInventorySummaryPage />} />
      </Route>

      {/* Common Authenticated Routes */}
      <Route path="/account/profile" element={<UserProfilePage />} />
      <Route path="/account/settings" element={<AccountSecurityPage />} />
      <Route path="/account/notifications" element={<NotificationsFeedPage />} />

    </Route>
  </Route>

  {/* 4. Fallbacks */}
  <Route path="/403" element={<AccessForbiddenPage />} />
  <Route path="*" element={<NotFoundPage />} />
</Routes>
```

---

## 4. State Management Philosophy

Life Link categorizes application state into three distinct layers to avoid state pollution and unnecessary re-renders:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        STATE ARCHITECTURE MATRIX                       │
├─────────────────┬──────────────────────┬───────────────────────────────┤
│ State Category  │ Responsible Tool     │ Typical Data Handled          │
├─────────────────┼──────────────────────┼───────────────────────────────┤
│ 1. Server State │ TanStack Query v5    │ • Blood unit listings         │
│    (Async Cache)│                      │ • Requisition queues          │
│                 │                      │ • Unread notifications        │
│                 │                      │ • Audit trail log items       │
│                 │                      │ • Current user session        │
├─────────────────┼──────────────────────┼───────────────────────────────┤
│ 2. Form State   │ React Hook Form      │ • Donor vitals inputs         │
│    (Ephemeral)  │ + Zod                │ • Requisition creation fields │
│                 │                      │ • TTI test result radio toggles│
│                 │                      │ • Cold-chain checklist inputs │
├─────────────────┼──────────────────────┼───────────────────────────────┤
│ 3. UI State     │ React Context /      │ • Mobile drawer open/closed   │
│    (Local)      │ useState             │ • Command palette (⌘K) toggle │
│                 │                      │ • Active table row selection  │
│                 │                      │ • Dark/Light theme mode       │
└─────────────────┴──────────────────────┴───────────────────────────────┘
```

---

## 5. API Client & Error Envelope Handling

The centralized API client (`src/api/client.ts`) handles request normalization, CSRF injection, and domain error extraction:

```typescript
// Architectural specification of the API Client
export interface ApiErrorEnvelope {
  error: string;
  code: string;
  details?: Record<string, any>;
  status: number;
}

export async function apiClient<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");

  // Attach CSRF Token for mutating verbs
  if (["POST", "PUT", "DELETE", "PATCH"].includes(options.method?.toUpperCase() || "")) {
    const csrfToken = getStoredCsrfToken();
    if (csrfToken) headers.set("X-CSRFToken", csrfToken);
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
    credentials: "include", // Enforce HttpOnly session cookie transmission
  });

  // Handle 401 Session Expiry
  if (response.status === 401) {
    handleSessionExpired();
    throw { error: "Session expired", code: "UNAUTHORIZED", status: 401 };
  }

  // Handle 403 Forbidden
  if (response.status === 403) {
    const errorJson = await response.json().catch(() => ({}));
    throw { error: errorJson.error || "Access Forbidden", code: errorJson.code || "FORBIDDEN", status: 403 };
  }

  if (!response.ok) {
    const errorJson = await response.json().catch(() => ({}));
    throw {
      error: errorJson.error || "An unexpected error occurred",
      code: errorJson.code || "UNKNOWN_ERROR",
      details: errorJson.details,
      status: response.status,
    };
  }

  return response.json();
}
```

---

## 6. Code Splitting & Chunking Strategy

To guarantee rapid LCP on mobile networks, the Vite configuration enforces logical code splitting by user workspace:

```javascript
// vite.config.ts manualChunks configuration
build: {
  rollupOptions: {
    output: {
      manualChunks: {
        "vendor-react": ["react", "react-dom", "react-router-dom"],
        "vendor-query": ["@tanstack/react-query"],
        "vendor-ui": ["@radix-ui/react-dialog", "@radix-ui/react-dropdown-menu", "vaul", "lucide-react"],
        "vendor-motion": ["motion"],
        "vendor-charts": ["recharts"],
        "workspace-admin": ["./src/pages/admin"],
        "workspace-staff": ["./src/pages/staff"],
        "workspace-hospital": ["./src/pages/hospital"],
        "public-experience": ["./src/pages/public"],
      }
    }
  }
}
```

---

## 7. Testing Architecture

1. **Unit Testing (`Vitest`)**: Validates domain utilities (e.g. cooldown countdown calculation, physiological vitals qualification window checks, temperature threshold bounds).
2. **Component Testing (`React Testing Library`)**: Validates UI component rendering, accessible keyboard interactions, and inline Zod validation error states.
3. **End-to-End Testing (`Playwright`)**: Exercises full multi-role workflows against the live Flask API (e.g. Hospital submits requisition $\to$ Staff approves and executes FIFO allocation $\to$ Staff dispatches $\to$ Hospital initiates return $\to$ Staff evaluates cold-chain).
