# Design

## Theme
Light only. Shopper scene: on the sofa in the evening, phone in hand, planning tomorrow's food. Counter scene: owner at the till in daylight, scanning for what needs action.

## Colour (OKLCH, restrained: tinted neutrals plus one accent under 10 percent)
- paper `oklch(0.978 0.007 85)`, raised `oklch(0.995 0.003 85)`, sunk `oklch(0.955 0.01 85)`
- ink `oklch(0.225 0.015 60)`, soft `oklch(0.42 0.014 65)`, faint `oklch(0.5 0.012 70)`
- accent vermilion `oklch(0.54 0.165 36)`, strong `oklch(0.47 0.15 36)`, wash `oklch(0.95 0.03 45)`
- Status colours (ok, warn, bad) appear only on orders and stock, never as decoration.
- Category art tints use one low-chroma wash per category hue.
- No pure black or white anywhere.

## Type
- Geist Serif for display headings on the storefront only.
- Geist Sans for all UI text. Geist Mono for numbers on the dashboard.
- Body line length capped at 65ch. Scale steps of at least 1.25.

## Shape and depth
- One raised surface with a hairline ring and a faint neutral shadow. No nested shells.
- Radius by size: panels 16, cards and tiles 12, controls 10, tags 6. Circles only for dots, switches and empty-state art.
- Prices are set in Geist Mono, like a shelf label.

## Hero figure
- A produce crate drawn as an isometric line figure (Hairline engine, `public/hairline/crate.js`). Hover lifts a loaf, tomato or apple and the neighbours lean away. The accent is its only highlight. Caption under it names the item.

## Motion
- Ease `cubic-bezier(0.22, 1, 0.36, 1)`. Hover and press 150ms, drawers 300 to 400ms, scroll reveals 450ms with a 45ms stagger capped at six.
- No hover lift or scale on cards. Transform and opacity only. All motion off under reduced-motion.
