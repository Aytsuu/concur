# Graphite — Design System

Version: 1.0.0
UI Library: shadcn/ui
Component Library: Base UI
Styling: Tailwind CSS v4
Framework: React / Next.js
Design Direction: Minimalist, content-first, dark-first
Reference: Threads by Meta

---

## 1. Overview

Graphite is a minimalist design system inspired by the
content-first design philosophy of Threads.

The system prioritizes readability, simplicity, visual
consistency, efficient interaction, and accessibility.

shadcn/ui provides the foundational component primitives.
The application owns and customizes their source code to
establish a consistent visual identity.

### Design principles

1. Content over decoration.
2. Typography over excessive visual embellishment.
3. Restrained use of color.
4. Subtle surfaces and borders over heavy shadows.
5. Consistent spacing and component dimensions.
6. Intentional, understandable interaction states.
7. Progressive disclosure of complex functionality.
8. Responsive and accessible by default.

### Visual identity

The interface should feel:

- Calm
- Modern
- Compact
- Unobtrusive
- Approachable
- Content-focused
- Premium without unnecessary decoration

Do not reproduce Threads branding, proprietary icons, or
its complete interface composition.

Establish an independent identity through graphite
surfaces, a restrained teal accent, consistent geometric
shapes, and product-specific navigation patterns.

---

## 2. Reference Design Analysis

The following observations are derived from desktop
screenshots of Threads in dark mode.

### 2.1 Color characteristics

| Element | Observed color |
|---|---|
| Main background | #101010 |
| Dialog background | #181818 |
| Elevated panels | #1E1E1E |
| Active surfaces and dividers | Approximately #2C2C2C |
| Primary text | Off-white |
| Secondary text | Neutral gray |
| Primary action background | #FFFFFF |
| Dimmed canvas behind dialogs | Approximately #050505 |

These are screenshot-derived values, not official
Meta design tokens.

### 2.2 Typography characteristics

- Neutral, platform-like sans-serif typography.
- Approximately 15px body text.
- Approximately 15px semibold author labels.
- Approximately 20px page headings.
- Smaller, subdued metadata and timestamps.
- Minimal decorative typography.
- Hierarchy is primarily communicated through font
  weight and semantic color rather than dramatic
  differences in font size.

The exact source typeface cannot be determined from
screenshots alone.

Inter is selected as the application typeface because
of its legibility, versatility, and predictable
cross-platform rendering.

### 2.3 Composition characteristics

- Narrow, readable content regions.
- Generous negative space outside primary content.
- Repeated content rows separated by thin dividers.
- Compact navigation labels paired with outline icons.
- Secondary actions receive less visual emphasis.
- Elevation is communicated by surface color.
- Dialogs isolate focused tasks from surrounding content.
- Images and user-generated content provide much of the
  visual variety.

### 2.4 Principles to adopt

- Low visual noise.
- Consistent typographic rhythm.
- Limited color palette.
- Compact, reusable controls.
- Clear alignment.
- Minimal component ornamentation.
- Predictable hierarchy.

---

## 3. shadcn/ui Foundation

### 3.1 Preset configuration

Preset name: Graphite
Preset code: b48

Preset URL:
https://ui.shadcn.com/create?preset=b48

| Setting | Value |
|---|---|
| Component library | Base UI |
| Visual style | Nova |
| Base color | Neutral |
| Theme | Neutral |
| Chart color | Neutral |
| Body font | Inter |
| Heading font | Inter |
| Icon library | Lucide |
| Radius | Large |
| Menu color | Default / Solid |
| Menu accent | Subtle |
| Button cursor | Pointer for enabled buttons and button roles |

Nova is selected for its compact component structure
and reduced padding.

The preset is only the starting point. The following
design tokens and component specifications take
precedence over the generated defaults. The shared `packages/ui`
package owns the shadcn configuration, components, and styles for
both applications. The preset-generated pointer rule applies to
enabled buttons and elements with `role="button"`.

### 3.2 Installation

For an existing Next.js repository without shadcn:

```bash
npx shadcn@latest init --preset b48 --base base
```

For a completely new Next.js project:

```bash
pnpm dlx shadcn@latest init --preset b48 --template next --pointer
```

For a repository where shadcn is already installed:

```bash
npx shadcn@latest apply --preset b48
```

Applying a full preset can change existing component
source code. Commit current changes before applying.

To update only the theme without reinstalling
components:

```bash
npx shadcn@latest apply --preset b48 --only theme
```

To apply only the fonts:

```bash
npx shadcn@latest apply --preset b48 --only font
```

Inspect the preset with:

```bash
npx shadcn@latest preset decode b48
```

### 3.3 Component installation

Install components incrementally according to product
requirements.

Core components:

```bash
npx shadcn@latest add button input textarea label
npx shadcn@latest add card avatar badge separator
npx shadcn@latest add dialog alert-dialog sheet
npx shadcn@latest add popover dropdown-menu tooltip
npx shadcn@latest add tabs sidebar command
npx shadcn@latest add skeleton sonner scroll-area
npx shadcn@latest add checkbox radio-group switch
npx shadcn@latest add select progress
```

Do not install every available component unless
required by the application.

Preserve the generated component library and existing
accessible interaction primitives.

Do not mix Radix and Base UI component APIs
indiscriminately.

---

## 4. Color System

### 4.1 Color philosophy

The interface must be predominantly monochromatic.

