// Small helpers shared by the routes.

export class HttpError extends Error {
  constructor(status, message, hint) {
    super(message);
    this.status = status;
    this.hint = hint;
  }
}

/** Send the standard success response: { ok, data, sql } */
export function ok(res, data, sql) {
  res.json({ ok: true, data, sql });
}

/** Wrap an async route so errors reach the error handler. */
export const handler = (fn) => (req, res, next) => fn(req, res, next).catch(next);

/** Read a whole number from the request; throws a 400 if it is missing or not a number. */
export function int(value, name) {
  if (value === undefined || value === null || value === '' || !Number.isFinite(Number(value))) {
    throw new HttpError(400, `${name} is required and must be a number.`);
  }
  return Number(value);
}

/** Empty string -> null (for optional fields such as dates and remarks). */
export const orNull = (v) => (v === undefined || v === null || v === '' ? null : v);

/** Build "WHERE a = ? AND b = ?" from a list of [sqlCondition, value] pairs; skips empty values. */
export function where(conditions) {
  const used = conditions.filter(([, value]) => value !== undefined && value !== null && value !== '');
  return {
    clause: used.length ? ' WHERE ' + used.map(([cond]) => cond).join(' AND ') : '',
    params: used.map(([, value]) => value),
  };
}
