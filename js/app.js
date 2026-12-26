"use strict";

let events = [];
let registrations = [];
let selectedEventId = null;
let editingEventId = null;

document.addEventListener("DOMContentLoaded", initializeApp);

async function initializeApp() {
    setupDiscovery();
    setupPopups();
    setupValidationFeedback();
    const restored = loadSavedData();

    if (restored) {
        updateCategoryFilter();
        updateCatalogue();
    } else {
        await loadEvents();
    }

    renderRegistrations();
    renderEventManagement();

    document.getElementById("search-input")
        .addEventListener("input", updateCatalogue);

    document.getElementById("category-filter")
        .addEventListener("change", updateCatalogue);

    document.getElementById("sort-order")
        .addEventListener("change", updateCatalogue);

    document.getElementById("registration-form")
        .addEventListener("submit", handleRegistration);

    document.getElementById("event-form")
        .addEventListener("submit", handleEventSave);

    document.getElementById("cancel-edit")
        .addEventListener("click", () => {
            resetEventForm();
            document.getElementById("management-message").textContent = "";
        });
}

async function loadEvents() {
    try {
        const response = await fetch("data/events.json");

        if (!response.ok) {
            throw new Error("Failed to load events");
        }

        events = await response.json();

        updateCategoryFilter();
        updateCatalogue();
    } catch (error) {
        document.getElementById("events-message").textContent =
            "Couldn't load events. Try refreshing the page.";

        console.error(error);
    }
}

function renderEvents(eventsToDisplay) {
    const container = document.getElementById("event-list");
    container.replaceChildren();

    for (const event of eventsToDisplay) {
        const column = document.createElement("div");
        column.className = "col-12 col-md-6 col-lg-4";

        const card = document.createElement("div");
        card.className = "card h-100";
        card.dataset.eventId = event.id;
        card.dataset.tone = String(categoryTone(event.category));
        const cover = document.createElement("div");
        cover.className = "event-cover";
        const stamp = document.createElement("span");
        stamp.className = "cover-symbol";
        stamp.setAttribute("aria-hidden", "true");
        stamp.textContent = ["✳", "◒", "✦", "◎"][categoryTone(event.category)];
        const dateBadge = document.createElement("span");
        dateBadge.className = "date-badge";
        const eventDate = new Date(event.date);
        dateBadge.textContent = eventDate.toLocaleDateString("en-GB", {day:"numeric",month:"short"});
        const favorite = document.createElement("button");
        favorite.type = "button";
        favorite.className = "favorite-button";
        favorite.textContent = favorites.includes(event.id) ? "♥" : "♡";
        favorite.setAttribute("aria-label", "Save " + event.title);
        favorite.setAttribute("aria-pressed", String(favorites.includes(event.id)));
        favorite.addEventListener("click", () => {
            favorites = favorites.includes(event.id) ? favorites.filter(id => id !== event.id) : [...favorites, event.id];
            try { localStorage.setItem("aut-favorites", JSON.stringify(favorites)); } catch { notify("Favorites could not be saved in this browser."); }
            updateCatalogue();
        });
        cover.append(stamp, dateBadge, favorite);
        card.append(cover);

        const body = document.createElement("div");
        body.className = "card-body";

        const title = document.createElement("h3");
        title.className = "card-title h5";
        title.textContent = event.title;

        const paragraph = document.createElement("p");
        paragraph.className = "event-category";
        paragraph.textContent = event.category;

        const description = document.createElement("p");
        description.className = "card-text";
        description.textContent = event.description.length > 110
            ? event.description.slice(0, 107).trimEnd() + "…"
            : event.description;

        const date = document.createElement("p");
        date.className = "card-text";
        date.textContent = "Date: " + event.date.replace("T", " at ");

        const location = document.createElement("p");
        location.className = "card-text";
        location.textContent = "Location: " + event.location;

        const capacity = document.createElement("p");
        capacity.className = "card-text";
        capacity.textContent = "Capacity: " + event.capacity;

        const placesAvailable = getAvailablePlaces(event);

        const availability = document.createElement("p");
        availability.className = "event-availability";
        availability.textContent = "Available Places: " + placesAvailable;

        const details = document.createElement("button");
        details.className = "btn btn-outline-primary";
        details.textContent = "Details";
        details.type = "button";

        const eventDetails = document.createElement("div");
        eventDetails.hidden = true;

        const detailsTitle = document.createElement("h4");
        detailsTitle.textContent = event.title;

        const detailsCategory = document.createElement("p");
        detailsCategory.textContent = "Category: " + event.category;

        const detailsDate = document.createElement("p");
        detailsDate.textContent =
            "Date: " + event.date.replace("T", " at ");

        const detailsLocation = document.createElement("p");
        detailsLocation.textContent = "Location: " + event.location;

        const detailsDescription = document.createElement("p");
        detailsDescription.textContent =
            "Description: " + event.description;

        const detailsCapacity = document.createElement("p");
        detailsCapacity.textContent = "Capacity: " + event.capacity;

        const detailsAvailability = document.createElement("p");
        detailsAvailability.textContent =
            "Available places: " + placesAvailable;

        eventDetails.append(detailsTitle);
        eventDetails.append(detailsCategory);
        eventDetails.append(detailsDate);
        eventDetails.append(detailsLocation);
        eventDetails.append(detailsDescription);
        eventDetails.append(detailsCapacity);
        eventDetails.append(detailsAvailability);

        const summary = document.createElement("div");

        summary.append(title);
        summary.append(paragraph);
        summary.append(description);
        summary.append(date);
        summary.append(location);
        summary.append(capacity);
        summary.append(availability);

        details.addEventListener("click", () => {
            eventDetails.hidden = !eventDetails.hidden;
            summary.hidden = !eventDetails.hidden;
            details.textContent = eventDetails.hidden ? "Details" : "Back";
        });

        const registerButton = document.createElement("button");
        registerButton.type = "button";
        registerButton.className = "btn btn-primary ms-2";
        registerButton.textContent = "Register";
        registerButton.disabled = placesAvailable <= 0;

        registerButton.addEventListener("click", () => {
            selectedEventId = event.id;

            document.getElementById("registration-form").reset();
            document.getElementById("registration-message").textContent = "";

            document.getElementById("selected-event-title").textContent =
                "Event: " + event.title;

            const section =
                document.getElementById("registration-section");

            section.showModal();
            document.body.classList.add("popup-open");
        });

        body.append(summary);
        body.append(eventDetails);
        const actions = document.createElement("div");
        actions.className = "event-actions";
        actions.append(details, registerButton);
        body.append(actions);

        card.append(body);
        column.append(card);
        container.append(column);
    }
}