Use neutral graphite surfaces for the dark theme, with
clear separation between the canvas, cards, and overlays.

The brand accent is a desaturated teal. It must not
overpower the content.

Reserve saturated colors for semantic communication.

### 4.2 Dark theme palette

| Token | Value | Purpose |
|---|---|---|
| Background | #101010 | Main application canvas |
| Foreground | #F5F5F5 | Primary text |
| Card | #151515 | Grouped content surfaces |
| Popover | #1C1C1C | Floating menus and dialogs |
| Primary | #E8EFF0 | High-priority actions |
| Primary foreground | #172022 | Text on primary actions |
| Secondary | #1E1E1E | Supporting controls |
| Muted | #222222 | Subdued backgrounds |
| Muted foreground | #A0A7AC | Supporting text |
| Subtle foreground | #8C959C | Metadata and tertiary text |
| Accent | #2F2F2F | Hover and active surfaces |
| Border | #303030 | Dividers and panel outlines |
| Input | Same as border | Interactive control boundaries |
| Ring | #92C7BE | Keyboard focus indicator |
| Brand | #92C7BE | Restrained brand emphasis |
| Destructive | #FF3040 | Errors and destructive actions |
| Success | #82CDA4 | Successful operations |
| Warning | #E5C07B | Warnings and pending states |

### 4.3 Light theme palette

| Token | Value |
|---|---|
| Background | #F7F8F8 |
| Foreground | #1D2628 |
| Card | #FFFFFF |
| Popover | #FFFFFF |
| Primary | #243638 |
| Primary foreground | #FFFFFF |
| Secondary | #E9EEEE |
| Muted | #EEF1F1 |
| Muted foreground | #59666B |
| Subtle foreground | #647176 |
| Accent | #E4ECEB |
| Border | #D8DFE0 |
| Input | Same as border |
| Ring | #286C60 |
| Brand | #286C60 |
| Destructive | #B42335 |
| Success | #24734D |
| Warning | #835B16 |

### 4.4 Semantic color rules

- Use foreground for primary information.
- Use muted-foreground for secondary information.
- Use subtle-foreground for metadata.
- Use primary for the most important action.
- Use brand for links, focus indicators, small accents,
  and product-specific identity.
- Use destructive only for errors and destructive
  operations.
- Do not communicate status using color alone.
- Avoid hardcoded color values in feature components.

Correct:

```tsx
<div className="bg-card text-card-foreground border-border">
  Content
</div>
```

Avoid:

```tsx
<div className="bg-[#1B1E20] text-white border-gray-800">
  Content
</div>
```

### 4.5 CSS implementation

File: `packages/ui/src/styles/globals.css`

After initializing shadcn, replace the corresponding
generated theme variables with the following values.

Preserve generated imports, chart tokens, font
configuration, and existing Tailwind theme mappings.

```css
:root {
  color-scheme: light;

  --background: #f7f8f8;
  --foreground: #1d2628;

  --card: #ffffff;
  --card-foreground: #1d2628;

  --popover: #ffffff;
  --popover-foreground: #1d2628;

  --primary: #243638;
  --primary-foreground: #ffffff;

  --secondary: #e9eeee;
  --secondary-foreground: #1d2628;

  --muted: #eef1f1;
  --muted-foreground: #59666b;

  --accent: #e4eceb;
  --accent-foreground: #1d2628;

  --destructive: #b42335;
  --destructive-foreground: #ffffff;

  --border: #d8dfe0;
  --input: var(--border);
  --ring: #286c60;

  --brand: #286c60;
  --brand-foreground: #ffffff;
  --subtle-foreground: #647176;

  --success: #24734d;
  --warning: #835b16;

  --overlay: rgb(0 0 0 / 48%);

  --sidebar: #f0f3f3;

  --radius: 0.75rem;
}

@media (prefers-color-scheme: dark) {
 :root {
  color-scheme: dark;

  --background: #101010;
  --foreground: #f5f5f5;

  --card: #151515;
  --card-foreground: var(--foreground);

  --popover: #1c1c1c;
  --popover-foreground: var(--foreground);

  --primary: #e8eff0;
  --primary-foreground: #172022;

  --secondary: #1e1e1e;
  --secondary-foreground: var(--foreground);

  --muted: #222222;
  --muted-foreground: #a0a7ac;

  --accent: #2f2f2f;
  --accent-foreground: var(--foreground);

  --destructive: #ff3040;
  --destructive-foreground: #211416;

  --border: #303030;
  --input: var(--border);
  --ring: #92c7be;

  --brand: #92c7be;
  --brand-foreground: #172022;
  --subtle-foreground: #8c959c;

  --success: #82cda4;
  --warning: #e5c07b;

  --overlay: rgb(0 0 0 / 64%);

  --sidebar: #17191b;
 }
}

:root {
  --sidebar-foreground: var(--foreground);

  --sidebar-primary: var(--primary);
  --sidebar-primary-foreground: var(--primary-foreground);

  --sidebar-accent: var(--accent);
  --sidebar-accent-foreground: var(--accent-foreground);

  --sidebar-border: var(--border);
  --sidebar-ring: var(--ring);
}
```

Expose the additional custom tokens through Tailwind v4.
Merge these into the generated `@theme inline` block.

```css
@theme inline {
  --color-brand: var(--brand);
  --color-brand-foreground: var(--brand-foreground);
  --color-subtle-foreground: var(--subtle-foreground);

  --color-success: var(--success);
  --color-warning: var(--warning);
  --color-overlay: var(--overlay);

  --color-destructive-foreground:
    var(--destructive-foreground);
}
```

