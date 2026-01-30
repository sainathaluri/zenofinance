import { useState, useEffect } from "react";
import {
    Upload,
    Edit3,
    Trash2,
    Building2,
} from "lucide-react";
import { useCompany } from "../contexts/CompanyContext";
import { useApi } from "../hooks/useApi";

const PendingTransactions = () => {
    const { selectedCompany } = useCompany();
    const { fetchWithAuth } = useApi();
    const [transactions, setTransactions] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [file, setFile] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});

    useEffect(() => {
        if (selectedCompany) {
            fetchPendingTransactions();
            fetchCategories();
        }
    }, [selectedCompany]);

    const fetchPendingTransactions = async () => {
        if (!selectedCompany) {
            setTransactions([]);
            return;
        }
        
        try {
            const url = `/api/pending-transactions/?company_id=${selectedCompany}`;
            const response = await fetchWithAuth(url);
            if (response && response.ok) {
                const data = await response.json();
                setTransactions(data || []);
            }
        } catch (error) {
            console.error("Error fetching pending transactions:", error);
        }
    };

    const fetchCategories = async () => {
        if (!selectedCompany) {
            setCategories([]);
            return;
        }
        
        try {
            const url = `/api/transaction-categories/?company_id=${selectedCompany}`;
            const response = await fetchWithAuth(url);
            if (response && response.ok) {
                const data = await response.json();
                setCategories(data || []);
            }
        } catch (error) {
            console.error("Error fetching categories:", error);
        }
    };

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
    };

    const handleUpload = async () => {
        if (!file) {
            alert("Please select an Excel file first");
            return;
        }

        if (!selectedCompany) {
            alert("Please select a company first");
            return;
        }

        setLoading(true);
        const formData = new FormData();
        formData.append("file", file);

        try {
            const url = `/api/pending-transactions/upload-excel?company_id=${selectedCompany}`;
            const response = await fetchWithAuth(url, {
                method: "POST",
                body: formData,
            });

            if (response && response.ok) {
                const result = await response.json();
                alert(`Successfully uploaded: ${result.created} transactions created`);
                setFile(null);
                const fileInput = document.querySelector('input[type="file"]');
                if (fileInput) fileInput.value = "";
                await fetchPendingTransactions();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to upload file"}`);
            }
        } catch (error) {
            console.error("Error uploading file:", error);
            alert("Error uploading file");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this transaction?")) {
            return;
        }

        try {
            const response = await fetchWithAuth(`/api/pending-transactions/${id}`, {
                method: "DELETE",
            });

            if (response && response.ok) {
                fetchPendingTransactions();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to delete transaction"}`);
            }
        } catch (error) {
            console.error("Error deleting transaction:", error);
            alert("Error deleting transaction");
        }
    };

    const handleChangeCategory = async (id, categoryName, transactionCategoryId) => {
        try {
            // Update category
            const updateResponse = await fetchWithAuth(`/api/pending-transactions/${id}`, {
                method: "PUT",
                body: JSON.stringify({ 
                    category: categoryName,
                    transaction_category_id: transactionCategoryId 
                }),
            });

            if (updateResponse && updateResponse.ok) {
                // Auto-save: Move to bank transactions with reviewed status
                const reviewResponse = await fetchWithAuth(`/api/pending-transactions/${id}/review`, {
                    method: "PATCH",
                });

                if (reviewResponse && reviewResponse.ok) {
                    // Remove from pending list
                    fetchPendingTransactions();
                } else {
                    console.error("Error reviewing transaction");
                }
            } else {
                const error = await updateResponse.json();
                console.error(`Error: ${error?.detail || "Failed to change category"}`);
            }
        } catch (error) {
            console.error("Error changing category:", error);
        }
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
                <h2 className="text-2xl font-semibold mb-6 text-gray-800">
                    Pending Transactions
                </h2>

                {/* Excel Upload Section */}
                <div className="border rounded-lg p-4 bg-gray-50 mb-6">
                    <h3 className="font-semibold mb-4 text-gray-800 flex items-center gap-2">
                        <Upload size={20} />
                        Upload Excel File
                    </h3>
                    <div className="flex items-center gap-4">
                        <input
                            type="file"
                            accept=".xlsx, .xls"
                            onChange={handleFileChange}
                            className="border rounded-md p-2 flex-1 max-w-md"
                        />
                        <button
                            onClick={handleUpload}
                            disabled={loading || !file}
                            className="bg-blue-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                        >
                            <Upload size={18} />
                            {loading ? "Uploading..." : "Upload"}
                        </button>
                    </div>
                    <p className="text-sm text-gray-600 mt-2">
                        Excel file should contain columns: Date, Vendor/Description, Amount
                    </p>
                </div>

                {/* Transactions Table */}
                {transactions.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                        No pending transactions. Upload an Excel file to get started.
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
                                        className="border-t hover:bg-gray-50"
                                    >
                                        <td className="px-4 py-2">
                                            {formatDate(t.date)}
                                        </td>
                                        <td className="px-4 py-2">
                                            {t.date
                                                ? new Date(t.date).toLocaleDateString("en-US", {
                                                      weekday: "short",
                                                  })
                                                : "N/A"}
                                        </td>
                                        <td className="px-4 py-2">
                                            {t.description || t.vendor || "N/A"}
                                        </td>
                                        <td className="px-4 py-2 text-right">
                                            ${t.amount?.toLocaleString(undefined, {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            }) || "0.00"}
                                        </td>
                                        <td className="px-4 py-2 text-center">
                                            <select
                                                value={t.transaction_category_id || ""}
                                                onChange={(e) => {
                                                    const categoryId = e.target.value ? parseInt(e.target.value) : null;
                                                    const selectedCategory = categories.find(c => c.id === categoryId);
                                                    handleChangeCategory(
                                                        t.id,
                                                        selectedCategory?.name || "Uncategorized",
                                                        categoryId
                                                    );
                                                }}
                                                className="border rounded p-1 text-sm"
                                            >
                                                <option value="">Select Category</option>
                                                {categories.map((cat) => (
                                                    <option key={cat.id} value={cat.id}>
                                                        {cat.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="px-4 py-2 text-center space-x-2">
                                            <button
                                                onClick={() => handleDelete(t.id)}
                                                className="text-red-500 hover:text-red-700"
                                                title="Delete"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {transactions.length > 0 && (
                    <div className="mt-4 text-right font-semibold text-blue-700">
                        Total Pending Transactions: {transactions.length}
                    </div>
                )}
            </div>
        </main>
    );
};

export default PendingTransactions;
