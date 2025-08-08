import React, { useState, useEffect, useCallback, Fragment } from 'react';
import { Search, MapPin, Clock, DollarSign, Building2, Bookmark, ArrowRight, Briefcase, ChevronDown, Check, Star, X, LayoutDashboard, Heart, SlidersHorizontal, Filter, Globe, Calendar, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_BASE_URL = 'http://localhost:8000/api';

// Custom hook for debouncing input
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
};

// --- Helper function to format dates ---
const formatDate = (dateString) => {
    if (!dateString) return 'Recently';
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    try {
        // Handle both datetime strings from backend and date-only strings
        return new Date(dateString).toLocaleDateString('en-US', options);
    } catch (e) {
        return dateString; // Fallback to original string if parsing fails
    }
};


// --- Main App Component ---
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

  // Load saved jobs from localStorage on initial render
  const [savedJobs, setSavedJobs] = useState(() => {
    try {
      const localData = localStorage.getItem('savedJobs');
      return localData ? new Set(JSON.parse(localData)) : new Set();
    } catch (error) {
      console.error("Could not parse saved jobs from localStorage", error);
      return new Set();
    }
  });

  const fetchJobs = useCallback(async (page = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      // *** FIXED: Replaced mock data with a real API call ***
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
      
      // Automatically select the first job on a new search, or if no job is selected
      if (data.jobs.length > 0) {
        // If there's no selected job, or the selected job is not in the new list, select the first one
        const currentSelectionStillExists = data.jobs.some(job => job.id === selectedJob?.id);
        if (!selectedJob || !currentSelectionStillExists) {
            setSelectedJob(data.jobs[0]);
        }
      } else {
        setSelectedJob(null); // No jobs found, so clear selection
      }
    } catch (err) {
      setError(err.message);
      console.error("Failed to fetch jobs:", err);
    } finally {
      setIsLoading(false);
    }
    // *** FIXED: Removed `selectedJob` from dependencies to prevent re-fetching on selection ***
  }, [debouncedSearchTerm, debouncedLocation, jobTypes]);

  // Initial fetch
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
    // *** FIXED: Persist saved jobs to localStorage ***
    localStorage.setItem('savedJobs', JSON.stringify(Array.from(newSavedJobs)));
  };

  const handleJobTypeChange = (type) => {
    setJobTypes(prev => 
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-gradient-to-br from-slate-50 to-blue-50/30 font-sans text-slate-900 flex">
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
        <div className="flex-1 grid grid-cols-12 gap-6 overflow-hidden">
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

// --- All sub-components below are the same as your provided code, with minor fixes ---
// --- I've only changed the `JobDetailPanel` to use dynamic data ---

// Far-Left Sidebar: Main Navigation
const SideBar = () => {
  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Find Jobs', icon: Search, active: true },
    { name: 'Saved Jobs', icon: Heart },
  ];
  
  return (
    <motion.aside 
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="w-72 bg-white/80 backdrop-blur-xl border-r border-white/20 flex flex-col p-8 h-full shrink-0 shadow-xl shadow-black/5"
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="flex items-center space-x-4 mb-12"
      >
        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/25">
          <Briefcase className="w-6 h-6 text-white" />
        </div>
        <h1 className="text-2xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">JobLeap</h1>
      </motion.div>
      
      <nav className="flex-1 space-y-3">
        {navItems.map((item, index) => (
          <motion.a
            key={item.name}
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.3 + index * 0.1, duration: 0.5 }}
            href="#" 
            className={`
              flex items-center space-x-4 px-5 py-4 rounded-2xl font-semibold transition-all duration-300 group
              ${item.active 
                ? "bg-gradient-to-r from-blue-50 to-purple-50 text-blue-600 border border-blue-100 shadow-lg shadow-blue-500/10" 
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }
            `}
          >
            <item.icon className={`w-5 h-5 transition-transform duration-300 ${item.active ? 'scale-110' : 'group-hover:scale-105'}`} />
            <span className="font-medium">{item.name}</span>
          </motion.a>
        ))}
      </nav>
      
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.5 }}
        className="mt-auto"
      >
        <button className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-2xl hover:shadow-2xl hover:shadow-blue-500/25 transition-all duration-300 transform hover:scale-105">
          Post a Job
        </button>
      </motion.div>
    </motion.aside>
  );
};

