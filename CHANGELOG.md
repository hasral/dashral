# Changelog

All notable changes to this project are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.15.1] - 2027-01-02

### Added

- The MCP server's setup for GitHub Copilot CLI: `copilot mcp add --transport http dashral https://dashral.com/api/mcp`

### Fixed

- `pnpm dashral update` lets a release whose script can merge itself (2.0 and newer) do the merge, so your changes to files it moved follow their code. Update to this release first, then to 2.0

## [1.15.0] - 2026-12-30

### Added

- `@dashral/editor`, a new npm package for the Rich Text Editor: `npm install @dashral/editor`, then import it from `@dashral/editor/components/rich-text-editor` and its styles from `@dashral/editor/styles.css`. The same component and props. The shadcn command and its URL stay the same

### Changed

- `@dashral/ui` installs three packages fewer: `clsx`, `class-variance-authority` and `tw-animate-css` are gone. `cn()`, `buttonVariants`, `spinnerVariants` and the `animate-in` classes work as before. If your own code imports one of the three, add it to your `package.json`. If you copy the theme by hand, copy `tw-animate.css` beside `globals.css`

### Deprecated

- `@dashral/ui/components/rich-text-editor`: import it from `@dashral/editor/components/rich-text-editor`. The old import works until 2.0, which takes Tiptap out of `@dashral/ui`. Nothing changes if you added the editor with the shadcn CLI

## [1.14.0] - 2026-12-30

### Added

- Transfer List (`@dashral/transfer-list`): two lists to move things between, a role's permissions, a project's people or an export's columns, in one tag. Tick rows and send them with the arrows, or double-click one; each travels to its place in the other list while the rest close up. A search over each list (`searchable`), pictures and descriptions, rows that stay where they are (`disabled`), Shift for a stretch, and the whole of it from the keyboard. The lists stack where it's narrow. `options`, `value`, `onValueChange`, `titles`, `height`, `empty`, `name`, and a field's `label`, `description` and `error`
- Dashral's MCP server: connect `https://dashral.com/api/mcp` in Claude (Settings → Connectors), Claude Code (`claude mcp add --transport http dashral https://dashral.com/api/mcp`), Cursor, VS Code, Codex, Antigravity or v0, or run it locally with `npx -y @dashral/mcp` (`packages/mcp`). A coding agent searches the components, Motion editions, blocks, screens and templates by what it needs, reads their docs and Dashral's rules, and gets the install command or the source. Five read-only tools (`search`, `get_docs`, `get_source`, `get_guide`, `list`); Pro source by signing in at `https://dashral.com/api/mcp/pro`, or with a license key (a bearer token, or `DASHRAL_LICENSE_KEY` locally). The package exports the tools without a transport (`createDashralServer`) to serve them your own way. No dependencies, Node 20 or later

### Fixed

- Button (Motion) with `holdToConfirm` holds on phones: a long press started the browser's text selection (Copy), which took the touch away and ended the hold. Sliding a finger off the button still lets go of it
- The dashboards' chart cards line up with their titles: the axis values and the legend sat 16 px too far to the left (Overview, Finance and Monitoring)
- Number Input's number no longer jumps as it changes: it settled in from more than half the field's height away (20 px), now from 5 px, and the Motion edition's digits step half as far
- The agent skill (`skills/dashral`, also in new projects) links to dashral.com: its links to each component's and block's docs pointed at localhost

### Changed

- `@dashral/mcp` 0.2.2 gives each template the command the catalog names for it, so a Pro dashboard or app's template starts with `create-dashral --pro --apps <name>`; with an older catalog it falls back to `--template` as before
- `create-dashral` 0.3.2 says where Dashral Pro's repository access comes from now: Get started in your Dashral account invites the GitHub account linked there (it named Polar before), in `--help`, before cloning and when Git can't open the repository
- `create-dashral` 0.3.3 clones a release without Git's `warning: refs/tags/v… is not a commit!`, which Dashral Pro's annotated release tags set off: it fetches the release and checks out its tag, and a failed fetch leaves no folder behind

## [1.13.0] - 2026-12-11

### Added

