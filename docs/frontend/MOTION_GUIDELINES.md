# Life Link — Motion & Interaction Animation Guidelines

> **Document Type**: UI Motion System, Micro-Interactions & Spring Physics Specification  
> **Status**: APPROVED MOTION GUIDELINES  
> **Primary Engine**: Motion (Framer Motion v12)

---

## 1. Motion Philosophy: "Purposeful State Continuity"

In clinical software, motion is not decoration; it is **spatial feedback and state confirmation**:
1. **Never Interfere with Urgency**: Animations must never delay or block a critical clinical action (e.g. clicking "Authorize Trauma Allocation" must execute immediately without waiting for a 1-second entrance animation).
2. **Communicate Physical Transitions**: Blood units moving from `Quarantined` $\to$ `Available` or requisitions moving from `Approved` $\to$ `Allocated` animate along a clear spatial trajectory.
3. **Respect Reduced Motion**: If the user has `prefers-reduced-motion: reduce` enabled in their OS/browser, all spring physics and sliding transitions immediately collapse to zero-duration opacity cuts.

---

## 2. Spring Physics Tokens

```typescript
// src/lib/motion.ts
export const springTokens = {
  // Standard UI dialogs, drawers, and tabs
  standard: {
    type: "spring",
    stiffness: 380,
    damping: 30,
    mass: 1,
  },
  // Snappy micro-interactions (buttons, badges, pills)
  snappy: {
    type: "spring",
    stiffness: 500,
    damping: 35,
    mass: 0.8,
  },
  // Smooth page and card transitions
  gentle: {
    type: "spring",
    stiffness: 280,
    damping: 28,
    mass: 1.2,
  },
};
```

---

## 3. Core Transition Patterns

### A. Modal & Bottom Drawer Sheet Transitions
```tsx
// Vaul / Dialog Motion Variants
export const sheetVariants = {
  hidden: { y: "100%", opacity: 0 },
  visible: { y: 0, opacity: 1, transition: springTokens.standard },
  exit: { y: "100%", opacity: 0, transition: { duration: 0.2, ease: "easeIn" } },
};
```

### B. Layout Morphing (`layoutId`)
* When switching between workspace views or active tabs, a background pill indicator uses `layoutId="activeWorkspaceTab"` to slide smoothly beneath the active item without re-rendering the surrounding container.

### C. Validation Error Feedback
* When a form is submitted with out-of-bounds vitals (e.g. BP 170/110), the invalid input field executes a subtle 4px horizontal shake (`x: [0, -4, 4, -4, 4, 0]`, duration `0.3s`) and illuminates in warning amber/ruby.

### D. Status Pill Color Morph
* When an item changes status (e.g. TTI Passed), the badge background and border color transition smoothly over `250ms` using hardware-accelerated CSS color-mix transitions.

---

## 4. `prefers-reduced-motion` Global Integration

```tsx
import { useReducedMotion } from "motion/react";

export function useAccessibleMotion(variants: Record<string, any>) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return {
      hidden: { opacity: 0 },
      visible: { opacity: 1, transition: { duration: 0.01 } },
      exit: { opacity: 0, transition: { duration: 0.01 } },
    };
  }

  return variants;
}
```
