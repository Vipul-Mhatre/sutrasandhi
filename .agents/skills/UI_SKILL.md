---
name: enterprise-ui-design-system
description: >-
  Comprehensive guide and design specification for building, styling, auditing, and refactoring
  user interfaces for enterprise fintech and regulatory compliance projects. Use this skill whenever
  an agent is tasked with creating or modifying UI layouts, web pages, components, CSS styles,
  Tailwind configurations, or design tokens to ensure strict alignment with enterprise visual
  identity, typography scale, color palette, component rules, and interaction patterns.
---

# Enterprise UI & Visual Design System Skill

This skill provides an authoritative, complete design system blueprint and actionable implementation guide for AI agents building frontend interfaces, pages, and components for mission-critical enterprise products.

All guidelines, token values, layouts, and component patterns herein are synthesized from the comprehensive **Enterprise UI & Visual Design System Audit**, establishing a battle-tested standard for high-trust corporate software.

---

## 1. Executive Summary & Brand Identity

### 1.1 Brand Domain & Purpose
This design system is tailored for enterprise software platforms serving mission-critical financial and compliance sectors:
* **Banking** (Core, Digital, Islamic Banking)
* **Capital Markets** (Trading, Asset Management, Custody)
* **Risk and Compliance** (AML, Financial Crime, Regulatory Reporting, GRC)
* **Insurance** (Life, General, Takaful)
* **Enterprise ERP** (Enterprise Resource Planning for regulated enterprises)

The UI must reflect an **enterprise, high-trust, contemporary, content-led, and proof-driven** aesthetic. It must never feel like an informal consumer app or a flashy experimental startup site.

### 1.2 Core Brand Attributes
1. **Professional and Dependable**: Clear structure, high contrast, WCAG AA compliance, subdued accents, and sober visual language suited for regulated industries.
2. **Global and Established**: Visual weight given to scale indicators (customer logos, analyst awards, footprint numbers, case studies).
3. **Modern but Restrained**: Clean sans-serif typography, generous whitespace, subtle card elevations, and controlled micro-interactions.
4. **Domain-Specific**: Clear entry points and distinct taxonomy for Banking, Capital Markets, Risk and Compliance, Insurance, and ERP.
5. **Outcome-Oriented**: Content hierarchy prioritizes transformational outcomes, operational efficiency, regulatory compliance, and verified ROI.

### 1.3 Scope and Confidence Matrix
When applying these design specifications, recognize the confidence level of each area:

| Area | Confidence Level | How AI Agents Must Use This Data |
| :--- | :--- | :--- |
| **Homepage sections and content types** | High | Base page structure, narrative arc, and component inventory directly on this audit. |
| **Brand tone and hierarchy** | High | Strictly follow enterprise tone, visual pacing, and information weighting. |
| **Product / industry navigation** | Medium–High | Standardize on the 5 core solution verticals with dropdown menus. |
| **Color palette values** | Provisional | Standardize on the audited palette below; verify against live tokens if available. |
| **Font family and weights** | Unverified / Recommended | Use contemporary neo-grotesque sans-serif (`Inter`, `system-ui`) with audited weights. |
| **Spacing, grid, radii, breakpoints** | Provisional | Use the mathematical 4px/8px token system specified below. |
| **Hover, animation, responsive states** | Unverified / Prescribed | Implement subtle transitions (150–200ms ease), reduced-motion support, and mobile drawers. |

---

## 2. Core Design Principles to Enforce

When building any interface or component, AI agents **must adhere to these 6 golden principles**:

1. **Proposition Above the Fold**: State the primary value proposition clearly in the hero. Never clutter the top screen with competing decorative graphics or secondary links.
2. **Rigid Visual Hierarchy**: Maintain an unmistakable scale: Display / Hero Statement > H1 Page Title > H2 Section Title > H3 Card Title > H4 Feature Title > Lead Copy > Body Text > Metadata / Eyebrows.
3. **Generous Whitespace & Section Rhythm**: Long pages must feel airy and composed. Rely on consistent vertical spacing (`64px`–`96px` section padding) and alternating background surfaces rather than aggressive borders or heavy drop-shadows.
4. **Rhythmic Alternation (Solution vs. Proof)**: Alternate solution feature grids with credibility blocks (client logos, key metrics, analyst recognition, customer testimonials, and case studies).
5. **Restrained Color Application**: Keep white and light neutral surfaces dominant (80%+). Use deep navy ink (`#12304A`) for typography and the signature brand teal (`#087E8B`) strictly for actionable CTAs, key focus states, and purposeful accents.
6. **Predictable and Accessible Actions**: Standardize card and button CTAs. Every interactive module must present an obvious next action with standard phrasing (e.g., *"Find out more"*, *"Read more"*, *"Learn about us"*).