- Diff Viewer (`@dashral/diff-viewer`): what changed between two texts in one tag, `oldValue` and `newValue`. Split or unified (split shows as unified below 640px), the changed words marked inside a changed line, long runs of unchanged lines folded behind a button that grows them open in place, the code colored by its language like Code Block, and the added and removed lines counted in the header. Removed lines are `<del>`, added ones `<ins>`. `view`, `context`, `wordDiff`, `wrap`, `lineNumbers`, `actions` for your own buttons (Accept, Reject). Code Block now also exports `codeTokenColors`

### Fixed

- The Motion editions' rolling numbers (Badge, Button, Funnel Chart, Number Input, Progress, Slider) showed their digits backwards on right-to-left pages ("100%" as "%001"): a number's columns now always run left to right

## [1.12.0] - 2026-12-04

### Added

- Product Tour (`@dashral/product-tour`): a guided tour in one tag. Each step dims the page around one element (a CSS selector, a ref or a function), lights it up and explains it in a card beside it; the spotlight and the card glide from step to step, a step without a target sits in the middle of the screen, the card finds another side when there isn't room, and a target out of view is scrolled in. The arrow keys step, Escape closes and focus goes back where it was. `trigger` or `open`, `step`, `onFinish`, `media` for a picture in a step

## [1.11.0] - 2026-11-18

### Added

- Avatar's Motion edition (`@dashral/motion-avatar`): a new picture crosses over the old once it has loaded, a change of status pops the dot with one ripple (`pulse` keeps a gentle one going), and AvatarGroup spreads apart on hover and makes room as people join or leave
- Combobox's Motion edition (`@dashral/motion-combobox`): its list is the Motion edition's Command (one highlight gliding, the height following the search), the picked option's tick draws itself, and a new value rises into the field
- Command's Motion edition (`@dashral/motion-command`): one highlight glides from item to item after the arrow keys or the pointer, the list's height follows what matches as you type, and CommandDialog grows out of its button on the Motion edition's Dialog. `@dashral/motion` now depends on `cmdk` (the version `@dashral/ui` already uses)
- Table's Motion edition (`@dashral/motion-table`): rows glide to a new place when the order changes, fade out while the rest close up, and new ones fade in, tinted in the primary color for a moment (`highlightNew`). The same parts as the default edition; give each row a stable key
- Sheet's Motion edition (`@dashral/motion-sheet`): it slides in on a smooth curve with its content following a moment later, and on a touch screen you drag it back toward its edge to close it (1:1 with your finger, the backdrop clearing; far or fast enough it closes, short of it it glides back). `swipeToClose` turns the drag off

## [1.10.0] - 2026-11-18

### Added

- Rich Text Editor (`@dashral/rich-text-editor`): formatted text in one tag, on Tiptap. A toolbar (text style and headings, bold, italic, underline, strikethrough, code, lists, quote, link, undo and redo), the usual shortcuts (⌘B, ⌘K for a link) and markdown as you type (`## `, `- `, `> `). Its value is HTML for forms (`name`, `""` when empty) and it takes a label, hint and error like any field; `maxLength` and `showCount`, `toolbar` to pick the tools, `actions` for controls of your own, `extensions` for more Tiptap extensions
- Prose: `proseClasses(size)` gives its classes for an element it can't wrap
- Agent skill: `npx skills@latest add hasral/dashral` installs it for the agents you pick, from `skills/dashral/` in the repository (the same files as dashral.com/skills/dashral/, brought up to date at each release)

### Security

- Next.js 16.4.5 in the dashboard: it fixes an information disclosure when a `'use cache'` function is called through `unstable_cache()` (Dashral itself uses neither)

## [1.9.0] - 2026-11-17

### Added

- Motion editions: the odometer has two styles. `odometer="step"` (the new default) moves only the digits that change, each one calm step to its new value; `odometer="roll"` turns them on wheels as before. The prop is on Badge, Button, FunnelChart, NumberInput, Progress and Slider, and `OdometerProvider` (lib/motion-odometer) sets it for everything inside

### Changed