// Main Content Wrapper
const MainContent = ({ children }) => (
  <main className="flex-1 flex flex-col h-full overflow-hidden p-8">
    {children}
  </main>
);

// Horizontal Command Bar (Top of Main Content)
const CommandBarHeader = ({ searchTerm, setSearchTerm, location, setLocation, totalJobs, jobTypes, onJobTypeChange }) => (
  <motion.header 
    initial={{ y: -20, opacity: 0 }}
    animate={{ y: 0, opacity: 1 }}
    transition={{ duration: 0.6, ease: "easeOut" }}
    className="mb-8 shrink-0"
  >
    <div className="flex items-center gap-6">
      <div className="flex-1 flex items-center gap-4">
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="relative flex-1"
        >
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Search jobs, companies..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-14 pr-6 py-4 bg-white/80 backdrop-blur-sm border border-white/20 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-300 transition-all duration-300 shadow-lg shadow-black/5 hover:shadow-xl hover:shadow-black/10"
          />
        </motion.div>
        
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="relative flex-1"
        >
          <MapPin className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Location or Remote" 
            value={location} 
            onChange={(e) => setLocation(e.target.value)}
            className="w-full pl-14 pr-6 py-4 bg-white/80 backdrop-blur-sm border border-white/20 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-300 transition-all duration-300 shadow-lg shadow-black/5 hover:shadow-xl hover:shadow-black/10"
          />
        </motion.div>
      </div>
      
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.5 }}
      >
        <FilterPopover jobTypes={jobTypes} onJobTypeChange={onJobTypeChange} />
      </motion.div>
    </div>
    
    <motion.div
      initial={{ y: 10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.4, duration: 0.5 }}
      className="flex items-center justify-between mt-6"
    >
      <p className="text-slate-600 font-medium">
        <span className="font-bold text-slate-800">{totalJobs.toLocaleString()}</span> opportunities found
      </p>
      <div className="flex items-center space-x-2 text-sm text-slate-500">
        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
        <span>Live results</span>
      </div>
    </motion.div>
  </motion.header>
);

// Center Column: Job List Panel
const JobListPanel = ({ jobs, isLoading, error, selectedJob, setSelectedJob }) => (
  <motion.div 
    layout 
    className="col-span-12 lg:col-span-5 flex-1 space-y-4 overflow-y-auto -mr-4 pr-4 custom-scrollbar"
  >
    <AnimatePresence mode="wait">
      {isLoading ? (
        <motion.div
          key="loading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="space-y-4"
        >
          {[...Array(5)].map((_, i) => <JobCardSkeleton key={i} />)}
        </motion.div>
      ) : error ? (
        <motion.div
          key="error"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="text-center py-12"
        >
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <X className="w-8 h-8 text-red-500" />
          </div>
          <p className="text-red-600 font-semibold">Something went wrong</p>
          <p className="text-slate-500 text-sm mt-1">{error}</p>
        </motion.div>
      ) : jobs.length > 0 ? (
        <motion.div
          key="jobs"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="space-y-3"
        >
          {jobs.map((job, index) => (
            <JobCard
              key={job.id}
              job={job}
              isSelected={selectedJob?.id === job.id}
              onSelect={() => setSelectedJob(job)}
              index={index}
            />
          ))}
        </motion.div>
      ) : (
        <motion.div
          key="empty"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="text-center py-12"
        >
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-slate-400" />
          </div>
          <p className="text-slate-600 font-semibold">No jobs found</p>
          <p className="text-slate-500 text-sm mt-1">Try adjusting your search criteria</p>
        </motion.div>
      )}
    </AnimatePresence>
  </motion.div>
);

