import { useState, useEffect } from "react";
import {
    Edit3,
    Trash2,
    Tag,
    ChevronDown,
    ChevronUp,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

const BankTransactions = () => {
    const [loading, setLoading] = useState(false);

    const [transactions, setTransactions] = useState([]);
    const [deposits, setDeposits] = useState([]);
    const [purchases, setPurchases] = useState([]);
    const [expenses, setExpenses] = useState([]);

    const [showDeposits, setShowDeposits] = useState(true);
    const [showPurchases, setShowPurchases] = useState(true);
    const [showExpenses, setShowExpenses] = useState(true);
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});

    const categories = ["Deposits", "Purchases", "Expenses"];

    const depositCategories = [
        "Cash",
        "Credit Card Internal",
        "Gas Deposits",
        "Rewards",
    ];

    const purchaseVendors = [
        "Fisher59",
        "Anheuser-Busch",
        "A & B Beverage",
        "Stephenson Whole",
        "ROLLING FRITO-LA/",
        "Dr Pepper",
        "Pepsi",
        "CocaCola",
    ];

    const expenseVendors = [
        "TITAN PEST",
        "sparklightbillpa",
        "OK NATURAL GAS - 1",
        "OK NATURAL GAS - 2",
        "OG&E - 1",
        "OG&E - 2",
        "Active Modisoft Inc/Modisoft",
        "CITY OF ARDMORE/UTILITY/water",
        "AFCO/AFCO - Insurance",
        "OKLAHOMATAXPMTS/Sales Tax",
        "CINTAS CORPORATIO",
        "Payroll",
        "Payroll Tax",
        "Bank Charges",
        "Rent",
        "prakash Naidu teller check",
        "ALERT 360/ACH",
        "JR'S CORNER PAYCOMPASS",
    ];

    useEffect(() => {
        fetchTransactions();
    }, []);

    useEffect(() => {
        // Filter transactions by category
        const filtered = transactions.filter((t) => t.status === "posted");
        setDeposits(filtered.filter((t) => t.category === "Deposits"));
        setPurchases(filtered.filter((t) => t.category === "Purchases"));
        setExpenses(filtered.filter((t) => t.category === "Expenses"));
    }, [transactions]);

    const fetchTransactions = async () => {
        setLoading(true);
        try {
            const response = await fetch(`${API_URL}/api/bank-transactions/`);
            if (response.ok) {
                const data = await response.json();
                setTransactions(data);
            } else {
                alert("Error fetching transactions");
            }
        } catch (error) {
            console.error("Error fetching transactions:", error);
            alert("Error fetching transactions");
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async (id) => {
        try {
            const response = await fetch(`${API_URL}/api/bank-transactions/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(editForm),
            });

            if (response.ok) {
                alert("Transaction updated successfully!");
                setEditingId(null);
                setEditForm({});
                fetchTransactions();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to update transaction"}`);
            }
        } catch (error) {
            console.error("Error updating transaction:", error);
            alert("Error updating transaction");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this transaction?")) {
            return;
        }

        try {
            const response = await fetch(`${API_URL}/api/bank-transactions/${id}`, {
                method: "DELETE",
            });

            if (response.ok) {
                alert("Transaction deleted successfully!");
                fetchTransactions();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to delete transaction"}`);
            }
        } catch (error) {
            console.error("Error deleting transaction:", error);
            alert("Error deleting transaction");
        }
    };

    const handleChangeCategory = async (id, newCategory) => {
        try {
            const response = await fetch(`${API_URL}/api/bank-transactions/${id}/category`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ category: newCategory }),
            });

            if (response.ok) {
                alert("Category updated successfully!");
                fetchTransactions();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to change category"}`);
            }
        } catch (error) {
            console.error("Error changing category:", error);
            alert("Error changing category");
        }
    };

    const startEdit = (transaction) => {
        setEditingId(transaction.id);
        setEditForm({
            vendor: transaction.vendor || "",
            description: transaction.description || "",
            amount: transaction.amount || 0,
            category: transaction.category || "Uncategorized",
        });
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditForm({});
    };

    const total = (list) => list.reduce((a, b) => a + (b.amount || 0), 0);

    return (
        <main className="w-full bg-gray-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                <h2 className="text-2xl font-semibold mb-6 text-gray-800">
                    Bank Transactions
                </h2>

                {loading && (
                    <div className="text-blue-600 font-medium mb-4">Loading...</div>
                )}

                {/* Sections */}
                <TransactionSection
                    title="Bank Deposits"
                    data={deposits}
                    show={showDeposits}
                    setShow={setShowDeposits}
                    vendors={depositCategories}
                    handleUpdate={handleUpdate}
                    handleDelete={handleDelete}
                    handleChangeCategory={handleChangeCategory}
                    startEdit={startEdit}
                    cancelEdit={cancelEdit}
                    editingId={editingId}
                    editForm={editForm}
                    setEditForm={setEditForm}
                    total={total}
                />

                <TransactionSection
                    title="Purchases"
                    data={purchases}
                    show={showPurchases}
                    setShow={setShowPurchases}
                    vendors={purchaseVendors}
                    handleUpdate={handleUpdate}
                    handleDelete={handleDelete}
                    handleChangeCategory={handleChangeCategory}
                    startEdit={startEdit}
                    cancelEdit={cancelEdit}
                    editingId={editingId}
                    editForm={editForm}
                    setEditForm={setEditForm}
                    total={total}
                />

                <TransactionSection
                    title="Expenses"
                    data={expenses}
                    show={showExpenses}
                    setShow={setShowExpenses}
                    vendors={expenseVendors}
                    handleUpdate={handleUpdate}
                    handleDelete={handleDelete}
                    handleChangeCategory={handleChangeCategory}
                    startEdit={startEdit}
                    cancelEdit={cancelEdit}
                    editingId={editingId}
                    editForm={editForm}
                    setEditForm={setEditForm}
                    total={total}
                />

                {/* Manual Deposits */}
                <div className="border rounded-lg p-4 bg-gray-50 mb-6">
                    <h3 className="font-semibold mb-4 text-gray-800">
                        Other Deposits (Manual Entry)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {[
                            "Cash Expenses",
                            "Credit Card Fees",
                            "Inside Promotions",
                            "Expected Payments",
                        ].map((label) => (
                            <div key={label}>
                                <label className="block text-sm font-medium text-gray-600 mb-1">
                                    {label}
                                </label>
                                <input
                                    type="number"
                                    placeholder="Enter amount"
                                    className="w-full border rounded-md p-2 focus:ring focus:ring-blue-100"
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </main>
    );
};

// 🔹 Subcomponent for Purchases, Deposits & Expenses
const TransactionSection = ({
    title,
    data,
    show,
    setShow,
    vendors,
    handleUpdate,
    handleDelete,
    handleChangeCategory,
    startEdit,
    cancelEdit,
    editingId,
    editForm,
    setEditForm,
    total,
}) => (
    <div className="border rounded-lg p-4 bg-gray-50 mb-6">
        <div
            className="flex justify-between items-center cursor-pointer"
            onClick={() => setShow(!show)}
        >
            <h3 className="font-semibold text-gray-800 text-lg">{title}</h3>
            {show ? <ChevronUp /> : <ChevronDown />}
        </div>

        {show && (
            <div className="overflow-x-auto mt-3 space-y-8">
                {vendors.map((v) => (
                    <div key={v}>
                        <h4 className="text-md font-semibold mb-2 text-blue-700">{v}</h4>
                        <table className="min-w-full border text-sm">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="text-left px-4 py-2">Date</th>
                                    <th className="text-left px-4 py-2">Description</th>
                                    <th className="text-right px-4 py-2">Amount ($)</th>
                                    <th className="text-center px-4 py-2">Category</th>
                                    <th className="text-center px-4 py-2">Status</th>
                                    <th className="text-center px-4 py-2">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.filter((d) => d.vendor === v || (d.vendor && d.vendor.toUpperCase().includes(v.toUpperCase()))).length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="text-center py-3 text-gray-400">
                                            No records for {v}
                                        </td>
                                    </tr>
                                ) : (
                                    data
                                        .filter((d) => d.vendor === v || (d.vendor && d.vendor.toUpperCase().includes(v.toUpperCase())))
                                        .map((t) => (
                                            <tr
                                                key={t.id}
                                                className={`border-t hover:bg-gray-50 ${editingId === t.id ? "bg-blue-50" : "bg-green-50"
                                                    }`}
                                            >
                                                {editingId === t.id ? (
                                                    <>
                                                        <td className="px-4 py-2">
                                                            {t.date ? new Date(t.date).toLocaleDateString() : "N/A"}
                                                        </td>
                                                        <td className="px-4 py-2">
                                                            <input
                                                                type="text"
                                                                value={editForm.description || editForm.vendor || ""}
                                                                onChange={(e) =>
                                                                    setEditForm({
                                                                        ...editForm,
                                                                        description: e.target.value,
                                                                    })
                                                                }
                                                                className="border rounded p-1 w-full"
                                                                placeholder="Description"
                                                            />
                                                        </td>
                                                        <td className="px-4 py-2">
                                                            <input
                                                                type="number"
                                                                step="0.01"
                                                                value={editForm.amount}
                                                                onChange={(e) =>
                                                                    setEditForm({
                                                                        ...editForm,
                                                                        amount: parseFloat(e.target.value),
                                                                    })
                                                                }
                                                                className="border rounded p-1 w-full text-right"
                                                            />
                                                        </td>
                                                        <td className="px-4 py-2">
                                                            <select
                                                                value={editForm.category}
                                                                onChange={(e) =>
                                                                    setEditForm({
                                                                        ...editForm,
                                                                        category: e.target.value,
                                                                    })
                                                                }
                                                                className="border rounded p-1 w-full"
                                                            >
                                                                <option value="Deposits">Deposits</option>
                                                                <option value="Purchases">Purchases</option>
                                                                <option value="Expenses">Expenses</option>
                                                            </select>
                                                        </td>
                                                        <td className="px-4 py-2 text-center">
                                                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-200 text-green-800">
                                                                {t.status || "posted"}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-2 text-center space-x-2">
                                                            <button
                                                                onClick={() => handleUpdate(t.id)}
                                                                className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm font-medium"
                                                                title="Save"
                                                            >
                                                                Save
                                                            </button>
                                                            <button
                                                                onClick={cancelEdit}
                                                                className="px-3 py-1 bg-gray-400 text-white rounded hover:bg-gray-500 text-sm font-medium ml-2"
                                                                title="Cancel"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </td>
                                                    </>
                                                ) : (
                                                    <>
                                                        <td className="px-4 py-2">
                                                            {t.date ? new Date(t.date).toLocaleDateString() : "N/A"}
                                                        </td>
                                                        <td className="px-4 py-2">{t.vendor || t.description || "N/A"}</td>
                                                        <td className="px-4 py-2 text-right">
                                                            ${(t.amount || 0).toLocaleString(undefined, {
                                                                minimumFractionDigits: 2,
                                                                maximumFractionDigits: 2,
                                                            })}
                                                        </td>
                                                        <td className="px-4 py-2 text-center">
                                                            <select
                                                                value={t.category || "Uncategorized"}
                                                                onChange={(e) =>
                                                                    handleChangeCategory(t.id, e.target.value)
                                                                }
                                                                className="border rounded p-1 text-sm"
                                                            >
                                                                <option value="Deposits">Deposits</option>
                                                                <option value="Purchases">Purchases</option>
                                                                <option value="Expenses">Expenses</option>
                                                            </select>
                                                        </td>
                                                        <td className="px-4 py-2 text-center">
                                                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-200 text-green-800">
                                                                {t.status || "posted"}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-2 text-center space-x-2">
                                                            <button
                                                                onClick={() => startEdit(t)}
                                                                className="text-blue-500 hover:text-blue-700"
                                                                title="Edit"
                                                            >
                                                                <Edit3 size={16} />
                                                            </button>
                                                            <button
                                                                onClick={() => handleDelete(t.id)}
                                                                className="text-red-500 hover:text-red-700"
                                                                title="Delete"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </td>
                                                    </>
                                                )}
                                            </tr>
                                        ))
                                )}
                            </tbody>
                        </table>
                    </div>
                ))}
            </div>
        )}

        <div className="mt-2 text-right font-semibold text-blue-700">
            Total {title}: ${total(data).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            })}
        </div>
    </div>
);

export default BankTransactions;