- GitHub links point to github.com/hasral, the account's new name (old hasralgana links redirect); create-dashral 0.3.1 clones the free repository from there
- The Motion editions' numbers step by default instead of rolling on wheels: calmer in a sentence or a row of figures. `odometer="roll"` (or an `OdometerProvider`) brings the wheels back
- `rounded-2xl`, `rounded-3xl` and `rounded-4xl` scale with the theme radius (`--radius`, set by `data-radius`) like the smaller sizes: the same corners at the default radius, square at 0 and rounder at xl. They used to stay fixed whatever the theme
- With `data-radius="0"`, `rounded-xl` is square too (it kept 4px before); every other radius gives the same corners as before
- Pill shapes follow the theme radius: still round at the default radius, square at 0. Prompt Suggestions' chips, Data Table's filter chips, Prompt Composer's send button and Number Input's `pill` style in the kit; in the free blocks, Pill Header (its menu, links, buttons and badges), Report Header's filter chips and live badge, and the badges of Hero Stats, Hero Centered and Workspace Header
- Pill Header's Get started button is the theme's primary color (it was always ink)
- The small corners follow the theme radius too: Kbd's keys, the tags of Tag Input, Multi Select and Tree Select, inline code in Note, and `rounded-xs` (2px at the default radius, square at 0). Tailwind's plain `rounded` is a fixed 4px, so the kit and the blocks no longer use it

## [1.8.0] - 2026-11-14

### Added

- Motion Dialog `grow="trigger"`: the dialog starts at its trigger's own size and place and travels to the middle on a smooth curve, its content coming in once it's grown, then shrinks back into the trigger as it closes; for a dialog that should read as coming out of its button. The default (`"soft"`) is as before
- Dialog `classNames.body`, for the part that scrolls

### Changed

- Dialog, Motion Dialog, Alert Dialog and Motion Alert Dialog: the footer's buttons sit side by side on a phone too, each taking its share; the main one wraps above only when the labels can't share a line

### Fixed

- Action Bar and Motion Action Bar: when the actions don't fit (a phone), the row still scrolls sideways but shows no scrollbar under the buttons
- Dialog and Motion Dialog: a dialog taller than the screen no longer runs off it. It stops at the screen's height and only the body scrolls, fading at the edge with more to see, while the title and the buttons stay in view; on a touch screen a body that scrolls keeps the finger for scrolling instead of swiping the dialog away. Alert Dialog and Motion Alert Dialog stop at the screen's height too
- Motion Dialog grows out of the button that opened it again: it was growing from the middle, as its origin was measured before the panel was on the page

## [1.7.0] - 2026-11-14

### Changed

- Blocks name real products as their examples (Stripe, Slack, HubSpot, GitHub, Shopify, Intercom, Linear, Notion, Dropbox, Google Analytics, plus Postgres, Snowflake, Cloudflare, Resend, Firebase, Twilio, Gmail and QuickBooks where a block shows that kind of service), each with its logo in its own colours on a white tile, in place of made-up brands, so what a block connects to reads at a glance. The Inset dashboard's Integrations page shows the real logos of Slack, Stripe, PayPal, Postgres, BigQuery and GitHub too. The names and logos are their owners' trademarks, shown only to illustrate; swap in your own in `brands.tsx` and run `pnpm brands:sync`

### Fixed

