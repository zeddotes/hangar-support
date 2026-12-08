# Vuetify findings

These notes come from building the portal with Vuetify 3, not from a general survey.

## Component flexibility

`v-data-table` covered sorting, pagination, and per-column slots for status and priority chips. Its built-in search looks at every column, so ID and title search is a computed list passed in as `items`. The `no-data` slot is the empty filter state.

`v-form`, `v-text-field`, `v-textarea`, and `v-select` were enough for the request form and the triage controls. Rules on the fields match the server limits. `v-dialog` is used only to collect the resolution comment. `v-timeline` renders history. `v-snackbar` and `v-alert` carry success and error feedback. `v-skeleton-loader` covers the first fetch.

The app shell is `v-app`, `v-navigation-drawer`, and `v-app-bar`. `useDisplay` switches the drawer from permanent on a wide window to a temporary overlay on a narrow one.

## Accessibility

Fields use visible labels, the drawer items are links, and the app bar theme button has an accessible name. A skip link points at `v-main`.

Chart.js draws on a canvas, which does not expose the bar values. Each chart has a text list of the same counts, and the canvas wrapper is `aria-hidden`.

Clicking a table row opens the ticket, but that click is pointer-only. Keyboard users get an Open link in the row. Vuetify does not turn the row into a button.

Clearable fields add a button whose accessible name contains the field label (`Clear Search by ID or title`). A label query then matches both the input and the button. Target the textbox role.

Selects put `role="combobox"` on both the field and the inner input. The input is the one named by the label, and clicking it does not open the menu. The menu opens from the `.v-field` wrapper.

## Customization

Light and dark palettes live on the Vuetify theme and use the RCAF centennial colours: royal blue `#003080`, red `#D2291C`, cosmic black `#00132A`, true blue `#1F486D`, and pearl grey `#D9DBDD`. The header and drawer stay cosmic black in both themes. The app bar toggles `theme.global.name` for the working surface. Default props set outlined inputs and the card radius, so the forms stay consistent without per-field styling.

Bar colors are read from the active theme. The chart component is keyed on the theme name, so toggling dark mode redraws the bars. Chart.js still owns the axis and grid colors. Those do not follow `on-surface` unless they are passed in by hand.

## Maintainability

Statuses, categories, priorities, length limits, and the ticket types live in `@hangar/shared`. The form and the server import that module, so a new priority is one list.

Workflow rules are in one function, `applyPatch`, and the Vitest suite calls them through HTTP. The screens only offer the next legal status. The server still rejects a skipped or backward change, a missing assignee, and a resolve without a comment.

There is no client store. Each view fetches when it opens. That stays understandable while only one screen edits a ticket. It would get awkward if several visible screens had to update together.

## Limitations

Vuetify has no chart component. Status and category breakdowns leave the framework for vue-chartjs. A trend chart would be another chart, not a Vuetify feature.

The Material Design icon font is pulled in whole. The production bundle warns on a chunk over 500 kB, mostly Vuetify plus that font.

`v-data-table` sorts and pages well, and it does not make a row a keyboard control. Selects and clearable fields also need care: the menu opens from the field wrapper, not the inner input, and the clear button repeats the field's label. Canvas charts need a text equivalent. Those are the gaps this portal had to cover outside the component defaults.

The API is in-memory. A restart drops new tickets. That matches the exercise and is not a Vuetify limit.
