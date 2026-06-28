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
    return getLiveSearchJobs(role, location, remote);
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

function getLiveSearchJobs(role, location, remote = false) {
  const query = encodeURIComponent(`${role} jobs ${location}${remote ? ' remote' : ''}`);
  const roleQuery = encodeURIComponent(role);
  const locationQuery = encodeURIComponent(location);
  return [
    {
      job_id: `indeed-${location}`,
      job_title: `${role} jobs in ${location}`,
      employer_name: 'Indeed live search',
      job_city: location,
      job_country: '',
      job_is_remote: remote,
      job_min_salary: null,
      job_max_salary: null,
      job_description: `Live search results for ${role} roles in ${location}. Open the link to see current postings.`,
      job_apply_link: `https://www.indeed.com/jobs?q=${roleQuery}&l=${locationQuery}${remote ? '&remotejob=1' : ''}`,
      job_posted_at_datetime_utc: new Date().toISOString(),
    },
    {
      job_id: `linkedin-${location}`,
      job_title: `${role} openings near ${location}`,
      employer_name: 'LinkedIn Jobs live search',
      job_city: location,
      job_country: '',
      job_is_remote: remote,
      job_min_salary: null,
      job_max_salary: null,
      job_description: `LinkedIn live search for ${role} opportunities near ${location}.`,
      job_apply_link: `https://www.linkedin.com/jobs/search/?keywords=${roleQuery}&location=${locationQuery}${remote ? '&f_WT=2' : ''}`,
      job_posted_at_datetime_utc: new Date().toISOString(),
    },
    {
      job_id: `google-${location}`,
      job_title: `${role} hiring pages`,
      employer_name: 'Google Jobs search',
      job_city: location,
      job_country: '',
      job_is_remote: remote,
      job_min_salary: null,
      job_max_salary: null,
      job_description: `Google job search for fresh ${role} postings in ${location}.`,
      job_apply_link: `https://www.google.com/search?q=${query}`,
      job_posted_at_datetime_utc: new Date().toISOString(),
    },
  ];
}

module.exports = { searchJobs, matchJobsToResume };
