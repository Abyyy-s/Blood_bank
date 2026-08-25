# Life Link — Design System Specification
### Clinical Tokens, Component Library & Visual Foundations

> **Document Type**: Design System & Component Library Specification  
> **Status**: **LOCKED (HUMAN APPROVED 1A–6A)**  
> **Canonical Source**: [`docs/frontend/FINAL_ART_DIRECTION.md`](./FINAL_ART_DIRECTION.md)  
> **Integrations**: Tailwind CSS v4, shadcn/ui, Radix UI Primitives, Lucide React

---

## 1. Locked Design Tokens & CSS Custom Properties

```css
/* Base Design Tokens — The Chromatic Isolation Model (Human Approved) */
:root {
  /* Brand Biological Accents */
  --primary: 354 79% 44%;             /* #C9182B - Oxygenated Arterial Crimson */
  --primary-foreground: 0 0% 100%;
  --primary-hover: 354 82% 38%;
  
  /* Clinical Surfaces (Dark Mode Default / The Vitreous Capillary) */
  --background: 198 31% 6%;           /* #0B1215 - Deep Sterile Quartz Slate */
  --foreground: 210 40% 96%;          /* #F1F5F9 - High-Contrast Laser White Text */
  --card: 202 33% 10%;                /* #111C22 - Chamber Panel Surface */
  --card-foreground: 210 40% 96%;
  --muted: 202 30% 17%;               /* #1E2E38 - Structural Hairline Frame */
  --muted-foreground: 215 20% 65%;    /* #94A3B8 - Caliper Secondary Text */
  
  /* Clinical Semantic Status Tokens (Strictly Isolated) */
  --status-available: 161 94% 30%;    /* #059669 - Optical Laser Emerald (TTI Cleared / Released) */
  --status-quarantine: 37 92% 43%;    /* #D48806 - Serum Golden Amber (Quarantine / Platelets) */
  --status-reserved: 25 95% 53%;      /* #EA580C - Allocation Current Lock */
  --status-discard: 354 79% 44%;      /* #C9182B - Discard Quarantine / Thermal Breach */
  --status-cryo: 201 96% 40%;         /* #0284C7 - Cryo Cobalt (FFP / Cold-Chain Sensor) */
  
  /* Structural Tokens */
  --border: 202 30% 17%;              /* #1E2E38 - 1px Etched Titanium Caliper Line */
  --input: 202 30% 17%;
  --ring: 354 79% 44%;                /* #C9182B - Focus Ring */
  --radius: 0.375rem;                 /* 6px Crisp Precision Corner Radius */
}

/* Clinical Light Mode (Secondary Theme for High-Key Medical Records) */
.light {
  --background: 210 40% 98%;          /* #F8FAFC - Alabaster Paper */
  --foreground: 222 47% 11%;          /* #0F172A - Surgical Charcoal Text */
  --card: 0 0% 100%;                  /* #FFFFFF - Pure White Surface */
  --card-foreground: 222 47% 11%;
  --muted: 210 40% 96%;
  --muted-foreground: 215 16% 47%;
  --border: 214 32% 91%;              /* #E2E8F0 - Light Caliper Border */
}
```

---

## 2. Core UI Component Inventory

All components are built upon **shadcn/ui** and **Radix UI** headless primitives:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        COMPONENT LIBRARY MAP                           │
├─────────────────┬──────────────────────┬───────────────────────────────┤
│ Component       │ Underlying Primitive │ Clinical Use & Behavior       │
├─────────────────┼──────────────────────┼───────────────────────────────┤
│ `Button`        │ HTML Button / Radix  │ Variants: primary, outline,   │
│                 │                      │ destructive, ghost, link.     │
├─────────────────┼──────────────────────┼───────────────────────────────┤
│ `Badge`         │ Radix / Tailwind     │ Status indicators (Available, │
│                 │                      │ Quarantined, Reserved).       │
├─────────────────┼──────────────────────┼───────────────────────────────┤
│ `Dialog`        │ Radix Dialog         │ Centered modal on desktop for │
│                 │                      │ confirmation & actions.       │
├─────────────────┼──────────────────────┼───────────────────────────────┤
│ `Drawer`        │ Vaul Drawer          │ Touch-friendly bottom sheet   │
│                 │                      │ for mobile action drawers.    │
├─────────────────┼──────────────────────┼───────────────────────────────┤
│ `Select`        │ Radix Select         │ Accessible dropdown for Blood │
│                 │                      │ Groups & Component Types.     │
├─────────────────┼──────────────────────┼───────────────────────────────┤
│ `Tabs`          │ Radix Tabs           │ Filter tabs & workspace mode  │
│                 │                      │ selectors with spring sliding.│
├─────────────────┼──────────────────────┼───────────────────────────────┤
│ `Tooltip`       │ Radix Tooltip        │ Non-intrusive metadata helper │
│                 │                      │ for clinical abbreviations.   │
├─────────────────┼──────────────────────┼───────────────────────────────┤
│ `Sonner`        │ Sonner Toaster       │ Top-right / bottom-center     │
│                 │                      │ mutation toasts.              │
└─────────────────┴──────────────────────┴───────────────────────────────┘
```

---

## 3. Specialized Clinical Domain Components

### 1. `<BloodGroupPill />`
* **Props**: `group: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-"`, `status?: "healthy" | "normal" | "low" | "critical"`, `size?: "sm" | "md" | "lg"`.
* **Visual**: Monospace font, high-contrast border, color-coded health dot.

### 2. `<CirculationRadialGauge />`
* **Props**: `inventoryBreakdown: Array<{ group: string, available: number, reserved: number }>`.
* **Visual**: Circular SVG visualization displaying the 8 blood groups around a central total circulating units counter.

### 3. `<VitalsTargetBand />`
* **Props**: `label: string, value: number, min: number, max: number, unit: string`.
* **Visual**: Real-time bounded horizontal slider showing whether systolic BP, diastolic BP, or hemoglobin falls within the clinical qualification window.

### 4. `<TTIClearanceBadge />`
* **Props**: `overallStatus: "Passed" | "Failed" | "Pending"`, `tests: { hiv, hbv, hcv, syphilis, malaria }`.
* **Visual**: Shield badge with checkmarks/crosses for each pathogen test.

### 5. `<ExpiryCountdownTag />`
* **Props**: `expiryDate: string`.
* **Visual**: Calculates remaining shelf life and displays a countdown tag (e.g. `"3 days left"`) with color-coded urgency (Emerald $\to$ Amber $\to$ Ruby).

### 6. `<ColdChainComplianceIndicator />`
* **Props**: `transitMinutes: number, temperatureC: number, sealIntact: boolean, componentType: string`.
* **Visual**: Automatic green/red safety badge evaluating $\le 30\text{ mins}$, $1.0\text{--}6.0^\circ\text{C}$, and seal integrity.

### 7. `<AuditDiffViewer />`
* **Props**: `beforeState: Record<string, any>, afterState: Record<string, any>`.
* **Visual**: Side-by-side visual diff highlighter showing exactly which fields changed during an audit event.