Standard shadcn tokens must retain their existing
Tailwind mappings.

Use the new semantic utilities as follows:

```tsx
<span className="text-brand">Connected</span>

<span className="text-subtle-foreground">
  Updated recently
</span>

<span className="text-success">Completed</span>
```

### 4.6 Dark mode

Follow the operating system preference using `prefers-color-scheme`.
The shared stylesheet provides both palettes; do not add an in-app
theme selector or persist a separate appearance preference.

Use the shared `--border` token for card and control outlines;
`--input` references it in both themes. Preserve checked and error
indicators. Inputs and textareas have no additional focus outline or
background; other controls retain their visible focus indicators.

---

## 5. Typography

### 5.1 Typeface

Primary typeface: Inter

The same family must be used for:

- Headings
- Body copy
- Navigation
- Forms
- Dialogs
- Buttons
- Metadata

Fallback stack:

```css
font-family:
  Inter,
  -apple-system,
  BlinkMacSystemFont,
  "Segoe UI",
  Roboto,
  Helvetica,
  Arial,
  sans-serif;
```

Use the Inter font integration generated by the
shadcn preset. For Next.js, prefer `next/font` to
load and self-host the font.

Do not install or load Inter twice.

Use a monospace font only for code, technical
identifiers, and data requiring fixed-width characters.

### 5.2 Font weights

| Token | Weight | Usage |
|---|---:|---|
| Regular | 400 | Body text, descriptions |
| Medium | 500 | Navigation, buttons, controls |
| Semibold | 600 | Titles, labels, emphasized content |
| Bold | 700 | High-level headings, important metrics |

Avoid unnecessary use of bold text.

Hierarchy should remain understandable even when
the content is displayed entirely in grayscale.

### 5.3 Typographical hierarchy

| Role | Size | Line height | Weight | Tracking |
|---|---:|---:|---:|---:|
| Display | 32px | 40px | 700 | -0.025em |
| Page title | 24px | 32px | 600 | -0.02em |
| Section heading | 20px | 28px | 600 | -0.015em |
| Card heading | 16px | 24px | 600 | -0.01em |
| Content emphasis | 15px | 22px | 600 | Normal |
| Body | 15px | 22px | 400 | Normal |
| UI label | 14px | 20px | 500 | Normal |
| Secondary body | 14px | 20px | 400 | Normal |
| Metadata | 13px | 18px | 400 | Normal |
| Caption | 12px | 16px | 400 | Normal |

Use the display size sparingly, primarily on onboarding
screens and product-level landing views.

Application screens should primarily use the 12px to
24px hierarchy.

### 5.4 Typography utilities

Create a small set of semantic typography utilities.

File: `styles/typography.css`

Import this file through the global Tailwind stylesheet.

```css
@utility type-display {
  font-size: 2rem;
  line-height: 1.25;
  font-weight: 700;
  letter-spacing: -0.025em;
}

@utility type-page {
  font-size: 1.5rem;
  line-height: 1.3333;
  font-weight: 600;
  letter-spacing: -0.02em;
}

@utility type-section {
  font-size: 1.25rem;
  line-height: 1.4;
  font-weight: 600;
  letter-spacing: -0.015em;
}

@utility type-card {
  font-size: 1rem;
  line-height: 1.5;
  font-weight: 600;
  letter-spacing: -0.01em;
}

@utility type-body {
  font-size: 0.9375rem;
  line-height: 1.4667;
  font-weight: 400;
}

@utility type-label {
  font-size: 0.875rem;
  line-height: 1.4286;
  font-weight: 500;
}

@utility type-meta {
  font-size: 0.8125rem;
  line-height: 1.3846;
  font-weight: 400;
}

@utility type-caption {
  font-size: 0.75rem;
  line-height: 1.3333;
  font-weight: 400;
}
```

Example:

```tsx
<h1 className="type-page">Workspace</h1>

<h2 className="type-section">Recent activity</h2>

<p className="type-body">
  View your latest updates.
</p>

<span className="type-meta text-muted-foreground">
  Updated 5 minutes ago
</span>
```

### 5.5 Global typography

```css
@layer base {
  body {
    @apply bg-background text-foreground font-sans;
    font-size: 0.9375rem;
    line-height: 1.4667;
  }
}
```

Do not apply universal heading sizes directly to every
heading element. Use semantic headings with the
appropriate typography utility.

### 5.6 Typography rules

- Use sentence case for buttons and headings.
- Avoid excessive uppercase text.
- Maintain comfortable line lengths of approximately
  45–80 characters for reading-oriented content.
- Use tabular numerals for metrics and statistics.
- Allow wrapping of long words and user-generated text.
- Avoid low-contrast text for essential information.
- Use 16px form input text on mobile to reduce
  unwanted browser zoom behavior.
- Respect browser zoom and user font-size preferences.

---

## 6. Spacing System

Use a 4px-based spacing scale.

| Token | Value | Tailwind |
|---|---:|---|
| 2XS | 4px | 1 |
| XS | 8px | 2 |
| SM | 12px | 3 |
| MD | 16px | 4 |
| LG | 20px | 5 |
| XL | 24px | 6 |
| 2XL | 32px | 8 |
| 3XL | 40px | 10 |
| 4XL | 48px | 12 |
| 5XL | 64px | 16 |

### Recommended spacing