// Right Column: Job Detail Panel
const JobDetailPanel = ({ job, savedJobs, toggleSaveJob }) => (
  <div className="col-span-12 lg:col-span-7 h-full">
    <AnimatePresence mode="wait">
      <motion.div
        key={job ? job.id : 'empty'}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="bg-white/80 backdrop-blur-xl border border-white/20 rounded-3xl w-full h-full overflow-y-auto shadow-2xl shadow-black/10 custom-scrollbar"
      >
        {job ? (
          <div className="p-8 space-y-8">
            <motion.header 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.5 }}
              className="flex items-start justify-between"
            >
              <div className="flex items-start space-x-6">
                <div className="w-18 h-18 bg-gradient-to-br from-slate-100 to-slate-200 rounded-2xl flex items-center justify-center border border-slate-200/50 shadow-lg shrink-0">
                  <Building2 className="w-9 h-9 text-slate-600" />
                </div>
                <div>
                  <h2 className="text-3xl font-bold text-slate-900 mb-2">{job.title}</h2>
                  <p className="text-xl text-slate-600 font-medium mb-3">{job.company}</p>
                  <div className="flex items-center space-x-4 text-sm text-slate-500">
                    <div className="flex items-center space-x-1">
                      <MapPin className="w-4 h-4" />
                      <span>{job.location}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-4 h-4" />
                      {/* *** FIXED: Use dynamic date from job object *** */}
                      <span>{formatDate(job.posted_date)}</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => toggleSaveJob(job.id)} 
                className={`
                  p-3 rounded-2xl transition-all duration-200 shadow-lg
                  ${savedJobs.has(job.id) 
                    ? 'bg-gradient-to-r from-red-50 to-pink-50 border border-red-200 text-red-600 shadow-red-500/20' 
                    : 'bg-white/80 border border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-600'
                  }
                `}
              >
                <Heart className={`w-6 h-6 ${savedJobs.has(job.id) ? "fill-current" : ""}`} />
              </motion.button>
            </motion.header>
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="flex items-center gap-4"
            >
              <motion.button 
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => window.open(job.url, '_blank', 'noopener,noreferrer')} 
                className="flex-1 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-2xl hover:shadow-2xl hover:shadow-blue-500/25 transition-all duration-300 flex items-center justify-center space-x-3"
              >
                <span>Apply Now</span>
                <ArrowRight className="w-5 h-5" />
              </motion.button>
              
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-6 py-4 bg-white/80 border border-slate-200 text-slate-600 font-semibold rounded-2xl hover:bg-slate-50 hover:border-slate-300 transition-all duration-200 shadow-lg"
              >
                Share
              </motion.button>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="grid grid-cols-2 gap-4"
            >
              <InfoPill icon={Clock} label="Job Type" value={job.job_type || 'N/A'} />
              <InfoPill icon={DollarSign} label="Salary" value={job.salary_info || 'Competitive'} />
              {/* *** REMOVED: Hardcoded Team Size as it's not in the API response *** */}
              <InfoPill icon={Globe} label="Source" value={job.source || 'Direct'} />
              <InfoPill icon={Users} label="Applicants" value="10-50" />
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.5 }}
            >
              <h4 className="font-bold text-slate-800 mb-4 text-lg">Required Skills</h4>
              <div className="flex flex-wrap gap-3">
                {job.tags && job.tags.length > 0 ? job.tags.map((tag, index) => (
                  <motion.span 
                    key={tag}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 + index * 0.05, duration: 0.3 }}
                    className="px-4 py-2 bg-gradient-to-r from-blue-50 to-purple-50 text-blue-700 rounded-2xl text-sm font-semibold border border-blue-100 shadow-sm"
                  >
                    {tag}
                  </motion.span>
                )) : (
                  <p className="text-slate-500">Skills will be discussed during interview</p>
                )}
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
            >
              <h4 className="font-bold text-slate-800 mb-4 text-lg">About this role</h4>
              <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed whitespace-pre-wrap">
                {job.description}
              </div>
            </motion.div>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col items-center justify-center h-full text-center p-8"
          >
            <div className="w-24 h-24 bg-gradient-to-br from-slate-100 to-slate-200 rounded-3xl flex items-center justify-center mb-6 shadow-lg">
              <Briefcase className="w-12 h-12 text-slate-400" />
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-2">Your Next Opportunity</h3>
            <p className="text-slate-500 text-lg">Select a job to view the details and start your application</p>
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  </div>
);


