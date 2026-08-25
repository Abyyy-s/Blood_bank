# Life Link — Production Readiness & Quality Standards

> **Document Type**: Production Deployment, Security, Performance & A11y Standards  
> **Status**: APPROVED STANDARDS SPECIFICATION

---

## 1. Security & Compliance Invariants

1. **Session & Cookie Hygiene**:
   - Authentication relies strictly on `HttpOnly`, `SameSite=Lax` session cookies managed by Flask.
   - Zero storage of authentication tokens, passwords, or user credentials in `localStorage` or `sessionStorage` (preventing XSS token exfiltration).
2. **CSRF Protection**:
   - The application automatically fetches a CSRF token upon initial session handshake and attaches the `X-CSRFToken` header to all mutating HTTP requests (`POST`, `PUT`, `DELETE`).
3. **Server-Side Authorization Boundary**:
   - Client-side route guards and role-conditional rendering are strictly user-experience conveniences.
   - Flask and MariaDB remain the sole authoritative security boundaries.
4. **Zero Secret Leakage**:
   - No database credentials, Flask secret keys, or private environment variables are included in client bundles. Only `VITE_API_BASE_URL` is exposed.
5. **Privacy-Preserving Public Analytics**:
   - Any public analytics tracking (e.g. page views on landing page) strictly excludes donor names, medical screening results, and hospital requisition metadata.

---

## 2. Core Web Vitals & Performance Targets

```
┌────────────────────────────────────────────────────────────────────────┐
│                      CORE WEB VITALS TARGETS                           │
├─────────────────────────┬──────────────┬───────────────────────────────┤
│ Metric                  │ Target       │ Architectural Strategy        │
├─────────────────────────┼──────────────┼───────────────────────────────┤
│ Largest Contentful Paint│ < 1.2s       │ Code-splitting, optimized SVGs│
│ (LCP)                   │              │ and pre-warmed session queries│
├─────────────────────────┼──────────────┼───────────────────────────────┤
│ Interaction to Next     │ < 50ms       │ Uncontrolled React Hook Form, │
│ Paint (INP)             │              │ TanStack Query caching        │
├─────────────────────────┼──────────────┼───────────────────────────────┤
│ Cumulative Layout Shift │ 0.00         │ Exact-match skeleton loaders  │
│ (CLS)                   │              │ and reserved image dimensions │
└─────────────────────────┴──────────────┴───────────────────────────────┘
```

---

## 3. Accessibility (WCAG 2.1 AA) Standards

1. **Color Contrast**: All text elements maintain a minimum contrast ratio of $4.5:1$ against their background; large headers and active UI components maintain $\ge 3.0:1$.
2. **Color Independence**: Status indicators never rely on color alone. Statuses pair color with semantic icons (e.g. green circle $\checkmark$ for Available, red cross $\times$ for Discarded, amber triangle $\triangle$ for Quarantined).
3. **Keyboard Navigability**: Full keyboard operability using `Tab`, `Shift+Tab`, `Space`, `Enter`, and `Escape`.
4. **Focus Rings**: High-visibility focus indicators (`focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2`).
5. **Screen Reader Optimization**: Semantic HTML tags (`<header>`, `<main>`, `<nav>`, `<aside>`, `<table>`) with descriptive `aria-label` and `aria-live="polite"` on active queues.

---

## 4. Public SEO & Metadata

* **Page Titles**: Dynamic format: `"<Page Name> — Life Link Blood Operations Platform"`
* **Meta Descriptions**: Specific clinical summaries for public pages (`/about`, `/eligibility`, `/hospitals`).
* **Custom Error Views**: Branded, accessible `404 Not Found` and `403 Access Forbidden` pages with clear return navigation.