| Context | Spacing |
|---|---:|
| Icon and label | 8px |
| Metadata inline elements | 6–8px |
| Related content elements | 8–12px |
| Form label and field | 8px |
| Form field groups | 16px |
| Content row padding | 16px |
| Card padding | 16–20px |
| Dialog padding | 24px |
| Separate page sections | 24–32px |
| Desktop page gutters | 24–32px |
| Mobile page gutters | 16px |

### Rules

- Avoid excessive default card padding.
- Use alignment and whitespace before adding borders.
- Related information must be visually grouped.
- Prefer `gap-*` over scattered individual margins.
- Never use arbitrary spacing values without a
  documented component-specific reason.

---

## 7. Shape and Border System

### 7.1 Radius

Base radius:

```css
--radius: 0.75rem;
```

Use the generated shadcn radius scale.

| Component | Recommended radius |
|---|---|
| Button | rounded-lg |
| Icon button | rounded-md |
| Input | rounded-lg by default; rounded-full with `variant="rounded"` |
| Textarea | rounded-lg |
| Badge | rounded-md or rounded-full |
| Card | rounded-xl |
| Dialog | rounded-2xl |
| Popover | rounded-xl |
| Dropdown menu | rounded-xl |
| Media attachment | rounded-xl |
| Avatar | rounded-full |
| Switch | rounded-full |

Pill shapes should be reserved for badges, switches,
avatars, and intentionally pill-shaped controls.

Do not make every component pill-shaped.

### 7.2 Borders

- Default border thickness: 1px.
- Use border-border for content and panel boundaries.
- Use border-input for interactive controls; it references the same
  border token as cards in both themes.
- Use horizontal separators between related rows.
- Avoid redundant borders surrounding nested elements.

### 7.3 Elevation

| Level | Usage | Treatment |
|---|---|---|
| 0 | Canvas | bg-background |
| 1 | Grouped content | bg-card |
| 2 | Floating menus | bg-popover |
| 3 | Dialogs | bg-popover + overlay |

Normal content cards should not have visible shadows.

Use subtle shadows only when required to distinguish
floating elements from surrounding content.

No heavy glows or ornamental drop shadows.

---

## 8. Iconography

### 8.1 Icon library

Use Lucide as the single default icon library.

Import individual icons to preserve tree-shaking.

```tsx
import {
  Search,
  Settings,
  Ellipsis,
  Plus,
  Bookmark,
  MessageCircle
} from "lucide-react";
```

### 8.2 Icon dimensions

| Role | Size |
|---|---:|
| Inline metadata | 14px |
| Form icon | 16px |
| Small action | 18px |
| Standard navigation | 20px |
| Primary control | 20–24px |
| Empty state | 32–40px |

Standard stroke width: 1.75–2px.

### 8.3 Icon rules

- Prefer outline icons.
- Use consistent icon sizes within each component.
- Do not use emojis as standard interface icons.
- Filled icons may indicate selected or toggled states.
- Icon-only controls must have accessible labels.
- Tooltips should explain unfamiliar actions.
- Decorative icons must be hidden from screen readers
  when nearby text already communicates their meaning.

Example:

```tsx
<Button
  variant="ghost"
  size="icon"
  aria-label="More options"
  className="size-10"
>
  <Ellipsis
    className="size-5"
    strokeWidth={1.75}
    aria-hidden="true"
  />
</Button>
```

---

## 9. Component Design Specifications

### 9.1 Button

Source: `packages/ui/src/components/button.tsx`

Enabled buttons use `cursor: pointer` by default. Disabled buttons
do not receive the global pointer cursor.

Retain the generated button abstraction and its
variant system.

Customize the variants instead of manually styling
every button at its call site.

#### Variants

| Variant | Visual treatment |
|---|---|
| Default | High-contrast primary fill |
| Secondary | Subtle graphite fill |
| Outline | Transparent fill with visible border |
| Ghost | Transparent with hover surface |
| Destructive | Semantic error fill or outline |
| Link | Brand-colored text with underline on hover |

#### Dimensions

| Size | Height | Horizontal padding |
|---|---:|---:|
| Small | 32px | 12px |
| Default | 40px | 16px |
| Large | 44px | 20px |
| Icon | 40px | N/A |

Button typography:

- Font size: 14px.
- Font weight: 500 or 600.
- Icon size: 16–18px.
- Icon gap: 8px.

Example class recipes:

```tsx
const buttonStyles = {
  base: `
    inline-flex items-center justify-center gap-2
    rounded-lg whitespace-nowrap
    text-sm font-medium
    transition-colors duration-150
    focus-visible:outline-none
    focus-visible:ring-2
    focus-visible:ring-ring
    focus-visible:ring-offset-2
    focus-visible:ring-offset-background
    disabled:pointer-events-none
    disabled:opacity-50
  `,

  primary: `
    bg-primary text-primary-foreground
    hover:bg-primary/90
  `,

  secondary: `
    bg-secondary text-secondary-foreground
    hover:bg-accent
  `,

  outline: `
    border border-input bg-transparent
    hover:bg-accent hover:text-accent-foreground
  `,

  ghost: `
    bg-transparent
    hover:bg-accent hover:text-accent-foreground
  `,

  destructive: `
    bg-destructive text-destructive-foreground
    hover:bg-destructive/90
  `
};
```

Merge these design intentions into the generated
variant definitions. Do not replace accessible
component behavior with a styling-only element.

#### Interaction rules

