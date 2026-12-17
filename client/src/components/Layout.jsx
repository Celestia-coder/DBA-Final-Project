import { NavLink, Outlet } from "react-router-dom";

const LINKS = [
	["/", "Dashboard", true],
	["/inventory", "Inventory"],
	["/stock-in", "Stock In"],
	["/stock-out", "Stock Out"],
	["/expiry", "Expiry"],
	["/restock", "Restock"],
	["/products", "Products"],
	["/history", "History"],
	["/batches", "Batches"],
];

export default function Layout() {
	return (
		<div className="app">
			<aside className="sidebar">
				<div className="brand">
					<span className="brand-mark">B</span>
					<div>
						<div className="brand-name">Brewlevard</div>
						<div className="brand-sub">Inventory</div>
					</div>
				</div>
				<nav>
					{LINKS.map(([to, label, end]) => (
						<NavLink
							key={to}
							to={to}
							end={end}
							className={({ isActive }) =>
								isActive ? "nav-link active" : "nav-link"
							}
						>
							{label}
						</NavLink>
					))}
				</nav>
			</aside>
			<main className="content">
				<Outlet />
			</main>
		</div>
	);
}
