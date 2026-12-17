// One fetch wrapper used by every page. Every response is { ok, data, sql } or { ok:false, error, sql }.

export class ApiError extends Error {
	constructor(message, code, hint, sql) {
		super(message);
		this.code = code;
		this.hint = hint;
		this.sql = sql;
	}
}

function toQuery(query) {
	const params = new URLSearchParams();
	Object.entries(query || {}).forEach(([k, v]) => {
		if (v !== undefined && v !== null && v !== "") params.set(k, v);
	});
	const s = params.toString();
	return s ? `?${s}` : "";
}

/** Returns { data, sql }. Throws ApiError with the database's own message when something fails. */
export async function api(
	path,
	{ method = "GET", body, query, quiet = false } = {},
) {
	let res;
	try {
		res = await fetch(`/api${path}${toQuery(query)}`, {
			method,
			headers: body ? { "Content-Type": "application/json" } : undefined,
			body: body ? JSON.stringify(body) : undefined,
		});
	} catch {
		throw new ApiError(
			"Cannot reach the server. Is the API running on port 4000?",
			0,
		);
	}
	let json;
	try {
		json = await res.json();
	} catch {
		throw new ApiError(
			"The server sent an unexpected response.",
			res.status,
		);
	}
	if (!json.ok)
		throw new ApiError(
			json.error.message,
			json.error.code,
			json.error.hint,
			json.sql,
		);
	return json;
}

/** Shortcut when only the data is needed. */
export const get = async (path, query) => (await api(path, { query })).data;

/** A read that is not added to the "SQL used" panel (used for look-ups behind the scenes). */
export const lookup = async (path, query) =>
	(await api(path, { query, quiet: true })).data;