- Only one dominant primary action per action group.
- Loading buttons should preserve their width.
- Prevent duplicate submissions while loading.
- Disabled controls must be visually distinguishable.
- Maintain visible keyboard focus.

---

### 9.2 Input

Source: `packages/ui/src/components/input.tsx`

Visual specifications:

- Default height: 40px.
- Horizontal padding: 12px.
- Font size: 14px desktop, 16px mobile.
- Radius: rounded-lg.
- Rounded variant: `variant="rounded"` uses a fully rounded outline.
- Border: 1px solid input token.
- Background: transparent.
- Placeholder: muted-foreground.
- Focus: no additional outline or background.
- Error: destructive border and error message.

Recommended class recipe:

```tsx
className="
  h-10 w-full rounded-lg
  border border-input
  bg-transparent px-3
  text-base md:text-sm
  placeholder:text-muted-foreground
  focus-visible:outline-none
  aria-invalid:border-destructive
  disabled:opacity-50
"
```

Always provide a visible label or an accessible name.

Placeholder text must not substitute for a field label.

Use `<Input variant="rounded" />` for a fully rounded input. The
default and rounded variants share all other interaction states.

---

### 9.3 Search

Foundation:

- Input
- Button
- Popover
- Command
- Dialog

Search inputs may use a soft background surface
without additional decorative elements.

Structure:

- Search icon.
- Search input.
- Optional keyboard shortcut.
- Clear action when a query exists.

Use a `Command` component for searchable lists
and application-level search.

Recommended keyboard shortcut:

Ctrl/Cmd + K

Search results must support keyboard navigation,
loading states, no-results states, and error states.

---

### 9.4 Textarea

Source: `packages/ui/src/components/textarea.tsx`

- Font size: 15px desktop, 16px mobile.
- Minimum height: 96px.
- Padding: 12px.
- Radius: rounded-lg.
- Comfortable line height.
- The fully rounded input variant does not apply to textareas.
- Focus: no additional outline or background.
- Vertical resizing or auto-resizing where appropriate.

For embedded editors, the textarea may have no
individual border if its parent container supplies a
clearly identifiable boundary and a visible focus state.

Provide character counts only where limits exist.

---

### 9.5 Card

Source: `components/ui/card.tsx`

Cards represent genuinely grouped information.

Default visual treatment:

```tsx
className="
  rounded-xl border border-border
  bg-card text-card-foreground
  shadow-none
"
```

Card anatomy:

- Optional header.
- Primary title.
- Supporting description.
- Content region.
- Optional footer actions.

Recommended spacing:

- Padding: 16–20px.
- Title and description gap: 4px.
- Header and content gap: 16px.
- Footer gap: 12px.

Do not wrap every page element inside a card.

Use a continuous surface with separators for
collection-based views.

---

### 9.6 Content Item

Custom component:
`components/patterns/content-item.tsx`

Use for:

- Activity items
- Messages
- Project updates
- Discussion entries
- Notifications

Recommended anatomy:

1. Identity or category indicator.
2. Primary content heading.
3. Supporting metadata.
4. Content body.
5. Optional attachments.
6. Contextual actions.

Visual specifications:

- Padding: 16–20px.
- Identity icon or avatar: 36–40px.
- Heading: type-card or semibold type-body.
- Body: type-body.
- Metadata: type-meta.
- Action controls: ghost or outline buttons.
- Media radius: rounded-xl.

Use an application-specific arrangement of metadata
and actions rather than reproducing a social
platform's exact component composition.

---

### 9.7 Avatar

Source: `components/ui/avatar.tsx`

| Variant | Size |
|---|---:|
| Extra small | 24px |
| Small | 32px |
| Default | 40px |
| Large | 48px |
| Profile | 80–96px |

Rules:

- Circular shape.
- Object-fit cover.
- Initials when no image is available.
- Muted background for fallback avatars.
- Loading failures must retain the fallback.
- Use meaningful alternative text when the image
  communicates identity not present elsewhere.

For avatars of AI agents, applications, workspaces,
or integrations, use rounded-square identifiers when
appropriate to distinguish them from people.

---

### 9.8 Badge

Source: `components/ui/badge.tsx`

Use badges for concise categorical or semantic
information.

Types:

- Default
- Secondary
- Outline
- Brand
- Success
- Warning
- Destructive

Visual specifications:

- Font size: 12px.
- Font weight: 500.
- Horizontal padding: 6–8px.
- Vertical padding: 2–4px.
- Minimal borders and visual emphasis.

Prefer tinted low-emphasis surfaces or outlines
instead of saturated solid backgrounds.

Do not use badges for long descriptions.

---

### 9.9 Navigation and Sidebar

Source: `components/ui/sidebar.tsx`

Use a product-specific navigation structure.

Desktop sidebar:

- Width: approximately 224–256px.
- Navigation row height: 40px.
- Icon size: 20px.
- Icon-label gap: 10px.
- Navigation label: 14px, medium.
- Group label: 12px, muted.
- Group spacing: 24px.

Interaction states:

| State | Treatment |
|---|---|
| Default | Transparent |
| Hover | bg-accent |
| Active | bg-sidebar-accent + brand indicator |
| Disabled | Reduced emphasis |
| Focus | Visible focus ring |

Use a narrow brand-colored indicator or another
product-specific selection treatment for the
active navigation destination.

Use `aria-current="page"` for the current route.

The sidebar should collapse or become a Sheet on
smaller viewports.

