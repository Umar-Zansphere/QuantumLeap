import { Search, MapPin } from 'lucide-react';
const JobFilters = ({ onFilterChange }) => {
return (
<div className="p-4 bg-[#161B22]/30 backdrop-blur-xl border border-[rgba(229,231,235,0.1)] rounded-lg mb-8 flex flex-col md:flex-row gap-4">
<div className="relative w-full">
<Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7D8590]" size={20} />
<input
type="text"
placeholder="Job title or keywords"
className="w-full bg-[#0D1117] border border-[rgba(229,231,235,0.1)] rounded-md h-12 pl-12 pr-4 text-[#E6EDF3] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
onChange={(e) => onFilterChange('q', e.target.value)}
/>
</div>
<div className="relative w-full">
<MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7D8590]" size={20} />
<input
type="text"
placeholder="City, state, or remote"
className="w-full bg-[#0D1117] border border-[rgba(229,231,235,0.1)] rounded-md h-12 pl-12 pr-4 text-[#E6EDF3] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
onChange={(e) => onFilterChange('loc', e.target.value)}
/>
</div>
</div>
);
};

export default JobFilters;