function updateCatalogue() {
    const searchText = document.getElementById("search-input")
        .value.trim().toLowerCase();

    const category =
        document.getElementById("category-filter").value;

    const matchingEvents = events.filter(event => {
        const matchesSearch =
            event.title.toLowerCase().includes(searchText) ||
            event.description.toLowerCase().includes(searchText) ||
            event.location.toLowerCase().includes(searchText);

        const matchesCategory =
            category === "" || event.category === category;

        return matchesSearch && matchesCategory && (!savedOnly || favorites.includes(event.id));
    });

    const sortOrder = document.getElementById("sort-order").value;

    if (sortOrder === "date") {
        matchingEvents.sort((a, b) =>
            new Date(a.date) - new Date(b.date)
        );
    } else if (sortOrder === "title") {
        matchingEvents.sort((a, b) =>
            a.title.localeCompare(b.title)
        );
    } else if (sortOrder === "places") {
        matchingEvents.sort((a, b) =>
            getAvailablePlaces(b) - getAvailablePlaces(a)
        );
    }

    renderEvents(matchingEvents);
    document.getElementById("results-count").textContent = `${matchingEvents.length} event${matchingEvents.length === 1 ? "" : "s"} to explore`;

    document.getElementById("events-message").textContent =
        matchingEvents.length === 0
            ? "No events match your search or category. Try changing them."
            : "";
}

function updateCategoryFilter() {
    const filter = document.getElementById("category-filter");
    const previousCategory = filter.value;

    filter.replaceChildren();

    const allCategories = document.createElement("option");
    allCategories.value = "";
    allCategories.textContent = "All categories";
    filter.append(allCategories);

    const categories = [];

    for (const event of events) {
        if (!categories.includes(event.category)) {
            categories.push(event.category);

            const option = document.createElement("option");
            option.value = event.category;
            option.textContent = event.category;
            filter.append(option);
        }
    }

    filter.value = categories.includes(previousCategory)
        ? previousCategory
        : "";
}

function getAvailablePlaces(event) {
    let count = 0;

    for (const registration of registrations) {
        if (registration.eventId === event.id) {
            count++;
        }
    }

    return event.capacity - count;
}

