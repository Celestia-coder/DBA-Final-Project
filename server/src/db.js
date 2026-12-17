// Database helper: one connection pool and one run() function used by every route.
import mysql from "mysql2/promise";
import "dotenv/config";

export const pool = mysql.createPool({
	host: process.env.DB_HOST || "localhost",
	port: Number(process.env.DB_PORT || 3306),
	user: process.env.DB_USER || "root",
	password: process.env.DB_PASSWORD || "",
	database: process.env.DB_NAME || "brewlevard",
	charset: "utf8mb4_unicode_ci", // match the database collation (MySQL 8 connects with utf8mb4_0900_ai_ci by default)
	connectionLimit: 5,
	dateStrings: true, // keep DATE / DATETIME as plain text so there is no timezone shift
});

/**
 * Run one statement with ? placeholders (never build SQL by joining strings).
 * Returns the rows and the statement with the values filled in, so the website
 * can show "SQL used" and the team can paste it into MySQL Workbench.
 */
export async function run(sql, params = []) {
	const text = mysql.format(sql, params);
	try {
		const [rows] = await pool.query(sql, params);
		return { rows, sql: text };
	} catch (err) {
		err.sqlText = text; // so the error handler can show the statement that failed
		throw err;
	}
}