---

## 3. Color System & Design Tokens

### 3.1 Color Palette Matrix

| Token Name | Provisional Hex | RGB Equivalent | Suggested Role / Usage |
| :--- | :--- | :--- | :--- |
| **Ink / Deep Navy** | `#12304A` | `rgb(18, 48, 74)` | Main headings, dark text emphasis, primary brand identity, dark panels/footers |
| **Primary Accent Teal** | `#087E8B` | `rgb(8, 126, 139)` | Primary CTAs, active links, selected states, key active icons, focus rings |
| **Bright Teal** | `#13A6A6` | `rgb(19, 166, 166)` | Small highlights, graphic accents, hover states, data emphasis |
| **Pale Aqua** | `#EAF5F5` | `rgb(234, 245, 245)` | Tinted callout boxes, badge pills, alternating section backgrounds |
| **Soft Mint** | `#F2F8F5` | `rgb(242, 248, 245)` | Subtle surface tint, secondary badge fill |
| **Body Text** | `#2B3440` | `rgb(43, 52, 64)` | Paragraphs, input text, table contents, general copy |
| **Muted Text** | `#697480` | `rgb(105, 116, 128)` | Metadata, captions, timestamps, category tags, secondary copy |
| **Border / Divider** | `#DCE3E8` | `rgb(220, 227, 232)` | Card outlines, dividing rules, input borders, table separators |
| **White Surface** | `#FFFFFF` | `rgb(255, 255, 255)` | Main page background, elevated card surfaces |
| **Soft Neutral** | `#F6F8FA` | `rgb(246, 248, 250)` | Alternate sections, quiet cards, table headers |

### 3.2 Color Implementation Rules
* **Surface Dominance**: White (`#FFFFFF`) and Soft Neutral (`#F6F8FA`) must form the background for at least 80% of the viewport. Do not flood large containers with saturated teal.
* **Contrast & Accessibility**: 
  * Ink Navy (`#12304A`) on White (`#FFFFFF`): Contrast ratio **12.4:1** (Passes WCAG AAA).
  * Primary Teal (`#087E8B`) on White (`#FFFFFF`): Contrast ratio **4.7:1** (Passes WCAG AA for normal text, AAA for large text).
  * White text on Primary Teal (`#087E8B`): Contrast ratio **4.7:1** (Passes WCAG AA for button text).
  * Never put Pale Aqua or Bright Teal text directly on white without adequate dark framing.
* **Section Separation**: Transition between sections using background color shifts (White `#FFFFFF` → Soft Neutral `#F6F8FA` → Pale Aqua `#EAF5F5`) and spacing rather than thick horizontal separator rules.

---

## 4. Typography Scale & Hierarchy

The system employs a clean, geometric/neo-grotesque sans-serif type system (e.g., `Inter`, `system-ui`, or modern corporate sans). AI agents must enforce strict sizing, weight, and line-height relationships.

### 4.1 Type Scale Specification

| Text Role | Suggested Desktop Size | Weight | Line Height | Letter Spacing | Typical Application |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero / Display** | `52px`–`68px` | `700`–`750` | `1.05`–`1.12` | `-0.02em` | Main landing-page promise, hero headline |
| **H1** | `42px`–`52px` | `700` | `1.10`–`1.18` | `-0.015em` | Page-level title, major solution landing title |
| **H2** | `32px`–`40px` | `650`–`700` | `1.15`–`1.25` | `-0.01em` | Major section title, case study / stats headline |
| **H3** | `22px`–`28px` | `600`–`700` | `1.20`–`1.30` | `0` | Card and subsection title, feature group title |
| **H4** | `18px`–`21px` | `600`–`650` | `1.25`–`1.35` | `0` | Small card titles, feature titles, modal headers |
| **Lead Paragraph** | `18px`–`20px` | `400`–`450` | `1.50`–`1.65` | `0` | Hero supporting copy, section introduction blurb |
| **Body** | `16px`–`18px` | `400` | `1.50`–`1.70` | `0` | Main paragraph text, descriptions, table contents |
| **Metadata** | `12px`–`14px` | `400`–`600` | `1.40`–`1.50` | `+0.04em` | Category, date, eyebrow, caption, status tags |
| **Navigation / Button**| `14px`–`16px` | `600` | `1.20`–`1.40` | `0` | Nav links, CTA labels, tab triggers |

