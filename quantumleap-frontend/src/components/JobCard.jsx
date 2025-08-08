import { motion } from 'framer-motion';
import { MapPin, Briefcase, ExternalLink, Building } from 'lucide-react';

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const JobCard = ({ job }) => {
  return (
    <motion.div
      variants={cardVariants}
      layout
      className="bg-[#161B22]/50 backdrop-blur-md border border-[rgba(229,231,235,0.1)] rounded-lg p-6
                 transition-all duration-300 hover:border-[#38BDF8] hover:shadow-2xl hover:shadow-[#38BDF8]/10"
    >
      <div className="flex justify-between items-start gap-4">
        <h3 className="text-xl font-bold text-[#E6EDF3] group-hover:text-[#38BDF8]">{job.title}</h3>
        <a 
          href={job.url} target="_blank" rel="noopener noreferrer"
          className="text-[#7D8590] hover:text-[#38BDF8] transition-colors p-2 -mr-2 flex-shrink-0"
          aria-label="Apply"
        >
          <ExternalLink size={20} />
        </a>
      </div>
      
      <div className="mt-2 flex items-center gap-2 text-md text-[#7D8590]">
        <Building size={16} />
        <span>{job.company || 'Confidential'}</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#7D8590]">
        {job.job_type && <div className="flex items-center gap-2"><Briefcase size={16} /><span>{job.job_type}</span></div>}
        {job.location && <div className="flex items-center gap-2"><MapPin size={16} /><span>{job.location}</span></div>}
      </div>

      <div className="mt-5 text-xs text-[#7D8590]">
        {job.posted_date || 'Recently'}
      </div>
    </motion.div>
  );
};

export default JobCard;