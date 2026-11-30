export default {
	// Shared contract: docs/CONTRACT.md. All data is fictional. State lives in the Appsmith store (session only).
	events: [
		{ id: "E1", title: "Robotics Workshop", capacity: 5, waitlistLimit: 2, open: true },
		{ id: "E2", title: "Career Talk: First Internship", capacity: 2, waitlistLimit: 1, open: true },
		{ id: "E3", title: "Board Games Night", capacity: 10, waitlistLimit: 2, open: false },
		{ id: "E4", title: "Photo Walk", capacity: 3, waitlistLimit: 0, open: true }
	],
	seed: [
		{ eventId: "E1", name: "Aigerim Sadykova", seats: 2, status: "confirmed" },
		{ eventId: "E4", name: "Nurlan Zhaksybekov", seats: 3, status: "confirmed" }
	],
	requests () {
		return appsmith.store.requests || this.seed;
	},
	cleanName (text) {
		return String(text ?? "").trim().replace(/\s+/g, " ");
	},
	seatsLeft (event, requests) {
		const taken = requests.filter(r => r.eventId === event.id && r.status === "confirmed").reduce((sum, r) => sum + r.seats, 0);
		return event.capacity - taken;
	},
	waiting (event, requests) {
		return requests.filter(r => r.eventId === event.id && r.status === "waitlisted").length;
	},
	// rule order: INVALID_NAME, INVALID_SEATS, UNKNOWN_EVENT, EVENT_CLOSED, DUPLICATE, CONFIRMED, WAITLISTED, EVENT_FULL
	evaluate (eventId, nameText, seatsText, requests) {
		const out = (ok, code, message, seatsLeft, waitlistPosition, added) => ({ result: { ok, code, message, seatsLeft, waitlistPosition }, added });
		const name = this.cleanName(nameText);
		if (!/^\p{L}[\p{L} '-]{1,39}$/u.test(name)) return out(false, "INVALID_NAME", "Enter your name: 2 to 40 letters, spaces, hyphens or apostrophes.", null, null, null);
		const s = String(seatsText ?? "").trim();
		if (!/^[1-3]$/.test(s)) return out(false, "INVALID_SEATS", "Seats must be a whole number from 1 to 3.", null, null, null);
		const seats = Number(s);
		const event = this.events.find(e => e.id === eventId);
		if (!event) return out(false, "UNKNOWN_EVENT", "Event not found. Choose an event from the list.", null, null, null);
		const left = this.seatsLeft(event, requests);
		if (!event.open) return out(false, "EVENT_CLOSED", "Registration for " + event.title + " is closed.", left, null, null);
		if (requests.some(r => r.eventId === event.id && r.name.toLowerCase() === name.toLowerCase())) return out(false, "DUPLICATE", name + " already has a request for " + event.title + ".", left, null, null);
		if (seats <= left) return out(true, "CONFIRMED", "Confirmed: " + seats + " seat(s) for " + name + " at " + event.title + ". Seats left: " + (left - seats) + ".", left - seats, null, { eventId: event.id, name, seats, status: "confirmed" });
		const position = this.waiting(event, requests) + 1;
		if (position <= event.waitlistLimit) return out(true, "WAITLISTED", "Waitlisted: " + name + " is number " + position + " on the waiting list for " + event.title + ".", left, position, { eventId: event.id, name, seats, status: "waitlisted" });
		return out(false, "EVENT_FULL", "Not enough seats for " + event.title + ": " + left + " left and the waiting list is full.", left, null, null);
	},
	async request () {
		try {
			const requests = this.requests();
			const r = this.evaluate(selEvent.selectedOptionValue, inName.text, inSeats.text, requests);
			if (r.added) await storeValue("requests", [...requests, r.added], false);
			await storeValue("result", r.result, false);
			return r.result;
		} catch (e) {
			const failed = { ok: false, code: "ERROR", message: "Something went wrong. Your request was not saved.", seatsLeft: null, waitlistPosition: null };
			await storeValue("result", failed, false);
			return failed;
		}
	},
	async reset () {
		await storeValue("requests", this.seed, false);
		await storeValue("result", null, false);
		await resetWidget("inName", true);
		await resetWidget("inSeats", true);
	},
	eventOptions () {
		return this.events.map(e => ({ label: e.id + " " + e.title, value: e.id }));
	},
	eventRows () {
		const requests = this.requests();
		return this.events.map(e => ({
			ID: e.id,
			Event: e.title,
			Capacity: e.capacity,
			Left: this.seatsLeft(e, requests),
			Waitlist: this.waiting(e, requests) + " / " + e.waitlistLimit,
			Registration: e.open ? "open" : "closed"
		}));
	},
	requestRows () {
		return this.requests().map(r => ({ Event: r.eventId, Name: r.name, Seats: r.seats, Status: r.status }));
	}
}