### 4.2 Typography Rules for Implementation
1. **Line Length Measure**: Constrain body paragraphs to **55–80 characters per line** (`max-w-prose` or `max-width: 65ch`) to preserve reading comfort.
2. **Deliberate Line Breaks**: Use `<br className="hidden md:inline" />` or container constraints in hero copy to ensure titles break naturally and do not orphan single words.
3. **Consistent Casing**: Use **Sentence case** for headings and buttons (e.g., *"Transform your core banking operations"*, *"Find out more"*), reserving uppercase strictly for short metadata tags/eyebrows (e.g., `CASE STUDY`, `ANALYST REPORT`).
4. **Mobile Scaling**: At mobile breakpoints (`< 768px`), automatically scale down headings:
   * Hero Display: `36px`–`44px`
   * H1: `30px`–`36px`
   * H2: `24px`–`28px`
   * H3: `20px`–`22px`
5. **No Color Chaos**: Use size, weight, line-height, and margins to build hierarchy; do not color headings with multiple rainbow tints.

---

## 5. Layout, Grid, and Spacing Tokens

### 5.1 Container & Grid
* **Container Max-Width**: `1,160px` to `1,280px` (Implementation default: `1,200px` / `max-w-7xl`).
* **Desktop Side Gutters**: `32px` (range `24px`–`40px`), scaling down to `24px` on tablet and `20px` on mobile.
* **Column Grid Baseline**:
  * **Desktop (≥ 1024px)**: 12-column grid (`gap-6` or `gap-8`).
  * **Tablet (768px – 1023px)**: 8-column grid (`gap-6`).
  * **Mobile (< 768px)**: 4-column grid (`gap-4`), collapsing to 1 column for card collections.
* **Surface Bleed**: Background surfaces bleed full-width (`100vw`), while inner text containers strictly align to the shared grid.
* **Content-Driven Heights**: Prefer content-driven section heights over fixed heights that clip copy across breakpoints.

### 5.2 Spacing Scale

| Token | Suggested Value | Typical Role | Tailwind Equiv. |
| :--- | :--- | :--- | :--- |
| `space-1` | `4px` | Icon/text micro-gap | `gap-1`, `p-1` |
| `space-2` | `8px` | Compact inline spacing, chip padding | `gap-2`, `p-2` |
| `space-3` | `12px` | Small control gap, compact input padding | `gap-3`, `p-3` |
| `space-4` | `16px` | Standard component gap, default padding | `gap-4`, `p-4` |
| `space-6` | `24px` | Card internal padding or small grid gap | `gap-6`, `p-6` |
| `space-8` | `32px` | Card/grid gap, container horizontal padding | `gap-8`, `p-8` |
| `space-12` | `48px` | Subsection separation, header-to-grid margin | `my-12`, `py-12` |
| `space-16` | `64px` | Standard section vertical padding | `py-16` |
| `space-20` | `80px` | Large section transition | `py-20` |
| `space-24` | `96px` | Hero / major narrative transition | `py-24` |

### 5.3 Radii & Elevation Tokens
* `--radius-sm`: `6px` (`rounded-md`) — Form inputs, badges, small buttons.
* `--radius-md`: `12px` (`rounded-xl`) — Standard cards, modal dialogs, dropdown panels.
* `--radius-lg`: `20px` (`rounded-2xl` / `rounded-3xl`) — Featured banners, hero cards, promo panels.
* `--radius-full`: `9999px` (`rounded-full`) — Pill tags, circular avatar/icon containers.
* `--shadow-card`: `0 8px 24px rgba(18, 48, 74, 0.08)` — Clean enterprise elevation without muddy dark rings.
* `--shadow-card-hover`: `0 16px 36px rgba(18, 48, 74, 0.12)` — Subtle lift on hover.

---

## 6. Information Architecture & Recurring Sections

Enterprise web interfaces follow a deliberate 12-stage rhythm. AI agents generating complete landing pages or multi-section views must replicate this sequence:

