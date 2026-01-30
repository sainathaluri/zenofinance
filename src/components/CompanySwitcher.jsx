import { useCompany } from "../contexts/CompanyContext";
import { Building2 } from "lucide-react";

const CompanySwitcher = () => {
    const { selectedCompany, companies, setSelectedCompany } = useCompany();

    if (companies.length === 0) {
        return (
            <div className="flex items-center gap-2 ml-auto">
                <Building2 size={18} className="text-gray-600" />
                <span className="text-sm text-gray-500">Loading companies...</span>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-2 ml-auto">
            <Building2 size={18} className="text-gray-600" />
            <select
                value={selectedCompany || ""}
                onChange={(e) => {
                    const value = e.target.value;
                    if (value) {
                        setSelectedCompany(parseInt(value));
                    }
                }}
                className="border rounded-md px-3 py-1.5 text-sm focus:ring focus:ring-blue-100 bg-white min-w-[150px]"
                required
            >
                <option value="" disabled>Select Company</option>
                {companies.map((company) => (
                    <option key={company.id} value={company.id}>
                        {company.name}
                    </option>
                ))}
            </select>
        </div>
    );
};

export default CompanySwitcher;

