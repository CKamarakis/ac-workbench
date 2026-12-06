---
name: ac-workbench docs page
description: A quiet record of what a project built and why, with the undecided parts impossible to miss.
colors:
  record-blue: "#1d4ed8"
  record-blue-wash: "#e6eefc"
  paper: "#ffffff"
  shelf-grey: "#f5f6f8"
  side-grey: "#eef2f8"
  row-grey: "#f6f8fb"
  rule-grey: "#e1e5eb"
  ink: "#1f2430"
  muted-ink: "#5b6271"
  undecided-amber-bg: "#fff4d6"
  undecided-amber-line: "#e9c46a"
  undecided-amber-ink: "#6b4100"
  warning-rust: "#9a3412"
typography:
  headline:
    fontFamily: "system-ui, Segoe UI, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.2
  title:
    fontFamily: "system-ui, Segoe UI, sans-serif"
    fontSize: "18px"
    fontWeight: 700
  body:
    fontFamily: "system-ui, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "system-ui, Segoe UI, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    letterSpacing: "0.05em"
  code:
    fontFamily: "ui-monospace, Consolas, monospace"
    fontSize: "13px"
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "10px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  page: "48px"
components:
  tab-active:
    textColor: "{colors.ink}"
  chip-filter:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "3px 12px"
  chip-filter-pressed:
    backgroundColor: "{colors.record-blue}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
  chip-counted:
    backgroundColor: "{colors.record-blue-wash}"
    textColor: "{colors.record-blue}"
    rounded: "{rounded.pill}"
    padding: "1px 10px"
  chip-confirmed:
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "1px 10px"
  card:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.lg}"
    padding: "18px 20px"
  undecided-note:
    backgroundColor: "{colors.undecided-amber-bg}"
    textColor: "{colors.undecided-amber-ink}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  search-input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "7px 10px"
---

# Design System: ac-workbench docs page

## Overview

**Creative North Star: "The Plain Record"**

The docs page is a quiet, factual record of what a project built and why. It is rebuilt from the project's own planning record, so it reads like a well-kept ledger rather than a product site. Nothing on it is decorative. The reader comes to find one behavior and its reason, or to read what one change did, and the page gets out of the way.

It is calm and readable: generous line height, soft grey panels for navigation and side notes, white for the content being read, and a single blue accent for links and the current place. The one loud thing on the page is what is still undecided, in amber, because PRODUCT.md promises it can't be missed.

Controls are quiet until used. Tabs, chips, the Short and Detailed switch and the search box sit in thin borders and muted text at rest, and fill with the accent only when chosen.

**Key Characteristics:**
- One self-contained offline file, system fonts, no images.
- White for reading, soft greys for navigation and asides, one blue accent.
- Amber only for undecided items and the "You should know" box.
- Flat surfaces separated by thin rules and tonal panels, never shadows.
- Light and dark from the same tokens.

## Colors

A cool, low-contrast paper palette with one working blue and one warning amber.

