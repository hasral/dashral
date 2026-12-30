"use client"

// The editor's code is still in @dashral/ui, where the old import keeps working until 2.0; then it moves here. A
// component and types of its own, not `export … from`: a plain re-export would carry the old import's @deprecated.

import * as React from "react"
import {
  RichTextEditor as Base,
  type Editor as BaseEditor,
  type RichTextEditorClassNames as BaseClassNames,
  type RichTextEditorProps as BaseProps,
  type RichTextTool as BaseTool,
} from "@dashral/ui/components/rich-text-editor"

type Editor = BaseEditor
type RichTextEditorClassNames = BaseClassNames
type RichTextEditorProps = BaseProps
type RichTextTool = BaseTool

/**
 * A rich text field in one tag: headings, bold, italic, lists, quotes and links from a toolbar, the keyboard (⌘B) or
 * markdown as you type (## , - , > , **bold**). Its value is HTML, so it works in forms and with a label, hint and
 * error like any field. Built on Tiptap.
 */
function RichTextEditor(props: RichTextEditorProps) {
  return <Base {...props} />
}

export { RichTextEditor, type RichTextEditorProps, type RichTextTool, type RichTextEditorClassNames, type Editor }
