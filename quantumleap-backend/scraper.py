import os
import pandas as pd
from jobspy import scrape_jobs
import psycopg2
from psycopg2.extras import execute_values
from dotenv import load_dotenv
import time

load_dotenv()

# --- HYBRID SEARCH STRATEGY for INDIA ---
# We combine broad country-wide searches with deep city-specific searches.
SEARCH_CRITERIA = [
    # 1. Broad, country-wide searches (location is empty)
    {"term": "Software Engineer", "location": ""},
    {"term": "Data Scientist", "location": ""},
    
    # 2. Deep, city-specific searches for major hubs
    {"term": "Java Developer", "location": "Bengaluru, Karnataka"},
    {"term": "Frontend Developer", "location": "Bengaluru, Karnataka"},
    {"term": "Data Analyst", "location": "Hyderabad, Telangana"},
    {"term": "Python Developer", "location": "Pune, Maharashtra"},
    {"term": "DevOps Engineer", "location": "Mumbai, Maharashtra"},
    {"term": "Business Analyst", "location": "Gurugram, Haryana"},
]

def fetch_jobs_from_sources():
    """
    Uses JobSpy with a hybrid strategy: broad country-wide and deep city searches.
    """
    all_jobs_df = pd.DataFrame()
    print("INFO: Starting hybrid job scrape for INDIA...")
    
    for criteria in SEARCH_CRITERIA:
        term = criteria["term"]
        location = criteria["location"]
        search_description = f"'{term}' in '{location or 'all of India'}'"
        print(f"--- Scraping for: {search_description} ---")
        
        try:
            # The country_indeed parameter is always set to 'India'
            jobs_df = scrape_jobs(
                site_name=["indeed", "linkedin"],
                search_term=term,
                location=location, # This will be empty for country-wide searches
                results_wanted=30, # Fetch a decent number for each search
                country_indeed='India' 
            )
            
            if jobs_df is not None and not jobs_df.empty:
                print(f"INFO: Found {len(jobs_df)} jobs for {search_description}.")
                all_jobs_df = pd.concat([all_jobs_df, jobs_df], ignore_index=True)
            else:
                print(f"INFO: No jobs found for {search_description}.")

            time.sleep(10)

        except Exception as e:
            print(f"ERROR: An error occurred during scraping for {search_description}: {e}")
            continue

    if not all_jobs_df.empty:
        # Remove duplicates. This is crucial as city searches will overlap with country searches.
        all_jobs_df = all_jobs_df.drop_duplicates(subset=['job_url'], keep='first')
        print(f"INFO: Total unique jobs scraped: {len(all_jobs_df)}")
        
    return all_jobs_df

# The save_to_db function remains exactly the same as before
def save_to_db(jobs_df):
    """Connects to the PostgreSQL database and saves job listings."""
    if jobs_df.empty:
        print("INFO: No new jobs to save.")
        return
    # ... (rest of the function is identical)
    try:
        conn = psycopg2.connect(
            dbname=os.getenv("DB_NAME"),
            user=os.getenv("DB_USER"),
            password=os.getenv("DB_PASSWORD"),
            host=os.getenv("DB_HOST"),
            port=os.getenv("DB_PORT")
        )
        cursor = conn.cursor()
    except psycopg2.OperationalError as e:
        print(f"FATAL: Could not connect to the database. Check credentials. Error: {e}")
        return

    jobs_to_insert = []
    for _, row in jobs_df.iterrows():
        job_tuple = (
            row.get('title'),
            row.get('company'),
            row.get('location'),
            row.get('description'),
            row.get('job_url'),
            row.get('site'),
            row.get('posted_time'),
            row.get('job_type')
        )
        jobs_to_insert.append(job_tuple)

    query = """
        INSERT INTO jobs (title, company, location, description, url, source, posted_date, job_type)
        VALUES %s
        ON CONFLICT (url) DO NOTHING;
    """
    
    execute_values(cursor, query, jobs_to_insert)
    conn.commit()
    inserted_count = cursor.rowcount
    print(f"INFO: Successfully inserted {inserted_count} new jobs into the database.")
    cursor.close()
    conn.close()


if __name__ == "__main__":
    scraped_jobs_df = fetch_jobs_from_sources()
    if not scraped_jobs_df.empty:
        save_to_db(scraped_jobs_df)