#!/usr/bin/env python3
"""
FastAPI Backend for Job Portal
Serves job data from PostgreSQL to React frontend
"""

from fastapi import FastAPI, HTTPException, Query, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
import psycopg2
from psycopg2.extras import RealDictCursor
import logging
from datetime import datetime
import os
from contextlib import contextmanager
import re

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Database configuration
DB_CONFIG = {
    "dbname": os.getenv("DB_NAME", "quantumleap_db"),
    "user": os.getenv("DB_USER", "postgres"), 
    "password": os.getenv("DB_PASSWORD", "Umar2468/esa!"),
    "host": os.getenv("DB_HOST", "localhost"),
    "port": os.getenv("DB_PORT", "5432")
}

# Pydantic models
class JobResponse(BaseModel):
    id: int
    title: str
    company: Optional[str] = None
    location: Optional[str] = None
    description: Optional[str] = None
    url: str
    source: Optional[str] = None
    posted_date: Optional[str] = None
    job_type: Optional[str] = None
    scraped_at: Optional[datetime] = None
    salary_info: Optional[str] = None
    tags: List[str] = []

class JobsListResponse(BaseModel):
    jobs: List[JobResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class StatsResponse(BaseModel):
    total_jobs: int
    jobs_by_source: List[Dict[str, Any]]
    jobs_by_location: List[Dict[str, Any]]
    jobs_by_type: List[Dict[str, Any]]
    recent_jobs: int

# FastAPI app
app = FastAPI(
    title="Job Portal API",
    description="API for serving job data from PostgreSQL",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database connection manager
@contextmanager
def get_db_connection():
    """Context manager for database connections"""
    conn = None
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        yield conn
    except psycopg2.Error as e:
        logger.error(f"Database connection error: {e}")
        if conn:
            conn.rollback()
        raise HTTPException(status_code=500, detail="Database connection failed")
    finally:
        if conn:
            conn.close()

def extract_salary_from_description(description: str) -> Optional[str]:
    """Extract salary information from job description"""
    if not description:
        return None
    
    salary_patterns = [
        r'Salary:\s*([^\n]+)',
        r'Min:\s*([A-Z]{3})\s*([\d,]+).*?Max:\s*([A-Z]{3})\s*([\d,]+)',
        r'(\$|₹|INR|USD)\s*([\d,]+)\s*-\s*(\$|₹|INR|USD)?\s*([\d,]+)',
        r'([\d,]+)\s*-\s*([\d,]+)\s*(USD|INR|₹|\$)',
    ]
    
    for pattern in salary_patterns:
        match = re.search(pattern, description, re.IGNORECASE)
        if match:
            return match.group(0).strip()
    
    return None

def extract_tags_from_description(description: str, title: str) -> List[str]:
    """Extract relevant tags from job description and title"""
    if not description:
        return []
    
    tech_keywords = [
        'python', 'javascript', 'react', 'node.js', 'java', 'sql', 'aws', 'docker',
        'kubernetes', 'git', 'html', 'css', 'typescript', 'angular', 'vue',
        'mongodb', 'postgresql', 'mysql', 'redis', 'elasticsearch', 'django',
        'flask', 'express', 'spring', 'tensorflow', 'pytorch', 'machine learning',
        'data science', 'devops', 'ci/cd', 'jenkins', 'terraform', 'ansible',
        'figma', 'sketch', 'ui/ux', 'photoshop', 'illustrator'
    ]
    
    text = f"{title} {description}".lower()
    found_tags = set()
    
    for keyword in tech_keywords:
        # Use word boundaries to avoid matching substrings (e.g., 'java' in 'javascript')
        if re.search(r'\b' + re.escape(keyword) + r'\b', text):
            found_tags.add(keyword.title())
    
    return sorted(list(found_tags))[:10]

@app.get("/", response_model=Dict[str, str], include_in_schema=False)
async def root():
    """Root endpoint with API info"""
    return {
        "message": "Job Portal API is running",
        "version": "1.0.0",
        "docs_url": "/docs"
    }

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cursor:
                cursor.execute("SELECT 1")
        return {"status": "healthy", "database": "connected"}
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        raise HTTPException(status_code=503, detail=f"Service unhealthy: {e}")

@app.get("/api/jobs", response_model=JobsListResponse)
async def get_jobs(
    search_term: Optional[str] = Query(None, description="Search in title, company, or description"),
    location: Optional[str] = Query(None, description="Filter by location"),
    source: Optional[str] = Query(None, description="Filter by job source"),
    job_type: Optional[str] = Query(None, description="Filter by job type"),
    featured: bool = Query(False, description="Filter for featured jobs (e.g., from LinkedIn)"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=100, description="Items per page")
):
    """Get jobs with optional filtering and pagination"""
    try:
        with get_db_connection() as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cursor:
                where_conditions = []
                params = []
                
                if search_term:
                    where_conditions.append("(LOWER(title) ILIKE %s OR LOWER(company) ILIKE %s OR LOWER(description) ILIKE %s)")
                    search_pattern = f"%{search_term.lower()}%"
                    params.extend([search_pattern, search_pattern, search_pattern])
                
                if location:
                    # Handle 'remote' as a special case
                    if location.lower() == 'remote':
                        where_conditions.append("LOWER(location) ILIKE %s")
                        params.append('%remote%')
                    else:
                        where_conditions.append("LOWER(location) ILIKE %s")
                        params.append(f"%{location.lower()}%")
                
                if source:
                    where_conditions.append("LOWER(source) = %s")
                    params.append(source.lower())
                
                if job_type:
                    where_conditions.append("LOWER(job_type) ILIKE %s")
                    params.append(f"%{job_type.lower()}%")

                if featured:
                    # Define 'featured' as jobs from LinkedIn for this implementation
                    where_conditions.append("LOWER(source) = %s")
                    params.append('linkedin')

                where_clause = "WHERE " + " AND ".join(where_conditions) if where_conditions else ""
                
                count_query = f"SELECT COUNT(*) FROM jobs {where_clause}"
                cursor.execute(count_query, tuple(params))
                total = cursor.fetchone()['count']
                
                total_pages = (total + page_size - 1) // page_size if page_size > 0 else 0
                offset = (page - 1) * page_size
                
                jobs_query = f"""
                    SELECT id, title, company, location, description, url, source, 
                           posted_date, job_type, scraped_at
                    FROM jobs {where_clause}
                    ORDER BY scraped_at DESC
                    LIMIT %s OFFSET %s
                """
                cursor.execute(jobs_query, tuple(params) + (page_size, offset))
                jobs_data = cursor.fetchall()
                
                jobs = [
                    JobResponse(
                        **job,
                        salary_info=extract_salary_from_description(job.get('description', '')),
                        tags=extract_tags_from_description(job.get('description', ''), job.get('title', ''))
                    ) for job in jobs_data
                ]
                
                return JobsListResponse(
                    jobs=jobs, total=total, page=page, page_size=page_size, total_pages=total_pages
                )
    except psycopg2.Error as e:
        logger.error(f"Database error in get_jobs: {e}")
        raise HTTPException(status_code=500, detail="Database query failed")


# --- The rest of the backend endpoints remain the same ---
@app.get("/api/jobs/{job_id}", response_model=JobResponse)
async def get_job_by_id(job_id: int):
    """Get a specific job by ID"""
    
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            
            query = """
                SELECT id, title, company, location, description, url, source, 
                       posted_date, job_type, scraped_at
                FROM jobs 
                WHERE id = %s
            """
            cursor.execute(query, (job_id,))
            job_data = cursor.fetchone()
            
            if not job_data:
                raise HTTPException(status_code=404, detail="Job not found")
            
            job_dict = dict(job_data)
            
            # Extract salary info and tags
            salary_info = extract_salary_from_description(job_dict.get('description', ''))
            tags = extract_tags_from_description(
                job_dict.get('description', ''), 
                job_dict.get('title', '')
            )
            
            cursor.close()
            
            return JobResponse(
                id=job_dict['id'],
                title=job_dict['title'],
                company=job_dict['company'],
                location=job_dict['location'],
                description=job_dict['description'],
                url=job_dict['url'],
                source=job_dict['source'],
                posted_date=job_dict['posted_date'],
                job_type=job_dict['job_type'],
                scraped_at=job_dict['scraped_at'],
                salary_info=salary_info,
                tags=tags
            )
            
    except psycopg2.Error as e:
        logger.error(f"Database error in get_job_by_id: {e}")
        raise HTTPException(status_code=500, detail="Database query failed")

@app.get("/api/stats", response_model=StatsResponse)
async def get_stats():
    """Get job statistics"""
    
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            
            # Total jobs
            cursor.execute("SELECT COUNT(*) as total FROM jobs")
            total_jobs = cursor.fetchone()['total']
            
            # Jobs by source
            cursor.execute("""
                SELECT source, COUNT(*) as count 
                FROM jobs 
                WHERE source IS NOT NULL
                GROUP BY source 
                ORDER BY count DESC
                LIMIT 10
            """)
            jobs_by_source = [dict(row) for row in cursor.fetchall()]
            
            # Jobs by location (top 10)
            cursor.execute("""
                SELECT location, COUNT(*) as count 
                FROM jobs 
                WHERE location IS NOT NULL AND location != ''
                GROUP BY location 
                ORDER BY count DESC 
                LIMIT 10
            """)
            jobs_by_location = [dict(row) for row in cursor.fetchall()]
            
            # Jobs by type
            cursor.execute("""
                SELECT job_type, COUNT(*) as count 
                FROM jobs 
                WHERE job_type IS NOT NULL
                GROUP BY job_type 
                ORDER BY count DESC
            """)
            jobs_by_type = [dict(row) for row in cursor.fetchall()]
            
            # Recent jobs (last 7 days)
            cursor.execute("""
                SELECT COUNT(*) as count 
                FROM jobs 
                WHERE scraped_at >= NOW() - INTERVAL '7 days'
            """)
            recent_jobs = cursor.fetchone()['count']
            
            cursor.close()
            
            return StatsResponse(
                total_jobs=total_jobs,
                jobs_by_source=jobs_by_source,
                jobs_by_location=jobs_by_location,
                jobs_by_type=jobs_by_type,
                recent_jobs=recent_jobs
            )
            
    except psycopg2.Error as e:
        logger.error(f"Database error in get_stats: {e}")
        raise HTTPException(status_code=500, detail="Database query failed")

@app.get("/api/sources")
async def get_sources():
    """Get available job sources"""
    
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            
            cursor.execute("""
                SELECT DISTINCT source, COUNT(*) as count
                FROM jobs 
                WHERE source IS NOT NULL
                GROUP BY source
                ORDER BY source
            """)
            sources = [dict(row) for row in cursor.fetchall()]
            
            cursor.close()
            return {"sources": sources}
            
    except psycopg2.Error as e:
        logger.error(f"Database error in get_sources: {e}")
        raise HTTPException(status_code=500, detail="Database query failed")

@app.get("/api/locations")
async def get_locations():
    """Get available job locations"""
    
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            
            cursor.execute("""
                SELECT DISTINCT location, COUNT(*) as count
                FROM jobs 
                WHERE location IS NOT NULL
                GROUP BY location
                ORDER BY count DESC
                LIMIT 50
            """)
            locations = [dict(row) for row in cursor.fetchall()]
            
            cursor.close()
            return {"locations": locations}
            
    except psycopg2.Error as e:
        logger.error(f"Database error in get_locations: {e}")
        raise HTTPException(status_code=500, detail="Database query failed")

@app.get("/api/search/suggestions")
async def get_search_suggestions(q: str = Query(..., min_length=2)):
    """Get search suggestions based on job titles and companies"""
    
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            
            # Search in titles and companies
            cursor.execute("""
                SELECT DISTINCT title as suggestion, 'title' as type
                FROM jobs 
                WHERE LOWER(title) LIKE %s
                UNION
                SELECT DISTINCT company as suggestion, 'company' as type
                FROM jobs 
                WHERE LOWER(company) LIKE %s AND company IS NOT NULL
                ORDER BY suggestion
                LIMIT 10
            """, (f"%{q.lower()}%", f"%{q.lower()}%"))
            
            suggestions = [dict(row) for row in cursor.fetchall()]
            
            cursor.close()
            return {"suggestions": suggestions}
            
    except psycopg2.Error as e:
        logger.error(f"Database error in get_search_suggestions: {e}")
        raise HTTPException(status_code=500, detail="Database query failed")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app", 
        host="0.0.0.0", 
        port=8000, 
        reload=True,
        log_level="info"
    )