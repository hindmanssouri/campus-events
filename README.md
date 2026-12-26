# AUT BME — Campus Events Portal

## Purpose

A responsive, client-side university event portal built from the supplied starter project. Visitors can browse events, view full details, register, and cancel registrations. Organisers can add, edit, and delete events. Event and registration changes are saved in the current browser and restored after refreshing.

## Redesign edition

This version builds on the submitted coursework implementation. It keeps the original event data and core JavaScript functions, with a new responsive honey yellow, cocoa brown, warm cream, peach and sage design.

### Added interactions

- Save and unsave events with the heart button; filter the catalogue using **Saved events**. Favorites are stored separately under `aut-favorites`.
- **Surprise me** clears discovery filters, chooses a random event with available places, scrolls to it, and highlights the card.
- **Reset filters** restores the whole catalogue and default date sort.
- Category-colored card artwork, date badges, live result and registration counts.
- A small confetti animation after successful registration; animations respect the browser's reduced-motion preference.
- Registration and editing remain native dialogs with Escape support and keyboard focus handling. Add-event fields remain behind an expandable button.
- Mobile navigation closes after choosing a section.

`setupDiscovery()`, `categoryTone()`, `resetDiscovery()`, `notify()` and `celebrate()` contain the additional behavior in `js/app.js`. `renderEvents()` builds the artwork and save controls using DOM elements and `textContent`.

This is a static demonstration, including on GitHub Pages. Each visitor's events, bookings and favorites exist only in their browser. Changes are not shared across devices or users. Management is a local editing interface, not an authenticated administrator system. The sample November 2026 event dates are preserved from the submitted assignment.

## Technologies

- HTML5 for the page structure, forms, and native popup dialogs.
- CSS3 for section panels, event cards, popup styling, and responsive adjustments.
- Bootstrap 5.3.3, loaded from its official CDN, for the grid, navigation, buttons, and form controls.
- Vanilla JavaScript for data handling, validation, rendering, and interactions.
- Fetch and JSON for asynchronous initial catalogue loading.
- Browser localStorage for persistence.

No package installation, build system, backend, user account, or database server is required. Python is used only to serve the static files locally.

## Run the project

### Requirements

- Python 3.
- A current desktop browser.
- Internet access to load Bootstrap from the CDN.

### Steps

1. Extract the submission ZIP.
2. Open a terminal in the folder containing `index.html`.
3. Start the server:

   ```bash
   python3 -m http.server 8000
   ```

   On Windows, use `py -m http.server 8000` if necessary.

4. Keep the terminal open and visit http://localhost:8000.
5. To stop the server, press Ctrl+C in the terminal.

Do not open `index.html` directly: Fetch needs the application to be served through HTTP to load the JSON file reliably. If port 8000 is occupied, stop the existing server or choose another port, such as 8001, and open the corresponding address. A different port uses separate browser storage.

If styles appear outdated after replacing files, force a reload with Command+Shift+R on macOS or Ctrl+Shift+R on Windows/Linux.

## Project files

| File | Responsibility |
| --- | --- |
| `index.html` | Navigation, catalogue controls, section containers, forms, and dialog containers |
| `css/styles.css` | Original colour palette, section separation, card styling, feedback colours, popup sizing, and mobile adjustments |
| `js/app.js` | Startup, data loading, filtering/sorting, DOM rendering, registration, management, validation, and persistence |
| `data/events.json` | Initial event catalogue used when saved state is unavailable |
| `README.md` | Startup instructions and implementation overview |

The submission also includes the screenshots PDF and demonstration video. IntelliJ configuration folders are not needed to run the application.

## Application state and data model

JavaScript keeps the current state in two arrays:

- `events`: event objects with `id`, `title`, `category`, `date`, `location`, `description`, and `capacity`.
- `registrations`: booking objects with `eventId`, `name`, and `email`.

`registration.eventId` references `event.id`, so bookings remain linked when an event title or date changes. New events receive an ID through `crypto.randomUUID()`.

Two additional variables track form selection: `selectedEventId` identifies the event being registered for, and `editingEventId` identifies the event being edited. A null editing ID means the management form is in Add mode.

Available places are derived from the data rather than maintained as a separate saved counter:

```text
available places = event capacity − registrations for that event
```

`getAvailablePlaces(event)` performs this calculation. Catalogue rendering, availability sorting, registration checks, and edited-capacity validation reuse it.

## Startup and asynchronous loading

`DOMContentLoaded` calls `initializeApp()` after the HTML is parsed. Startup connects popup and validation behaviour, attempts to restore saved state, renders the initial views, and attaches control/form listeners.

`loadSavedData()` returns true when saved data can be restored. Otherwise, startup awaits `loadEvents()`, which fetches `data/events.json`. The loader checks `response.ok`, parses the response with `response.json()`, and updates the category options and catalogue. Network, unsuccessful HTTP responses, and parsing errors are handled with visible loading feedback and a technical console message.

## Event catalogue, search, filtering, and sorting

`renderEvents(eventsToDisplay)` creates DOM elements for the supplied events. Each card displays title, category, a short description, date/time, location, capacity, and available places. Descriptions longer than 110 characters are shortened for the summary; the full description remains available in Details and is not changed in the stored data.

Details and Back switch between the card's summary and full-information containers using their `hidden` properties. The Register button remains outside these containers.

`updateCatalogue()` reads all three controls on every update:

1. Trim and lowercase the search text.
2. Filter by title, description, or location, using case-insensitive comparisons.
3. Apply the selected category, unless All categories is selected.
4. Sort the matching events by date ascending, title A–Z, or available places descending.
5. Render the result and display a helpful no-results message when necessary.

Because all controls are read together, search, category, and sort selections do not overwrite one another. Filtering creates a new array, so sorting the results does not reorder the underlying catalogue array.

