import React from 'react';
import { LayoutDashboard, FileText, Settings, Plus, BarChart2, Trash2, Search, TrendingUp, Award, XCircle, Clock } from 'lucide-react';
import { Sankey, Tooltip, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
    const [jobs, setJobs] = React.useState([]);
    const [expandedJobId, setExpandedJobId] = React.useState(null);
    const [currentPage, setCurrentPage] = React.useState('dashboard');
    const [searchQuery, setSearchQuery] = React.useState('');
    const [apiKey, setApiKey] = React.useState('');
    const [apiKeyVisible, setApiKeyVisible] = React.useState(false);

    React.useEffect(() => {
        loadJobs();
        loadApiKey();
    }, []);

    const loadJobs = () => {
        if (chrome.storage) {
            chrome.storage.local.get(['jobs'], (result) => {
                setJobs(result.jobs || []);
            });
        }
    };

    const loadApiKey = () => {
        if (chrome.storage) {
            chrome.storage.local.get(['geminiApiKey'], (result) => {
                setApiKey(result.geminiApiKey || '');
            });
        }
    };

    const saveApiKey = () => {
        if (chrome.storage) {
            chrome.storage.local.set({ geminiApiKey: apiKey }, () => {
                alert('✅ API Key saved successfully!');
            });
        }
    };

    const deleteJob = (jobId) => {
        const updatedJobs = jobs.filter(j => j.id !== jobId);
        setJobs(updatedJobs);
        chrome.storage.local.set({ jobs: updatedJobs });
    };

    const updateJobStatus = (jobId, newStatus) => {
        const updatedJobs = jobs.map(j =>
            j.id === jobId ? { ...j, status: newStatus } : j
        );
        setJobs(updatedJobs);
        chrome.storage.local.set({ jobs: updatedJobs });
    };

    const exportToCSV = () => {
        if (jobs.length === 0) {
            alert('No jobs to export!');
            return;
        }

        const headers = ['Job Title', 'Company', 'Status', 'Date Added', 'URL', 'Description'];
        const rows = jobs.map(job => [
            job.title || '',
            job.company || '',
            job.status || '',
            job.dateAdded ? new Date(job.dateAdded).toLocaleDateString() : '',
            job.url || '',
            (job.description || '').replace(/\n/g, ' ').replace(/,/g, ';') // Clean for CSV
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `job_applications_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const copyForGoogleSheets = () => {
        if (jobs.length === 0) {
            alert('No jobs to copy!');
            return;
        }

        const headers = ['Job Title', 'Company', 'Status', 'Date Added', 'URL'];
        const rows = jobs.map(job => [
            job.title || '',
            job.company || '',
            job.status || '',
            job.dateAdded ? new Date(job.dateAdded).toLocaleDateString() : '',
            job.url || ''
        ]);

        const tsvContent = [
            headers.join('\t'),
            ...rows.map(row => row.join('\t'))
        ].join('\n');

        navigator.clipboard.writeText(tsvContent).then(() => {
            alert('✅ Copied! Now:\n1. Open Google Sheets\n2. Click a cell\n3. Press Ctrl+V (or Cmd+V on Mac)\n\nYour data will paste as a formatted table!');
        }).catch(err => {
            console.error('Failed to copy:', err);
            alert('Failed to copy to clipboard. Please try again.');
        });
    };

    const filteredJobs = jobs.filter(job =>
        job.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.company?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const stats = {
        total: jobs.length,
        applied: jobs.filter(j => j.status === 'Applied').length,
        round1: jobs.filter(j => j.status === '1st Round').length,
        round2: jobs.filter(j => j.status === '2nd Round').length,
        round3: jobs.filter(j => j.status === '3rd Round').length,
        round4: jobs.filter(j => j.status === '4th Round').length,
        round5: jobs.filter(j => j.status === '5th Round').length,
        round6: jobs.filter(j => j.status === '6th Round').length,
        offer: jobs.filter(j => j.status === 'Offer').length,
        accepted: jobs.filter(j => j.status === 'Accepted').length,
        declined: jobs.filter(j => j.status === 'Declined').length,
        rejected: jobs.filter(j => j.status === 'Rejected').length,
        ghosted: jobs.filter(j => j.status === 'Ghosted').length,
        withdrew: jobs.filter(j => j.status === 'Withdrew').length,
    };

    // Prepare detailed Sankey Data - flow left to right in hiring process order
    const createSankeyData = () => {
        const nodes = [];
        const links = [];
        let nodeIndex = 0;
        const nodeMap = {};

        // Start with Applications node on the left
        nodes.push({ name: 'Applications' });
        nodeMap['Applications'] = nodeIndex++;

        // Track the last added node to maintain flow
        let lastNode = 'Applications';

        // Progressive hiring stages (left to right)
        if (stats.round1 > 0) {
            nodes.push({ name: '1st Round' });
            nodeMap['1st Round'] = nodeIndex++;
            links.push({ source: nodeMap[lastNode], target: nodeMap['1st Round'], value: stats.round1 });
            lastNode = '1st Round';
        }

        if (stats.round2 > 0) {
            nodes.push({ name: '2nd Round' });
            nodeMap['2nd Round'] = nodeIndex++;
            links.push({ source: nodeMap[lastNode], target: nodeMap['2nd Round'], value: stats.round2 });
            lastNode = '2nd Round';
        }

        if (stats.round3 > 0) {
            nodes.push({ name: '3rd Round' });
            nodeMap['3rd Round'] = nodeIndex++;
            links.push({ source: nodeMap[lastNode], target: nodeMap['3rd Round'], value: stats.round3 });
            lastNode = '3rd Round';
        }

        if (stats.round4 > 0) {
            nodes.push({ name: '4th Round' });
            nodeMap['4th Round'] = nodeIndex++;
            links.push({ source: nodeMap[lastNode], target: nodeMap['4th Round'], value: stats.round4 });
            lastNode = '4th Round';
        }

        if (stats.round5 > 0) {
            nodes.push({ name: '5th Round' });
            nodeMap['5th Round'] = nodeIndex++;
            links.push({ source: nodeMap[lastNode], target: nodeMap['5th Round'], value: stats.round5 });
            lastNode = '5th Round';
        }

        if (stats.round6 > 0) {
            nodes.push({ name: '6th Round' });
            nodeMap['6th Round'] = nodeIndex++;
            links.push({ source: nodeMap[lastNode], target: nodeMap['6th Round'], value: stats.round6 });
            lastNode = '6th Round';
        }

        // Offer stage
        if (stats.offer > 0) {
            nodes.push({ name: 'Offer' });
            nodeMap['Offer'] = nodeIndex++;
            links.push({ source: nodeMap[lastNode], target: nodeMap['Offer'], value: stats.offer });
            lastNode = 'Offer';
        }

        // Final outcomes from Offer (only if Offer exists)
        if (stats.accepted > 0) {
            nodes.push({ name: 'Accepted' });
            nodeMap['Accepted'] = nodeIndex++;
            if (nodeMap['Offer'] !== undefined) {
                links.push({ source: nodeMap['Offer'], target: nodeMap['Accepted'], value: stats.accepted });
            }
        }

        if (stats.declined > 0) {
            nodes.push({ name: 'Declined' });
            nodeMap['Declined'] = nodeIndex++;
            if (nodeMap['Offer'] !== undefined) {
                links.push({ source: nodeMap['Offer'], target: nodeMap['Declined'], value: stats.declined });
            }
        }

        // Negative outcomes branch from Applications
        if (stats.rejected > 0) {
            nodes.push({ name: 'Rejected' });
            nodeMap['Rejected'] = nodeIndex++;
            links.push({ source: nodeMap['Applications'], target: nodeMap['Rejected'], value: stats.rejected });
        }

        if (stats.ghosted > 0) {
            nodes.push({ name: 'Ghosted' });
            nodeMap['Ghosted'] = nodeIndex++;
            links.push({ source: nodeMap['Applications'], target: nodeMap['Ghosted'], value: stats.ghosted });
        }

        if (stats.withdrew > 0) {
            nodes.push({ name: 'Withdrew' });
            nodeMap['Withdrew'] = nodeIndex++;
            links.push({ source: nodeMap['Applications'], target: nodeMap['Withdrew'], value: stats.withdrew });
        }

        return { nodes, links };
    };

    const sankeyData = createSankeyData();
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex">
            {/* Sidebar */}
            <aside className="w-64 bg-white/80 backdrop-blur-xl border-r border-gray-200/50 p-6 flex flex-col fixed h-full z-10 shadow-xl">
                <div className="flex items-center gap-3 mb-10">
                    <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center text-white font-bold shadow-lg">
                        J
                    </div>
                    <div>
                        <span className="font-bold text-xl bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">JobTracker</span>
                        <p className="text-xs text-gray-500">Track & Succeed</p>
                    </div>
                </div>

                <nav className="space-y-2 flex-1">
                    <NavItem icon={<LayoutDashboard size={20} />} label="Dashboard" active={currentPage === 'dashboard'} onClick={() => setCurrentPage('dashboard')} />
                    <NavItem icon={<FileText size={20} />} label="Applications" active={currentPage === 'applications'} onClick={() => setCurrentPage('applications')} />
                    <NavItem icon={<Settings size={20} />} label="Settings" active={currentPage === 'settings'} onClick={() => setCurrentPage('settings')} />
                </nav>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-8 ml-64 overflow-y-auto">
                <header className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">Dashboard</h1>
                        <p className="text-gray-600 mt-1">Welcome back! Here's your job search progress 🚀</p>
                        {jobs.length > 0 && (
                            <p className="text-sm text-gray-500 mt-2">
                                Last applied: <span className="font-semibold text-indigo-600">
                                    {(() => {
                                        const lastJob = jobs[0];
                                        const lastDate = new Date(lastJob.dateAdded);
                                        const now = new Date();
                                        const diffMs = now - lastDate;
                                        const diffMins = Math.floor(diffMs / 60000);
                                        const diffHours = Math.floor(diffMs / 3600000);
                                        const diffDays = Math.floor(diffMs / 86400000);

                                        if (diffMins < 1) return 'just now';
                                        if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
                                        if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
                                        return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
                                    })()}
                                </span>
                            </p>
                        )}
                    </div>
                </header>

                {currentPage === 'dashboard' && (
                    <>
                        {/* Sankey Diagram */}
                        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm mb-8">
                            <h2 className="font-bold text-lg text-gray-900 mb-4">Application Flow</h2>
                            {sankeyData.nodes.length > 1 ? (
                                <div className="w-full relative" style={{ height: `${Math.max(384, sankeyData.nodes.length * 60)}px` }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <Sankey
                                            data={sankeyData}
                                            node={(props) => {
                                                const { x, y, width, height, index, payload } = props;
                                                const nodeData = sankeyData.nodes[index];
                                                // For Applications node, show total count; for others, calculate from links
                                                let count;
                                                if (nodeData.name === 'Applications') {
                                                    count = stats.total;
                                                } else {
                                                    count = sankeyData.links.filter(l => l.source === index).reduce((sum, l) => sum + l.value, 0) ||
                                                        sankeyData.links.filter(l => l.target === index).reduce((sum, l) => sum + l.value, 0);
                                                }

                                                return (
                                                    <g>
                                                        <rect
                                                            x={x}
                                                            y={y}
                                                            width={width}
                                                            height={height}
                                                            fill="#7c3aed"
                                                            fillOpacity={0.8}
                                                        />
                                                        <text
                                                            x={x + width + 10}
                                                            y={y + height / 2}
                                                            textAnchor="start"
                                                            fill="#374151"
                                                            fontSize={14}
                                                            fontWeight="600"
                                                        >
                                                            {Math.round(count)}
                                                        </text>
                                                        <text
                                                            x={x + width + 10}
                                                            y={y + height / 2 + 16}
                                                            textAnchor="start"
                                                            fill="#6b7280"
                                                            fontSize={12}
                                                        >
                                                            {nodeData.name}
                                                        </text>
                                                    </g>
                                                );
                                            }}
                                            nodePadding={20}
                                            margin={{ left: 20, right: 150, top: 20, bottom: 20 }}
                                            link={{ stroke: '#c4b5fd', strokeOpacity: 0.5 }}
                                        >
                                            <Tooltip />
                                        </Sankey>
                                    </ResponsiveContainer>
                                </div>
                            ) : (
                                <div className="h-64 flex items-center justify-center text-gray-400 border-2 border-dashed border-gray-100 rounded-xl">
                                    Add jobs and update their status to see the application flow!
                                </div>
                            )}
                        </div>
                        {/* Stats Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                            <StatCard label="Total Applied" value={stats.total} color="from-blue-500 to-cyan-500" icon={<TrendingUp />} />
                            <StatCard label="In Progress" value={stats.round1 + stats.round2 + stats.round3} color="from-purple-500 to-pink-500" icon={<Clock />} />
                            <StatCard label="Offers" value={stats.offer} color="from-green-500 to-emerald-500" icon={<Award />} />
                            <StatCard label="Rejected" value={stats.rejected} color="from-red-500 to-orange-500" icon={<XCircle />} />
                        </div>

                        {/* Recent Activity */}
                        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="font-bold text-lg text-gray-900">Recent Applications</h2>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                    <input
                                        type="text"
                                        placeholder="Search jobs..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                    />
                                </div>
                            </div>
                            {filteredJobs.length === 0 ? (
                                <div className="h-64 flex items-center justify-center text-gray-400 border-2 border-dashed border-gray-100 rounded-xl">
                                    {searchQuery ? 'No matching jobs found.' : 'No applications yet. Start tracking!'}
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {filteredJobs.slice(0, 5).map(job => (
                                        <JobCard
                                            key={job.id}
                                            job={job}
                                            expandedJobId={expandedJobId}
                                            setExpandedJobId={setExpandedJobId}
                                            onDelete={deleteJob}
                                            onStatusChange={updateJobStatus}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    </>
                )}

                {currentPage === 'applications' && (
                    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="font-bold text-lg text-gray-900">All Applications ({jobs.length})</h2>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search jobs..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                />
                            </div>
                        </div>
                        {filteredJobs.length === 0 ? (
                            <div className="h-64 flex items-center justify-center text-gray-400 border-2 border-dashed border-gray-100 rounded-xl">
                                {searchQuery ? 'No matching jobs found.' : 'No applications yet. Start tracking!'}
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {filteredJobs.map(job => (
                                    <JobCard
                                        key={job.id}
                                        job={job}
                                        expandedJobId={expandedJobId}
                                        setExpandedJobId={setExpandedJobId}
                                        onDelete={deleteJob}
                                        onStatusChange={updateJobStatus}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {currentPage === 'settings' && (
                    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                        <h2 className="font-bold text-lg text-gray-900 mb-6">Settings</h2>
                        <div className="space-y-6">
                            <div>
                                <h3 className="font-semibold mb-3 text-gray-900">Gemini API Key</h3>
                                <p className="text-sm text-gray-500 mb-3">Add your Gemini API key to enable intelligent job data extraction. Get one at <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">Google AI Studio</a>.</p>
                                <div className="flex gap-3 items-start">
                                    <div className="flex-1">
                                        <input
                                            type={apiKeyVisible ? "text" : "password"}
                                            value={apiKey}
                                            onChange={(e) => setApiKey(e.target.value)}
                                            placeholder="Enter your Gemini API key"
                                            className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                        />
                                    </div>
                                    <button
                                        onClick={() => setApiKeyVisible(!apiKeyVisible)}
                                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                                    >
                                        {apiKeyVisible ? '🙈 Hide' : '👁️ Show'}
                                    </button>
                                    <button
                                        onClick={saveApiKey}
                                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                                    >
                                        Save
                                    </button>
                                </div>
                            </div>

                            <div className="border-t border-gray-200 pt-6">
                                <h3 className="font-semibold mb-3 text-gray-900">Export Data</h3>
                                <p className="text-sm text-gray-500 mb-3">Download your job applications or copy them to Google Sheets</p>
                                <div className="flex gap-3">
                                    <button
                                        onClick={exportToCSV}
                                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2"
                                    >
                                        <FileText size={18} />
                                        Download CSV
                                    </button>
                                    <button
                                        onClick={copyForGoogleSheets}
                                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
                                    >
                                        <FileText size={18} />
                                        Copy for Google Sheets
                                    </button>
                                </div>
                            </div>

                            <div className="border-t border-gray-200 pt-6">
                                <h3 className="font-semibold mb-3 text-gray-900">Data Management</h3>
                                <p className="text-sm text-gray-500 mb-3">Permanently delete all your job application data</p>
                                <button
                                    onClick={() => {
                                        if (confirm('Are you sure you want to clear all data? This cannot be undone!')) {
                                            setJobs([]);
                                            chrome.storage.local.set({ jobs: [] });
                                            alert('All data cleared!');
                                        }
                                    }}
                                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                                >
                                    Clear All Data
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

function JobCard({ job, expandedJobId, setExpandedJobId, onDelete, onStatusChange }) {
    const statuses = ['Applied', '1st Round', '2nd Round', '3rd Round', '4th Round', '5th Round', '6th Round', 'Offer', 'Accepted', 'Declined', 'Rejected', 'Ghosted', 'Withdrew'];

    // Calculate relative time
    const getRelativeTime = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'just now';
        if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
        if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        if (diffDays === 0) return 'today';
        if (diffDays === 1) return 'yesterday';
        return `${diffDays} days ago`;
    };

    return (
        <div className="border border-gray-100 rounded-xl overflow-hidden hover:bg-gray-50 transition-colors">
            <div
                className="flex items-center justify-between p-4 cursor-pointer"
                onClick={() => setExpandedJobId(expandedJobId === job.id ? null : job.id)}
            >
                <div className="flex items-center gap-3 flex-1">
                    <div className={`p-1 rounded-full ${expandedJobId === job.id ? 'bg-indigo-100 text-indigo-600' : 'text-gray-400'}`}>
                        <Plus size={16} className={`transition-transform ${expandedJobId === job.id ? 'rotate-45' : ''}`} />
                    </div>
                    <div className="flex-1">
                        <h3 className="font-bold text-gray-900">{job.title || 'Untitled Role'}</h3>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                            <span>{job.company || 'Unknown Company'}</span>
                            {job.dateAdded && (
                                <>
                                    <span>•</span>
                                    <span className="text-xs">
                                        {new Date(job.dateAdded).toLocaleDateString()}
                                        <span className="text-gray-400 ml-1">({getRelativeTime(job.dateAdded)})</span>
                                    </span>
                                </>
                            )}
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <select
                        value={job.status}
                        onChange={(e) => {
                            e.stopPropagation();
                            onStatusChange(job.id, e.target.value);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium border-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                    >
                        {statuses.map(status => (
                            <option key={status} value={status}>{status}</option>
                        ))}
                    </select>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            if (confirm('Delete this job application?')) {
                                onDelete(job.id);
                            }
                        }}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            </div>

            {expandedJobId === job.id && (
                <div className="p-4 bg-gray-50 border-t border-gray-100 text-sm text-gray-700">
                    <h4 className="font-semibold mb-2">Job Description</h4>
                    <p className="whitespace-pre-wrap mb-4">{job.description || 'No description saved.'}</p>

                    {job.resume && (
                        <div className="mb-4 p-3 bg-white rounded-lg border border-gray-200">
                            <h4 className="font-semibold mb-2 text-gray-900">Resume</h4>
                            <a
                                href={job.resume.data}
                                download={job.resume.name}
                                className="text-indigo-600 hover:underline flex items-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                {job.resume.name}
                            </a>
                        </div>
                    )}

                    <div className="mt-4 flex gap-2">
                        <a href={job.url} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">View Job Post</a>
                    </div>
                </div>
            )}
        </div>
    );
}

function NavItem({ icon, label, active, onClick }) {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${active
                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-200'
                : 'text-gray-600 hover:bg-gray-100/80'
                }`}
        >
            {icon}
            <span className="font-medium">{label}</span>
        </button>
    );
}

function StatCard({ label, value, color, icon }) {
    return (
        <div
            className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl border border-gray-200/50 shadow-lg hover:shadow-xl hover:-translate-y-2 transition-all duration-300 group"
        >
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                {React.cloneElement(icon, { size: 22, className: 'text-white' })}
            </div>
            <h3 className="text-4xl font-bold bg-gradient-to-br from-gray-900 to-gray-600 bg-clip-text text-transparent mb-1">{value}</h3>
            <p className="text-sm font-medium text-gray-600">{label}</p>
        </div>
    );
}
