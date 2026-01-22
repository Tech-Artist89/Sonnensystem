# HUD Visual Design Guide - COSMOS-OS

## Layout-Übersicht

```
┌─────────────────────────────────────────────────────────────────────┐
│                                                                     │
│  ┌───────────────────────────────────────────┐                     │
│  │  🔍  Planeten suchen...              [✕]  │  ← SearchBar        │
│  └───────────────────────────────────────────┘    (Top-Right)      │
│                                                                     │
│                                                                     │
│                                                                     │
│                    ☀                                                │
│              [Solar System]              ┌─────────────────────┐   │
│                    🪐                     │ 🪐 MARS             │   │
│                 🪐     🪐                 │ ─────────────────── │   │
│                                           │                     │   │
│            🌍 ← Selection Ring            │ Live-Daten:         │   │
│           (rotating cyan)                 │ • Distanz: 2.39 AU  │   │
│                                           │ • Speed: 25.98 km/s │   │
│     🪐                                     │ • Von Sonne: 1.42 AU│   │
│                                           │                     │   │
│                                           │ Physikalische Daten:│   │
│                  Tooltip:                 │ • Radius: 3,389 km  │   │
│            ┌─────────────────┐            │ • Masse: 6.39×10²⁴  │   │
│            │ 🪐 Jupiter       │            │ • Orbit: 687 Tage   │   │
│            │ ─────────────    │            │                     │   │
│            │ Distanz: 5.20 AU │            │ [🔍 3D Model] [X]   │   │
│            └─────────────────┘            └─────────────────────┘   │
│           (follows mouse)                  ← PlanetInfo Sidebar     │
│                                              (Right, centered)      │
│                                                                     │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  ⏸  ◀  ▶  ⏩   │ Speed: 1x  │  Date: 18. Jan 2026  │  🔄 Now │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                        ← TimeControl (Bottom-Center)                │
└─────────────────────────────────────────────────────────────────────┘
```

## Komponenten-Details

### 1. SearchBar (Top-Right)

```
┌───────────────────────────────────────────┐
│  🔍  Planeten suchen...              [✕]  │  ← Input field
└───────────────────────────────────────────┘
        ↓ (on typing)
┌───────────────────────────────────────────┐
│  🪐 Mercury                                │  ← Dropdown item
│     Planet                                 │
├───────────────────────────────────────────┤
│  🪐 Mars                                   │  ← Hover state
│     Planet                     [highlighted]│  (left border cyan)
├───────────────────────────────────────────┤
│  🪐 Jupiter                                │
│     Planet                                 │
└───────────────────────────────────────────┘
```

**Glassmorphism-Effekt:**
- Background: `rgba(10, 10, 30, 0.7)`
- Backdrop-filter: `blur(12px)`
- Border: `1px solid rgba(255, 255, 255, 0.1)`

### 2. PlanetInfo Sidebar (Right)

```
┌─────────────────────────────────────┐
│  🪐 MARS                         [✕]│  ← Header
│  ─────────────────────────────────  │
│                                     │
│  LIVE-DATEN                         │  ← Section title (cyan)
│  ┌─────────────────────────────┐   │
│  │ Distanz zur Erde    2.39 AU │   │  ← Data item
│  └─────────────────────────────┘   │
│  ┌─────────────────────────────┐   │
│  │ Geschwindigkeit  25.98 km/s │   │  (cyan glow)
│  └─────────────────────────────┘   │
│  ┌─────────────────────────────┐   │
│  │ Von Sonne         1.42 AU   │   │  (orange glow)
│  └─────────────────────────────┘   │
│                                     │
│  ─────────────────────────────────  │
│                                     │
│  PHYSIKALISCHE DATEN                │
│  ┌─────────────────────────────┐   │
│  │ Radius           3,389 km   │   │
│  └─────────────────────────────┘   │
│  ┌─────────────────────────────┐   │
│  │ Masse        6.39×10²⁴ kg   │   │
│  └─────────────────────────────┘   │
│  ┌─────────────────────────────┐   │
│  │ Orbitalperiode   687 Tage   │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌──────────────┐ ┌──────────────┐ │
│  │ 🔍 3D Model  │ │  Schließen   │ │  ← Action buttons
│  └──────────────┘ └──────────────┘ │
└─────────────────────────────────────┘
```