function handleRegistration(submitEvent) {
    submitEvent.preventDefault();

    const name = document.getElementById("attendee-name")
        .value.trim();

    const email = document.getElementById("attendee-email")
        .value.trim().toLowerCase();

    const message = document.getElementById("registration-message");
    setFeedback("registration-message", "");

    if (name === "") {
        setFeedback("registration-message", "Please enter your full name.");
        return;
    }

    const event = events.find(event => event.id === selectedEventId);

    if (!event) {
        setFeedback("registration-message", "Please select an available event.");
        return;
    }

    if (getAvailablePlaces(event) <= 0) {
        setFeedback("registration-message", "This event is full.");
        return;
    }

    const alreadyRegistered = registrations.some(registration =>
        registration.eventId === selectedEventId &&
        registration.email.toLowerCase() === email
    );

    if (alreadyRegistered) {
        setFeedback("registration-message", "This email is already registered for this event.");
        return;
    }

    registrations.push({
        eventId: selectedEventId,
        name: name,
        email: email
    });

    saveData();

    updateCatalogue();
    renderRegistrations();

    document.getElementById("registration-form").reset();
    setFeedback("registration-message", "You’re on the list! Your next adventure is booked.", "success");
    celebrate();
}

function renderRegistrations() {
    document.getElementById("booking-count").textContent = registrations.length;
    const container = document.getElementById("registration-list");
    container.replaceChildren();

    if (registrations.length === 0) {
        container.textContent = "You have no registrations yet.";
        return;
    }

    for (const registration of registrations) {
        const event = events.find(event =>
            event.id === registration.eventId
        );

        const item = document.createElement("div");
        item.className = "border rounded p-3 mb-3";

        const title = document.createElement("h3");
        title.className = "h5";
        title.textContent = event ? event.title : "Event unavailable";

        const attendee = document.createElement("p");
        attendee.textContent = "Name: " + registration.name;

        const email = document.createElement("p");
        email.textContent = "Email: " + registration.email;

        item.append(title);
        item.append(attendee);
        item.append(email);

        if (event) {
            const date = document.createElement("p");
            date.textContent =
                "Date: " + event.date.replace("T", " at ");

            item.append(date);
        }

        const cancelButton = document.createElement("button");
        cancelButton.type = "button";
        cancelButton.className = "btn btn-outline-danger";
        cancelButton.textContent = "Cancel registration";

        cancelButton.addEventListener("click", () => {
            if (!confirm("Cancel this registration?")) {
                return;
            }

            registrations = registrations.filter(saved =>
                saved !== registration
            );

            saveData();

            setFeedback("bookings-notice", "Registration cancelled.", "success");

            renderRegistrations();
            updateCatalogue();
        });

        item.append(cancelButton);
        container.append(item);
    }
}

function handleEventSave(submitEvent) {
    submitEvent.preventDefault();

    const title = document.getElementById("event-title").value.trim();
    const category = document.getElementById("event-category").value.trim();
    const date = document.getElementById("event-date").value;
    const location = document.getElementById("event-location").value.trim();

    const description = document.getElementById("event-description")
        .value.trim();

    const capacity = Number(
        document.getElementById("event-capacity").value
    );

    const message = document.getElementById("management-message");
    setFeedback("management-message", "");

    if (!title || !category || !date || !location || !description) {
        setFeedback("management-message", "Please complete all event fields.");
        return;
    }

    if (Number.isNaN(new Date(date).getTime())) {
        setFeedback("management-message", "Please enter a valid date and time.");
        return;
    }

    if (!Number.isInteger(capacity) || capacity <= 0) {
        setFeedback("management-message", "Capacity must be a positive whole number.");
        return;
    }

    const isEditing = editingEventId !== null;

    if (isEditing) {
        const event = events.find(event =>
            event.id === editingEventId
        );

        if (!event) {
            setFeedback("management-message", "This event no longer exists.");
            return;
        }

        const registrationCount =
            event.capacity - getAvailablePlaces(event);

        if (capacity < registrationCount) {
            setFeedback("management-message", "Capacity cannot be lower than the number of registrations.");
            return;
        }

        event.title = title;
        event.category = category;
        event.date = date;
        event.location = location;
        event.description = description;
        event.capacity = capacity;

        if (selectedEventId === event.id) {
            document.getElementById("selected-event-title").textContent =
                "Event: " + event.title;
        }
    } else {
        events.push({
            id: crypto.randomUUID(),
            title: title,
            category: category,
            date: date,
            location: location,
            description: description,
            capacity: capacity
        });
    }

    saveData();

    updateCategoryFilter();
    updateCatalogue();
    renderRegistrations();
    renderEventManagement();
    resetEventForm();

    document.getElementById("add-event-panel").open = false;
    setFeedback("management-message", "");
    setFeedback("management-notice", isEditing
        ? "Event updated successfully!"
        : "Event added successfully!", "success");
}