Do not reuse Threads-specific navigation labels
unless genuinely required by product functionality.

---

### 9.10 Tabs

Source: `components/ui/tabs.tsx`

Preferred default style:

- Minimal surface.
- Underlined active tab.
- Inactive tabs use muted-foreground.
- Active tab uses foreground and brand indicator.
- Font size: 14px.
- Font weight: 500.
- Minimum tab height: 40px.

Use segmented filled tabs only when switching between
closely related modes or filters.

Tabs must retain keyboard navigation.

Use actual links rather than tabs when navigating
between independent pages.

---

### 9.11 Separator

Source: `components/ui/separator.tsx`

- Thickness: 1px.
- Color: border token.
- No shadows.
- No decorative gradients.

Use for:

- Collection rows.
- Form groups.
- Menu groups.
- Dialog sections.
- Settings sections.

Avoid a separator when whitespace alone is sufficient.

---

### 9.12 Dialog

Source: `components/ui/dialog.tsx`

Visual specifications:

- Background: bg-popover.
- Border: 1px solid border-border.
- Radius: rounded-2xl.
- Padding: 24px.
- Width: responsive.
- Standard maximum width: 480px.
- Large maximum width: 640px or 720px.
- Overlay: bg-overlay.
- No excessive blur effects.

Dialog anatomy:

1. Title.
2. Optional description.
3. Main content.
4. Footer actions.
5. Close control.

Typography:

- Title: 18–20px, semibold.
- Description: 14px, muted-foreground.
- Body: 15px.

Behavior:

- Trap keyboard focus.
- Restore focus to the invoking control.
- Support Escape when safe.
- Prevent accidental loss of unsaved changes.
- Keep long content scrollable.
- Keep footer actions accessible.

Use AlertDialog for destructive or consequential
confirmation workflows.

---

### 9.13 Sheet

Source: `components/ui/sheet.tsx`

Use sheets for:

- Mobile navigation.
- Filters.
- Contextual details.
- Inspector panels.
- Secondary settings.

Desktop contextual sheets:

- Width: approximately 360–440px.
- Background: bg-popover.
- Border separating the sheet from the main view.
- Padding: 20–24px.

On mobile, sheets must respect viewport dimensions
and device safe-area insets.

---

### 9.14 Dropdown Menu and Popover

Sources:

- `components/ui/dropdown-menu.tsx`
- `components/ui/popover.tsx`

Visual specifications:

- Minimum menu width: approximately 180px.
- Background: bg-popover.
- Border: border-border.
- Radius: rounded-xl.
- Outer padding: 4–6px.
- Item height: 36–40px.
- Item font size: 14px.
- Icon size: 16–18px.

Rules:

- Hover and keyboard-highlighted items use accent.
- Group related actions.
- Separate destructive actions from normal actions.
- Use semantic destructive text.
- Preserve keyboard navigation and dismissal.
- Do not rely on hover-only access.

Use DropdownMenu for actions.

Use Popover for interactive contextual content,
filters, and compact selection interfaces.

---

### 9.15 Tooltip

Source: `components/ui/tooltip.tsx`

- Font size: 12px.
- Compact padding.
- High-contrast background and foreground.
- Small or medium radius.
- Delay: approximately 300ms.

Use for:

- Unfamiliar icon-only actions.
- Truncated text.
- Short supplementary information.

Do not place critical instructions exclusively
inside a tooltip.

---

### 9.16 Checkbox, Radio Group, and Switch

Use the generated accessible primitives.

Checkbox:

- Approximately 18px visual control.
- Associated visible label.
- Selected state uses primary or brand.

Radio group:

- Use for mutually exclusive choices.
- Include labels and optional descriptions.

Switch:

- Use for persistent binary settings.
- Make the selected state visually distinguishable.
- Provide an accessible setting name.
- Do not use a switch for a one-time action.

Ensure the surrounding clickable label provides
an adequate interaction target.

---

### 9.17 Toast

Source: `components/ui/sonner.tsx`

Use toasts for concise operation feedback.

Variants:

- Success
- Error
- Warning
- Information

Visual treatment:

- bg-popover.
- border-border.
- Rounded-xl.
- Minimal shadow.
- Title at 14px, medium or semibold.
- Description at 13px.

Rules:

- Success notifications may dismiss automatically.
- Critical errors must remain discoverable.
- Use inline errors for field validation.
- Avoid stacking unnecessary notifications.
- Do not use toasts as the only indication of a
  consequential failure.

---

### 9.18 Skeleton

Source: `components/ui/skeleton.tsx`

Skeletons must closely match the structure of the
eventual content.

- Background: muted.
- No bright shimmer.
- Subtle optional pulsing.
- Preserve the expected content dimensions.
- Avoid unnecessary layout shifts.

Disable decorative loading animations when reduced
motion is requested.

---

### 9.19 Empty State

Custom component:
`components/patterns/empty-state.tsx`

Anatomy:

- Optional outline icon.
- Short heading.
- Helpful explanation.
- Optional primary action.

Typography:

- Heading: 18px, semibold.
- Description: 14px, muted-foreground.

Use generous whitespace, not oversized illustrations.

Distinguish between:

- No content yet.
- No search results.
- No permission.
- Failed data retrieval.
- Disconnected integration.

Each state must communicate the appropriate next step.

---

## 10. Layout System

### 10.1 Application shell

The application shell should establish an independent
layout while retaining the reference's content-first
visual philosophy.