**Animation:**
- Entry: Slide from right (`x: 350 → 0`)
- Duration: 0.5s
- Easing: `power2.out`

### 3. Tooltip (Mouse-Follow)

```
     ↓ Mouse cursor
┌──────────────────────┐
│ 🪐 Jupiter           │  ← Small, compact
│ ──────────────       │
│ Distanz: 5.20 AU     │  (cyan monospace)
└──────────────────────┘
```

**Positioning:**
- Offset: `mouseX + 15px`, `mouseY + 15px`
- Max-width: 220px
- Fade-in: 0.15s

### 4. Selection Ring (3D Scene)

```
         [Planet]
      ╱             ╲
    ╱                 ╲
   │    🪐 Planet      │  ← Rotating ring
    ╲                 ╱     (cyan, 64 segments)
      ╲             ╱
       ─────────────
```

**Properties:**
- Color: `#00ffff` (Cyan)
- Opacity: 0.6
- Thickness: 0.5 units
- Radius: `planetRadius * 1.5`
- Rotation: 360° / 3 seconds

## Color Palette

### Primary Colors
```
Glassmorphism Background:  rgba(10, 10, 30, 0.7)   ■
Glass Border:              rgba(255, 255, 255, 0.1) ▢
```

### Accent Colors
```
Cyan (Primary):     #00ffff  █  (Selection, Speed, Titles)
Blue (Secondary):   #4169e1  █  (Hover glow)
Orange (Distance):  #ff9500  █  (Sun distance values)
```

### Text Colors
```
Primary Text:    #e0e0ff  ▓  (Headings, main text)
Secondary Text:  #a0a0c0  ░  (Labels, descriptions)
```

### Status Colors
```
Success:  #00ff88  █  (Future use)
Warning:  #ffaa00  █  (Future use)
Error:    #ff6363  █  (Close buttons on hover)
```

## Typography

### Fonts
```
Primary UI:       'Segoe UI', Tahoma, Geneva, Verdana, sans-serif
Monospace Data:   'Consolas', 'Courier New', monospace
```

### Font Sizes (Desktop)
```
Titles (h2):          24px / 600 weight
Section Titles (h3):  14px / 600 weight / uppercase
Body Text:            14px / 500 weight
Data Labels:          13px / 500 weight
Data Values:          14px / 600 weight / monospace
Tooltip:              13px / 600 weight
```

## Spacing System

```
Component Gap:       20px  (sidebar, search from edges)
Internal Padding:    20px  (component padding)
Section Margin:      20px  (between sections)
Item Gap:            12px  (between data items)
Small Gap:           8px   (icon to text)
Micro Gap:           4px   (label to value)
```

## Border Radius System

```
Large:    16px  (Sidebar, main panels)
Medium:   12px  (Search bar, dropdowns)
Small:    10px  (Buttons, data items)
Tiny:     8px   (Close button, small elements)
Circle:   6px   (Clear button)
```

## Shadow System

```
Strong:   0 8px 32px rgba(0, 0, 0, 0.3)    (Sidebar)
Medium:   0 6px 24px rgba(0, 0, 0, 0.4)    (Tooltip)
Light:    0 4px 20px rgba(0, 0, 0, 0.3)    (Search bar)
Glow:     0 0 8px rgba(0, 255, 255, 0.3)   (Cyan elements)
```

## Interaction States

### Buttons
```
Default:  background: rgba(255, 255, 255, 0.1)
          border: 1px solid rgba(255, 255, 255, 0.2)

Hover:    background: rgba(255, 255, 255, 0.2)
          border: 1px solid rgba(255, 255, 255, 0.4)
          transform: scale(1.05)

Active:   transform: scale(0.98)
```