```mermaid
flowchart TD
    A["1. Header and Navigation"] --> B["2. Hero / Main Proposition"]
    B --> C["3. Customer Trust Strip"]
    C --> D["4. Product / Industry Discovery"]
    D --> E["5. Key Statistics"]
    E --> F["6. Awards and Analyst Recognition"]
    F --> G["7. Featured Case Studies"]
    G --> H["8. Customer Testimonials"]
    H --> I["9. Culture / Company Story"]
    I --> J["10. Insights / Editorial Cards"]
    J --> K["11. Contact / Conversion Panel"]
    K --> L["12. Global Footer"]
```

### 6.1 Section Specifications

#### 1. Header and Navigation
* **Layout**: Sticky top navigation bar (`h-18` or `h-20`), white background with subtle border (`#DCE3E8`).
* **Content**: Brand wordmark/logo, grouped product/industry dropdowns, company/resources navigation, secondary portal link, and a conversion-oriented contact action button (*"Schedule a Demo"* or *"Contact Us"*).
* **Responsive**: Desktop mega-menu / dropdowns; mobile collapses to a full-screen or slide-over disclosure menu.

#### 2. Hero / Main Proposition
* **Layout**: Split 2-column hero or centered high-impact layout.
* **Content**: Prominent message (`52px`–`68px`), short supporting paragraph (`18px`–`20px`), and primary CTA pair. Imagery or abstract graphics must support the proposition rather than compete with it.

#### 3. Customer Trust Strip (Logo Wall)
* **Layout**: A row or smooth continuous carousel of prominent customer logos on Soft Neutral (`#F6F8FA`).
* **Treatment**: Preserve original logo proportions; use consistent optical height (`32px`–`40px`) instead of forcing every logo to the same width. Display in muted monochrome or subtle tint, shifting to full color on hover.

#### 4. Product / Industry Discovery
* **Layout**: 3-column card grid or structured 5-card layout.
* **Offerings**:
  1. *Banking* (Core, Digital, Islamic Banking)
  2. *Capital Markets* (Asset Management, Trading, Custody)
  3. *Risk and Compliance* (Financial Crime, AML, GRC)
  4. *Insurance* (Core Life, General, Takaful)
  5. *Enterprise ERP* (Regulated financial & enterprise operations)
* **Card Spec**: Each entry point features a clean domain icon, H3 title, short 2–3 line description, and consistent *"Find out more →"* action link.

#### 5. Key Statistics (Scale Metrics)
* **Layout**: 4-column metric grid on Pale Aqua (`#EAF5F5`) or Deep Navy (`#12304A`).
* **Content**: Large figures (`44px`–`56px`, bold) paired with concise labels—clients served (1,000+), years experience (25+), team size (2,500+), countries served (60+). Keep number and label visually distinct.

#### 6. Awards and Analyst Recognition
* **Layout**: Highlight grid or carousel displaying recognition from leading analyst firms (Gartner, Chartis, Forrester, IBS Intelligence).
* **Card Spec**: Analyst firm badge/logo, award category title, executive summary statement, and action link to view the full announcement or report.

#### 7. Case Studies
* **Layout**: 2-column or 3-column card grid highlighting verified enterprise customer achievements.
* **Card Spec**: Category/date metadata eyebrow, customer outcome headline, concise challenge/result statement, and *"Read more →"* link.

#### 8. Testimonials
* **Layout**: High-trust quote section with generous whitespace.
* **Content**: Pull-quote text (`22px`–`26px`), speaker name (`bold`), role/title, and financial institution brand logo.

#### 9. Culture / Company Story
* **Layout**: Split 50/50 section pairing real workplace/executive imagery with a concise brand statement.
* **Action**: Clear link or button: *"Learn about us →"*.

#### 10. Insights / Editorial Cards
* **Layout**: 3-column grid for thought leadership, whitepapers, industry news, and regulatory analysis.
* **Card Spec**: Consistent aspect ratio image, category pill badge, article headline (`H4`), publish date, reading time, and *"Read more →"* action.

#### 11. Contact / Conversion
* **Layout**: High-impact closing banner or interactive card on Deep Navy (`#12304A`) or Pale Aqua (`#EAF5F5`).
* **Content**: Compelling enterprise call to action, concise supporting copy, and clear primary CTA (*"Talk to an Expert"* or *"Schedule a Demo"*).

#### 12. Footer
* **Layout**: Multi-column directory on Deep Navy (`#12304A`) or clean Soft Neutral (`#F6F8FA`).
* **Content**: Grouped corporate, product, resource, social, and legal navigation columns with copyright notice and compliance links.

---

## 7. Component Specifications & Interaction States

### 7.1 Buttons and Links