function resetEventForm() {
    const popup = document.getElementById("edit-event-popup");
    if (popup.open) popup.close();
    document.getElementById("event-form-home")
        .after(document.getElementById("event-form"));
    document.body.classList.remove("popup-open");
    editingEventId = null;

    document.getElementById("event-form").reset();
    document.getElementById("event-form-title").textContent =
        "Add an event";
    document.getElementById("cancel-edit").hidden = true;
}

function renderEventManagement() {
    const container = document.getElementById("manage-event-list");
    container.replaceChildren();

    if (events.length === 0) {
        container.textContent = "No events to manage.";
        return;
    }

    for (const event of events) {
        const item = document.createElement("div");
        item.className = "border rounded p-3 mb-3";

        const title = document.createElement("h3");
        title.className = "h5";
        title.textContent = event.title;

        const information = document.createElement("p");
        information.textContent =
            event.category + " | " +
            event.date.replace("T", " at ") +
            " | Capacity: " + event.capacity;

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "btn btn-outline-primary";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            editingEventId = event.id;

            document.getElementById("event-title").value = event.title;
            document.getElementById("event-category").value = event.category;
            document.getElementById("event-date").value = event.date;
            document.getElementById("event-location").value = event.location;

            document.getElementById("event-description").value =
                event.description;

            document.getElementById("event-capacity").value =
                event.capacity;

            document.getElementById("event-form-title").textContent =
                "Edit event";

            document.getElementById("cancel-edit").hidden = false;
            document.getElementById("management-message").textContent = "";

            document.getElementById("edit-form-container")
                .append(document.getElementById("event-form"));
            document.getElementById("edit-event-popup").showModal();
            document.body.classList.add("popup-open");
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "btn btn-outline-danger ms-2";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            if (!confirm("Delete this event and its registrations?")) {
                return;
            }

            events = events.filter(saved => saved.id !== event.id);

            registrations = registrations.filter(registration =>
                registration.eventId !== event.id
            );

            saveData();

            if (editingEventId === event.id) {
                resetEventForm();
            }

            if (selectedEventId === event.id) {
                selectedEventId = null;
                document.getElementById("registration-form").reset();
                document.getElementById("registration-message").textContent = "";
                document.getElementById("registration-section").close();
            }

            updateCategoryFilter();
            updateCatalogue();
            renderRegistrations();
            renderEventManagement();

            setFeedback("management-notice", "Event deleted successfully!", "success");
        });

        item.append(title);
        item.append(information);
        item.append(editButton);
        item.append(deleteButton);
        container.append(item);
    }
}

function saveData() {
    localStorage.setItem("faculty-events", JSON.stringify(events));
    localStorage.setItem(
        "faculty-registrations",
        JSON.stringify(registrations)
    );
}

function loadSavedData() {
    try {
        const savedEvents = localStorage.getItem("faculty-events");
        const savedRegistrations =
            localStorage.getItem("faculty-registrations");

        if (savedEvents === null) {
            return false;
        }

        const parsedEvents = JSON.parse(savedEvents);
        const parsedRegistrations = savedRegistrations === null
            ? []
            : JSON.parse(savedRegistrations);

        if (!Array.isArray(parsedEvents) ||
            !Array.isArray(parsedRegistrations)) {
            throw new Error("Saved data must contain arrays");
        }

        const eventIds = [];

        for (const event of parsedEvents) {
            if (!event) {
                throw new Error("Invalid saved event");
            }

            const textFields = [
                event.id,
                event.title,
                event.category,
                event.date,
                event.location,
                event.description
            ];

            const validText = textFields.every(value =>
                typeof value === "string" && value.trim() !== ""
            );

            if (!validText ||
                Number.isNaN(new Date(event.date).getTime()) ||
                !Number.isInteger(event.capacity) ||
                event.capacity <= 0 ||
                eventIds.includes(event.id)) {
                throw new Error("Invalid saved event");
            }

            eventIds.push(event.id);
        }

        const checkedRegistrations = [];

        for (const registration of parsedRegistrations) {
            if (!registration ||
                typeof registration.name !== "string" ||
                registration.name.trim() === "" ||
                typeof registration.email !== "string") {
                throw new Error("Invalid saved registration");
            }

            const event = parsedEvents.find(event =>
                event.id === registration.eventId
            );

            const email = registration.email.trim().toLowerCase();
            const emailCheck = document.createElement("input");
            emailCheck.type = "email";
            emailCheck.required = true;
            emailCheck.value = email;

            const duplicate = checkedRegistrations.some(saved =>
                saved.eventId === registration.eventId &&
                saved.email === email
            );

            const count = checkedRegistrations.filter(saved =>
                saved.eventId === registration.eventId
            ).length;

            if (!event || !emailCheck.checkValidity() ||
                duplicate || count >= event.capacity) {
                throw new Error("Invalid saved registration");
            }

            checkedRegistrations.push({
                eventId: registration.eventId,
                name: registration.name.trim(),
                email: email
            });
        }

        events = parsedEvents;
        registrations = checkedRegistrations;

        return true;
    } catch (error) {
        console.error("Could not restore saved data:", error);

        setFeedback("management-notice", "Saved data could not be restored. Loading the initial catalogue.");

        return false;
    }
}

