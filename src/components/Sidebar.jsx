import { Link, useLocation } from "react-router-dom";
import {
    Banknote,
    Clock,
    Tag,
    TrendingUp,
    Users,
    Building2,
    CreditCard,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const Sidebar = ({ isOpen }) => {
    const location = useLocation();
    const { isOwner } = useAuth();

    const menuItems = [
        { name: "Pending Transactions", path: "/pending-transactions", icon: <Clock size={22} /> },
        { name: "Reviewed", path: "/bank-transactions", icon: <Banknote size={22} /> },
        { name: "Loans Tracker", path: "/loans-tracker", icon: <CreditCard size={22} /> },
        { name: "Transaction Categories", path: "/transaction-categories", icon: <Tag size={22} /> },
        { name: "Budget vs Actual", path: "/budget-vs-spent", icon: <TrendingUp size={22} /> },
        ...(isOwner ? [
            { name: "Companies", path: "/companies", icon: <Building2 size={22} /> },
            { name: "Profile", path: "/profile", icon: <Users size={22} /> },
        ] : []),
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