### Primary
- **Record Blue** (#1d4ed8 light, #93b4ff dark): links, the current tab's underline, the current item in the tree, pressed filters and focus rings.
- **Record Blue Wash** (#e6eefc light, #22304d dark): the fill behind the current tree item, counted category chips, the pressed Short or Detailed half, and text selection.

### Secondary
- **Undecided Amber** (#fff4d6 fill, #e9c46a line, #6b4100 text in light): undecided items, their count badges and the "You should know" box of a report. Nothing else uses it.

### Neutral
- **Paper** (#ffffff light, #14171c dark): the reading surface.
- **Shelf Grey** (#f5f6f8 light, #1a1e25 dark): the left navigation and the top bar with the tabs.
- **Side Grey** (#eef2f8 light, #1a2130 dark): the aside with why notes, history and the PRD link.
- **Row Grey** (#f6f8fb light, #1d222b dark): story rows, code spans, the How it works box.
- **Rule Grey** (#e1e5eb light, #2b313b dark): every border and divider.
- **Ink** (#1f2430 light, #e6e8ec dark) and **Muted Ink** (#5b6271 light, #a6aebb dark): text and secondary text.
- **Warning Rust** (#9a3412 light, #fdba74 dark): a source that couldn't be read.

### Named Rules
**The One Loud Thing Rule.** Amber marks only what is undecided or what the reader should know. If everything is highlighted, nothing is undecided.

**The One Accent Rule.** Blue is the only interactive color. A second accent would make the reader guess which one is clickable.

## Typography

**Body Font:** system-ui (with Segoe UI, sans-serif)
**Mono Font:** ui-monospace (with Consolas, monospace)

**Character:** the reader's own system font, so the page feels native and loads nothing. Monospace appears only for commands, file names and spec names.

### Hierarchy
- **Headline** (700, 28px, 1.2): the page or capability title.
- **Title** (700, 18px): a requirement, a report title.
- **Body** (400, 16px, 1.6): requirement text, report sections, notes. The reading column stays near 860px.
- **Lead** (400, 18px, 1.5): a capability's In short, the first thing a new reader sees.
- **Label** (600, 12px, 0.05em, uppercase): group labels in the tree and the aside, detailed report section names.
- **Meta** (400, 13px, muted): dates, the spec name under a plain title, report meta lines.

### Named Rules
**The Plain Title Rule.** A capability shows its plain title first and its spec name under it, smaller and in mono. The reader learns the words before the ids.

## Layout

The Capabilities tab is a three-column reading layout: a 290px sticky navigation, a reading column (padding 32px 48px, up to 860px), and a 360px aside. Below 1100px the aside drops under the content. Below 760px the navigation stacks above the page, and following a link scrolls past it to the content. The Reports tab is a single centered column up to 920px. Spacing steps are 4, 8, 16, 24 and 32px.

## Elevation & Depth

The page is flat. Depth comes from tonal panels (shelf grey navigation, side grey aside, row grey inner boxes) and 1px rule-grey borders. There are no shadows. The only inset line is the accent ring inside a pressed Short or Detailed button.

### Named Rules
**The Flat Record Rule.** Surfaces are flat at rest and when used. A border or a tone change separates things, never a shadow.

## Shapes

Gently rounded and consistent: 4px for code spans, 6px for inputs, buttons and tree items, 8px for inner boxes and undecided notes, 10px for cards (requirements, reports, foundation cards), and full pills for chips and badges.

## Components

### Tabs
- **Style:** text links in the top bar, muted at rest, with a 2px accent underline and ink text for the current tab. A small muted count follows Reports.

### Chips
- **Filter chips:** paper fill, rule-grey border, pill shape. Pressed: filled with Record Blue, paper text. "All" clears the filter.
- **Counted category chips:** Record Blue Wash fill with an accent border and the requirement count in bold.
- **Confirmed category chips:** no fill, a dashed muted border. Solid means counted by the script, dashed means chosen by a person.

### Short and Detailed switch
- **Style:** a two-part segmented control with a rule-grey border. The pressed half gets the wash fill, bold text and an inset accent ring. "All short" and "All detailed" use the same control, never chip styling.

### Cards
- **Corner Style:** 10px.
- **Background:** paper, with a 1px rule-grey border, padding 18px 20px.
- **Report cards:** a title linking to the report, a meta line, chips, then the short sections as a label column (160px) and text. The "You should know" text sits in an amber box. Detailed sections sit behind the switch under small uppercase labels.

### Inputs
- **Search:** paper fill, rule-grey border, 6px radius, the system font at 14 to 15px. Focus shows the 2px accent ring. "/" moves focus to the search of the open tab.

### Navigation
- **Tree:** products open and close with a small chevron. Items are 14px, ink, with the wash fill and accent text for the current one. Undecided counts sit at the right as amber pills.

## Do's and Don'ts

### Do:
- **Do** use Record Blue (#1d4ed8) only for links, the current place and pressed controls.
- **Do** keep amber for undecided items and "You should know" only.
- **Do** show a capability's plain title first and its spec name under it in mono.
- **Do** keep every new color a token with a dark-mode value.

### Don't:
- **Don't** add shadows, gradients or images. The page is one offline file of text.
- **Don't** load web fonts or anything from the network.
- **Don't** style an action like a filter chip. Actions use the segmented control or a button.
- **Don't** hide a section a person added by hand behind a switch.
