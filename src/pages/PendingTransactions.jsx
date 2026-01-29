import { useState, useEffect } from "react";
import {
    Upload,
    Edit3,
    Trash2,
    CheckCircle,
    ChevronDown,
    ChevronUp,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

const PendingTransactions = () => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [file, setFile] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});

    const [deposits, setDeposits] = useState([]);
    const [purchases, setPurchases] = useState([]);
    const [expenses, setExpenses] = useState([]);
    const [otherExpenses, setOtherExpenses] = useState([]);
    const [uncategorized, setUncategorized] = useState([]);

    const [showDeposits, setShowDeposits] = useState(true);
    const [showPurchases, setShowPurchases] = useState(true);
    const [showExpenses, setShowExpenses] = useState(true);
    const [showOtherExpenses, setShowOtherExpenses] = useState(true);
    const [showUncategorized, setShowUncategorized] = useState(true);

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

    const categories = ["Deposits", "Purchases", "Expenses", "Other Expenses", "Uncategorized"];

    useEffect(() => {
        fetchPendingTransactions();
    }, []);

    useEffect(() => {
        // Group transactions by category
        const depositsList = transactions.filter((t) => t.category === "Deposits");
        const purchasesList = transactions.filter((t) => t.category === "Purchases");
        const expensesList = transactions.filter((t) => t.category === "Expenses");
        const otherExpensesList = transactions.filter((t) => t.category === "Other Expenses");
        const uncategorizedList = transactions.filter((t) => !t.category || t.category === "Uncategorized");
        
        setDeposits(depositsList);
        setPurchases(purchasesList);
        setExpenses(expensesList);
        setOtherExpenses(otherExpensesList);
        setUncategorized(uncategorizedList);
    }, [transactions]);

    const fetchPendingTransactions = async () => {
        try {
            const response = await fetch(`${API_URL}/api/pending-transactions/`);
            if (response.ok) {
                const data = await response.json();
                setTransactions(data);
            }
        } catch (error) {
            console.error("Error fetching pending transactions:", error);
            alert("Error fetching pending transactions");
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

        setLoading(true);
        const formData = new FormData();
        formData.append("file", file);

        try {
            const response = await fetch(`${API_URL}/api/pending-transactions/upload-excel`, {
                method: "POST",
                body: formData,
            });

            if (response.ok) {
                const result = await response.json();
                alert(`Successfully uploaded: ${result.created} transactions created`);
                setFile(null);
                const fileInput = document.querySelector('input[type="file"]');
                if (fileInput) fileInput.value = "";
                // Automatically fetch and display transactions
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

    const handlePost = async (id) => {
        if (!window.confirm("Post this transaction to Bank Transactions?")) {
            return;
        }

        try {
            const response = await fetch(`${API_URL}/api/pending-transactions/${id}/post`, {
                method: "POST",
            });

            if (response.ok) {
                alert("Transaction posted successfully!");
                fetchPendingTransactions();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to post transaction"}`);
            }
        } catch (error) {
            console.error("Error posting transaction:", error);
            alert("Error posting transaction");
        }
    };

    const handleUpdate = async (id) => {
        try {
            const response = await fetch(`${API_URL}/api/pending-transactions/${id}`, {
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
                fetchPendingTransactions();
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
            const response = await fetch(`${API_URL}/api/pending-transactions/${id}`, {
                method: "DELETE",
            });

            if (response.ok) {
                alert("Transaction deleted successfully!");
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

    const handleChangeCategory = async (id, newCategory) => {
        try {
            const response = await fetch(`${API_URL}/api/pending-transactions/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ category: newCategory }),
            });

            if (response.ok) {
                alert("Category updated successfully!");
                fetchPendingTransactions();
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

                {/* Grouped Transactions */}
                {transactions.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                        No pending transactions. Upload an Excel file to get started.
                    </div>
                ) : (
                    <>
                        <TransactionSection
                            title="Bank Deposits"
                            data={deposits}
                            show={showDeposits}
                            setShow={setShowDeposits}
                            vendors={depositCategories}
                            handlePost={handlePost}
                            handleUpdate={handleUpdate}
                            handleDelete={handleDelete}
                            handleChangeCategory={handleChangeCategory}
                            startEdit={startEdit}
                            cancelEdit={cancelEdit}
                            editingId={editingId}
                            editForm={editForm}
                            setEditForm={setEditForm}
                            categories={categories}
                        />

                        <TransactionSection
                            title="Purchases"
                            data={purchases}
                            show={showPurchases}
                            setShow={setShowPurchases}
                            vendors={purchaseVendors}
                            handlePost={handlePost}
                            handleUpdate={handleUpdate}
                            handleDelete={handleDelete}
                            handleChangeCategory={handleChangeCategory}
                            startEdit={startEdit}
                            cancelEdit={cancelEdit}
                            editingId={editingId}
                            editForm={editForm}
                            setEditForm={setEditForm}
                            categories={categories}
                        />

                        <TransactionSection
                            title="Expenses"
                            data={expenses}
                            show={showExpenses}
                            setShow={setShowExpenses}
                            vendors={expenseVendors}
                            handlePost={handlePost}
                            handleUpdate={handleUpdate}
                            handleDelete={handleDelete}
                            handleChangeCategory={handleChangeCategory}
                            startEdit={startEdit}
                            cancelEdit={cancelEdit}
                            editingId={editingId}
                            editForm={editForm}
                            setEditForm={setEditForm}
                            categories={categories}
                        />

                        {otherExpenses.length > 0 && (
                            <TransactionSection
                                title="Other Expenses"
                                data={otherExpenses}
                                show={showOtherExpenses}
                                setShow={setShowOtherExpenses}
                                vendors={[]}
                                handlePost={handlePost}
                                handleUpdate={handleUpdate}
                                handleDelete={handleDelete}
                                handleChangeCategory={handleChangeCategory}
                                startEdit={startEdit}
                                cancelEdit={cancelEdit}
                                editingId={editingId}
                                editForm={editForm}
                                setEditForm={setEditForm}
                                categories={categories}
                            />
                        )}

                        {uncategorized.length > 0 && (
                            <TransactionSection
                                title="Uncategorized"
                                data={uncategorized}
                                show={showUncategorized}
                                setShow={setShowUncategorized}
                                vendors={[]}
                                handlePost={handlePost}
                                handleUpdate={handleUpdate}
                                handleDelete={handleDelete}
                                handleChangeCategory={handleChangeCategory}
                                startEdit={startEdit}
                                cancelEdit={cancelEdit}
                                editingId={editingId}
                                editForm={editForm}
                                setEditForm={setEditForm}
                                categories={categories}
                            />
                        )}
                    </>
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

// Transaction Section Component (similar to BankTransactions)
const TransactionSection = ({
    title,
    data,
    show,
    setShow,
    vendors,
    handlePost,
    handleUpdate,
    handleDelete,
    handleChangeCategory,
    startEdit,
    cancelEdit,
    editingId,
    editForm,
    setEditForm,
    categories,
}) => {
    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString();
        } catch {
            return dateString;
        }
    };

    // If no vendors list, show all transactions grouped by vendor
    const getVendorsList = () => {
        if (vendors.length === 0) {
            // Get unique vendors from data
            const uniqueVendors = [...new Set(data.map((t) => t.vendor).filter(Boolean))];
            return uniqueVendors.sort();
        }
        return vendors;
    };

    const vendorsList = getVendorsList();

    return (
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
                    {vendorsList.length === 0 && data.length === 0 ? (
                        <div className="text-center py-4 text-gray-400">
                            No records for {title}
                        </div>
                    ) : (
                        vendorsList.map((v) => {
                            const vendorTransactions = data.filter(
                                (d) =>
                                    d.vendor === v ||
                                    (d.vendor && d.vendor.toUpperCase().includes(v.toUpperCase())) ||
                                    (v && d.vendor && d.vendor.toUpperCase().includes(v.toUpperCase()))
                            );

                            if (vendorTransactions.length === 0) return null;

                            return (
                                <div key={v}>
                                    <h4 className="text-md font-semibold mb-2 text-blue-700">{v}</h4>
                                    <table className="min-w-full border text-sm">
                                        <thead className="bg-gray-100">
                                            <tr>
                                                <th className="text-left px-4 py-2">Date</th>
                                                <th className="text-left px-4 py-2">Day</th>
                                                <th className="text-left px-4 py-2">Description</th>
                                                <th className="text-right px-4 py-2">Amount ($)</th>
                                                <th className="text-center px-4 py-2">Category</th>
                                                <th className="text-center px-4 py-2">Status</th>
                                                <th className="text-center px-4 py-2">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {vendorTransactions.map((t) => (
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
                                                                    className="border rounded p-1 w-full text-right"
                                                                />
                                                            </td>
                                                            <td className="px-4 py-2 border">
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
                                                                    {categories.map((cat) => (
                                                                        <option key={cat} value={cat}>
                                                                            {cat}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </td>
                                                            <td className="px-4 py-2 border text-center">
                                                                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-200 text-yellow-800">
                                                                    {t.status || "in_review"}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-2 border text-center space-x-2">
                                                                <button
                                                                    onClick={() => handleUpdate(t.id)}
                                                                    className="text-green-600 hover:text-green-800"
                                                                    title="Save"
                                                                >
                                                                    <CheckCircle size={18} />
                                                                </button>
                                                                <button
                                                                    onClick={cancelEdit}
                                                                    className="text-red-600 hover:text-red-800"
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
                                                                <select
                                                                    value={t.category || "Uncategorized"}
                                                                    onChange={(e) =>
                                                                        handleChangeCategory(t.id, e.target.value)
                                                                    }
                                                                    className="border rounded p-1 text-sm"
                                                                >
                                                                    {categories.map((cat) => (
                                                                        <option key={cat} value={cat}>
                                                                            {cat}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </td>
                                                            <td className="px-4 py-2 border text-center">
                                                                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-200 text-yellow-800">
                                                                    {t.status || "in_review"}
                                                                </span>
                                                            </td>
                                                            <td className="px-4 py-2 border text-center space-x-2">
                                                                <button
                                                                    onClick={() => handlePost(t.id)}
                                                                    className="text-green-600 hover:text-green-800"
                                                                    title="Post"
                                                                >
                                                                    <CheckCircle size={18} />
                                                                </button>
                                                                <button
                                                                    onClick={() => startEdit(t)}
                                                                    className="text-blue-600 hover:text-blue-800"
                                                                    title="Edit"
                                                                >
                                                                    <Edit3 size={18} />
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDelete(t.id)}
                                                                    className="text-red-600 hover:text-red-800"
                                                                    title="Delete"
                                                                >
                                                                    <Trash2 size={18} />
                                                                </button>
                                                            </td>
                                                        </>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
};

export default PendingTransactions;

