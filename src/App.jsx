import { useState } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import { Menu } from "lucide-react";

import PLReport from "./pages/PLReport";
import BankTransactions from "./pages/BankTransactions";
import PendingTransactions from "./pages/PendingTransactions";
import ModisoftData from "./pages/ModisoftData";
import GasInvoices from "./pages/GasInvoices";
import LoanTransfers from "./pages/LoanTransfers";
import InternetTransfers from "./pages/InternetTransfers";
import ProfitLossReport from "./pages/ProfitLossReport";
import Auditing from "./pages/Auditing";

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <Router>
      <div className="flex flex-col min-h-screen overflow-y-auto">
        {/* Fixed top header */}
        <header className="fixed top-0 left-0 w-full h-16 bg-white shadow border-b border-gray-200 flex items-center px-6 z-50">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-gray-700 hover:text-gray-900 focus:outline-none mr-4"
          >
            <Menu size={24} />
          </button>
          <h1 className="text-2xl font-semibold text-gray-800">
            Finance Dashboard
          </h1>
        </header>

        {/* Layout container */}
        <div className="flex flex-1 pt-16 bg-gray-50">
          <Sidebar isOpen={sidebarOpen} />

          <main
            className={`flex-1 overflow-y-auto transition-all duration-300 p-8 ${sidebarOpen ? "ml-64" : "ml-20"
              }`}
          >
            <Routes>
              <Route path="/" element={<PLReport />} />
              <Route path="/pending-transactions" element={<PendingTransactions />} />
              <Route path="/bank-transactions" element={<BankTransactions />} />
              <Route path="/modisoft-data" element={<ModisoftData />} />
              <Route path="/gas-invoices" element={<GasInvoices />} />
              <Route path="/loan-transfers" element={<LoanTransfers />} />
              <Route path="/internet-transfers" element={<InternetTransfers />} />
              <Route path="/profit-loss-report" element={<ProfitLossReport />} />
              <Route path="/auditing" element={<Auditing />} />
            </Routes>
          </main>
        </div>
      </div>
    </Router>
  );
}

export default App;
