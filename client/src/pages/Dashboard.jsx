import { Link } from "react-router-dom";
import { get } from "../api.js";
import { useQuery } from "../useQuery.js";
import { fmt } from "../utils.js";
import DataTable from "../components/DataTable.jsx";
import Loading from "../components/Loading.jsx";
import PageHeader from "../components/PageHeader.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

const KPIS = [
	["active_items", "Active items"],
	["items_in_stock", "Items in stock"],
	["low_stock_items", "Low stock", "warn"],
	["out_of_stock_items", "Out of stock", "bad"],
	["active_batches", "Active batches"],
	["expired_batches_in_stock", "Expired batches in stock", "bad"],
	["batches_expiring_soon", "Expiring within 7 days", "warn"],
	["total_products", "Products"],
	["total_transactions", "Transactions"],
];

export default function Dashboard() {
	const q = useQuery(async () => {
		const [dash, low, expiring, cups] = await Promise.all([
			get("/reports/dashboard"),
			get("/reports/low-stock"),
			get("/reports/expiring"),
			get("/reports/cups"),
		]);
		return { dash, low, expiring, cups };
	});

	return (
		<>
			<PageHeader
				title="Dashboard"
				subtitle="One-screen summary of the shop's stock."
			>
				<Link className="btn btn-primary" to="/stock-in">
					Stock in
				</Link>
				<Link className="btn" to="/stock-out">
					Stock out
				</Link>
			</PageHeader>
			<Loading query={q}>
				{q.data && (
					<>
						<div className="kpis">
							{KPIS.map(([key, label, tone]) => (
								<div
									key={key}
									className={`kpi ${tone && q.data.dash[key] > 0 ? tone : ""}`}
								>
									<div className="kpi-value">
										{fmt(q.data.dash[key])}
									</div>
									<div className="kpi-label">{label}</div>
								</div>
							))}
						</div>

						<div className="grid-2">
							<div className="card">
								<div className="card-title">
									<h2>Low stock</h2>
									<Link to="/restock">See all</Link>
								</div>
								<DataTable
									rows={q.data.low.slice(0, 5)}
									rowKey="item_id"
									empty="Nothing is low on stock."
									columns={[
										{ key: "item_name", header: "Item" },
										{
											key: "quantity",
											header: "Quantity",
											align: "right",
											render: (r) =>
												`${fmt(r.quantity)} ${r.unit}`,
										},
										{
											key: "minimum_stock_level",
											header: "Minimum",
											align: "right",
											render: (r) =>
												`${fmt(r.minimum_stock_level)} ${r.unit}`,
										},
										{
											key: "stock_status",
											header: "Status",
											render: (r) => (
												<StatusBadge
													value={r.stock_status}
												/>
											),
										},
									]}
								/>
							</div>

							<div className="card">
								<div className="card-title">
									<h2>Expiring or expired</h2>
									<Link to="/expiry">See all</Link>
								</div>
								<DataTable
									rows={q.data.expiring.slice(0, 5)}
									rowKey="batch_id"
									empty="No batches are close to expiring."
									columns={[
										{ key: "item_name", header: "Item" },
										{ key: "batch_id", header: "Batch" },
										{
											key: "quantity_remaining",
											header: "Left",
											align: "right",
											render: (r) =>
												`${fmt(r.quantity_remaining)} ${r.unit}`,
										},
										{
											key: "days_remaining",
											header: "Days",
											align: "right",
										},
										{
											key: "expiry_status",
											header: "Status",
											render: (r) => (
												<StatusBadge
													value={r.expiry_status}
												/>
											),
										},
									]}
								/>
							</div>
						</div>

						<div className="card">
							<div className="card-title">
								<h2>Cups we can still make</h2>
								<Link to="/products">All drinks</Link>
							</div>
							<DataTable
								rows={q.data.cups}
								rowKey="product_id"
								columns={[
									{ key: "product_name", header: "Drink" },
									{
										key: "cups_remaining",
										header: "Cups",
										align: "right",
										render: (r) => (
											<strong>
												{fmt(r.cups_remaining)}
											</strong>
										),
									},
									{
										key: "limiting_ingredient",
										header: "Limited by",
									},
								]}
							/>
						</div>
					</>
				)}
			</Loading>
		</>
	);
}