Recommended structure:

```text
Application Shell
|
+-- Global Header
|   +-- Product identity
|   +-- Global search
|   +-- Account and workspace controls
|
+-- Main Layout
    |
    +-- Navigation
    |
    +-- Primary Workspace
        +-- Page Header
        +-- Contextual Toolbar
        +-- Primary Content
        +-- Optional Context Sheet
```

Use a full-width global header with product-specific
workspace navigation.

Contextual secondary information may appear in a
responsive inspector panel or Sheet instead of a
permanently displayed three-column social feed.

### 10.2 Layout dimensions

| Element | Recommended value |
|---|---:|
| Global header height | 56–64px |
| Desktop navigation width | 224–256px |
| Reading content width | 680–760px |
| General workspace width | 960–1280px |
| Desktop contextual panel | 320–400px |
| Desktop gutter | 24–32px |
| Mobile gutter | 16px |

Do not constrain dashboards, tables, and other
data-intensive views to the reading-content width.

### 10.3 Responsive strategy

| Breakpoint | Behavior |
|---|---|
| Below 640px | Single-column layout, mobile navigation |
| 640–1023px | Flexible content, collapsible navigation |
| 1024–1279px | Desktop navigation and workspace |
| 1280px and above | Optional contextual desktop panel |

Use CSS Grid and Flexbox rather than JavaScript-based
layout calculations when possible.

All flexible content containers should support:

- min-w-0
- Long text wrapping
- Responsive media
- Dynamic content height

Avoid horizontal document overflow.

---

## 11. Motion and Interaction

### 11.1 Motion system

| Interaction | Duration |
|---|---:|
| Hover | 120–150ms |
| Focus/state transition | 150ms |
| Dropdown/popover | 150–200ms |
| Dialog entrance | 180–220ms |
| Sheet transition | 200–250ms |

Prefer:

- Opacity transitions.
- Color transitions.
- Small translations where appropriate.

Avoid:

- Bounce-heavy animations.
- Excessive scaling.
- Layout animations for routine interactions.
- Decorative motion that competes with content.
- Animating every element when entering a page.

Honor `prefers-reduced-motion`.

### 11.2 Interaction states

Every interactive component must define:

- Default
- Hover
- Focus
- Active or pressed
- Selected
- Disabled
- Loading
- Error, where applicable

Use color, shape, accessible state attributes,
and clear feedback together.

Keep visible focus indicators on interactive controls other than
inputs and textareas, which intentionally have no additional focus
outline or background.

---

## 12. Accessibility

Target WCAG 2.2 Level AA.

### Requirements

- Normal text contrast of at least 4.5:1.
- Large text contrast of at least 3:1.
- Relevant interactive boundaries and state indicators
  should meet applicable 3:1 non-text contrast criteria.
- Visible keyboard focus.
- Keyboard-accessible controls.
- Accessible names for icon-only actions.
- Semantic HTML and heading hierarchy.
- Meaningful form labels and error messages.
- Appropriate dialog focus management.
- Screen-reader-compatible status notifications.
- Support for 200% browser zoom.
- Responsive reflow at narrow viewport widths.
- Reduced motion support.

Current exception: inputs and textareas have no visible keyboard-focus
indicator. This falls short of the visible focus accessibility target.

### Target dimensions

- Desktop controls: generally 36–40px or larger.
- Mobile controls: prefer at least 44×44px.
- Small visual icons may exist within larger hit areas.

The shared border token is intentionally subtle and also
defines input outlines. Where a control needs a stronger
boundary to be identifiable, provide another accessible
visual cue and verify its non-text contrast.

Never interpret a muted appearance as permission
to make important information difficult to read.

---

## 13. Recommended Project Structure

```text
project/
|
+-- app/
|   +-- globals.css
|   +-- layout.tsx
|   +-- (workspace)/
|       +-- layout.tsx
|       +-- page.tsx
|
+-- components/
|   +-- ui/
|   |   +-- button.tsx
|   |   +-- input.tsx
|   |   +-- textarea.tsx
|   |   +-- card.tsx
|   |   +-- avatar.tsx
|   |   +-- badge.tsx
|   |   +-- dialog.tsx
|   |   +-- alert-dialog.tsx
|   |   +-- sheet.tsx
|   |   +-- dropdown-menu.tsx
|   |   +-- popover.tsx
|   |   +-- tooltip.tsx
|   |   +-- tabs.tsx
|   |   +-- sidebar.tsx
|   |   +-- separator.tsx
|   |   +-- skeleton.tsx
|   |   +-- sonner.tsx
|   |   +-- command.tsx
|   |
|   +-- layout/
|   |   +-- app-shell.tsx
|   |   +-- app-header.tsx
|   |   +-- app-sidebar.tsx
|   |   +-- mobile-navigation.tsx
|   |   +-- page-header.tsx
|   |   +-- workspace-container.tsx
|   |
|   +-- patterns/
|   |   +-- content-item.tsx
|   |   +-- content-list.tsx
|   |   +-- action-toolbar.tsx
|   |   +-- search-field.tsx
|   |   +-- empty-state.tsx
|   |   +-- error-state.tsx
|   |   +-- loading-state.tsx
|   |   +-- confirm-dialog.tsx
|   |
+-- styles/
|   +-- typography.css
|
+-- lib/
|   +-- utils.ts
|
+-- tests/
|   +-- accessibility/
|   +-- visual/
|
+-- components.json
+-- DESIGN.md
```

