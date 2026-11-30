/**
 * Pure glue between the modules: raw form strings -> validation -> core rules -> contract output
 * (ok, code, message, seatsLeft, waitlistPosition). No DOM. main.ts calls this; the T1-T10 tests use it too.
 */
import { messageFor, type ResultCode } from './messages';
import { register, type RegistrationState } from './registration';
import { validateRequest, type RawRequest } from './validation';

export interface RequestOutput {
  ok: boolean;
  code: ResultCode;
  message: string;
  seatsLeft: number | null;
  waitlistPosition: number | null;
}

export function submitRequest(
  state: RegistrationState,
  raw: RawRequest,
): { state: RegistrationState; output: RequestOutput } {
  const validation = validateRequest(raw);
  if (!validation.ok) {
    const message = messageFor(validation.code, {
      name: validation.name,
      eventTitle: '',
      seats: 0,
      seatsLeft: null,
      waitlistPosition: null,
    });
    return {
      state,
      output: { ok: false, code: validation.code, message, seatsLeft: null, waitlistPosition: null },
    };
  }

  const { state: next, result } = register(state, validation.request);
  const message = messageFor(result.code, {
    name: result.name,
    eventTitle: result.event?.title ?? '',
    seats: result.seats,
    seatsLeft: result.seatsLeft,
    waitlistPosition: result.waitlistPosition,
  });
  return {
    state: next,
    output: {
      ok: result.code === 'CONFIRMED' || result.code === 'WAITLISTED',
      code: result.code,
      message,
      seatsLeft: result.seatsLeft,
      waitlistPosition: result.waitlistPosition,
    },
  };
}
