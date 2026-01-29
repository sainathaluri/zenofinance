import { useEffect, useState } from "react";

const PLReport = () => {
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch("http://127.0.0.1:8000/api/pl-report")
            .then((res) => res.json())
            .then((data) => {
                setReport(data);
                setLoading(false);
            });
    }, []);

    if (loading) return <div className="text-center mt-10">Loading P&L Report...</div>;

    return (
        <div className="max-w-5xl mx-auto bg-white shadow rounded-lg p-6">
            <h2 className="text-2xl font-semibold mb-6 text-gray-800">Profit & Loss Report</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Card title="Total Sales (Modisoft)" value={report.total_modisoft_sales} />
                <Card title="Total Bank Deposits" value={report.total_deposits} />
                <Card title="Total Purchases" value={report.total_purchases} />
                <Card title="Total Expenses" value={report.total_expenses} />
            </div>

            <div className="mt-8 border-t pt-6 text-center">
                <h3 className="text-xl font-bold text-blue-700">
                    Net Profit: ${report.net_profit.toLocaleString()}
                </h3>
            </div>
        </div>
    );
};

const Card = ({ title, value }) => (
    <div className="bg-gray-50 p-4 rounded-lg border">
        <h4 className="font-medium text-gray-600">{title}</h4>
        <p className="text-2xl font-semibold text-gray-900 mt-2">${value.toLocaleString()}</p>
    </div>
);

export default PLReport;
