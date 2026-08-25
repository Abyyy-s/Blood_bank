# Anti-Vibecode Ruleset for Life Link
### Mandatory Engineering & Design Rules to Eliminate Generic AI Patterns

> **Source**: [Anti-Vibecode Ruleset](https://app.notion.com/p/Anti-Vibecode-Ruleset-3c7a6f36dcfc80edbb12db527f1f3b24)  
> **Status**: MANDATORY INVARIANT FOR ALL FRONTEND WORK  
> **Core Instruction**: You are designing/coding a real product page, not a template demo. Before writing any code, commit to specific choices for palette, type, and layout that come from THIS brief's subject matter — not from what's statistically common in AI-generated sites. The following 30 patterns are banned by default. Each one has a rule and a required alternative. If you're about to reach for one, stop and pick the alternative instead.

---

## The 30 Banned Patterns & Required Alternatives

### 1. Harsh Gradients
* **Banned**: Saturated two-color diagonal gradients on backgrounds or buttons.
* **Required Alternative**: Use a single flat color, a subtle 2–4% tonal shift, or a texture drawn from the subject (grain, paper, fabric) instead.

### 2. Default Lucide / Generic Icon Sets
* **Banned**: Do not use the Lucide/Feather/Heroicons default icon set reflexively on everything.
* **Required Alternative**: Either draw custom simple SVG marks that reference the subject (e.g. custom blood drop, test vial, temperature sensor, barcode glyphs), use no icons where text is clearer, or use a single icon family with real personality and clinical specificity.

### 3. Purple Gradient Backgrounds
* **Banned**: Purple-to-blue or purple-to-pink gradient hero backgrounds are banned outright, regardless of brand.
* **Required Alternative**: Derive background tones from real clinical environments, physiological fluids, and sterile laboratory surfaces (deep surgical navy, sterile off-white, slate).

### 4. Rainbow / Multi-Color Accent Chips
* **Banned**: No rainbow-gradient badges, chips, or borders.
* **Required Alternative**: Use single-color semantic tokens tied directly to biological reality (e.g., Arterial Red, Venous Blue, Platelet Amber, Clearance Green).

### 5. Drop Shadows on Everything
* **Banned**: Applying drop shadows to every card, button, and container by default.
* **Required Alternative**: Use shadow only on one intentional elevated element (e.g. a sticky nav or a modal), relying on 1px flat structural borders for surface separation.

### 6. "3 Feature Cards in a Row" Default Section Shape
* **Banned**: Reflexively laying out benefits as three identical icon-over-heading-over-paragraph cards.
* **Required Alternative**: Vary the number, rhythm, and layout structure to fit real content and actual workflow steps (e.g. sequential 4-stage clinical timeline, split-pane inspector).

### 7. Emoji Used as Icons
* **Banned**: No 🚀✨💡 standing in for iconography or bullet points.
* **Required Alternative**: Use real typographic labels, specialized SVG domain marks, or clean bullet formatting.

### 8. Glassmorphism (Blurred Translucent Panels)
* **Banned**: No `backdrop-filter: blur()` panels floating over gradients.
* **Required Alternative**: Solid, high-contrast, fully opaque clinical surfaces with clear 1px borders meeting WCAG 2.1 AA contrast.

### 9. Em Dashes Everywhere in Copy
* **Banned**: Overusing "—" in every second sentence.
* **Required Alternative**: Vary punctuation naturally; write concise, direct, active-voice clinical sentences.

### 10. Inter / Geist / Space Grotesk as the Default Reflex Font
* **Banned**: Defaulting to the standard AI triumvirate (Inter/Geist/Space Grotesk) without subject-specific justification.
* **Required Alternative**: Pick typefaces deliberately for this subject. Pair a distinct clinical/editorial typeface (e.g. Plus Jakarta Sans, IBM Plex Sans, Outfit, DM Sans, Instrument Sans) with an authoritative monospace font (e.g. JetBrains Mono, Fira Code) for serialized numbers and vitals.

### 11. Colored Left Stripe on Cards
* **Banned**: No `border-left: 4px solid [accent]` as a generic "this card is important" signal.
* **Required Alternative**: Use semantic badges, distinct typography, or full-card structural hierarchy.

### 12. Fake Testimonials
* **Banned**: Never invent quotes attributed to fictional customers with stock-photo headshots.
* **Required Alternative**: If real customer quotes do not exist, replace the section with verified clinical standards, regulatory compliance citations, or workflow transparency demonstrations.

### 13. Reflexive Bento Grids
* **Banned**: Defaulting to an irregular multi-cell "bento" grid simply because it is trendy.
* **Required Alternative**: Use grids only when displaying genuinely modular, heterogeneous clinical data that benefits from at-a-glance scanning.

### 14. Terminal / Code-Window Chrome
* **Banned**: No fake macOS traffic-light terminal window as a decorative container unless the product is literally a developer CLI tool.
* **Required Alternative**: Display actual clinical interfaces, real serialized barcodes, or physiological vitals monitors.

### 15. "It's not X, it's Y" Copy Crutch
* **Banned**: Ban this exact rhetorical trope in headlines and body copy.
* **Required Alternative**: State clearly and directly what Life Link does, how it works, and why it matters.

### 16. Checkmark Bullet Lists
* **Banned**: Using ✓ green checkmarks for every list item.
* **Required Alternative**: Use plain typographic bullets, numerals only where order is real, or domain-specific markers.

### 17. Three Pricing Tiers (Basic / Pro / Enterprise)
* **Banned**: Defaulting to exactly three SaaS tiers with one highlighted as "Most Popular" when not applicable.
* **Required Alternative**: Model actual hospital partnership, blood-bank licensing, or community donation access structures.

### 18. No Real Product Demos / Imagery
* **Banned**: Shipping pages with only abstract blobs or wireframe shapes standing in for the product.
* **Required Alternative**: Show the real, functional interface — real donor vitals forms, real TTI test toggles, real FIFO unit parcel barcodes.

### 19. Soft / Uniform Corner Radius Everywhere
* **Banned**: Applying `border-radius: 12px` to every single button, card, input, and badge.
* **Required Alternative**: Vary radii intentionally; use sharper, cleaner corners (e.g. 4–6px) where clinical precision is required.

### 20. Purple-and-Black "AI Tech" Palette
* **Banned**: Defaulting to purple-on-black as a shortcut for "modern/premium".
* **Required Alternative**: Derive the palette from the subject's real-world materials: deep surgical navy, clean sterile white, arterial crimson, and venous blue.

### 21. Skeleton Loaders as Static Decoration
* **Banned**: Adding shimmering skeleton placeholders to static marketing pages that have no real async data fetching.
* **Required Alternative**: Render real content immediately; reserve skeleton loaders strictly for live asynchronous data queries.

### 22. Radial Gradient "Orbs"
* **Banned**: Blurred glowing radial gradient circles floating behind hero text.
* **Required Alternative**: Clean, deliberate visual elements: mathematical SVG blood circulation diagrams, interactive status monitors, or high-contrast typography.

### 23. Dot-Grid Background Patterns
* **Banned**: Faint dot-matrix background textures as a default "modern SaaS" tell.
* **Required Alternative**: Clean solid backgrounds or subtle structural 1px grid guides.

### 24. Sparkle / Star Icons (✨) for "AI" or "New"
* **Banned**: Using ✨ sparkle glyphs as generic magic/AI signifiers.
* **Required Alternative**: Label automated systems precisely (e.g. "Deterministic FIFO Engine", "Automated Cooldown Verification").

### 25. Animated Arrows on Hover (→ Sliding Right)
* **Banned**: Adding an auto-sliding right arrow to every single button and link.
* **Required Alternative**: Rely on crisp background tonal shifts, border color changes, or subtle tactile presses.

### 26. Missing Terms of Service
* **Banned**: Omitting legal and operational terms when an application handles real accounts.
* **Required Alternative**: Include clearly labeled Terms of Service in navigation and footers.

### 27. Missing Privacy Policy
* **Banned**: Omitting privacy and medical data handling policies.
* **Required Alternative**: Include explicit privacy policy links detailing medical record confidentiality and HIPAA/clinical data protections.

### 28. Generic Hover Animations on Every Element
* **Banned**: Scattering `transform: scale(1.05)` or arbitrary hover lifts across every card.
* **Required Alternative**: Pick ONE orchestrated signature motion moment (e.g. a smooth layout transition or live circulation pulse) and keep operational controls stable.

### 29. Neon-on-Dark Aesthetics
* **Banned**: Neon pink/green accents on near-black backgrounds.
* **Required Alternative**: Calibrated, authoritative clinical tones with high legibility in well-lit hospital environments.

### 30. Generic Pastel Palette
* **Banned**: Baby blue, blush pink, mint, and butter yellow used interchangeably without justification.
* **Required Alternative**: Every color must trace back to something real in the domain (blood oxygenation levels, temperature safety zones, laboratory clearance states).

---

## The 6-Step Process Rule (Execute Before Writing Any Frontend Code)

```
┌────────────────────────────────────────────────────────────────────────┐
│               6-STEP PRE-IMPLEMENTATION PROCESS RULE                   │
├──────┬─────────────────────────┬───────────────────────────────────────┤
│ Step │ Action                  │ Life Link Specification               │
├──────┼─────────────────────────┼───────────────────────────────────────┤
│ 1    │ State Subject & One Job │ Life Link is a mission-critical blood │
│      │                         │ operations platform; its job is safe, │
│      │                         │ deterministic, traceable blood flow.  │
├──────┼─────────────────────────┼───────────────────────────────────────┤
│ 2    │ Propose Justified Hexes │ • Arterial Crimson: #c92b3e (Oxygenated)│
│      │ (4–6 Domain Colors)     │ • Venous Blue: #2b7a9e (FFP/Plasma)   │
│      │                         │ • Surgical Navy: #061b24 (Deep base)  │
│      │                         │ • Platelet Amber: #d97706 (Quarantine)│
│      │                         │ • Clearance Emerald: #16a34a (TTI Pass)│
├──────┼─────────────────────────┼───────────────────────────────────────┤
│ 3    │ Propose Justified Type  │ • Primary/Display: Plus Jakarta Sans /│
│      │ (Non-Inter/Geist)       │   DM Sans (High-legibility clinical)  │
│      │                         │ • Monospace: JetBrains Mono (Barcodes)│
├──────┼─────────────────────────┼───────────────────────────────────────┤
│ 4    │ Sketch Layout in ASCII  │ Draft ASCII layout before coding.     │
├──────┼─────────────────────────┼───────────────────────────────────────┤
│ 5    │ Check Against 30 Rules  │ Audit plan against all 30 rules above.│
├──────┼─────────────────────────┼───────────────────────────────────────┤
│ 6    │ Code Implementation     │ Only then write the component code.   │
└──────┴─────────────────────────┴───────────────────────────────────────┘
```
