
// Mock data (hard coded since we are doing frontend only)
const stops = ["Student Union", "Library", "Parking Lot A", "Engineering Building"];

//Mock data for the shuttles
const shuttles = [
    { id: "A", name: "Shuttle A", eta: 5, spaces: 2, ramp: true },
    { id: "B", name: "Shuttle B", eta: 8, spaces: 0, ramp: true },
    { id: "C", name: "Shuttle C", eta: 12, spaces: 2, ramp: false }
];

const nextShuttle = {
    id: "D", name: "Shuttle D", eta: 15, spaces: 3, ramp: true
};

// Application state
let from = stops[0];
let to = stops[1];
let wheelchair = true;
let assistance = false;
let selected = null;
let trip = null;
let timer = null;

const view = document.getElementById("view");
const notice = document.getElementById("notice");

// Helper functions
function go(page) {
    if (location.hash === "#" + page) render();
    else location.hash = page;
}

function message(text) {
    notice.textContent = text;
}

function heading(title, description) {
    return `<h1 id="heading" tabindex="-1">${title}</h1>
            <p class="text-secondary">${description}</p>`;
}

function route(start = from, end = to) {
    return `<p class="route">${start} → ${end}</p>`;
}

function button(text, action, style = "primary") {
    return `<button class="btn btn-${style}" type="button"
                    data-action="${action}">${text}</button>`;
}

function options(value) {
    return stops.map(stop =>
        `<option ${stop === value ? "selected" : ""}>${stop}</option>`
    ).join("");
}

function canBoard(bus) {
    return (!wheelchair || bus.spaces > 0) &&
           (!(wheelchair || assistance) || bus.ramp);
}

function status(bus) {
    if ((wheelchair || assistance) && !bus.ramp)
        return "Ramp Out of Service";
    if (wheelchair && bus.spaces === 0)
        return "Wheelchair Spaces Full";
    return "Available";
}

function activeTrip() {
    return trip && trip.stage < 3;
}

// Home page
function home() {
    view.innerHTML = heading(
        "Plan Your Trip",
        "Find a campus shuttle that meets your accessibility needs."
    ) + `
        <form id="planner" class="card p-4">
            <h2>Trip Details</h2>

            <div class="row g-3 mb-4">
                <div class="col-md-6">
                    <label for="from" class="form-label">Pick-up Location</label>
                    <select id="from" class="form-select">${options(from)}</select>
                </div>
                <div class="col-md-6">
                    <label for="to" class="form-label">Destination</label>
                    <select id="to" class="form-select">${options(to)}</select>
                </div>
            </div>

            <fieldset class="mb-4">
                <legend>Accessibility Requirements</legend>

                <div class="form-check mb-3">
                    <input type="checkbox" class="form-check-input" id="wheelchair"
                           ${wheelchair ? "checked" : ""}>
                    <label class="form-check-label" for="wheelchair">
                        I need a wheelchair-accessible shuttle
                    </label>
                </div>

                <div class="form-check">
                    <input type="checkbox" class="form-check-input" id="assistance"
                           ${assistance ? "checked" : ""}>
                    <label class="form-check-label" for="assistance">
                        I need boarding assistance
                    </label>
                </div>
            </fieldset>

            <p id="error" class="text-danger" role="alert"></p>
            <button type="submit" class="btn btn-primary">Find Shuttles</button>
        </form>`;
}

// Reusable shuttle information
function shuttleInfo(bus) {
    return `
        <p>Wheelchair Spaces:
            <strong class="${bus.spaces ? "text-success" : "text-danger"}">
                ${bus.spaces ? bus.spaces + " available" : "Full"}
            </strong>
        </p>
        <p>Wheelchair Ramp:
            <strong class="${bus.ramp ? "text-success" : "text-danger"}">
                ${bus.ramp ? "Operational" : "Out of service"}
            </strong>
        </p>`;
}

