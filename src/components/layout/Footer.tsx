import React from 'react';
import {
  GraduationCap,
  MapPin,
  Phone,
  Mail,
  Globe,
  ShieldCheck,
  ChevronRight,
  Award,
} from 'lucide-react';
import { SchoolSettings } from '../../types';

interface FooterProps {
  settings: SchoolSettings;
  onNavigate: (tab: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ settings, onNavigate }) => {
  return (
    <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          {/* School Intro */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                <GraduationCap className="w-6 h-6" />
              </div>
              <span className="font-bold text-white text-lg tracking-tight">
                {settings.school_name || 'Apex International Academy'}
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              {settings.motto || 'Empowering minds, cultivating character, and guiding students towards academic and ethical excellence.'}
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Award className="w-4 h-4 text-amber-400" />
              <span>Affiliation No: {settings.affiliation_no || 'CBSE-98234-A'}</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-semibold text-sm tracking-wider uppercase mb-4">
              Academic Portal
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  onClick={() => onNavigate('result')}
                  className="hover:text-amber-400 flex items-center gap-1.5 transition"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-indigo-400" />
                  Online Examination Results
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('timetable')}
                  className="hover:text-amber-400 flex items-center gap-1.5 transition"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-indigo-400" />
                  Class Time Table & Schedule
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('notices')}
                  className="hover:text-amber-400 flex items-center gap-1.5 transition"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-indigo-400" />
                  Official Notice Board & Circulars
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('about')}
                  className="hover:text-amber-400 flex items-center gap-1.5 transition"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-indigo-400" />
                  About Our Institution
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('contact')}
                  className="hover:text-amber-400 flex items-center gap-1.5 transition"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-indigo-400" />
                  Campus Inquiry & Contact
                </button>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h4 className="text-white font-semibold text-sm tracking-wider uppercase mb-4">
              Contact Campus
            </h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <span className="leading-snug">{settings.school_address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{settings.school_mobile}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{settings.school_email}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-blue-400 shrink-0" />
                <span>{settings.school_website}</span>
              </li>
            </ul>
          </div>

          {/* Institutional Governance */}
          <div>
            <h4 className="text-white font-semibold text-sm tracking-wider uppercase mb-4">
              Governance & Admin
            </h4>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="text-xs text-slate-300">
                <span className="text-slate-500 block">Principal:</span>
                <span className="font-semibold text-white">{settings.principal_name}</span>
              </div>
              <div className="text-xs text-slate-300">
                <span className="text-slate-500 block">Current Academic Session:</span>
                <span className="font-semibold text-amber-400">{settings.academic_session}</span>
              </div>
              <div className="pt-2 border-t border-slate-800">
                <button
                  onClick={() => onNavigate('admin-login')}
                  className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  Authorized Admin Panel
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-3">
          <p>
            &copy; {new Date().getFullYear()} {settings.school_name}. All official marks and logos reserved.
          </p>
          <div className="flex items-center gap-4">
            <span>Powered by Google Apps Script & Sheets Architecture</span>
            <button
              onClick={() => onNavigate('admin-login')}
              className="hover:text-slate-300 underline"
            >
              Faculty Portal
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
