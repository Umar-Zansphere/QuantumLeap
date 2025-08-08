import React, { useState, useEffect, useCallback, Fragment } from 'react';
import { Search, MapPin, Clock, DollarSign, Building2, Bookmark, ArrowRight, Briefcase, ChevronDown, Check, Star, X, LayoutDashboard, Heart, SlidersHorizontal, Filter, Globe, Calendar, Users } from 'lucide-react';

// --- No changes in this section ---
const API_BASE_URL = 'http://localhost:8000/api';

const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
};

const formatDate = (dateString) => {
    if (!dateString) return 'Recently';
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    try {
        return new Date(dateString).toLocaleDateString('en-US', options);
    } catch (e) {
        return dateString;
    }
};
// --- End of unchanged section ---

// Main App Component
const App = () => {
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, total_pages: 1, total: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters state
  const [searchTerm, setSearchTerm] = useState('');
  const [location, setLocation] = useState('');
  const [jobTypes, setJobTypes] = useState([]);
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  const debouncedLocation = useDebounce(location, 500);

  const [savedJobs, setSavedJobs] = useState(() => new Set(JSON.parse(localStorage.getItem('savedJobs') || '[]')));

  const fetchJobs = useCallback(async (page = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: page.toString(), page_size: '10' });
      if (debouncedSearchTerm.trim()) params.append('search_term', debouncedSearchTerm);
      if (debouncedLocation.trim()) params.append('location', debouncedLocation);
      if (jobTypes.length > 0) params.append('job_type', jobTypes.join(','));

      const response = await fetch(`${API_BASE_URL}/jobs?${params}`);
      if (!response.ok) {
        throw new Error(`Network response was not ok. Status: ${response.status}`);
      }
      
      const data = await response.json();

      setJobs(data.jobs);
      setPagination({ page: data.page, total_pages: data.total_pages, total: data.total });
      
      const currentSelectionStillExists = data.jobs.some(job => job.id === selectedJob?.id);
      if (!selectedJob || !currentSelectionStillExists) {
        setSelectedJob(data.jobs.length > 0 ? data.jobs[0] : null);
      }
      
    } catch (err) {
      setError(err.message);
      console.error("Failed to fetch jobs:", err);
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearchTerm, debouncedLocation, jobTypes]);

  useEffect(() => {
    fetchJobs(1);
  }, [fetchJobs]);

  const toggleSaveJob = (jobId) => {
    const newSavedJobs = new Set(savedJobs);
    if (newSavedJobs.has(jobId)) {
      newSavedJobs.delete(jobId);
    } else {
      newSavedJobs.add(jobId);
    }
    setSavedJobs(newSavedJobs);
    localStorage.setItem('savedJobs', JSON.stringify(Array.from(newSavedJobs)));
  };

  const handleJobTypeChange = (type) => {
    setJobTypes(prev => 
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50/20 to-purple-50/30 font-sans text-slate-900 flex">
      <SideBar />
      <MainContent>
        <CommandBarHeader
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          location={location}
          setLocation={setLocation}
          totalJobs={pagination.total}
          jobTypes={jobTypes}
          onJobTypeChange={handleJobTypeChange}
        />
        {/* Fixed: Proper height management with flex-1 and min-h-0 */}
        <div className="flex-1 grid grid-cols-12 gap-8 min-h-0">
          <JobListPanel
            jobs={jobs}
            isLoading={isLoading}
            error={error}
            selectedJob={selectedJob}
            setSelectedJob={setSelectedJob}
          />
          <JobDetailPanel 
            job={selectedJob} 
            savedJobs={savedJobs} 
            toggleSaveJob={toggleSaveJob}
          />
        </div>
      </MainContent>
    </div>
  );
};