// Search results
function results() {
    const recommended = shuttles.find(canBoard);

    view.innerHTML = heading(
        "Available Shuttles",
        "Compare arrival times and accessibility information."
    ) + route() + `
        <div class="row g-3">
            ${shuttles.map(bus => `
                <div class="col-md-4">
                    <article class="card h-100 p-4
                        ${bus === recommended ? "recommended" : ""}">

                        <h2>${bus.name}</h2>
                        ${bus === recommended ?
                            '<p class="text-primary fw-bold">Recommended</p>' : ""}

                        <div class="arrival">${bus.eta} min</div>
                        <p class="text-secondary">Estimated arrival</p>

                        <p class="fw-bold ${canBoard(bus) ? "text-success" : "text-danger"}">
                            ${status(bus)}
                        </p>

                        <hr>
                        ${shuttleInfo(bus)}

                        <div class="d-grid gap-2 mt-auto">
                            ${canBoard(bus)
                                ? button("Select Shuttle", "select-" + bus.id)
                                : button("Change Shuttle", "change-" + bus.id)}

                            ${button("Wait for Next Shuttle", "wait", "outline-primary")}

                            ${!bus.ramp && !canBoard(bus)
                                ? button("Request Assistance", "assist", "outline-primary")
                                : ""}
                        </div>
                    </article>
                </div>
            `).join("")}
        </div>

        <div class="mt-4">
            ${button("Change Trip", "home", "outline-primary")}
        </div>`;
}

// Review and confirm trip
function review() {
    if (!selected || !canBoard(selected)) return go("results");

    view.innerHTML = heading(
        "Review Your Trip", "Review your information before confirming."
    ) + route() + `
        <div class="card p-4">
            <h2>${selected.name}</h2>
            <div class="arrival">${selected.eta} min</div>
            <p class="text-secondary">Estimated arrival</p>

            ${shuttleInfo(selected)}
            <hr>

            <p>Wheelchair required: ${wheelchair ? "Yes" : "No"}</p>
            <p>Boarding assistance: ${assistance ? "Requested" : "Not requested"}</p>

            <div class="alert alert-success">
                This shuttle meets your travel requirements.
            </div>

            <div class="d-flex gap-2 flex-wrap">
                ${button("Confirm Trip", "confirm")}
                ${button("Change Shuttle", "results", "outline-primary")}
            </div>
        </div>`;
}

// Automatic trip updates
function updateTrip(stage, delay) {
    clearTimeout(timer);
    const current = trip;

    timer = setTimeout(() => {
        if (trip !== current) return;
        trip.stage = stage;
        message(stage === 1 ? "Your shuttle has arrived." :
                              "You have arrived at your destination.");
        if (location.hash === "#trip") myTrip();
    }, delay);
}

// My Trip page
function myTrip() {
    if (!trip) {
        view.innerHTML = heading("My Trip", "You do not have an active trip.") +
                         button("Plan a Trip", "home");
        return;
    }

    const stages = ["Confirmed", "Arrived", "On Board", "Completed"];

    const descriptions = [
        `Your shuttle is on its way. Please wait at ${trip.from}.`,
        `Your shuttle has arrived at ${trip.from}. Confirm boarding when ready.`,
        `Your shuttle is traveling to ${trip.to}.`,
        `Trip completed successfully. You have arrived at ${trip.to}.`
    ];

    view.innerHTML = heading("My Trip", "View your current shuttle status.") +
        route(trip.from, trip.to) + `
        <ol class="steps">
            ${stages.map((name, i) => `
                <li class="${i === trip.stage ? "active" : i < trip.stage ? "done" : ""}"
                    ${i === trip.stage ? 'aria-current="step"' : ""}>${name}</li>
            `).join("")}
        </ol>

        <div class="card p-4">
            <h2>${trip.bus.name}</h2>
            <div class="alert alert-success">${descriptions[trip.stage]}</div>

            ${trip.stage === 0 ? `<p>Estimated arrival: ${trip.bus.eta} minutes</p>` : ""}
            ${trip.assistance ? "<p>Boarding assistance requested.</p>" : ""}

            <div class="d-flex gap-2 flex-wrap">
                ${trip.stage === 1 ? button("I'm On Board", "board") : ""}
                ${trip.stage === 1 && !trip.assistance
                    ? button("Request Assistance", "trip-assist", "outline-primary") : ""}
                ${trip.stage < 2
                    ? button("Change Shuttle", "change-trip", "outline-primary") : ""}
                ${trip.stage < 2 ? button("Cancel Trip", "cancel", "outline-danger") : ""}
                ${trip.stage === 3 ? button("Plan Another Trip", "reset") : ""}
            </div>

            <p class="text-secondary small mt-3 mb-0">
                Waiting and travel times are shortened for this project.
            </p>
        </div>`;
}

