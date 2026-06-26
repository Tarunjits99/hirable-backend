const axios = require('axios');
const { callClaude, parseJSON } = require('../config/claude');

async function searchJobs(role, location = 'Toronto, Canada', remote = false) {
  try {
    const response = await axios.get('https://jsearch.p.rapidapi.com/search', {
      params: {
        query: `${role} ${location}`,
        page: '1',
        num_pages: '2',
        remote_jobs_only: remote ? 'true' : 'false',
        employment_types: 'FULLTIME',
      },
      headers: {
        'X-RapidAPI-Key': process.env.RAPIDAPI_KEY,
        'X-RapidAPI-Host': 'jsearch.p.rapidapi.com',
      },
    });
    return response.data.data || [];
  } catch (err) {
    console.error('Job search error:', err.message);
    return getMockJobs(role, location);
  }
}

async function matchJobsToResume(jobs, resumeSkills, resumeSummary) {
  const jobSummaries = jobs.slice(0, 10).map((j, i) => ({
    index: i,
    title: j.job_title,
    company: j.employer_name,
    description: j.job_description?.substring(0, 300),
    location: j.job_city || j.job_country,
    remote: j.job_is_remote,
    salary: j.job_min_salary ? `$${j.job_min_salary}–$${j.job_max_salary}k` : 'Not specified',
    applyUrl: j.job_apply_link,
  }));

  const raw = await callClaude(
    'You are a job matching expert. Return ONLY valid JSON.',
    `CANDIDATE SKILLS: ${resumeSkills.join(', ')}
CANDIDATE SUMMARY: ${resumeSummary}

JOBS:
${JSON.stringify(jobSummaries, null, 2)}

For each job, calculate a match percentage based on skills alignment.
Return JSON:
{
  "matches": [
    {
      "index": <job index>,
      "matchPct": <0-100>,
      "matchLevel": "<Excellent|Strong|Good|Fair>",
      "matchedSkills": ["<skill that matches>"],
      "missingSkills": ["<skill gap>"],
      "whyGoodFit": "<one sentence>"
    }
  ]
}`, 2000
  );

  const matchData = parseJSON(raw);

  return jobs.slice(0, 10).map((job, i) => {
    const match = matchData.matches?.find((m) => m.index === i) || { matchPct: 50 };
    return {
      id: job.job_id || `job_${i}`,
      title: job.job_title,
      company: job.employer_name,
      location: job.job_city ? `${job.job_city}, ${job.job_country}` : job.job_country,
      remote: job.job_is_remote,
      salary: job.job_min_salary ? `$${Math.round(job.job_min_salary / 1000)}–$${Math.round(job.job_max_salary / 1000)}k` : null,
      logo: job.employer_logo,
      applyUrl: job.job_apply_link,
      postedAt: job.job_posted_at_datetime_utc,
      description: job.job_description?.substring(0, 500),
      matchPct: match.matchPct,
      matchLevel: match.matchLevel,
      matchedSkills: match.matchedSkills || [],
      missingSkills: match.missingSkills || [],
      whyGoodFit: match.whyGoodFit,
    };
  }).sort((a, b) => b.matchPct - a.matchPct);
}

// Fallback mock data when API not available
function getMockJobs(role, location) {
  return [
    { job_id: '1', job_title: `Junior ${role}`, employer_name: 'Shopify', job_city: 'Toronto', job_country: 'Canada', job_is_remote: false, job_min_salary: 75000, job_max_salary: 90000, job_description: 'We are looking for a talented developer...', job_apply_link: 'https://shopify.com/careers', job_posted_at_datetime_utc: new Date().toISOString() },
    { job_id: '2', job_title: role, employer_name: 'RBC', job_city: 'Toronto', job_country: 'Canada', job_is_remote: false, job_min_salary: 80000, job_max_salary: 100000, job_description: 'Join our engineering team...', job_apply_link: 'https://rbc.com/careers', job_posted_at_datetime_utc: new Date().toISOString() },
    { job_id: '3', job_title: `${role} I`, employer_name: 'Loblaw Digital', job_city: 'Toronto', job_country: 'Canada', job_is_remote: true, job_min_salary: 70000, job_max_salary: 85000, job_description: 'Remote-first engineering position...', job_apply_link: 'https://loblawdigital.com/careers', job_posted_at_datetime_utc: new Date().toISOString() },
  ];
}

module.exports = { searchJobs, matchJobsToResume };
