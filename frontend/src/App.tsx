
import { Routes, Route, Navigate } from "react-router-dom";

import Dashboard from "./Dashboard";
import MainLayout from "./components/layout/MainLayout";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import LoginPage from "./pages/auth/LoginPage";
import PharmacySelectionPage from "./pages/pharmacy/PharmacySelectionPage";

import PlaceholderPage from "./pages/PlaceholderPage";
import MedicinePage from "./pages/inventory/MedicinePage";
import StockPage from "./pages/inventory/StockPage";
import ExpiryPage from "./pages/inventory/ExpiryPage";
import SupplierPage from "./pages/management/SupplierPage";
import SalesPurchasePage from "./pages/operations/SalesPurchasePage";
import StockTransferPage from "./pages/operations/StockTransferPage";
import AnalyticsPage from "./pages/analytics/AnalyticsPage";
import NotificationsPage from "./pages/management/NotificationsPage";
import ForecastPage from "./pages/analytics/ForecastPage";
import PharmacyPage from "./pages/management/PharmacyPage";
import StaffPage from "./pages/management/StaffPage";
import SettingsPage from "./pages/SettingsPage";
import RegisterPage from "./pages/auth/RegisterPage";
function App() {
  return (
    <Routes>

      {/* Public Route */}
      <Route path="/login" element={<LoginPage />} />

      <Route path="/register" element={<RegisterPage />} />

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>

        <Route path="/select-pharmacy" element={<PharmacySelectionPage />}/>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route path="/dashboard" element={<Dashboard />} />

        <Route element={<MainLayout />}>
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/forecast" element={<ForecastPage />} />
          <Route path="/medicines" element={<MedicinePage />} />
          <Route path="/stock" element={<StockPage />} />
          <Route path="/expiry" element={<ExpiryPage />} />
          <Route path="/transfers" element={<StockTransferPage />} />
          <Route path="/sales-purchases" element={<SalesPurchasePage />} />
          <Route path="/suppliers" element={<SupplierPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/pharmacies" element={<PharmacyPage />} />
          <Route path="/staff" element={<StaffPage />} />

          <Route
            path="/reports"
            element={
              <PlaceholderPage
                title="Reports"
                description="Generate inventory, sales, expiry and stock transfer reports."
              />
            }
          />

          <Route path="/settings" element={<SettingsPage />} />
        </Route>

      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />

    </Routes>
  );
}

export default App;