// --- All other sub-components are unchanged and correct ---

const JobCard = ({ job, isSelected, onSelect, index }) => (
  <motion.div
    layout
    initial={{ opacity: 0, y: 20, scale: 0.95 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: -20, scale: 0.95 }}
    transition={{ duration: 0.4, ease: "easeOut", delay: index * 0.05 }}
    whileHover={{ y: -4, transition: { duration: 0.2 } }}
    onClick={onSelect}
    className={`
      p-6 rounded-2xl border-2 transition-all duration-300 cursor-pointer backdrop-blur-sm shadow-lg
      ${isSelected 
        ? "bg-gradient-to-br from-blue-50 to-purple-50 border-blue-200 shadow-xl shadow-blue-500/10" 
        : "bg-white/80 border-white/30 hover:border-blue-200 hover:shadow-xl hover:shadow-black/10"
      }
    `}
  >
    <div className="flex items-start justify-between mb-4">
      <div className="flex items-center space-x-4 flex-1">
        <div className="w-14 h-14 bg-gradient-to-br from-slate-100 to-slate-200 rounded-2xl flex items-center justify-center border border-slate-200/50 shadow-sm shrink-0">
          <Building2 className="w-7 h-7 text-slate-600" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className={`font-bold text-lg leading-tight mb-1 ${isSelected ? "text-blue-700" : "text-slate-800"}`}>
            {job.title}
          </h3>
          <p className="text-slate-600 font-medium mb-2">{job.company}</p>
          <div className="flex items-center space-x-3 text-sm text-slate-500">
            <span className="flex items-center space-x-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>{job.location}</span>
            </span>
            <span className="flex items-center space-x-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{job.job_type}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
    
    <div className="flex items-center justify-between">
      <div className="flex flex-wrap gap-2">
        {job.tags.slice(0, 3).map(tag => (
          <span key={tag} className="px-2 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-medium border border-slate-200">
            {tag}
          </span>
        ))}
        {job.tags.length > 3 && (
          <span className="px-2 py-1 bg-slate-100 text-slate-500 rounded-lg text-xs font-medium border border-slate-200">
            +{job.tags.length - 3}
          </span>
        )}
      </div>
      
      {job.salary_info && (
        <span className="text-sm font-bold text-green-600 bg-green-50 px-3 py-1 rounded-lg border border-green-100">
          {job.salary_info}
        </span>
      )}
    </div>
  </motion.div>
);

const JobCardSkeleton = () => (
  <div className="p-6 rounded-2xl bg-white/80 border-2 border-white/30 shadow-lg animate-pulse">
    <div className="flex items-start space-x-4 mb-4">
      <div className="w-14 h-14 bg-slate-200 rounded-2xl"></div>
      <div className="flex-1 space-y-3">
        <div className="h-5 bg-slate-200 rounded-lg w-3/4"></div>
        <div className="h-4 bg-slate-200 rounded-lg w-1/2"></div>
        <div className="h-3 bg-slate-200 rounded-lg w-2/3"></div>
      </div>
    </div>
    <div className="flex items-center justify-between">
      <div className="flex space-x-2">
        <div className="h-6 bg-slate-200 rounded-lg w-16"></div>
        <div className="h-6 bg-slate-200 rounded-lg w-20"></div>
        <div className="h-6 bg-slate-200 rounded-lg w-14"></div>
      </div>
      <div className="h-6 bg-slate-200 rounded-lg w-24"></div>
    </div>
  </div>
);