// Help page
function help() {
    view.innerHTML = heading("Help and Assistance", "Find help with your shuttle trip.") + `
        <div class="card p-4">
            <h2>Wheelchair Accessibility</h2>
            <p>Select wheelchair accessibility when planning your trip.</p>

            <h2>Unavailable Shuttles</h2>
            <p>If wheelchair spaces are full or a ramp is unavailable,
               change shuttles or wait for the next available vehicle.</p>

            <h2>Boarding Assistance</h2>
            <p>Request assistance before or during boarding.</p>

            <p class="text-secondary">All assistance requests are simulated.</p>
            ${button("Plan a Trip", "home")}
        </div>`;
}

// Form submission
view.addEventListener("submit", event => {
    event.preventDefault();

    const start = document.getElementById("from").value;
    const end = document.getElementById("to").value;

    if (start === end || activeTrip()) {
        document.getElementById("error").textContent = start === end
            ? "Pick-up and destination must be different."
            : "Please complete or cancel your current trip first.";
        return;
    }

    from = start;
    to = end;
    wheelchair = document.getElementById("wheelchair").checked;
    assistance = document.getElementById("assistance").checked;
    selected = null;
    message("");
    go("results");
});

// Button events
view.addEventListener("click", event => {
    const target = event.target.closest("[data-action]");
    if (!target) return;

    const action = target.dataset.action;
    message("");

    if (action.startsWith("select-")) {
        selected = shuttles.find(bus => bus.id === action.slice(7));
        return go("review");
    }

    if (action === "change-trip" || action === "cancel") {
        if (!trip || trip.stage >= 2) return;
        if (!confirm("Cancel the current reservation?")) return;
        clearTimeout(timer);
        trip = null;
        selected = null;
        return go(action === "cancel" ? "home" : "results");
    }

    if (action.startsWith("change-")) {
        const bus = shuttles.find(bus => bus.id === action.slice(7));
        const alternative = shuttles.find(item => item !== bus && canBoard(item));
        message(alternative
            ? `${status(bus)}. We recommend ${alternative.name}.`
            : "No suitable shuttle available. Please wait for the next shuttle.");
        return go("results");
    }

    switch (action) {
        case "wait":
            selected = nextShuttle;
            message("The next available shuttle arrives in 15 minutes.");
            go("review");
            break;

        case "assist":
            assistance = true;
            message("Simulated assistance request received. Please select a recommended accessible shuttle.");
            go("results");
            break;

        case "confirm":
            if (!selected || !canBoard(selected)) return;
            if (activeTrip()) return go("trip");

            trip = { bus: selected, from, to, assistance, stage: 0 };
            go("trip");
            updateTrip(1, selected.eta * 1000);
            break;

        case "board":
            if (!trip || trip.stage !== 1) return;
            trip.stage = 2;
            myTrip();
            updateTrip(3, 10000);
            break;

        case "trip-assist":
            if (!trip || trip.stage !== 1) return;
            trip.assistance = true;
            message("Simulated boarding assistance requested.");
            myTrip();
            break;

        case "reset":
            if (activeTrip()) return go("trip");
            clearTimeout(timer);
            trip = null;
            selected = null;
            go("home");
            break;

        default:
            go(action);
    }
});

// Page navigation
function render() {
    const page = location.hash.slice(1) || "home";
    const pages = { home, results, review, trip: myTrip, help };

    if (page === "main") {
        document.getElementById("main").focus();
        return;
    }

    document.querySelectorAll("nav a").forEach(link => {
        if (link.hash === "#" + page)
            link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    });

    (pages[page] || home)();
    document.getElementById("heading")?.focus();
}

window.addEventListener("hashchange", render);
render();
