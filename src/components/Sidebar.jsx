import { Link, useLocation } from "react-router-dom";
import {
    LayoutDashboard,
    Banknote,
    Clock,
    Database,
    FileText,
    ArrowLeftRight,
    Wifi,
    BarChart,
    ClipboardList,
} from "lucide-react";

const Sidebar = ({ isOpen }) => {
    const location = useLocation();

    const menuItems = [
        { name: "PL Report", path: "/", icon: <LayoutDashboard size={22} /> },
        { name: "Pending Transactions", path: "/pending-transactions", icon: <Clock size={22} /> },
        { name: "Bank Transactions", path: "/bank-transactions", icon: <Banknote size={22} /> },
        { name: "Modisoft Data", path: "/modisoft-data", icon: <Database size={22} /> },
        { name: "Gas Invoices", path: "/gas-invoices", icon: <FileText size={22} /> },
        { name: "Loan Transfers", path: "/loan-transfers", icon: <ArrowLeftRight size={22} /> },
        { name: "Internet Transfers", path: "/internet-transfers", icon: <Wifi size={22} /> },
        { name: "Profit and Loss Report", path: "/profit-loss-report", icon: <BarChart size={22} /> },
        { name: "Auditing (Bank vs Modisoft)", path: "/auditing", icon: <ClipboardList size={22} /> },
    ];

    return (
        <aside
            className={`fixed left-0 top-16 h-[calc(100vh-4rem)] bg-white border-r border-gray-200 shadow-sm transition-all duration-300 z-40 ${isOpen ? "w-64" : "w-20"
                }`}
        >
            <ul className="mt-4 space-y-1">
                {menuItems.map((item) => (
                    <li key={item.path}>
                        <Link
                            to={item.path}
                            className={`flex items-center gap-3 px-5 py-3 text-[16px] font-medium rounded-md transition ${location.pathname === item.path
                                ? "bg-blue-100 text-blue-700"
                                : "hover:bg-gray-100 text-gray-700"
                                }`}
                        >
                            {item.icon}
                            {isOpen && <span>{item.name}</span>}
                        </Link>
                    </li>
                ))}
            </ul>
        </aside>
    );
};

export default Sidebar;