function setupPopups() {
    const registrationPopup = document.getElementById("registration-section");
    const editPopup = document.getElementById("edit-event-popup");

    document.getElementById("close-registration").addEventListener("click", () => {
        registrationPopup.close();
    });
    document.getElementById("close-event-editor").addEventListener("click", () => {
        resetEventForm();
    });
    registrationPopup.addEventListener("close", () => {
        document.body.classList.remove("popup-open");
    });
    editPopup.addEventListener("close", () => {
        // Escape also discards unsaved edits and returns the form to Add mode.
        if (editingEventId !== null) resetEventForm();
    });
}


function setFeedback(id, text, kind = "error") {
    const message = document.getElementById(id);
    message.textContent = text;
    message.classList.add("feedback");
    message.dataset.kind = kind;
    message.setAttribute("role", kind === "error" ? "alert" : "status");
}

function setupValidationFeedback() {
    const forms = [
        ["registration-form", "registration-message"],
        ["event-form", "management-message"]
    ];
    for (const [formId, messageId] of forms) {
        const form = document.getElementById(formId);
        // invalid does not bubble, so capture it on the form.
        form.addEventListener("invalid", event => {
            setFeedback(messageId, event.target.validationMessage);
        }, true);
        form.addEventListener("input", () => setFeedback(messageId, ""));
    }
}


// Small discovery features; the original event and registration logic stays above.
let favorites = [];
let savedOnly = false;
let toastTimer;
function categoryTone(category) {
    const known = {workshop: 0, talk: 1, social: 2, sports: 3};
    return known[category.toLowerCase()] ?? 0;
}
function notify(message) {
    const toast = document.getElementById("toast");
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.hidden = false;
    toastTimer = setTimeout(() => { toast.hidden = true; }, 4000);
}
function setupDiscovery() {
    try {
        const saved = JSON.parse(localStorage.getItem("aut-favorites") || "[]");
        favorites = Array.isArray(saved) ? saved.filter(id => typeof id === "string") : [];
    } catch { favorites = []; }
    document.getElementById("favorites-filter").addEventListener("click", event => {
        savedOnly = !savedOnly;
        event.currentTarget.setAttribute("aria-pressed", String(savedOnly));
        updateCatalogue();
    });
    document.getElementById("clear-filters").addEventListener("click", resetDiscovery);
    document.getElementById("surprise-button").addEventListener("click", () => {
        const available = events.filter(event => getAvailablePlaces(event) > 0);
        if (!available.length) { notify("No available events right now. Check back soon!"); return; }
        resetDiscovery();
        const pick = available[Math.floor(Math.random() * available.length)];
        const card = Array.from(document.querySelectorAll("[data-event-id]")).find(card => card.dataset.eventId === pick.id);
        card.scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center"});
        card.classList.add("spotlight");
        setTimeout(() => card.classList.remove("spotlight"), 3000);
        notify("Your lucky pick: " + pick.title);
    });
    document.querySelectorAll(".nav-link").forEach(link => link.addEventListener("click", () => {
        const menu = document.getElementById("mainNav");
        if (window.bootstrap) bootstrap.Collapse.getInstance(menu)?.hide();
    }));
}
function resetDiscovery() {
    document.getElementById("search-input").value = "";
    document.getElementById("category-filter").value = "";
    document.getElementById("sort-order").value = "date";
    savedOnly = false;
    document.getElementById("favorites-filter").setAttribute("aria-pressed", "false");
    updateCatalogue();
}
function celebrate() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const popup = document.getElementById("registration-section");
    for (let index = 0; index < 18; index++) {
        const bit = document.createElement("i");
        bit.className = "confetti";
        bit.style.setProperty("--x", `${Math.random() * 100}%`);
        bit.style.setProperty("--turn", `${Math.random() * 500}deg`);
        bit.style.background = ["#F7C948", "#C9DDB5", "#FFD9C0"][index % 3];
        bit.style.animationDelay = `${Math.random() * .3}s`;
        popup.append(bit);
        setTimeout(() => bit.remove(), 1800);
    }
}