### Data Items
```
Default:  background: rgba(255, 255, 255, 0.05)
          border: 1px solid rgba(255, 255, 255, 0.1)

Hover:    background: rgba(255, 255, 255, 0.08)
          border: 1px solid rgba(255, 255, 255, 0.15)
          transform: translateX(-2px)
```

### Dropdown Items
```
Default:  background: transparent
          border-bottom: 1px solid rgba(255, 255, 255, 0.05)

Hover:    background: rgba(0, 255, 255, 0.1)
          border-left: 3px solid #00ffff
```

## Animation Timings

```
Fast:      0.15s  (Tooltip fade-in)
Quick:     0.2s   (Button hover, search dropdown)
Standard:  0.4s   (Sidebar slide-out)
Smooth:    0.5s   (Sidebar slide-in)
Slow:      2.0s   (Camera fly-to)
Loop:      3.0s   (Selection ring rotation)
```

## Responsive Breakpoints

### Desktop (>768px)
```
SearchBar:     280px wide, top-right
Sidebar:       320px wide, right center
Tooltip:       220px max-width
```

### Tablet (<=768px)
```
SearchBar:     Full-width, top
Sidebar:       280px wide, bottom (above TimeControl)
Tooltip:       180px max-width
```

### Mobile (<=480px)
```
SearchBar:     Full-width, top
Sidebar:       Full-width, bottom
Tooltip:       Hidden or minimal
Font Sizes:    Reduced by 1-2px
Padding:       Reduced to 14-16px
```

## Accessibility

### Keyboard Navigation
```
Tab:       Navigate through interactive elements
Enter:     Activate button / Select search result
Escape:    Close dropdown / Deselect
Space:     Activate button
O Key:     Toggle orbits
```

### ARIA Labels
```
Close button:   aria-label="Close"
Clear search:   aria-label="Clear search"
```

### Cursor States
```
Default:    Pointer over canvas
Pointer:    Pointer over planet
Grab:       OrbitControls active
```

## Z-Index Layering

```
Canvas:         0      (Background)
TimeControl:    1000   (Bottom UI)
Sidebar:        900    (Right UI)
SearchBar:      1000   (Top UI)
Tooltip:        9999   (Always on top)
```

## Visual Hierarchy

```
Primary Focus:    Planet Name (24px, bright)
Secondary Focus:  Live Data Values (14px, cyan glow)
Tertiary Focus:   Labels (13px, dimmed)
Background:       Physical Data (standard text)
```

## Design Philosophy

### Glassmorphism Principles
1. **Transparency:** Semi-transparent backgrounds
2. **Blur:** Backdrop blur for depth
3. **Light Borders:** Subtle 1px borders
4. **Shadows:** Multi-layer shadows for elevation
5. **Minimalism:** Clean, uncluttered layouts

### Sci-Fi Aesthetics
1. **Monospace Data:** Technical readability
2. **Cyan Accents:** High-tech feel
3. **Glowing Elements:** Future-tech lighting
4. **Smooth Animations:** Professional polish
5. **Grid-Based Layout:** Systematic organization

### UX Principles
1. **Immediate Feedback:** Hover states, cursor changes
2. **Smooth Transitions:** No jarring jumps
3. **Clear Hierarchy:** Important data stands out
4. **Minimal Clicks:** Direct access to features
5. **Performance:** Optimized rendering, no lag

## Implementation Status

✅ **Completed:**
- SearchBar Component
- PlanetInfo Component
- Tooltip Component
- Raycasting System
- Selection Ring
- Fly-to-Planet
- Glassmorphism Theme
- Responsive Design
- Keyboard Navigation
- Memory Management

🔄 **Future Enhancements:**
- 3D Model Viewer Modal
- Orbit Info Display
- Comparison Mode
- Historical Timeline
- Screenshot Feature