Adapt this structure to the existing repository.

Do not move existing feature modules merely to match
the example folder tree.

### Component ownership

`components/ui/`

Contains low-level shadcn-based components.
These components must remain generic and independent
of business logic.

`components/layout/`

Contains application shell and structural components.

`components/patterns/`

Contains reusable compositions of UI primitives.

Feature-specific components should remain within
their respective application feature modules. Shared primitives and
tokens live in `packages/ui` and are used by both applications. The
web app?s `/design-system` route previews them in development only.

### Dependency direction

```text
Feature Components
        |
        v
Layout and Patterns
        |
        v
shadcn UI Primitives
        |
        v
Design Tokens / Typography
```

UI primitives must not depend on feature-specific
components or business logic.

---

## 14. Customization Strategy

### Level 1 — Global tokens

Modify global design tokens to establish:

- Colors.
- Font family.
- Radius.
- Surface hierarchy.
- Semantic states.

### Level 2 — UI primitives

Customize shadcn component source code to establish:

- Default dimensions.
- Padding.
- Typography.
- Borders.
- Interaction states.
- Variants.

Example:

Customize the shared Button implementation once
instead of manually applying the same class names
throughout the application.

### Level 3 — Reusable patterns

Compose customized UI primitives into reusable
application patterns.

Examples:

- SearchField
- ContentItem
- ConfirmDialog
- EmptyState
- ActionToolbar

### Level 4 — Feature components

Compose patterns and primitives into business-specific
interfaces.

Feature components should avoid defining new visual
systems or bypassing shared UI conventions.

### Design system flow

```mermaid
flowchart TD
    A["DESIGN.md"] --> B["Semantic Design Tokens"]
    B --> C["Customized shadcn Primitives"]
    C --> D["Reusable Patterns"]
    D --> E["Feature Components"]
    E --> F["Application Pages"]
    F --> G["Visual and Accessibility Tests"]
    G -. "Refinements" .-> A

    classDef graphite fill:#181b1d,stroke:#44484b,color:#f1f3f4
    class A,B,C,D,E,F,G graphite
```

---

## 15. Implementation Roadmap

### Phase 1 — Foundation

- Initialize shadcn using preset b48.
- Confirm Tailwind CSS version.
- Establish semantic color tokens.
- Configure Inter typography.
- Configure dark and light modes.
- Establish spacing and radius scales.

### Phase 2 — UI primitives

Customize:

- Button
- Input
- Textarea
- Card
- Avatar
- Badge
- Separator
- Dialog
- DropdownMenu
- Tabs
- Sidebar

Verify interaction states before building
feature-specific components.

### Phase 3 — Reusable patterns

Implement:

- ContentItem
- ContentList
- SearchField
- EmptyState
- LoadingState
- ErrorState
- ActionToolbar
- ConfirmDialog

### Phase 4 — Application layout

Implement:

- Global header.
- Responsive navigation.
- Workspace container.
- Page header.
- Contextual panels.
- Mobile navigation.

### Phase 5 — Validation

- Test dark and light themes.
- Test mobile, tablet, and desktop viewports.
- Verify keyboard navigation.
- Verify accessible names and roles.
- Test loading, empty, error, and disabled states.
- Review text and control contrast.
- Verify reduced motion behavior.
- Run visual regression tests.

---

## 16. Design Governance

### Mandatory rules

1. Use shadcn/ui as the primary component foundation.
2. Use semantic theme tokens instead of hardcoded colors.
3. Reuse existing components before creating new ones.
4. Keep typography consistent across feature modules.
5. Do not introduce redundant component variants.
6. Do not add a new color without a semantic purpose.
7. Do not sacrifice accessibility for visual minimalism.
8. Preserve accessible primitive behavior during
   customization.
9. Avoid unnecessary gradients, glows, and glass effects.
10. Do not copy proprietary logos, assets, or complete
    interface compositions.
11. Document intentional departures from this baseline.
12. Review this specification before implementing new
    UI features.

### Instructions for AI coding agents

When implementing or modifying the interface:

1. Read this DESIGN.md.
2. Inspect existing UI primitives and theme tokens.
3. Identify reusable components and patterns.
4. Install missing shadcn components only when needed.
5. Customize shared primitives rather than duplicating
   styling in individual features.
6. Preserve business logic and existing functionality.
7. Implement responsive and accessible interaction states.
8. Review visual consistency before marking work complete.

Do not overwrite existing customized components
without reviewing the differences.

### Definition of done

A UI implementation is complete when:

- [ ] Uses the defined semantic color system.
- [ ] Follows the typography hierarchy.
- [ ] Uses the established spacing scale.
- [ ] Uses consistent border radii.
- [ ] Reuses the correct shadcn primitives.
- [ ] Has meaningful hover and focus states (field focus is the current exception).
- [ ] Supports keyboard interaction.
- [ ] Handles loading and error states.
- [ ] Works on mobile and desktop.
- [ ] Works in both supported themes.
- [ ] Preserves existing functionality.
- [ ] Maintains an independent product identity.

---

## 17. Official References

- shadcn/ui:
  https://ui.shadcn.com/

- Preset:
  https://ui.shadcn.com/create?preset=b48

- Theming:
  https://ui.shadcn.com/docs/theming

- CLI:
  https://ui.shadcn.com/docs/cli

- Tailwind CSS v4 integration:
  https://ui.shadcn.com/docs/tailwind-v4