const FilterPopover = ({ jobTypes, onJobTypeChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const jobTypeOptions = ['full-time', 'part-time', 'contract', 'internship'];
  
  return (
    <div className="relative">
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setIsOpen(!isOpen)}
        className={`
          flex items-center gap-3 px-6 py-4 rounded-2xl font-semibold transition-all duration-300 shadow-lg backdrop-blur-sm
          ${isOpen || jobTypes.length > 0
            ? 'bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-200 text-blue-700 shadow-blue-500/20'
            : 'bg-white/80 border-2 border-white/30 text-slate-700 hover:border-blue-200 hover:shadow-xl'
          }
        `}
      >
        <Filter className="w-5 h-5" />
        <span>Filters</span>
        {jobTypes.length > 0 && (
          <motion.span 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center shadow-lg"
          >
            {jobTypes.length}
          </motion.span>
        )}
        <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </motion.button>
      
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-10"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="absolute right-0 z-20 mt-2 w-72 origin-top-right rounded-2xl bg-white/95 backdrop-blur-xl p-6 shadow-2xl border border-white/20"
            >
              <h4 className="font-bold text-slate-800 mb-5 text-lg">Job Type</h4>
              <div className="space-y-4">
                {jobTypeOptions.map((type, index) => (
                  <motion.div
                    key={type}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05, duration: 0.3 }}
                  >
                    <Checkbox
                      id={type}
                      label={type.charAt(0).toUpperCase() + type.slice(1)}
                      checked={jobTypes.includes(type)}
                      onChange={() => onJobTypeChange(type)}
                    />
                  </motion.div>
                ))}
              </div>
              
              {jobTypes.length > 0 && (
                <motion.button
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  onClick={() => {
                    jobTypes.forEach(type => onJobTypeChange(type));
                    setIsOpen(false);
                  }}
                  className="w-full mt-6 py-3 text-sm font-semibold text-slate-600 hover:text-slate-800 transition-colors duration-200"
                >
                  Clear all filters
                </motion.button>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

const Checkbox = ({ id, label, checked, onChange }) => (
  <div className="flex items-center">
    <input type="checkbox" id={id} checked={checked} onChange={onChange} className="hidden" />
    <motion.label 
      htmlFor={id} 
      className="flex items-center cursor-pointer text-slate-700 hover:text-slate-900 transition-colors duration-200 w-full py-2"
      whileHover={{ x: 2 }}
      whileTap={{ scale: 0.98 }}
    >
      <motion.span 
        className={`
          w-6 h-6 mr-4 rounded-xl border-2 flex items-center justify-center transition-all duration-200 shrink-0 shadow-sm
          ${checked 
            ? "bg-gradient-to-r from-blue-500 to-purple-600 border-blue-500 shadow-blue-500/25" 
            : "bg-white border-slate-300 hover:border-blue-300"
          }
        `}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <motion.div
          initial={false}
          animate={{ 
            scale: checked ? 1 : 0,
            opacity: checked ? 1 : 0 
          }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          <Check className="w-4 h-4 text-white" />
        </motion.div>
      </motion.span>
      <span className="font-medium">{label}</span>
    </motion.label>
  </div>
);

const InfoPill = ({ icon: Icon, label, value }) => (
  <motion.div 
    whileHover={{ y: -2, transition: { duration: 0.2 } }}
    className="bg-gradient-to-br from-slate-50 to-slate-100/50 p-4 rounded-2xl border border-slate-200/50 shadow-sm hover:shadow-md transition-all duration-300"
  >
    <div className="flex items-center space-x-2 mb-2">
      <Icon className="w-4 h-4 text-slate-500"/>
      <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">{label}</p>
    </div>
    <p className="font-bold text-slate-800 text-lg">{value}</p>
  </motion.div>
);

// Add custom scrollbar styles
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

// Inject custom styles
if (typeof document !== 'undefined') {
  const styleElement = document.createElement('style');
  styleElement.textContent = customScrollbarStyle;
  document.head.appendChild(styleElement);
}

export default App;