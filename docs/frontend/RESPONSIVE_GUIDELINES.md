# Life Link — Responsive & Mobile Ergonomics Guidelines

> **Document Type**: Responsive Design & Touch Ergonomics Specification  
> **Status**: APPROVED RESPONSIVE SPECIFICATION  
> **Rule**: Mobile is a first-class operational tier, not a shrunken desktop viewport.

---

## 1. Viewport Breakpoints Scale

```css
/* Tailwind CSS Breakpoints */
sm: 640px;   /* Mobile landscape / Small tablets */
md: 768px;   /* Tablets / iPads (Portrait) */
lg: 1024px;  /* Laptops / Desktops */
xl: 1280px;  /* Large Desktop Displays */
2xl: 1536px; /* High-Resolution Workstations */
```

---

## 2. Layout Strategy by Viewport Class

```
┌────────────────────────────────────────────────────────────────────────┐
│                     RESPONSIVE LAYOUT MATRIX                           │
├─────────────────┬──────────────────────┬───────────────────────────────┤
│ Viewport Class  │ Navigation Paradigm  │ Data Presentation             │
├─────────────────┼──────────────────────┼───────────────────────────────┤
│ Desktop         │ • Persistent sidebar │ • Dense multi-column tables   │
│ (>= 1024px)     │ • Global top bar     │ • Side-by-side split panes    │
│                 │ • Command HUD (`⌘K`) │ • 3-4 column metric grids     │
├─────────────────┼──────────────────────┼───────────────────────────────┤
│ Tablet          │ • Collapsible drawer │ • 2-column adaptive grids     │
│ (768px-1023px)  │ • Top context bar    │ • Tabular lists with tap-to-  │
│                 │ • Quick-action menu  │   inspect slide-over drawer   │
├─────────────────┼──────────────────────┼───────────────────────────────┤
│ Mobile          │ • Bottom action bar  │ • Adaptive Card Stacks        │
│ (< 768px)       │ • Sticky top header  │ • Swipeable Vaul sheets       │
│                 │ • Slide-out drawer   │ • Sticky bottom action bar    │
└─────────────────┴──────────────────────┴───────────────────────────────┘
```

---

## 3. Data Presentation: Tables vs. Adaptive Card Stacks

### The Table-to-Card Rule:
On viewports $< 768\text{px}$, wide tabular data grids (which cause horizontal overflow and cognitive fatigue) **automatically transform into structured, touch-friendly card stacks**:

```
Desktop (> 768px):
┌───────────┬──────────────┬──────────────┬──────────────┬──────────────┐
│ Unit Code │ Blood Group  │ Component    │ Expiry Date  │ Status       │
├───────────┼──────────────┼──────────────┼──────────────┼──────────────┤
│ UN-08832  │ O- (Rh-Neg)  │ Packed RBC   │ 2026-09-24   │ [Available]  │
└───────────┴──────────────┴──────────────┴──────────────┴──────────────┘

Mobile (< 768px):
┌───────────────────────────────────────────────────────────────────────┐
│ 🩸 UN-08832                       [ O- ]                 [Available] │
│ Packed Red Blood Cells (PRBC)                                         │
│ ⏳ Expires in 28 days (2026-09-24)                      [ Inspect → ] │
└───────────────────────────────────────────────────────────────────────┘
```

---

## 4. Touch Target & Ergonomics Invariants

1. **Minimum Touch Target**: All clickable buttons, pills, toggles, and table action anchors must have a minimum bounding box of $44\times 44\text{px}$.
2. **Thumb-Zone Placement**: Primary workflow actions (e.g. **"Confirm Screening"**, **"Authorize Allocation"**, **"Submit Requisition"**) are anchored to the bottom sticky action bar on mobile screens.
3. **Form Inputs**: Numeric vitals inputs (BP, Hb, Weight, Pulse) trigger the native numeric keypad (`inputMode="decimal"` or `inputMode="numeric"`).
