export type EventId = 'E1' | 'E2' | 'E3' | 'E4';

export interface CampusEvent {
  id: EventId;
  title: string;
  capacity: number;
  waitlistLimit: number;
  registrationOpen: boolean;
}

export type RequestStatus = 'CONFIRMED' | 'WAITLISTED';

export interface SeatRequest {
  eventId: EventId;
  name: string;
  seats: number;
  status: RequestStatus;
}

/** Fictional sample events (docs/CONTRACT.md, "Sample data"). */
export const EVENTS: readonly CampusEvent[] = [
  { id: 'E1', title: 'Robotics Workshop', capacity: 5, waitlistLimit: 2, registrationOpen: true },
  { id: 'E2', title: 'Career Talk: First Internship', capacity: 2, waitlistLimit: 1, registrationOpen: true },
  { id: 'E3', title: 'Board Games Night', capacity: 10, waitlistLimit: 2, registrationOpen: false },
  { id: 'E4', title: 'Photo Walk', capacity: 3, waitlistLimit: 0, registrationOpen: true },
];

/** Requests that exist when the page opens. */
export const INITIAL_REQUESTS: readonly SeatRequest[] = [
  { eventId: 'E1', name: 'Aigerim Sadykova', seats: 2, status: 'CONFIRMED' },
  { eventId: 'E4', name: 'Nurlan Zhaksybekov', seats: 3, status: 'CONFIRMED' },
];

/** Seats left = capacity minus the sum of confirmed seats. Waitlisted requests take no seats. */
export function seatsLeft(event: CampusEvent, requests: readonly SeatRequest[]): number {
  const taken = requests
    .filter((r) => r.eventId === event.id && r.status === 'CONFIRMED')
    .reduce((sum, r) => sum + r.seats, 0);
  return event.capacity - taken;
}

/** Number of waitlisted requests for an event. */
export function waitlistCount(event: CampusEvent, requests: readonly SeatRequest[]): number {
  return requests.filter((r) => r.eventId === event.id && r.status === 'WAITLISTED').length;
}
