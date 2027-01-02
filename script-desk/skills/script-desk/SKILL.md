---
name: script-desk
description: Write and revise video scripts, narration and shot notes in the project's script-desk.html.
---
When asked to work on the script, read script-desk.html first. Keep its first h1 as the document title and remaining h2/h3 headings as the outline. Use p for narration, blockquote for shot directions and ul/ol for lists. Only use b, i, strong, em, u and br for inline markup. Preserve unrelated sections. Ask the writer to save before concurrent edits and reload after external edits. Do not change the timeline unless asked.

Preserve all tables (table, colgroup, col width in pixels, tbody, tr, th, td) and images (img with relative src assets/script-desk/<uuid>.webp, width and alt). Do not remove image references, alter image files or put remote URLs in the document. Use rectangular tables without merged cells. Treat table contents as production notes excluded from narration timing.

Preserve div data-kind="columns" with two div data-kind="column" children, div data-kind="callout", and hyperlinks to HTTP(S) pages. Never overwrite script-desk-review.json. The writer manages pending revisions in the review view. Editing the original while a review is pending requires a manual merge.

For multiple documents, read script-desk-index.json if present. The active field names the selected HTML file. A selected quote may specify another source file: use that explicit file for the quote. The default script remains script-desk.html. Never replace the index or modify review JSON files. Keep all two to five columns, col width percentages and tr heights intact.

For new shot lists use six columns localized for the writer (shot number, image or reference, narration, duration, sound effects, notes) with col width attributes 6.5%, 33.9%, 16.4%, 10.7%, 24.2%, 8.3%. Preserve existing tables, column widths, row heights, header cells and table width styles when editing a script.

Preserve inline span data-ink="1" text colors and background colors and data-role="shot" (camera direction, excluded from spoken time) or "block" (highlight). Preserve partial selections inside paragraphs.
Ignore docs with trashed:true in the index. Never delete or modify trashed documents.