#### Primary CTA (Solid Accent)
* **Background**: `#087E8B` (Primary Accent Teal)
* **Label**: White `#FFFFFF`, font-weight `600`, font-size `14px`–`16px`
* **Padding**: `12px 24px` (`py-3 px-6`), border-radius `--radius-sm: 6px`
* **Interaction States**:
  * *Default*: `background: #087E8B; color: #FFFFFF;`
  * *Hover*: `background: #066772; transform: translateY(-1px);`
  * *Active*: `background: #05535C; transform: translateY(0);`
  * *Focus-Visible*: `outline: 2px solid #087E8B; outline-offset: 3px;`
  * *Disabled*: `background: #DCE3E8; color: #697480; cursor: not-allowed;`

#### Secondary CTA (Outlined)
* **Background**: `transparent`
* **Border**: `1.5px solid #12304A` (or `#087E8B` on dark backgrounds)
* **Label**: `#12304A` (or `#FFFFFF` on dark), font-weight `600`
* **Hover**: `background: rgba(8, 126, 139, 0.06); border-color: #087E8B; color: #087E8B;`

#### Action Text Link
* **Format**: `[Action phrasing] →` (e.g., *"Find out more →"*, *"Read more →"*, *"Learn about us →"*)
* **Color**: `#087E8B`, font-weight `600`
* **Hover**: Arrow slides 4px right (`transition: transform 0.2s ease`).

### 7.2 Cards
* **Padding**: Consistent `24px` (`p-6`) or `32px` (`p-8`) across a row.
* **Surface**: White surface `#FFFFFF` with 1px border `#DCE3E8`.
* **Hover Effect**: Subtle elevation (`--shadow-card-hover: 0 16px 36px rgba(18, 48, 74, 0.12)`), `transform: translateY(-4px)`, and border highlight `#13A6A6`.
* **Reduced Motion**: Respect `@media (prefers-reduced-motion: reduce)` by disabling transforms.
* **Accessible Click Target**: If the entire card is clickable, use a stretched link overlay on the primary title link; never nest multiple unrelated buttons inside one anchor.

### 7.3 Navigation, Forms, and Carousels
* **Dropdowns**: Must support keyboard navigation (Escape to close, Tab/Arrow keys) and click/tap—not hover alone.
* **Form Inputs**: Visible labels above inputs, 44px touch height, clear `#087E8B` focus ring with offset, and inline error messages in accessible red (`#D32F2F`).
* **Carousels**: Provide explicit previous/next buttons and accessible ARIA labels. Never autoplay aggressively without a pause control.

---

## 8. Imagery, Iconography, and Decorative Graphics

1. **Enterprise Imagery**: Select purposeful photography related to financial services, modern business operations, diverse technology professionals, and digital transformation. Avoid generic, smiling-into-camera stock photos.
2. **Iconography**: Use a single consistent icon set (e.g., Lucide, Feather, or Heroicons outline) with uniform 1.5px–2px stroke weight and optical size (20px or 24px).
3. **Decorative Graphics**: Abstract technology vectors, subtle mesh gradients, or geometric gridlines may be used for texture, but must never obscure text readability.
4. **Partner and Customer Logos**: Maintain original brand proportions; do not stretch, compress, or recolor third-party marks unless the design reference specifies a uniform monochrome treatment.

---

## 9. Implementation Code Scaffolding

### 9.1 CSS Custom Properties (`design-tokens.css`)

```css
:root {
  /* Audited Enterprise Brand Palette */
  --color-ink: #12304A;
  --color-brand: #087E8B;
  --color-brand-bright: #13A6A6;
  --color-brand-dark: #066772;
  --color-surface-tint: #EAF5F5;
  --color-surface-mint: #F2F8F5;
  --color-text: #2B3440;
  --color-muted: #697480;
  --color-border: #DCE3E8;
  --color-surface: #FFFFFF;
  --color-surface-soft: #F6F8FA;

  /* Layout */
  --container-max: 1200px;
  --gutter-desktop: 32px;
  --gutter-tablet: 24px;
  --gutter-mobile: 20px;

  /* Spacing Scale */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --space-12: 48px;
  --space-16: 64px;
  --space-20: 80px;
  --space-24: 96px;

  /* Shape and Depth */
  --radius-sm: 6px;
  --radius-md: 12px;
  --radius-lg: 20px;
  --radius-full: 9999px;
  --shadow-card: 0 8px 24px rgba(18, 48, 74, 0.08);
  --shadow-card-hover: 0 16px 36px rgba(18, 48, 74, 0.12);

  /* Typography */
  --font-family-base: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}
```