`updateCategoryFilter()` rebuilds distinct category options from current events, preserving the selected category when it still exists. Newly added categories therefore become available automatically.

## Registration and cancellation

Register selects the event, resets the registration form, clears old feedback, and opens the native registration dialog. The form collects full name, email, and a required confirmation checkbox.

HTML `required` attributes and the email input type provide native validation. `handleRegistration()` prevents the default form reload, trims the name, normalises the email to lowercase, and checks that:

- The name is not just whitespace.
- The selected event still exists.
- The event has available places.
- The same email is not already registered for that event, ignoring letter case.

On success, the handler adds the booking, saves state, refreshes the catalogue and registration list, resets the form, and shows green success feedback. Registration is blocked for a full event both by a disabled Register button and by a submit-time capacity check.

`renderRegistrations()` displays event title, attendee name, email, date/time where available, and a cancellation action. Cancelling requires confirmation. The handler filters out the selected booking, saves the new array, rerenders the list, and recalculates catalogue seats. If no bookings remain, an empty-state message is shown.

## Event management

`renderEventManagement()` displays the entire current catalogue with Edit and Delete buttons. This list is independent of catalogue search/filter restrictions.

### Add

The Add an event button expands a native `details` element containing the form. `handleEventSave()` reads and validates the fields, creates a new event in Add mode, saves state, and refreshes the views. After a successful save, the form resets and collapses; feedback stays visible above it.

### Edit

Edit sets `editingEventId`, fills the existing form with the event's data, and temporarily moves that same form into an edit dialog. Saving updates the existing object's properties while preserving its ID. Cancel, the close button, or Escape discards unsaved edits and returns the form to its original Add location.

The shared form avoids duplicate input IDs and duplicated add/edit validation. `resetEventForm()` restores Add mode. Edited titles and dates are also reflected in My registrations.

### Validation and deletion

Title, category, date/time, location, and description are required. Trimmed text must be nonempty, the date must be parseable, and capacity must be a positive whole number. An edit cannot reduce capacity below the current registration count.

Deleting an event requires confirmation. It removes the event and all registrations referencing its ID, clears affected form selections, saves state, and refreshes the lists and categories.

## Persistence and invalid saved data

`saveData()` serialises both arrays with `JSON.stringify()` under these localStorage keys:

- `faculty-events`
- `faculty-registrations`

Saving occurs after successful registration, cancellation, event addition/editing, and deletion. It is not performed merely for searching or rendering.

`loadSavedData()` uses `JSON.parse()` and validates the temporary parsed data before assigning it to application state. Checks include array structure, required event text, unique event IDs, valid dates, positive integer capacity, valid registration details, existing referenced events, duplicate bookings, and capacity limits.

Missing registration data defaults to an empty array. An intentionally empty saved catalogue remains empty rather than being replaced by the initial JSON. Invalid saved state is rejected with feedback, and startup attempts the initial catalogue instead.

Data belongs to the current browser and origin. It is not shared across browsers or devices and does not modify `data/events.json`. Clearing site data removes saved changes. Moving the project folder does not change browser storage if the website address stays the same.

## Interface, accessibility, and feedback

The original blue, white, and pale-background palette is retained. Catalogue, registrations, and management are separated into bordered panels. Cards have consistent padding, readable headings, and clear action buttons.

Bootstrap's responsive grid shows one catalogue card per row at narrow widths, two at medium widths, and three at large widths. The navigation collapses on smaller screens. Popup width and height are limited so their contents can scroll on a narrow display.

Native `dialog` elements are opened with `showModal()`, providing a backdrop and keyboard focus containment. Register and Edit open popups; Add remains an expandable form on the page.

Inputs have associated labels. `setFeedback()` displays explicit green success or red error messages with live-region roles, so colour is not the only indication. `setupValidationFeedback()` also exposes native input-validation messages within the forms. Destructive actions use confirmation prompts rather than routine success alerts.

Dynamic event and attendee text is rendered with `textContent` instead of raw HTML. Rendering containers are cleared before rebuilding them to prevent duplicate cards. Listeners on permanent controls are connected once at startup.

## Checks performed

Development checks covered the main registration and management flows, combined search/filter/sort, empty states, duplicate prevention, full events, capacity reduction protection, cancellation, deletion of related bookings, and persistence after refresh. Desktop and narrow-screen layouts were checked visually.

The popup changes were checked for registration submission, duplicate feedback, event editing, form restoration, and Add-form collapse. Short-description previews were checked against the complete Details text. Isolated JavaScript tests checked missing/empty/invalid saved data and initial JSON loading failures; these tests did not alter browser data.


## Publish on GitHub Pages

1. Create a public GitHub repository, for example `campus-events`.
2. Upload the contents of this folder so `index.html`, `css/`, `js/` and `data/` are at the repository root. Do not upload the containing ZIP itself.
3. Commit the files to the `main` branch.
4. Open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select **main** and **/(root)**, then save.
5. Wait for the Pages deployment to finish. GitHub displays the website URL on that same page.

The empty `.nojekyll` file disables Jekyll processing. All application asset and data paths are relative, so the project works under a GitHub Pages repository subpath. No build command, secret, server, or dependency installation is needed for deployment.

Official instructions: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

`package.json` and `serve.py` are optional local preview helpers. You can still use the Python command in the Run section without either helper.

## Redesign verification

Browser checks covered saving favorites and restoring them after reload, the saved-only filter, surprise selection, registration, case-insensitive duplicate rejection, registration restoration after reload, editing without duplicate cards, and cancellation. A 375-pixel iframe check confirmed one-column cards, no horizontal overflow, working mobile navigation, and a registration popup that fits the viewport. JavaScript syntax was also checked with `node --check js/app.js`.
