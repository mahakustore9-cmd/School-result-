import React, { useState } from 'react';
import {
  FileCode,
  Copy,
  Check,
  Download,
  ExternalLink,
  Wifi,
  WifiOff,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Play,
  Save,
} from 'lucide-react';
import { GOOGLE_APPS_SCRIPT_CODE } from '../../google-apps-script/scriptSource';
import { api } from '../../services/api';

export const SetupGuide: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(api.getAppsScriptUrl());
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [testing, setTesting] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      // Fallback
    }
  };

  const handleDownloadCode = () => {
    const blob = new Blob([GOOGLE_APPS_SCRIPT_CODE], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Code.gs';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleTestConnection = async () => {
    if (!currentUrl.trim()) {
      setTestResult({
        success: false,
        message: 'Please enter a Google Apps Script Web App URL first.',
      });
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const resp = await api.testAppsScriptConnection(currentUrl.trim());
      setTestResult({
        success: resp.success,
        message: resp.message,
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    api.setAppsScriptUrl(currentUrl.trim());
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  const isLive = Boolean(api.getAppsScriptUrl());

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Google Sheets & Apps Script Setup Guide
        </h2>
        <p className="text-xs text-slate-500">
          One-click initialization of your Google Sheets cloud database via automatic Apps Script setup
        </p>
      </div>

      {/* Connection Status Card */}
      <div
        className={`p-5 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm ${
          isLive
            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
            : 'bg-amber-50 border-amber-200 text-amber-950'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isLive ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'
            }`}
          >
            {isLive ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
          </div>
          <div>
            <div className="font-extrabold text-sm sm:text-base">
              {isLive
                ? 'Connected to Google Apps Script Web App'
                : 'Running in Standalone Local Persistence Mode'}
            </div>
            <p className="text-xs opacity-80 mt-0.5">
              {isLive
                ? `Syncing live with: ${api.getAppsScriptUrl()}`
                : 'All changes are safely stored in browser storage. Connect your Google Sheet below for cloud sync.'}
            </p>
          </div>
        </div>

        <span
          className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
            isLive ? 'bg-emerald-200 text-emerald-900' : 'bg-amber-200 text-amber-900'
          }`}
        >
          {isLive ? 'Live Cloud Sync' : 'Standalone Mode'}
        </span>
      </div>

      {/* Web App URL Configuration Form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <span>Web App URL Configuration</span>
        </h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          Paste the deployed Google Apps Script Web App URL here (or set{' '}
          <code className="bg-slate-100 px-1.5 py-0.5 rounded text-indigo-700 font-mono">
            VITE_APPS_SCRIPT_URL
          </code>{' '}
          in your environment).
        </p>

        <form onSubmit={handleSaveUrl} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
              Deployed Apps Script Web App URL
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={currentUrl}
                onChange={(e) => setCurrentUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycbx.../exec"
                className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg text-xs transition shrink-0"
              >
                {testing ? 'Pinging API...' : 'Test Connection'}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition shrink-0 flex items-center justify-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>Save URL</span>
              </button>
            </div>
          </div>

          {savedSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>URL saved! School data will now communicate directly with your Google Sheet.</span>
            </div>
          )}

          {testResult && (
            <div
              className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                testResult.success
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}
        </form>
      </div>

      {/* Step by Step Deployment Guide */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <h3 className="text-base font-bold text-slate-900">
          Administrator 5-Minute Setup Instructions
        </h3>

        <div className="space-y-5 text-xs sm:text-sm">
          {/* Step 1 */}
          <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="w-7 h-7 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs shrink-0">
              1
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-slate-900">Create a New Google Spreadsheet</h4>
              <p className="text-slate-600">
                Go to <span className="font-mono text-indigo-700">sheets.google.com</span> and create a blank spreadsheet. Name it <span className="font-semibold">"Apex School Database"</span>. You do <span className="font-bold">NOT</span> need to create any sheets or column headers manually!
              </p>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="w-7 h-7 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs shrink-0">
              2
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-slate-900">Open Apps Script & Paste the Backend Code</h4>
              <p className="text-slate-600">
                In the spreadsheet menu, click <span className="font-bold">Extensions &rarr; Apps Script</span>. Delete any placeholder code in <span className="font-mono">Code.gs</span> and paste the generated script below.
              </p>
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="w-7 h-7 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs shrink-0">
              3
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-slate-900">Run setupSchoolSystem()</h4>
              <p className="text-slate-600">
                Select <span className="font-mono font-bold text-indigo-700">setupSchoolSystem</span> from the functions dropdown at the top and click <span className="font-bold">Run</span>. Authorize the permissions when prompted. It will instantly generate all 8 tables with dark professional headers, filters, validations, and default records.
              </p>
            </div>
          </div>

          {/* Step 4 */}
          <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="w-7 h-7 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs shrink-0">
              4
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-slate-900">Deploy as Web App</h4>
              <p className="text-slate-600">
                Click <span className="font-bold text-indigo-700">Deploy &rarr; New deployment</span>. Choose type <span className="font-bold">Web app</span>:
              </p>
              <ul className="list-disc pl-5 text-slate-600 space-y-0.5 mt-1">
                <li>Execute as: <span className="font-semibold text-slate-900">Me</span></li>
                <li>Who has access: <span className="font-semibold text-slate-900">Anyone</span> (Required for students to search results without Google login)</li>
              </ul>
            </div>
          </div>

          {/* Step 5 */}
          <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="w-7 h-7 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs shrink-0">
              5
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-slate-900">Paste Web App URL in this Admin Panel</h4>
              <p className="text-slate-600">
                Copy the Web App URL generated by Google (ending in <span className="font-mono text-indigo-700">/exec</span>), paste it in the field above, and click <span className="font-bold text-indigo-700">Save URL</span>. Your entire system will now read and write directly to your Google Sheet!
              </p>
            </div>
          </div>
        </div>

        {/* Common Troubleshooting Solutions */}
        <div className="mt-6 pt-6 border-t border-slate-200 space-y-3">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-indigo-600" />
            <span>Common Apps Script Questions & Quick Fixes</span>
          </h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1 text-slate-800">
              <div className="font-bold text-amber-900 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Fix "Cannot read properties of undefined (reading parameter)"</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                This error happens if you click Run with <span className="font-mono font-semibold">doGet</span> or <span className="font-mono font-semibold">doPost</span> selected. Make sure to select <strong className="text-slate-900 font-mono">setupSchoolSystem</strong> in the dropdown menu before clicking "Run".
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200/80 space-y-1 text-slate-800">
              <div className="font-bold text-indigo-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>Fix Google "Authorization Required" Screen</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                When Google shows "This app isn't verified", click <strong className="text-slate-900">Advanced</strong> (at the bottom-left), then click <strong className="text-slate-900">Go to Apex School Database (unsafe)</strong>, and click <strong className="text-slate-900">Allow</strong>.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-slate-800">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                <span>Fix "No active spreadsheet found"</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                Always open Apps Script from inside your Google Sheet by clicking <strong className="text-slate-900">Extensions &rarr; Apps Script</strong>. If using a standalone script at script.google.com, paste your Sheet ID at line 25 of Code.gs.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-1 text-slate-800">
              <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Ensure "Who has access" is "Anyone"</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                When deploying as a Web App, ensure <strong className="text-slate-900">Who has access</strong> is set to <strong className="text-slate-900">Anyone</strong> (NOT "Only myself"). This allows public students to view results without needing a Google sign-in.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Code Viewer & Copy Block */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
        <div className="bg-slate-950 px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800">
          <div className="flex items-center gap-2 text-white">
            <FileCode className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-sm">Code.gs &bull; Complete Backend Script</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadCode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Code.gs</span>
            </button>

            <button
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg text-xs font-bold transition shadow-sm"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'COPIED TO CLIPBOARD!' : 'COPY CODE'}</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 max-h-96 overflow-y-auto font-mono text-xs text-slate-300 bg-slate-900/90 whitespace-pre">
          {GOOGLE_APPS_SCRIPT_CODE}
        </div>
      </div>
    </div>
  );
};
