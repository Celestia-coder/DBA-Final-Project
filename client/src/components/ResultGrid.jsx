// Shows any list of rows like the MySQL Workbench result grid (columns come from the first row).
export default function ResultGrid({ rows }) {
  if (!rows || rows.length === 0) return <div className="empty">0 rows returned.</div>;
  const cols = Object.keys(rows[0]);
  return (
    <div className="table-wrap grid">
      <table className="table table-compact">
        <thead>
          <tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{cols.map((c) => <td key={c}>{r[c] === null ? <em>NULL</em> : String(r[c])}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
