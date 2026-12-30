# @dashral/editor

[Dashral](https://dashral.com)'s rich text editor for React, on [Tiptap](https://tiptap.dev): a toolbar, keyboard
shortcuts and markdown as you type. Its value is HTML, so it works in a form with a label, a hint and an error, like any
field of [@dashral/ui](https://www.npmjs.com/package/@dashral/ui).

```bash
npm install @dashral/ui @dashral/editor
```

Import the styles after `@dashral/ui`'s:

```css
@import "@dashral/ui/globals.css";
@import "@dashral/editor/styles.css";
```

Then use it:

```tsx
import { RichTextEditor } from "@dashral/editor/components/rich-text-editor"

export function Description() {
  return <RichTextEditor label="Description" name="description" />
}
```

Props and examples: [dashral.com/components/rich-text-editor](https://dashral.com/components/rich-text-editor). Moving
from `@dashral/ui/components/rich-text-editor`? See [Upgrading to 2.0](https://dashral.com/docs/upgrading).

MIT licensed.
