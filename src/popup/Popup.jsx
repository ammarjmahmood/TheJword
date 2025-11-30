import React, { useState, useEffect } from 'react';
import { Briefcase, Plus, ExternalLink, BarChart2, Sparkles } from 'lucide-react';

export default function Popup() {
    const [jobDetails, setJobDetails] = useState({
        title: '',
        company: '',
        description: '',
        url: '',
        resume: null // Will store { name, data (base64), type }
    });
    const [loading, setLoading] = useState(true);
    const [jobs, setJobs] = useState([]);

    useEffect(() => {
        console.log("Popup mounted, attempting to scrape...");

        // Query active tab and scrape
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            const activeTab = tabs[0];
            console.log("Active tab:", activeTab);

            if (activeTab?.id) {
                // Always set the URL
                setJobDetails(prev => ({ ...prev, url: activeTab.url || '' }));

                // Try to inject and execute content script
                chrome.scripting.executeScript({
                    target: { tabId: activeTab.id },
                    files: ['content.js']
                }, () => {
                    if (chrome.runtime.lastError) {
                        console.error("Script injection failed:", chrome.runtime.lastError);
                    }

                    // Now try to scrape
                    setTimeout(() => {
                        chrome.tabs.sendMessage(activeTab.id, { action: "SCRAPE_JOB" }, (response) => {
                            // Check for errors
                            if (chrome.runtime.lastError) {
                                console.log("Scraping failed:", chrome.runtime.lastError.message);
                                setLoading(false);
                                return;
                            }

                            console.log("Scrape response:", response);

                            if (response) {
                                setJobDetails({
                                    title: response.title || '',
                                    company: response.company || '',
                                    description: response.description || '',
                                    url: response.url || activeTab.url || ''
                                });
                            }
                            setLoading(false);
                        });
                    }, 100); // Small delay to let content script initialize
                });
            } else {
                setLoading(false);
            }
        });
    }, []);

    // Load jobs count
    useEffect(() => {
        const loadJobs = () => {
            if (chrome.storage) {
                chrome.storage.local.get(['jobs'], (result) => {
                    setJobs(result.jobs || []);
                });
            }
        };

        loadJobs();

        // Listen for storage changes
        const listener = (changes, area) => {
            if (area === 'local' && changes.jobs) {
                setJobs(changes.jobs.newValue || []);
            }
        };

        chrome.storage.onChanged.addListener(listener);

        return () => {
            chrome.storage.onChanged.removeListener(listener);
        };
    }, []);

    const handleAddJob = () => {
        const newJob = {
            id: Date.now().toString(),
            ...jobDetails,
            status: 'Applied',
            dateAdded: new Date().toISOString()
        };

        chrome.storage.local.get(['jobs'], (result) => {
            const jobs = result.jobs || [];
            const updatedJobs = [newJob, ...jobs];
            chrome.storage.local.set({ jobs: updatedJobs }, () => {
                // Show success feedback
                const btn = document.getElementById('add-btn');
                if (btn) {
                    btn.innerText = '✓ Saved!';
                    btn.classList.add('bg-green-600');
                    btn.classList.remove('bg-gradient-to-r', 'from-indigo-600', 'to-purple-600');
                    setTimeout(() => {
                        btn.innerHTML = '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg> Add Application';
                        btn.classList.remove('bg-green-600');
                        btn.classList.add('bg-gradient-to-r', 'from-indigo-600', 'to-purple-600');
                    }, 2000);
                }
            });
        });
    };

    const openDashboard = () => {
        chrome.tabs.create({ url: 'dashboard.html' });
    };

    const handleResumeUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            // Limit to 5MB
            if (file.size > 5 * 1024 * 1024) {
                alert('File too large! Please upload a resume under 5MB.');
                return;
            }

            const reader = new FileReader();
            reader.onload = (event) => {
                setJobDetails({
                    ...jobDetails,
                    resume: {
                        name: file.name,
                        data: event.target.result,
                        type: file.type
                    }
                });
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div className="w-96 bg-gradient-to-br from-slate-50 to-blue-50 font-sans">
            <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-6 relative overflow-hidden">
                <div className="absolute inset-0 bg-black/10"></div>
                <div className="relative z-10">
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3 text-white">
                            <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                                <Briefcase size={22} />
                            </div>
                            <div>
                                <h1 className="font-bold text-xl">Job Tracker</h1>
                                <p className="text-xs text-white/80">Track your applications</p>
                            </div>
                        </div>
                        <button
                            onClick={openDashboard}
                            className="p-2.5 bg-white/20 backdrop-blur-sm hover:bg-white/30 rounded-xl transition-all hover:scale-105"
                            title="Open Dashboard"
                        >
                            <BarChart2 size={20} className="text-white" />
                        </button>
                    </div>
                </div>
            </div>

            <div className="p-5 space-y-4">
                <div className="space-y-3">
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">Job Title</label>
                        <input
                            type="text"
                            value={jobDetails.title}
                            onChange={(e) => setJobDetails({ ...jobDetails, title: e.target.value })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-sm"
                            placeholder="Software Engineer"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">Company</label>
                        <input
                            type="text"
                            value={jobDetails.company}
                            onChange={(e) => setJobDetails({ ...jobDetails, company: e.target.value })}
                            className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-sm"
                            placeholder="Google"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">Resume (Optional)</label>
                        <div className="relative">
                            <input
                                type="file"
                                accept=".pdf,.doc,.docx"
                                onChange={handleResumeUpload}
                                className="hidden"
                                id="resume-upload"
                            />
                            <label
                                htmlFor="resume-upload"
                                className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50 transition-all shadow-sm flex items-center justify-between"
                            >
                                <span className="text-sm text-gray-600">
                                    {jobDetails.resume ? jobDetails.resume.name : 'Upload resume...'}
                                </span>
                                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                </svg>
                            </label>
                        </div>
                    </div>

                    <button
                        id="add-btn"
                        onClick={handleAddJob}
                        className="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-200 hover:shadow-xl hover:shadow-indigo-300 hover:scale-[1.02]"
                    >
                        <Plus size={18} />
                        Add Application
                    </button>
                </div>

                <div className="pt-3 border-t border-gray-200">
                    <div className="flex items-center justify-between">
                        <button className="text-sm text-gray-600 hover:text-indigo-600 transition-colors font-medium flex items-center gap-1">
                            <Sparkles size={14} />
                            Quick Add
                        </button>
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500">Total:</span>
                            <span className="px-3 py-1 bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-xs font-bold rounded-full shadow-sm">
                                {jobs.length}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
