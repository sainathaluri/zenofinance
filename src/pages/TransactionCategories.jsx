import { useState, useEffect } from "react";
import { Plus, Edit3, Trash2, Save, X, RefreshCw, Building2 } from "lucide-react";
import { useApi } from "../hooks/useApi";
import { useCompany } from "../contexts/CompanyContext";

const TransactionCategories = () => {
    const { selectedCompany } = useCompany();
    const { fetchWithAuth, API_URL } = useApi();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [initializing, setInitializing] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        name: "",
        transaction_type: "Expense",
        budget: 0.0,
        company_id: null,
    });

    useEffect(() => {
        fetchCategories();
    }, [selectedCompany]);

    const fetchCategories = async () => {
        if (!selectedCompany) {
            setCategories([]);
            return;
        }
        
        setLoading(true);
        try {
            const url = `/api/transaction-categories/?company_id=${selectedCompany}`;
            const response = await fetchWithAuth(url);
            if (response && response.ok) {
                const data = await response.json();
                setCategories(data || []);
            } else {
                console.error("Error response:", response?.status, response?.statusText);
                setCategories([]);
            }
        } catch (error) {
            console.error("Error fetching categories:", error);
            setCategories([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!selectedCompany) {
            alert("Please select a company first");
            return;
        }
        
        setLoading(true);

        try {
            const url = editingId
                ? `/api/transaction-categories/${editingId}`
                : `/api/transaction-categories/`;
            const method = editingId ? "PUT" : "POST";

            const payload = {
                ...formData,
                company_id: selectedCompany,  // Always assign to selected company
            };

            const response = await fetchWithAuth(url, {
                method,
                body: JSON.stringify(payload),
            });

            if (response.ok) {
                alert(editingId ? "Category updated successfully!" : "Category created successfully!");
                setShowForm(false);
                setEditingId(null);
                setFormData({ name: "", transaction_type: "Expense", budget: 0.0, company_id: null });
                fetchCategories();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to save category"}`);
            }
        } catch (error) {
            console.error("Error saving category:", error);
            alert("Error saving category");
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (category) => {
        setEditingId(category.id);
        setFormData({
            name: category.name,
            transaction_type: category.transaction_type,
            budget: category.budget || 0.0,
            company_id: category.company_id,
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this category?")) {
            return;
        }

        try {
            const response = await fetchWithAuth(`/api/transaction-categories/${id}`, {
                method: "DELETE",
            });

            if (response.ok) {
                alert("Category deleted successfully!");
                fetchCategories();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to delete category"}`);
            }
        } catch (error) {
            console.error("Error deleting category:", error);
            alert("Error deleting category");
        }
    };

    const cancelForm = () => {
        setShowForm(false);
        setEditingId(null);
        setFormData({ name: "", transaction_type: "Expense", budget: 0.0, company_id: null });
    };

    const initializeDefaults = async () => {
        if (!selectedCompany) {
            alert("Please select a company first");
            return;
        }
        
        if (!window.confirm("This will create default categories from Bank Transactions page (Deposits, Purchases, Expenses, Other Expenses, Revenue Category) for the selected company. Continue?")) {
            return;
        }

        setInitializing(true);
        try {
            // Create default categories for the selected company
            const defaultCategories = [
                { name: "Deposits", transaction_type: "Income", budget: 0.0 },
                { name: "Purchases", transaction_type: "Expense", budget: 0.0 },
                { name: "Expenses", transaction_type: "Expense", budget: 0.0 },
                { name: "Other Expenses", transaction_type: "Expense", budget: 0.0 },
                { name: "Revenue Category", transaction_type: "Income", budget: 0.0 },
            ];
            
            let created = 0;
            let skipped = 0;
            
            for (const cat of defaultCategories) {
                try {
                    const response = await fetchWithAuth(`/api/transaction-categories/`, {
                        method: "POST",
                        body: JSON.stringify({
                            ...cat,
                            company_id: selectedCompany,
                        }),
                    });
                    if (response && response.ok) {
                        created++;
                    } else if (response && response.status === 400) {
                        // Category already exists
                        skipped++;
                    }
                } catch (error) {
                    console.error("Error creating category:", cat.name, error);
                }
            }
            
            if (created > 0) {
                alert(`Successfully created ${created} default categories!${skipped > 0 ? ` ${skipped} categories already exist.` : ''}`);
                fetchCategories();
            } else if (skipped > 0) {
                alert("All default categories already exist for this company.");
            } else {
                alert("Error creating categories. Please try again.");
            }

            if (response.ok) {
                const result = await response.json();
                if (result.total_created > 0) {
                    alert(`Successfully created ${result.total_created} default categories: ${result.created.join(", ")}`);
                } else {
                    alert("All default categories already exist.");
                }
                await fetchCategories();
            } else {
                const error = await response.json();
                alert(`Error: ${error.detail || "Failed to initialize default categories"}`);
            }
        } catch (error) {
            console.error("Error initializing default categories:", error);
            alert("Error initializing default categories: " + error.message);
        } finally {
            setInitializing(false);
        }
    };

    const expenseCategories = categories.filter((c) => c.transaction_type === "Expense");
    const incomeCategories = categories.filter((c) => c.transaction_type === "Income");

    if (!selectedCompany) {
        return (
            <main className="w-full bg-gray-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                    <div className="text-center py-12">
                        <Building2 size={48} className="mx-auto mb-4 text-gray-400" />
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">Please Select a Company</h3>
                        <p className="text-gray-500">Select a company from the dropdown above to view categories.</p>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className="w-full bg-gray-50 min-h-screen py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto bg-white p-6 rounded-lg shadow-lg">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-semibold text-gray-800">Transaction Categories</h2>
                    <div className="flex gap-2">
                        <button
                            onClick={initializeDefaults}
                            disabled={initializing || loading}
                            className="bg-green-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                            title="Initialize default categories from Bank Transactions page"
                        >
                            <RefreshCw size={18} className={initializing ? "animate-spin" : ""} />
                            {initializing ? "Initializing..." : "Initialize Defaults"}
                        </button>
                        <button
                            onClick={() => setShowForm(true)}
                            className="bg-blue-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-blue-700"
                        >
                            <Plus size={18} />
                            Add Category
                        </button>
                    </div>
                </div>

                {categories.length === 0 && (
                    <div className="border rounded-lg p-4 bg-blue-50 mb-6">
                        <p className="text-sm text-blue-800">
                            <strong>No categories found.</strong> Click "Initialize Defaults" to create the default categories from Bank Transactions page (Deposits, Purchases, Expenses, Other Expenses, Revenue Category).
                        </p>
                    </div>
                )}

                {showForm && (
                    <div className="border rounded-lg p-4 bg-gray-50 mb-6">
                        <h3 className="font-semibold mb-4 text-gray-800">
                            {editingId ? "Edit Category" : "Create New Category"}
                        </h3>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">
                                    Category Name
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) =>
                                        setFormData({ ...formData, name: e.target.value })
                                    }
                                    className="w-full border rounded-md p-2 focus:ring focus:ring-blue-100"
                                    required
                                    placeholder="Enter category name"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">
                                    Transaction Type
                                </label>
                                <select
                                    value={formData.transaction_type}
                                    onChange={(e) =>
                                        setFormData({ ...formData, transaction_type: e.target.value })
                                    }
                                    className="w-full border rounded-md p-2 focus:ring focus:ring-blue-100"
                                    required
                                >
                                    <option value="Expense">Expense</option>
                                    <option value="Income">Income</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">
                                    Budget ($)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={formData.budget}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            budget: parseFloat(e.target.value) || 0.0,
                                        })
                                    }
                                    className="w-full border rounded-md p-2 focus:ring focus:ring-blue-100"
                                    placeholder="0.00"
                                />
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="bg-green-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-green-700 disabled:bg-gray-400"
                                >
                                    <Save size={18} />
                                    {loading ? "Saving..." : editingId ? "Update" : "Create"}
                                </button>
                                <button
                                    type="button"
                                    onClick={cancelForm}
                                    className="bg-gray-400 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-gray-500"
                                >
                                    <X size={18} />
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {loading && !showForm && categories.length === 0 && (
                    <div className="text-blue-600 font-medium mb-4">Loading categories...</div>
                )}

                {/* Expense Categories */}
                <div className="border rounded-lg p-4 bg-gray-50 mb-6">
                    <h3 className="font-semibold text-lg mb-4 text-red-700">Expense Categories</h3>
                    {expenseCategories.length === 0 ? (
                        <div className="text-center py-4 text-gray-400">No expense categories</div>
                    ) : (
                        <table className="min-w-full border text-sm">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="text-left px-4 py-2">Name</th>
                                    <th className="text-left px-4 py-2">Type</th>
                                    <th className="text-right px-4 py-2">Budget ($)</th>
                                    <th className="text-center px-4 py-2">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {expenseCategories.map((category) => (
                                    <tr
                                        key={category.id}
                                        className="border-t hover:bg-gray-50 bg-white"
                                    >
                                        <td className="px-4 py-2">{category.name}</td>
                                        <td className="px-4 py-2">
                                            <span className="px-2 py-1 rounded-full text-xs font-semibold bg-red-200 text-red-800">
                                                {category.transaction_type}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2 text-right">
                                            ${(category.budget || 0).toLocaleString(undefined, {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            })}
                                        </td>
                                        <td className="px-4 py-2 text-center space-x-2">
                                            <button
                                                onClick={() => handleEdit(category)}
                                                className="text-blue-500 hover:text-blue-700"
                                                title="Edit"
                                            >
                                                <Edit3 size={16} />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(category.id)}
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
                    )}
                </div>

                {/* Income Categories */}
                <div className="border rounded-lg p-4 bg-gray-50 mb-6">
                    <h3 className="font-semibold text-lg mb-4 text-green-700">Income Categories</h3>
                    {incomeCategories.length === 0 ? (
                        <div className="text-center py-4 text-gray-400">No income categories</div>
                    ) : (
                        <table className="min-w-full border text-sm">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="text-left px-4 py-2">Name</th>
                                    <th className="text-left px-4 py-2">Type</th>
                                    <th className="text-right px-4 py-2">Budget ($)</th>
                                    <th className="text-center px-4 py-2">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {incomeCategories.map((category) => (
                                    <tr
                                        key={category.id}
                                        className="border-t hover:bg-gray-50 bg-white"
                                    >
                                        <td className="px-4 py-2">{category.name}</td>
                                        <td className="px-4 py-2">
                                            <span className="px-2 py-1 rounded-full text-xs font-semibold bg-green-200 text-green-800">
                                                {category.transaction_type}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2 text-right">
                                            ${(category.budget || 0).toLocaleString(undefined, {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                            })}
                                        </td>
                                        <td className="px-4 py-2 text-center space-x-2">
                                            <button
                                                onClick={() => handleEdit(category)}
                                                className="text-blue-500 hover:text-blue-700"
                                                title="Edit"
                                            >
                                                <Edit3 size={16} />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(category.id)}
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
                    )}
                </div>
            </div>
        </main>
    );
};

export default TransactionCategories;

