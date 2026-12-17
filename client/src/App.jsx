import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import { ToastProvider } from "./components/Toast.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Inventory from "./pages/Inventory.jsx";
import ItemForm from "./pages/ItemForm.jsx";
import ItemDetail from "./pages/ItemDetail.jsx";
import StockIn from "./pages/StockIn.jsx";
import StockOut from "./pages/StockOut.jsx";
import Expiry from "./pages/Expiry.jsx";
import Restock from "./pages/Restock.jsx";
import Products from "./pages/Products.jsx";
import ProductDetail from "./pages/ProductDetail.jsx";
import History from "./pages/History.jsx";
import Batches from "./pages/Batches.jsx";

export default function App() {
	return (
		<ToastProvider>
			<Routes>
				<Route element={<Layout />}>
					<Route path="/" element={<Dashboard />} />
					<Route path="/inventory" element={<Inventory />} />
					<Route path="/inventory/new" element={<ItemForm />} />
					<Route path="/inventory/:id" element={<ItemDetail />} />
					<Route path="/inventory/:id/edit" element={<ItemForm />} />
					<Route path="/stock-in" element={<StockIn />} />
					<Route path="/stock-out" element={<StockOut />} />
					<Route path="/expiry" element={<Expiry />} />
					<Route path="/restock" element={<Restock />} />
					<Route path="/products" element={<Products />} />
					<Route path="/products/:id" element={<ProductDetail />} />
					<Route path="/history" element={<History />} />
					<Route path="/batches" element={<Batches />} />
					<Route
						path="*"
						element={<div className="empty">Page not found.</div>}
					/>
				</Route>
			</Routes>
		</ToastProvider>
	);
}