- Motion RadioGroup (`variant="cards"`): with the cards side by side in columns, the picked card's frame and the hover sit on that one card instead of spanning the whole row, and glide sideways between cards
- Motion NumberInput and MoneyInput: while you type, the number's old digits no longer show through the text you're typing (the wheels' digits now stay hidden with them)

## [1.6.0] - 2026-11-12

### Added

- Container: the width of a page's content in one tag (`<Container size="md">`): centred, the content no wider than its size (sm 42rem to xl 80rem, or full), with room at the sides outside that width so it lines up with the blocks; `asChild` puts it on your own element
- Section: one part of a landing page in one tag (`<Section eyebrow="Pricing" title="Simple plans" description="…">`): the room above and below, a heading centred or at the start with its buttons, and the content under it in a Container. The section is named by its title, and the heading rises into place the first time it scrolls into view
- App Shell: a dashboard's frame in one tag (`<AppShell sidebar={{ items }} header={…} page={{ title: "Orders" }}>`): the Sidebar, a bar along the top that sticks, the PageHeader and the page. On a phone the sidebar opens in a sheet from the bar's menu button and closes when a link is followed; `contained` fits it to a box
- `npx create-dashral` (0.3.0): `--pro --template saas` sets up Dashral Pro's SaaS landing template on its own, as a Next.js project without the dashboard: the blocks it uses copied into `components/blocks`, `@dashral/ui` from npm, port 3000. `pnpm dashral init --template saas` does the same in a fresh clone

### Changed

- Blocks: the buttons of CTA centered, CTA banner and the 404 page sit side by side on a phone too, each taking its share of the row, instead of stacking; the second wraps under only when the two labels can't fit one line
- Website header, Simple footer, CTA footer and Columns footer: on a wide screen their content lines up with the blocks' instead of sitting 24px further in
- CTA banner and CTA centered: on a wide screen the card stops at the content's width, in line with the sections around it, instead of running to the window's edge
- Pricing comparison: the table scrolls sideways in a Scroll Shadow on a phone, its edge fading while there's more, and a long button label wraps instead of being cut off
- Website header and Pill header: on a phone, the menu's sign-in and main buttons sit side by side instead of stacking
- Field (every control's label, hint and error): an error that's fixed fades out as its line closes, so what's under the field slides up instead of jumping, and a hint that comes back fades in; where the error and the hint take each other's place they cross in that one line and the field keeps its height. Nothing moves on the first render or with reduced motion
- Input OTP moves on its own, without the Motion edition: each character settles into its box with a quick fade and a small zoom (again when it changes), and the focus ring glides to the next box on the motion tokens; with reduced motion nothing moves

### Fixed

- Sidebar: narrowed to its icons, the footer shows only its avatar, centred in line with the icons, instead of the avatar and the start of a name; it folds with the same glide as the header's logo

## [1.5.0] - 2026-11-12

### Added

- Dashboards: a progress line along the top of the window while the next page is on its way. It sets off the moment a link is clicked and fills once the page (or its loader) is there, so a click never sits with nothing happening; a page that comes at once doesn't show it. It wears the primary color, runs from the right in Arabic, and only fades with reduced motion (`components/navigation-progress.tsx`, started from `instrumentation-client.ts`)
- Image: a picture that never pops in, in one tag (`<Image src={photo} alt="…" ratio={16 / 9} />`). Its box breathes softly while the picture loads, then it fades in; a new `src` answers at once with a spinner over the picture still showing, and the new one crossfades in when it's there. A picture that can't be loaded leaves a quiet mark (or your `fallback`) instead of the browser's broken icon. `ratio` for a fixed shape, `fill` for a box you size, or neither for the picture's own shape; `imageAs` takes Next.js Image (it gets `fill` in a fixed box)
- Lightbox: `layout="gallery"` shows the pictures as a product's photos, one large cover with a strip of thumbnails under it (`<Lightbox layout="gallery" images={photos} />`). A thumbnail shows its picture in the cover, and the cover opens the viewer; `classNames.cover` styles it

### Changed

- Menus and popovers open quicker and crisper: Dropdown Menu, Context Menu, Menubar, Select, Popover (and what's built on it: Combobox, Autocomplete, the date and color pickers, Tree Select), Hover Card and Tooltip fade in from 95% with an 8px rise in about 150ms, and close the same way, instead of the slower 240ms glide
- Code Block colors its code: with `language` set to ts, tsx, js, jsx, json, css, html or bash, keywords, strings, tags, numbers and comments get a color (any other language shows plain, as before), and line numbers and marked lines keep working with them. `highlight={false}` turns the colors off, and five CSS variables change them (`--code-keyword`, `--code-string`, `--code-tag`, `--code-number`, `--code-comment`). No new dependency; a highlighter's output as children still works
- Lightbox says when a picture is on its way: a thumbnail's tile breathes until its picture fades in, and the viewer shows a small spinner over the picture still on screen (or on the dark, for the first) instead of sitting still and then switching. Its thumbnails and gallery cover are built on Image
- Image Cropper: while its picture loads, the area breathes and a spinner says so after a beat, instead of an empty grey box
- Turborepo's local cache cleans up after itself: entries older than 7 days go, and it stays under 2 GB (`cacheMaxAge` and `cacheMaxSize` in `turbo.json`), where it used to grow with every build

## [1.4.1] - 2026-11-11

### Changed

- Nothing changes in the free kit: 1.4.1 keeps its version in step with Dashral Pro, whose dashboards get fixes in this release

## [1.4.0] - 2026-11-11

### Added

- Image Cropper: a picture to crop before it's saved, in one tag (`<ImageCropper src={url} aspect={1} shape="circle" />`): drag it or use the arrow keys to move it under the crop, zoom with the slider, the wheel, a pinch or + and −, and turn it 90° at a time; the crop never shows an empty corner. `onCropChange` gives the area in the picture's pixels, and `cropImage` draws it into a file at the width you ask for
- Avatar Upload: a profile photo or logo with its upload, in one tag (`<AvatarUpload label="Profile photo" onValueChange={upload} />`): pick a picture or drop it on the preview, crop it in a dialog, and get a square file back (512 px JPEG by default, `outputType="image/png"` for a logo); a new picture fades in over the old one, and `name` sends the file with a plain form
- Tree Select: a field that picks from nested options, in one tag (`<TreeSelect items={regions} selectable="leaf" />`): a province, city and district, or a product's category, shown as its whole path; the list opens as a tree with a search, and `multiple` ticks several, a whole ticked branch showing as one chip
- Data Table: `virtual` scrolls through every row instead of paging, drawing only the rows in view, so tens of thousands (logs, an audit trail) stay smooth; the header stays put, columns keep their widths, and search, filters and sorting work over all of them. `onLoadMore` fetches the next rows as the end comes into view (`hasMore` stops it, a failed load shows Try again), and the footer says how many there are out of all of them ("Showing 360 of 400 rows", with `totalRows`)
- Data Table: `footer` hides the line under the table (`false`) or draws your own from the counts it's given
- List: `virtual` draws only the rows in view, in a box that scrolls, rows of any height included; with `onLoadMore` it loads more as the end comes near
- Profile settings block: a profile form (photo cropped as it's picked, name, username, bio, website, place) beside a card that shows how the profile looks to others as you type; `onSave` gets the photo as a File when it's new, null when it was removed

### Changed

- Data Table: the toolbar stays one row at any width, following the table's own width rather than the screen's; where it's narrow the filters become one Filters menu and the buttons icons. What the filters let through shows as chips under the toolbar, each with its own ×, and Reset at their end (in place of the Reset button). The footer is one row on a phone too, and a soft fade at the table's side shows when there are more columns to scroll to
- Dashboard Settings: the profile photo is an Avatar Upload, so a photo can be picked or dropped, cropped to a square and removed; it goes with the form's other fields as `photo`

### Fixed

- Data Table: header labels line up with the cells under them (at the start, and at the end in columns aligned to the end), the select-all checkbox with the rows' ones, and sortable header labels are the same size as the others; a narrow table no longer pushes a header label onto the checkbox beside it
- List: a long title in a row with `href` or `onClick` truncates instead of running under the details beside it

## [1.3.1] - 2026-11-10

### Fixed

- Combo Chart: a negative value on the right axis (a negative margin against revenue) now reads against the same zero as the bars: both axes put their zero on one grid line, with `alignZero={false}` to let each axis fit its own values; the solid grid line sits at zero, where bars stand, when a chart goes below it

## [1.3.0] - 2026-11-10

### Added

- Tracker: a row of status squares for uptime, job runs or habits, in one tag; each square's color says how it went, and hovering one (or the arrow keys) reads its label and note under the row while the others fade back. Where it's narrow, the oldest squares make room and the start label follows
- Combo Chart: bars and lines on one chart, in one tag; each series is `type: "bar"` (the default) or `"line"`, and a line of another kind of value takes an axis of its own on the right (`axis: "right"`, written with `rightFormatOptions`), its ticks on the same grid lines. Line Chart takes `axis: "right"` and `rightFormatOptions` too
- Numbers count to their new values when the data changes, as MetricCard's do: Donut Chart's legend, Bar List's values and shares, Treemap's total and tile values, Gauge's value and Progress Circle's percentage (with `CountTo` in `lib/count-to`, for your own numbers too). The Pricing Tiers block's prices count when the billing changes (they used to fade in again), and the Revenue Chart block's total when the period does
- Funnel Chart has a Motion edition: when the data changes, every value, share and drop turns on odometer wheels while the bars and the flow glide to their new heights
- Funnel Chart: conversion step by step, in one tag (`<FunnelChart data={steps} />`): each step's value and its share of the first step (or, with `percent="previous"`, of the step before) written out, the flow narrowing between the bars and how many dropped written above each one; the bars and their values rise in; when the data changes the bars and the flow ease to their new heights and the numbers count to theirs
- Month Picker: a month (or, with `view="year"`, a year) picked in a field, in one tag (`<MonthPicker label="Report month" />`); for monthly and yearly reports, billing periods and card expiry, where a day picker asks for too much. Arrow keys move through the months, the year opens a grid of years, and `min`/`max` limit what can be picked

### Fixed

- Donut Chart: hovering a slice or a legend row counts the middle to its value, and moving between rows (or across the gaps between slices) no longer drops the hover for a moment
- Avatar Group with showNames: avatars with initials and the +N count sat 3px lower than the ones with a picture; they line up now

## [1.2.0] - 2026-11-10

### Added

- Action Bar has a Motion edition: it rises in on the appear spring and drops away quicker
- Swap: content that changes in place, in one tag (`<Swap value={copied}>{copied ? <Check /> : <Copy />}</Swap>`): the old content fades out while the new one arrives (fade, rise or pop), or after it (`wait`); for an icon turning into a check, a label after an action, a form giving way to a thank-you. With a Motion edition, in which what's around glides to the new size
- Glide: an element that glides to its new place and size when the layout changes (a row as a list is sorted, a card as the view turns to a grid), or to another place by a shared `layoutId` (a highlight moving between cards). Its Motion edition does the gliding; without motion it's simply the element
- RevealList, and `as` on Reveal: a list whose rows grow in when added, fold away when removed and glide to their new places in the Motion edition
- Reveal: content that appears and disappears in place, in one tag (`<Reveal open={failed}>…</Reveal>`), its height growing so what's below moves down smoothly instead of jumping; for an error under a field or in a dialog, a hint, a field that depends on another. With a Motion edition: the height glides, what's inside rises as it fades in, and closing never cuts a line
- Sortable: items you put in order by dragging, in one tag with the same parts as List: rows with a grip (or the whole row), numbered priorities, or a grid of tiles such as a product's photos. Mouse, touch (press and hold) and keyboard (Space, the arrow keys, Space), each step announced; `onReorder` gets the new order

### Changed

- Menus, popovers and tooltips open as calmly as the Motion editions: Dropdown Menu, Context Menu, Menubar, Select, Popover, Hover Card, Tooltip and Navigation Menu's panel rise 6px on the standard curve, without the overshoot and the blur
- Menubar: moving from one open menu to the next swaps the panels at once, as in a desktop app; only opening and closing the bar animate
- Data Table's Export menu lists the formats with icons and a chevron on its button, like the other export menus; its heading shows only when rows are selected
- Autocomplete's list lines up with the field's box: with a prefix (a search icon) it started after the icon, narrower than the field; a press on the prefix no longer closes it
- Scroll Shadow takes `fade="end"`: only the end fades while there's more, for a list whose headings stick to its top (the docs sidebar)
- `npx create-dashral --pro` (0.2.3) never stops at Git's username and password prompt: without access it says at once what to do (accept the GitHub invitation, then `gh auth login`, or `--from` with SSH), and a lost connection is told apart from a missing invitation. With `--no-install` it clones Pro and prints the install and `pnpm dashral init` to run, instead of stopping at the setup, which needs the dependencies. Pro stays the monorepo so `pnpm dashral update` can bring in new apps and their migrations
- `npx create-dashral` without a folder asks for the project's name (Enter takes `my-app`), as create-next-app does, instead of printing its help; a flag's value (`--template classic`) is never taken for the folder
- `npx shadcn add @dashral/<name>` works with nothing to set up: Dashral is in shadcn's registry directory. The README, `@dashral/ui`'s README and a flat project's README now lead with the name, and the repository README keeps the full URL beside it
- The README puts copying the source with the shadcn CLI first and installing from npm second
- Dashral Pro's repository moved to github.com/dashral-ui/dashral-pro (a GitHub organization, which Polar's repository benefit needs; GitHub forwards the old address); `npx create-dashral --pro` (0.2.2) clones it from there

### Fixed

- Editable Text no longer cuts its text 12px short
- Report Header works out today's dates in the browser, so a page rendered ahead of time (a static build) no longer shows its build day and fails to hydrate

## [1.1.1] - 2026-11-06

### Changed

- `pnpm dashral init` (and so `npx create-dashral`) leaves out demo.dashral.com's stand-in sign-in (`app/api/demo`, `lib/demo-sign-in.ts`, `proxy.ts`, a cookie and no accounts): the sign-in, sign-up and two-factor pages stay, and `lib/sign-in.ts` is the one place to connect them to your auth (README → Make it yours, Add sign-in in a flat project's README)

## [1.1.0] - 2026-11-06

### Added

- Data Table: `autoResetPage={false}` keeps the page while rows are edited in place, such as a count typed into a cell; a new search or filter still starts from the first page
- The Classic dashboard: Finance, Projects, Support, Inventory and Monitoring pages, built on data tables you can filter, select, export and edit in place and on the kit's charts, plus an AI assistant, Getting started and a two-factor sign-in page, in all three languages
- `@dashral/ui` and `@dashral/motion` on npm: `npm install @dashral/ui`, import `@dashral/ui/globals.css` once, then `import { Button } from "@dashral/ui/components/button"`; the shadcn registry stays for copying the source
- `pnpm dashral init --layout flat` makes the app a Next.js project of its own: its files at the root, `@dashral/ui` from npm, no packages, turbo or workspace; `npx create-dashral` now does this by default, and `--monorepo` keeps the repository's layout for `pnpm dashral update`
- `npx create-dashral my-app` starts a new dashboard in one command: it clones the newest release, installs it and runs `pnpm dashral init` with the options you give it (`--pro` for Dashral Pro); the theme customizer's **Copy setup command** now gives this command for the look you picked
- `pnpm dashral init` and `pnpm dashral update` know Classic's new pages: Inset only and blank pages leave them out, and an update doesn't bring new Classic pages into an Inset-only app
- Aspect Ratio: a box that keeps its shape (16 / 9, 4 / 3, a square) as it resizes, for an image, a video or a map
- Banner: a strip across the page for news that concerns everyone, with a title, an action and a close button, full width or floating
- Button Group: buttons joined into one control, side by side or stacked, for a toolbar or a split button with a menu
- Code Block: code to read and copy, with a file name or tabs, line numbers, marked lines and wrapping
- Collapsible: one section that opens and closes under its title, with a count or badge beside it
- Color Picker: a hex field with a swatch that opens saturation, brightness and hue (keyboard too), presets and a pick from the screen
- Countdown: time left until a moment, in boxes or one line, with unit names in the reader's language
- Description List: terms and their values in one tag, beside each other, at either end or stacked in columns
- Lightbox: a grid of pictures that opens each one large, with arrows, swipes and captions
- Menubar: the row of menus along the top of an app (File, Edit, View), with the same items as Dropdown Menu
- Navigation Menu: a site's main navigation, with menus that open a panel of links with icons and descriptions
- Phone Input: a phone number with a searchable country list, grouped as it's typed and given in international form (E.164)
- Progress Circle: progress as a ring for small spaces, with the percentage or an icon in the middle
- Prose: good-looking text from the HTML that Markdown, MDX or a CMS produces, for a blog, docs or a changelog
- Rating: a star rating that works with the keyboard and in forms, with words for each value, and a read-only average with fractions
- Action Bar: the bar that rises from the bottom while rows are selected, with the count, actions for them and a way to clear the selection
- Autocomplete: a text field that suggests as you type, where any text is still a valid answer, with rich suggestions and your own search
- Checkbox Group: several checkboxes under one label, as a list or cards, with "Select all" and a limit
- Indicator: a dot or a count on the corner of a button, an avatar or a tab, scaling in and out
- List: rows with a picture, a title, details and actions, linking as a whole, that move their details under the text where it's narrow
- Page Header: the top of an admin page, with a breadcrumb or a back link, the title, a description, details, actions and tabs
- Relative Time: a moment as people say it ("3 minutes ago", "yesterday"), in the reader's language and kept current
- Date Picker: `withTime` adds a time field under the calendar; the value is the day at that time
- Editable Text: text you click to change in place, the same size as it was, with checks and saves that can fail and undo themselves
- Form Section: one group of a settings page, its title and description beside the fields, plain or in a card with a Save bar
- JSON Viewer: JSON to read and explore, objects and arrays folding with their size shown, colored values, pages for long arrays and copy
- Time Zone Select: every time zone with today's offset, its city and its name in the reader's language, searchable, or the reader's own
- Input: `strength` on a password shows a meter (weak to strong) and, with "rules", the rules it counts, ticked as they're met

### Fixed

- Tabs (and their Motion edition): a row of tabs wider than its space, on a phone, scrolls sideways and keeps the picked tab in sight, instead of running out of the page
- Data Table: on a phone, the page count and its buttons move under "Rows per page" when they don't fit beside it

## [1.0.0] - 2026-11-04

The first release of Dashral: React components, their motion editions and a Next.js admin dashboard, free and open source.

### Added

- `@dashral/ui`: 78 accessible components on Radix UI and Tailwind CSS v4, in twelve groups: Actions, Inputs, Selects, Dates, Overlays, Navigation, Layout, Data display, Feedback, Charts, Effects and AI. Each takes its props in one tag, with labels, hints and errors wired up for screen readers
- Charts in plain SVG: area, line, bar, donut, sparkline, candlestick, heatmap, treemap, gauge and bar list, with tooltips, keyboard focus and a table version for screen readers
- `@dashral/motion`: motion editions of 26 components on motion/react, with the same props. Springs from shared tokens, one highlight that glides between items, numbers that turn on odometer wheels, controls you drag and hold, limits you can feel, and reduced motion honoured everywhere. Its libs (`tokens`, `odometer`, `text-morph` and more) are exported for your own code
- Themes: `themes.css` sets the primary color, light and dark backgrounds, card style, font and radius as data attributes, on the whole app or on one element, with six presets
- Languages: `LocaleProvider` with English, Indonesian and Arabic, each language's plurals, number and date formats, and right-to-left layouts
- shadcn registry: every component, motion edition and lib can be added with `npx shadcn@latest add`, along with what it builds on
- The dashboard (`apps/demo`): Classic and Inset templates on Next.js 16 with an overview, files, settings, pricing, sign-in and sign-up, error pages, ⌘K search, notifications, a live theme customizer and three languages
- `pnpm dashral init` sets up your own app from a fresh clone (template, pages, languages, name and look), and `pnpm dashral update` brings in later releases

[Unreleased]: https://github.com/hasral/dashral/compare/v1.15.1...HEAD
[1.15.1]: https://github.com/hasral/dashral/compare/v1.15.0...v1.15.1
[1.15.0]: https://github.com/hasral/dashral/compare/v1.14.0...v1.15.0
[1.14.0]: https://github.com/hasral/dashral/compare/v1.13.0...v1.14.0
[1.13.0]: https://github.com/hasral/dashral/compare/v1.12.0...v1.13.0
[1.12.0]: https://github.com/hasral/dashral/compare/v1.11.0...v1.12.0
[1.11.0]: https://github.com/hasral/dashral/compare/v1.10.0...v1.11.0
[1.10.0]: https://github.com/hasral/dashral/compare/v1.9.0...v1.10.0
[1.9.0]: https://github.com/hasral/dashral/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/hasral/dashral/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/hasral/dashral/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/hasral/dashral/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/hasral/dashral/compare/v1.4.1...v1.5.0
[1.4.1]: https://github.com/hasral/dashral/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/hasral/dashral/compare/v1.3.1...v1.4.0
[1.3.1]: https://github.com/hasral/dashral/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/hasral/dashral/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/hasral/dashral/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/hasral/dashral/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/hasral/dashral/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/hasral/dashral/releases/tag/v1.0.0
