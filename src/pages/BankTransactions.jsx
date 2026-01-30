import { useState, useEffect } from "react";
import {
    Edit3,
    Trash2,
    Building2,
} from "lucide-react";
import { useCompany } from "../contexts/CompanyContext";
import { useApi } from "../hooks/useApi";

const BankTransactions = () => {
    const { selectedCompany } = useCompany();
    const { fetchWithAuth } = useApi();
    const [loading, setLoading] = useState(false);
    const [transactions, setTransactions] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});

    useEffect(() => {
        if (selectedCompany) {
            fetchTransactions();
        }
    }, [selectedCompany]);

    const fetchTransactions = async () => {
        if (!selectedCompany) {
            setTransactions([]);
            return;
        }
        
        setLoading(true);
        try {
            const url = `/api/bank-transactions/?company_id=${selectedCompany}`;
            const response = await fetchWithAuth(url);
            if (response && response.ok) {
                const data = await response.json();
                setTransactions(data || []);
            } else if (response) {
                console.error("Error fetching transactions:", response.status);
            }
        } catch (error) {
            console.error("Error fetching transactions:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async (id) => {
        try {
            const response = await fetchWithAuth(`/api/bank-transactions/${id}`, {
                method: "PUT",
                body: JSON.stringify(editForm),
            });

            if (response && response.ok) {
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
            const response = await fetchWithAuth(`/api/bank-transactions/${id}`, {
                method: "DELETE",
            });

            if (response && response.ok) {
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

    const startEdit = (transaction) => {
        setEditingId(transaction.id);
        setEditForm({
            date: transaction.date || "",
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

    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString();
        } catch {
            return dateString;
        }
    };

    if (!selectedCompany) {
        return (
            <main className="w-full bg-gray-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                    <div className="text-center py-12">
                        <Building2 size={48} className="mx-auto mb-4 text-gray-400" />
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">Please Select a Company</h3>
                        <p className="text-gray-500">Select a company from the dropdown above to view transactions.</p>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="w-full bg-gray-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                <h2 className="text-2xl font-semibold text-gray-800 mb-6">Bank Transactions</h2>

                {loading && transactions.length === 0 && (
                    <div className="text-blue-600 font-medium mb-4">Loading...</div>
                )}

                {transactions.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                        No bank transactions found. Review transactions from Pending Transactions page.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full border text-sm">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="text-left px-4 py-2">Date</th>
                                    <th className="text-left px-4 py-2">Day</th>
                                    <th className="text-left px-4 py-2">Description</th>
                                    <th className="text-right px-4 py-2">Amount ($)</th>
                                    <th className="text-center px-4 py-2">Category</th>
                                    <th className="text-center px-4 py-2">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map((t) => (
                                    <tr
                                        key={t.id}
                                        className={`border-t hover:bg-gray-50 ${
                                            editingId === t.id ? "bg-blue-50" : ""
                                        }`}
                                    >
                                        {editingId === t.id ? (
                                            <>
                                                <td className="px-4 py-2 border">
                                                    <input
                                                        type="date"
                                                        value={editForm.date}
                                                        onChange={(e) =>
                                                            setEditForm({
                                                                ...editForm,
                                                                date: e.target.value,
                                                            })
                                                        }
                                                        className="border rounded p-1 w-full"
                                                    />
                                                </td>
                                                <td className="px-4 py-2 border">
                                                    {editForm.date
                                                        ? new Date(editForm.date).toLocaleDateString("en-US", {
                                                              weekday: "short",
                                                          })
                                                        : "N/A"}
                                                </td>
                                                <td className="px-4 py-2 border">
                                                    <input
                                                        type="text"
                                                        value={editForm.description}
                                                        onChange={(e) =>
                                                            setEditForm({
                                                                ...editForm,
                                                                description: e.target.value,
                                                            })
                                                        }
                                                        className="border rounded p-1 w-full"
                                                    />
                                                </td>
                                                <td className="px-4 py-2 border">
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
                                                        className="border rounded p-1 w-full"
                                                    />
                                                </td>
                                                <td className="px-4 py-2 border text-center">
                                                    {editForm.category}
                                                </td>
                                                <td className="px-4 py-2 border text-center space-x-2">
                                                    <button
                                                        onClick={() => handleUpdate(t.id)}
                                                        className="text-green-500 hover:text-green-700"
                                                        title="Save"
                                                    >
                                                        <Edit3 size={16} />
                                                    </button>
                                                    <button
                                                        onClick={cancelEdit}
                                                        className="text-gray-500 hover:text-gray-700"
                                                        title="Cancel"
                                                    >
                                                        ×
                                                    </button>
                                                </td>
                                            </>
                                        ) : (
                                            <>
                                                <td className="px-4 py-2 border">
                                                    {formatDate(t.date)}
                                                </td>
                                                <td className="px-4 py-2 border">
                                                    {t.date
                                                        ? new Date(t.date).toLocaleDateString("en-US", {
                                                              weekday: "short",
                                                          })
                                                        : "N/A"}
                                                </td>
                                                <td className="px-4 py-2 border">
                                                    {t.description || t.vendor || "N/A"}
                                                </td>
                                                <td className="px-4 py-2 border text-right">
                                                    ${t.amount?.toLocaleString(undefined, {
                                                        minimumFractionDigits: 2,
                                                        maximumFractionDigits: 2,
                                                    }) || "0.00"}
                                                </td>
                                                <td className="px-4 py-2 border text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <span>{t.category || "Uncategorized"}</span>
                                                        {t.status === "reviewed" && (
                                                            <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                                                                reviewed
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-2 border text-center space-x-2">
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
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {transactions.length > 0 && (
                    <div className="mt-4 text-right font-semibold text-blue-700">
                        Total Transactions: {transactions.length}
                    </div>
                )}
            </div>
        </main>
    );
};

export default BankTransactions;