// --- Far-Left Sidebar: Main Navigation (Enhanced) ---
const SideBar = () => {
    const navItems = [
      { name: 'Dashboard', icon: LayoutDashboard },
      { name: 'Find Jobs', icon: Search, active: true },
      { name: 'Saved Jobs', icon: Heart },
    ];
    
    return (
      <aside className="w-80 bg-white/90 backdrop-blur-2xl border-r border-slate-200/60 flex flex-col p-8 h-full shrink-0 shadow-2xl shadow-slate-900/5">
        <div className="flex items-center space-x-4 mb-12">
          <div className="w-14 h-14 bg-gradient-to-br from-blue-600 via-blue-500 to-purple-600 rounded-3xl flex items-center justify-center shadow-xl shadow-blue-500/30">
            <Briefcase className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 bg-clip-text text-transparent">JobLeap</h1>
        </div>
        
        <nav className="flex-1 space-y-3">
          {navItems.map((item, index) => (
            <a
              key={item.name}
              href="#" 
              className={`
                flex items-center space-x-5 px-6 py-5 rounded-3xl font-semibold transition-all duration-300 group relative overflow-hidden
                ${item.active 
                  ? "bg-gradient-to-r from-blue-50 via-blue-50 to-purple-50 text-blue-700 border-2 border-blue-200/50 shadow-xl shadow-blue-500/10" 
                  : "text-slate-600 hover:bg-gradient-to-r hover:from-slate-50 hover:to-slate-100 hover:text-slate-900 hover:shadow-lg"
                }
              `}
            >
              <item.icon className={`w-6 h-6 transition-all duration-300 relative z-10 ${item.active ? 'scale-110 text-blue-600' : 'group-hover:scale-105'}`} />
              <span className="font-semibold text-lg relative z-10">{item.name}</span>
              {item.active && (
                <div className="absolute right-4 w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              )}
            </a>
          ))}
        </nav>
        
        <div className="mt-auto">
          <button className="w-full py-5 bg-gradient-to-r from-blue-600 via-blue-500 to-purple-600 text-white font-bold rounded-3xl hover:shadow-2xl hover:shadow-blue-500/30 transition-all duration-300 transform hover:scale-105 hover:-translate-y-1 text-lg">
            Post a Job
          </button>
        </div>
      </aside>
    );
};

// --- Main Content Wrapper (Fixed height management) ---
const MainContent = ({ children }) => (
  <main className="flex-1 flex flex-col h-full p-8 min-w-0">
    {children}
  </main>
);

// --- Enhanced Command Bar Header ---
const CommandBarHeader = ({ searchTerm, setSearchTerm, location, setLocation, totalJobs, jobTypes, onJobTypeChange }) => (
    <header className="mb-8 shrink-0">
      <div className="flex items-center gap-6">
        <div className="flex-1 flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 w-6 h-6" />
            <input 
              type="text" 
              placeholder="Search jobs, companies, skills..." 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-16 pr-8 py-5 bg-white/90 backdrop-blur-sm border-2 border-slate-200/60 rounded-3xl text-slate-900 text-lg placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-400 transition-all duration-300 shadow-xl shadow-slate-900/5 hover:shadow-2xl hover:shadow-slate-900/10"
            />
          </div>
          
          <div className="relative flex-1">
            <MapPin className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 w-6 h-6" />
            <input 
              type="text" 
              placeholder="Location or Remote" 
              value={location} 
              onChange={(e) => setLocation(e.target.value)}
              className="w-full pl-16 pr-8 py-5 bg-white/90 backdrop-blur-sm border-2 border-slate-200/60 rounded-3xl text-slate-900 text-lg placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-400 transition-all duration-300 shadow-xl shadow-slate-900/5 hover:shadow-2xl hover:shadow-slate-900/10"
            />
          </div>
        </div>
        
        <FilterPopover jobTypes={jobTypes} onJobTypeChange={onJobTypeChange} />
      </div>
      
      <div className="flex items-center justify-between mt-8">
        <p className="text-slate-600 font-semibold text-lg">
          <span className="font-bold text-slate-900 text-xl">{totalJobs.toLocaleString()}</span> opportunities found
        </p>
        <div className="flex items-center space-x-3 text-sm text-slate-500">
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shadow-sm shadow-emerald-400/50"></div>
          <span className="font-medium">Live results</span>
        </div>
      </div>
    </header>
);

// --- Fixed Job List Panel with proper scrolling ---
const JobListPanel = ({ jobs, isLoading, error, selectedJob, setSelectedJob }) => (
    <div className="col-span-5 flex flex-col min-h-0">
      <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => <JobCardSkeleton key={i} />)}
          </div>
        ) : error ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
              <X className="w-10 h-10 text-red-500" />
            </div>
            <p className="text-red-600 font-bold text-xl">Something went wrong</p>
            <p className="text-slate-500 mt-2 text-lg">{error}</p>
          </div>
        ) : jobs.length > 0 ? (
          <div className="space-y-4">
            {jobs.map((job, index) => (
              <JobCard
                key={job.id}
                job={job}
                isSelected={selectedJob?.id === job.id}
                onSelect={() => setSelectedJob(job)}
                index={index}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
              <Search className="w-10 h-10 text-slate-400" />
            </div>
            <p className="text-slate-600 font-bold text-xl">No jobs found</p>
            <p className="text-slate-500 mt-2 text-lg">Try adjusting your search criteria</p>
          </div>
        )}
      </div>
    </div>
);

// --- Fixed Job Detail Panel with proper scrolling ---
const JobDetailPanel = ({ job, savedJobs, toggleSaveJob }) => (
    <div className="col-span-7 flex flex-col min-h-0">
      <div key={job ? job.id : 'empty'} className="bg-white/90 backdrop-blur-xl border-2 border-slate-200/60 rounded-3xl flex-1 overflow-hidden shadow-2xl shadow-slate-900/10">
        {job ? (
          <div className="h-full overflow-y-auto custom-scrollbar">
            <div className="p-10 space-y-10">
              <header className="flex items-start justify-between">
                <div className="flex items-start space-x-8">
                  <div className="w-20 h-20 bg-gradient-to-br from-slate-100 to-slate-200 rounded-3xl flex items-center justify-center border-2 border-slate-200/60 shadow-xl shrink-0">
                    <Building2 className="w-10 h-10 text-slate-600" />
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold text-slate-900 mb-3 leading-tight">{job.title}</h2>
                    <p className="text-2xl text-slate-600 font-semibold mb-4">{job.company}</p>
                    <div className="flex items-center space-x-6 text-base text-slate-500">
                      <div className="flex items-center space-x-2">
                        <MapPin className="w-5 h-5" />
                        <span className="font-medium">{job.location}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-5 h-5" />
                        <span className="font-medium">{formatDate(job.posted_date)}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <button 
                  onClick={() => toggleSaveJob(job.id)} 
                  className={`
                    p-4 rounded-3xl transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95
                    ${savedJobs.has(job.id) 
                      ? 'bg-gradient-to-r from-red-50 to-pink-50 border-2 border-red-200 text-red-600 shadow-red-500/20' 
                      : 'bg-white border-2 border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-600'
                    }
                  `}
                >
                  <Heart className={`w-7 h-7 ${savedJobs.has(job.id) ? "fill-current" : ""}`} />
                </button>
              </header>
              
              <div className="flex items-center gap-6">
                <button 
                  onClick={() => window.open(job.url, '_blank', 'noopener,noreferrer')} 
                  className="flex-1 py-5 bg-gradient-to-r from-blue-600 via-blue-500 to-purple-600 text-white font-bold rounded-3xl hover:shadow-2xl hover:shadow-blue-500/30 transition-all duration-300 flex items-center justify-center space-x-4 text-lg hover:scale-[1.02] hover:-translate-y-1 active:scale-[0.98]"
                >
                  <span>Apply Now</span>
                  <ArrowRight className="w-6 h-6" />
                </button>
                
                <button className="px-8 py-5 bg-white/90 border-2 border-slate-200 text-slate-600 font-bold rounded-3xl hover:bg-slate-50 hover:border-slate-300 transition-all duration-300 shadow-lg hover:shadow-xl text-lg hover:scale-105 active:scale-95">
                  Share
                </button>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <InfoPill icon={Clock} label="Job Type" value={job.job_type || 'N/A'} />
                <InfoPill icon={DollarSign} label="Salary" value={job.salary_info || 'Competitive'} />
                <InfoPill icon={Users} label="Applicants" value="10-50" />
                <InfoPill icon={Globe} label="Source" value={job.source || 'Direct'} />
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-6 text-2xl">Required Skills</h4>
                <div className="flex flex-wrap gap-4">
                  {job.tags && job.tags.length > 0 ? job.tags.map((tag, index) => (
                    <span 
                      key={tag}
                      className="px-5 py-3 bg-gradient-to-r from-blue-50 to-purple-50 text-blue-700 rounded-2xl font-bold border-2 border-blue-100 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 text-base"
                    >
                      {tag}
                    </span>
                  )) : (
                    <p className="text-slate-500 text-lg">Skills will be discussed during interview</p>
                  )}
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-6 text-2xl">About this role</h4>
                <div className="prose prose-slate prose-lg max-w-none text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {job.description}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-10">
            <div className="w-28 h-28 bg-gradient-to-br from-slate-100 to-slate-200 rounded-3xl flex items-center justify-center mb-8 shadow-xl">
              <Briefcase className="w-14 h-14 text-slate-400" />
            </div>
            <h3 className="text-3xl font-bold text-slate-800 mb-4">Your Next Opportunity</h3>
            <p className="text-slate-500 text-xl">Select a job to view the details and start your application</p>
          </div>
        )}
      </div>
    </div>
);

// --- Enhanced JobCard ---
const JobCard = ({ job, isSelected, onSelect, index }) => (
    <div
      onClick={onSelect}
      className={`
        p-6 rounded-3xl border-2 transition-all duration-300 cursor-pointer backdrop-blur-sm shadow-xl hover:shadow-2xl hover:-translate-y-2 active:scale-98
        ${isSelected 
          ? "bg-gradient-to-br from-blue-50 via-blue-50 to-purple-50 border-blue-300 shadow-blue-500/20 scale-[1.02]" 
          : "bg-white/90 border-slate-200/60 hover:border-blue-300"
        }
      `}
    >
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center space-x-5 flex-1">
          <div className="w-16 h-16 bg-gradient-to-br from-slate-100 to-slate-200 rounded-3xl flex items-center justify-center border-2 border-slate-200/60 shadow-lg shrink-0">
            <Building2 className="w-8 h-8 text-slate-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className={`font-bold text-xl leading-tight mb-2 ${isSelected ? "text-blue-700" : "text-slate-900"}`}>
              {job.title}
            </h3>
            <p className="text-slate-600 font-semibold mb-3 text-lg">{job.company}</p>
            <div className="flex items-center space-x-4 text-base text-slate-500">
              <span className="flex items-center space-x-2">
                <MapPin className="w-4 h-4" />
                <span className="font-medium">{job.location}</span>
              </span>
              <span className="flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <span className="font-medium">{job.job_type}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
      
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap gap-3">
          {job.tags.slice(0, 3).map(tag => (
            <span key={tag} className="px-3 py-2 bg-slate-100 text-slate-700 rounded-xl text-sm font-semibold border-2 border-slate-200 shadow-sm">
              {tag}
            </span>
          ))}
          {job.tags.length > 3 && (
            <span className="px-3 py-2 bg-slate-100 text-slate-500 rounded-xl text-sm font-semibold border-2 border-slate-200 shadow-sm">
              +{job.tags.length - 3}
            </span>
          )}
        </div>
        
        {job.salary_info && (
          <span className="text-base font-bold text-emerald-700 bg-emerald-50 px-4 py-2 rounded-xl border-2 border-emerald-200 shadow-sm">
            {job.salary_info}
          </span>
        )}
      </div>
    </div>
  );
  
  const JobCardSkeleton = () => (
    <div className="p-8 rounded-3xl bg-white/90 border-2 border-slate-200/60 shadow-xl animate-pulse">
      <div className="flex items-start space-x-5 mb-6">
        <div className="w-16 h-16 bg-slate-200 rounded-3xl"></div>
        <div className="flex-1 space-y-4">
          <div className="h-6 bg-slate-200 rounded-xl w-3/4"></div>
          <div className="h-5 bg-slate-200 rounded-xl w-1/2"></div>
          <div className="h-4 bg-slate-200 rounded-xl w-2/3"></div>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex space-x-3">
          <div className="h-8 bg-slate-200 rounded-xl w-20"></div>
          <div className="h-8 bg-slate-200 rounded-xl w-24"></div>
          <div className="h-8 bg-slate-200 rounded-xl w-16"></div>
        </div>
        <div className="h-8 bg-slate-200 rounded-xl w-28"></div>
      </div>
    </div>
  );
  
  const FilterPopover = ({ jobTypes, onJobTypeChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const jobTypeOptions = ['full-time', 'part-time', 'contract', 'internship'];
    
    return (
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`
            flex items-center gap-4 px-8 py-5 rounded-3xl font-bold transition-all duration-300 shadow-xl backdrop-blur-sm text-lg hover:scale-105 active:scale-95
            ${isOpen || jobTypes.length > 0
              ? 'bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-300 text-blue-700 shadow-blue-500/20'
              : 'bg-white/90 border-2 border-slate-200/60 text-slate-700 hover:border-blue-300 hover:shadow-2xl'
            }
          `}
        >
          <Filter className="w-6 h-6" />
          <span>Filters</span>
          {jobTypes.length > 0 && (
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-bold rounded-full w-7 h-7 flex items-center justify-center shadow-lg">
              {jobTypes.length}
            </span>
          )}
          <ChevronDown className={`w-5 h-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
        
        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => setIsOpen(false)}
            />
            <div className="absolute right-0 z-20 mt-4 w-80 origin-top-right rounded-3xl bg-white/95 backdrop-blur-2xl p-8 shadow-2xl border-2 border-slate-200/60">
              <h4 className="font-bold text-slate-900 mb-6 text-xl">Job Type</h4>
              <div className="space-y-5">
                {jobTypeOptions.map((type) => (
                  <Checkbox
                    key={type}
                    id={type}
                    label={type.charAt(0).toUpperCase() + type.slice(1)}
                    checked={jobTypes.includes(type)}
                    onChange={() => onJobTypeChange(type)}
                  />
                ))}
              </div>
              
              {jobTypes.length > 0 && (
                <button
                  onClick={() => {
                    jobTypes.forEach(type => onJobTypeChange(type));
                    setIsOpen(false);
                  }}
                  className="w-full mt-8 py-4 text-base font-bold text-slate-600 hover:text-slate-900 transition-colors duration-200 hover:bg-slate-50 rounded-2xl"
                >
                  Clear all filters
                </button>
              )}
            </div>
          </>
        )}
      </div>
    );
  };
  
  const Checkbox = ({ id, label, checked, onChange }) => (
    <div className="flex items-center">
      <input type="checkbox" id={id} checked={checked} onChange={onChange} className="hidden" />
      <label 
        htmlFor={id} 
        className="flex items-center cursor-pointer text-slate-700 hover:text-slate-900 transition-colors duration-200 w-full py-3 hover:bg-slate-50 rounded-2xl px-2"
      >
        <span 
          className={`
            w-7 h-7 mr-5 rounded-2xl border-2 flex items-center justify-center transition-all duration-200 shrink-0 shadow-sm
            ${checked 
              ? "bg-gradient-to-r from-blue-500 to-purple-600 border-blue-500 shadow-blue-500/30" 
              : "bg-white border-slate-300 hover:border-blue-300"
            }
          `}
        >
          {checked && <Check className="w-5 h-5 text-white" />}
        </span>
        <span className="font-semibold text-lg">{label}</span>
      </label>
    </div>
  );
  
  const InfoPill = ({ icon: Icon, label, value }) => (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100/50 p-6 rounded-3xl border-2 border-slate-200/50 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
      <div className="flex items-center space-x-3 mb-3">
        <Icon className="w-5 h-5 text-slate-500"/>
        <p className="text-sm text-slate-500 font-bold uppercase tracking-wider">{label}</p>
      </div>
      <p className="font-bold text-slate-900 text-xl">{value}</p>
    </div>
  );

// Enhanced custom scrollbar styles
const customScrollbarStyle = `
  .custom-scrollbar::-webkit-scrollbar {
    width: 8px;
  }
  
  .custom-scrollbar::-webkit-scrollbar-track {
    background: rgba(248, 250, 252, 0.3);
    border-radius: 4px;
  }
  
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: linear-gradient(135deg, rgba(59, 130, 246, 0.6), rgba(147, 51, 234, 0.6));
    border-radius: 4px;
    border: 1px solid rgba(255, 255, 255, 0.2);
  }
  
  .custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: linear-gradient(135deg, rgba(59, 130, 246, 0.8), rgba(147, 51, 234, 0.8));
  }
`;

// Inject styles
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement("style");
  styleSheet.innerText = customScrollbarStyle;
  document.head.appendChild(styleSheet);
}

export default App;