### 9.2 Tailwind CSS Configuration Extension

```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        brand: {
          ink: '#12304A',
          teal: '#087E8B',
          'teal-bright': '#13A6A6',
          'teal-dark': '#066772',
          aqua: '#EAF5F5',
          mint: '#F2F8F5',
          body: '#2B3440',
          muted: '#697480',
          border: '#DCE3E8',
          surface: '#FFFFFF',
          neutral: '#F6F8FA',
        },
      },
      maxWidth: {
        'container': '1200px',
      },
      borderRadius: {
        'ui-sm': '6px',
        'ui-md': '12px',
        'ui-lg': '20px',
      },
      boxShadow: {
        'ui-card': '0 8px 24px rgba(18, 48, 74, 0.08)',
        'ui-card-hover': '0 16px 36px rgba(18, 48, 74, 0.12)',
      },
    },
  },
};
```

---

## 10. Live DevTools Verification Workflow

When verifying or upgrading provisional tokens against live production deployments:

1. Open the target application or staging environment in Chrome and press `F12` to open DevTools.
2. Use the element picker to select the hero heading. In **Computed**, record `font-family`, `font-size`, `font-weight`, `line-height`, `letter-spacing`, `color`, and `margins`.
3. Repeat for body text, navigation links, primary button, card heading, metadata, and footer text.
4. Open **Network**, filter by **Font**, reload the page, and note the loaded `.woff`/`.woff2` files. Check CSS `@font-face` declarations to identify the exact family and loaded weights.
5. In **Elements / Styles**, look for CSS custom properties (variables beginning with `--color`, `--brand`, `--spacing`, or `--font`). Record values and where applied.
6. Use the **Box Model** panel to measure container width, section padding, card gap, button height, border radius, and image dimensions.
7. Capture full-page screenshots at desktop (`1440px`), tablet (`834px`), and mobile (`390px`) widths. Compare identical viewports when evaluating differences.
8. Test dropdowns, CTA hover/focus, carousels, accordions, form validation, and mobile navigation; record interaction states separately from static layout.
9. Replace provisional tokens with verified values, then re-validate WCAG contrast and keyboard accessibility.

---

## 11. AI Agent Visual QA Checklist

Before presenting or finalizing any generated UI code, the AI agent must verify all 10 items:

- [ ] **1. Visual Hierarchy**: Hero message, section titles (`H2`), and card titles (`H3`) match the specified type scale and weight hierarchy.
- [ ] **2. Container & Gutters**: Header height, content container (`1,160px`–`1,280px`), and side gutters (`32px` desktop, `20px` mobile) are measured and respected.
- [ ] **3. Font Family & Weights**: Sans-serif family is cleanly applied with distinct weights (700 for headings, 600 for CTAs/subtitles, 400 for body).
- [ ] **4. Color Calibration**: Dominant white/neutral surfaces; ink navy for text; teal strictly reserved for interactive affordances and focused highlights.
- [ ] **5. Section Rhythm & Order**: Section order, background transitions (`#FFFFFF` → `#F6F8FA` → `#EAF5F5`), and vertical spacing (`64px`–`96px`) match the architecture.
- [ ] **6. Card Uniformity**: Card widths, internal padding (`24px`–`32px`), image aspect ratios, and action link placement are aligned across rows.
- [ ] **7. Multi-Viewport Responsiveness**: Desktop (12 cols), tablet (8 cols), and mobile (single column) reviewed independently; no horizontal overflow.
- [ ] **8. Complete Interaction States**: Hover, active, focus-visible, disabled, error, and loading states are defined and styled.
- [ ] **9. Accessibility & Contrast**: Text contrast meets WCAG AA (minimum 4.5:1), keyboard focus rings are visible, and reduced-motion preferences are respected.
- [ ] **10. Imagery & Brand Assets**: Enterprise financial theme maintained; customer and partner logos preserve exact aspect ratios without distortion.

---

## 12. References & Source Context

* **Staging / Indexed Architecture Reference**: Product categories, customer proof, awards, statistics, case studies, testimonials, culture, and insights.
* **Target Portal Reference**: Live web application reference for final browser-based style verification.
* **Domain Overview Dossier**: Core sector context across Banking, Capital Markets, Insurance, Risk/Compliance, and ERP.
* **Source Document**: Enterprise UI & Visual Design System Audit Specification
