// content.js
console.log("Job Tracker Content Script Loaded");

// Listen for messages from the popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "SCRAPE_JOB") {
        scrapeJobDetails().then(jobDetails => {
            sendResponse(jobDetails);
        }).catch(error => {
            console.error("Scraping error:", error);
            sendResponse({ title: "", company: "", description: "", url: window.location.href });
        });
        return true; // Keep message channel open for async response
    }
});

function extractAboutUsSection() {
    // Try to find "About Us" or company description sections
    const aboutSelectors = [
        'div[class*="about"]',
        'section[class*="about"]',
        'div[class*="company"]',
        'section[class*="company"]',
        'div[id*="about"]',
        'section[id*="about"]',
        '[data-test*="about"]',
        '[data-automation-id*="about"]'
    ];

    let aboutText = "";
    for (const selector of aboutSelectors) {
        const elements = document.querySelectorAll(selector);
        for (const el of elements) {
            const text = el.innerText || "";
            if (text.length > 100 && text.length < 2000) {
                aboutText += text + "\n\n";
            }
        }
    }

    return aboutText.substring(0, 3000); // Limit to 3000 chars
}

async function extractWithLLM(pageContent, url, aboutUs) {
    try {
        // Get API key from storage
        const result = await chrome.storage.local.get(['geminiApiKey']);
        const apiKey = result.geminiApiKey;

        if (!apiKey) {
            console.log("No API key found, skipping LLM extraction");
            return null;
        }

        const prompt = `You are analyzing a job posting page. Extract the following information accurately from the content below:

1. **Job Title**: The exact position/role title
2. **Company Name**: The company/organization name (be precise, extract the actual company name, not general terms)
3. **Job Description**: A concise 2-3 sentence summary of the role, responsibilities, and requirements

**URL**: ${url}

**About the Company** (if available):
${aboutUs || "Not available"}

**Job Posting Content**:
${pageContent.substring(0, 8000)}

Please respond ONLY with valid JSON in this exact format (no markdown, no code blocks):
{
  "title": "extracted job title",
  "company": "extracted company name",
  "description": "concise 2-3 sentence description"
}`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }],
                generationConfig: {
                    temperature: 0.1,
                    topK: 1,
                    topP: 1,
                }
            })
        });

        if (!response.ok) {
            console.error("LLM API error:", response.status);
            return null;
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!text) {
            console.error("No text in LLM response");
            return null;
        }

        // Extract JSON from response (might be wrapped in markdown code blocks)
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            const extracted = JSON.parse(jsonMatch[0]);
            return extracted;
        }

        return null;
    } catch (error) {
        console.error("LLM extraction failed:", error);
        return null;
    }
}

function extractCompanyFromURL(url) {
    try {
        const urlObj = new URL(url);
        const hostname = urlObj.hostname;

        // Remove common prefixes and suffixes
        let domain = hostname
            .replace(/^(www\.|jobs\.|careers\.|apply\.|recruiting\.)/, '') // Remove common prefixes
            .replace(/\.(com|org|net|io|co|ai|dev).*$/, ''); // Remove TLD and everything after

        // For workday sites, extract company from subdomain
        if (hostname.includes('myworkdayjobs.com')) {
            const match = hostname.match(/^([^.]+)\.wd\d+\.myworkdayjobs\.com/);
            if (match) {
                domain = match[1];
            }
        }

        // For greenhouse.io, lever.co, etc., extract from subdomain
        if (hostname.includes('greenhouse.io') || hostname.includes('lever.co') || hostname.includes('ashbyhq.com')) {
            const subdomain = hostname.split('.')[0];
            if (subdomain !== 'boards' && subdomain !== 'jobs') {
                domain = subdomain;
            }
        }

        // Clean up and capitalize
        domain = domain
            .split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
            .split('.')[0]; // Take first part if there are still dots

        return domain || '';
    } catch (e) {
        return '';
    }
}

async function scrapeJobDetails() {
    const url = window.location.href;
    let title = "";
    let company = "";
    let description = "";

    // FAST: Extract company from URL first (instant)
    const urlCompany = extractCompanyFromURL(url);
    console.log("URL-extracted company:", urlCompany);

    // First, try LLM-based extraction (but don't wait too long)
    let llmResult = null;
    try {
        // Get page content
        const pageContent = document.body.innerText || "";
        const pageTitle = document.title || "";
        const metaDescription = document.querySelector('meta[name="description"]')?.content || "";
        const aboutUs = extractAboutUsSection();
        const fullContent = `Title: ${pageTitle}\n\n${metaDescription}\n\n${pageContent}`;

        // Try LLM but with timeout
        const llmPromise = extractWithLLM(fullContent, url, aboutUs);
        const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 3000)); // 3 second timeout

        llmResult = await Promise.race([llmPromise, timeoutPromise]);

        if (llmResult && llmResult.title && llmResult.company) {
            console.log("LLM extraction successful:", llmResult);
            return {
                title: llmResult.title.trim(),
                company: llmResult.company.trim(),
                description: (llmResult.description || "").trim().substring(0, 5000),
                url: url
            };
        } else if (llmResult === null) {
            console.log("LLM timeout - using fallback");
        }
    } catch (error) {
        console.error("LLM extraction error:", error);
    }

    // Fallback to existing scraping logic
    if (url.includes("linkedin.com")) {
        title = document.querySelector(".job-details-jobs-unified-top-card__job-title")?.innerText ||
            document.querySelector("h1")?.innerText || "";
        company = document.querySelector(".job-details-jobs-unified-top-card__company-name")?.innerText || "";
        description = document.querySelector(".jobs-description__content")?.innerText ||
            document.querySelector("#job-details")?.innerText || "";
    } else if (url.includes("indeed.com")) {
        title = document.querySelector(".jobsearch-JobInfoHeader-title")?.innerText || "";
        company = document.querySelector("[data-company-name='true']")?.innerText || "";
        description = document.querySelector("#jobDescriptionText")?.innerText || "";
    } else if (url.includes("myworkdayjobs.com") || url.includes("workday")) {
        title = document.querySelector('[data-automation-id="jobPostingHeader"]')?.innerText ||
            document.querySelector("h2")?.innerText || "";

        // Extract company from URL (e.g., "autodesk" from "autodesk.wd1.myworkdayjobs.com")
        const urlMatch = url.match(/https?:\/\/([^.]+)\.wd\d+\.myworkdayjobs\.com/);
        if (urlMatch && urlMatch[1]) {
            company = urlMatch[1].charAt(0).toUpperCase() + urlMatch[1].slice(1); // Capitalize first letter
        } else {
            company = document.querySelector('[data-automation-id="companyName"]')?.innerText ||
                document.querySelector(".company-name")?.innerText || "";
        }

        description = document.querySelector('[data-automation-id="jobPostingDescription"]')?.innerText || "";
    } else {
        // Fallback generic scraping
        title = document.querySelector("h1")?.innerText || document.title;
        const metaCompany = document.querySelector('meta[property="og:site_name"]');
        company = metaCompany ? metaCompany.content : urlCompany; // Use URL company as fallback
        description = document.querySelector("article")?.innerText ||
            document.querySelector("main")?.innerText || "";
    }

    // If we still don't have a company, use URL extraction
    if (!company || company.trim() === '') {
        company = urlCompany;
    }

    return {
        title: title.trim(),
        company: company.trim(),
        description: description.trim().substring(0, 5000), // Limit length
        url: url
    };
}
