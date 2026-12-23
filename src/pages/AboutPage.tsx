import React from 'react';
import {
  GraduationCap,
  Award,
  BookOpen,
  Users,
  Target,
  Compass,
  CheckCircle2,
  Building,
  ShieldCheck,
} from 'lucide-react';
import { SchoolSettings } from '../types';

interface AboutPageProps {
  settings: SchoolSettings;
  onNavigate: (tab: string) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ settings, onNavigate }) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-bold uppercase tracking-wider">
          <GraduationCap className="w-4 h-4 text-indigo-600" />
          <span>Institutional Legacy & Leadership</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          About {settings.school_name || 'Apex International Academy'}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          {settings.motto || 'Excellence in Education, Integrity in Character.'} Dedicated to cultivating intellectual inquiry, ethical leadership, and academic distinction across all grade levels.
        </p>
      </div>

      {/* Leadership Message Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0">
        <div className="lg:col-span-4 bg-slate-900 text-white p-8 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-bold text-2xl shadow-lg">
              {settings.principal_name ? settings.principal_name.charAt(0) : 'P'}
            </div>
            <div>
              <h3 className="text-lg font-bold">{settings.principal_name || 'Dr. Arthur Pendelton'}</h3>
              <p className="text-xs text-indigo-300 font-semibold uppercase tracking-wider">
                Principal & Head of Institution
              </p>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed italic">
              "We believe that authentic education is not merely the transmission of facts, but the ignition of curiosity and the cultivation of compassionate character."
            </p>
          </div>

          <div className="pt-6 border-t border-slate-800 text-xs text-slate-400 space-y-1">
            <div>Affiliation: {settings.affiliation_no || 'CBSE-98234-A'}</div>
            <div>Session: {settings.academic_session}</div>
          </div>
        </div>

        <div className="lg:col-span-8 p-8 sm:p-10 space-y-6">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Welcome to a Tradition of Academic Excellence
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Founded with a vision to provide world-class holistic education, {settings.school_name} stands as a beacon of academic rigor and moral development. Our pedagogical framework integrates comprehensive national curriculum standards with experiential inquiry, STEM innovation labs, and creative arts.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Through continuous digital assessment, transparent verification systems, and supportive mentorship, we empower our students to emerge as confident, disciplined, and forward-looking leaders prepared for global opportunities.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-slate-900">Verified Result Systems</h4>
                <p className="text-xs text-slate-500">Instant digital statement of marks directly synced with institutional databases.</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <Award className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-slate-900">Recognized Accreditation</h4>
                <p className="text-xs text-slate-500">Fully recognized under official education boards with honors in STEM and humanities.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Vision, Mission, Values */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Target className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Our Vision</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            To be recognized as a premier institution of holistic education that nurtures intellectually vibrant, socially conscious, and globally adept scholars.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Compass className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Our Mission</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            To provide student-centric learning experiences, high-fidelity assessment, and ethical grounding that encourage lifelong curiosity and social responsibility.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Core Values</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Integrity, Inclusivity, Intellectual Curiosity, Discipline, Compassion, and Commitment to Collective Progress in all spheres of life.
          </p>
        </div>
      </div>

      {/* Campus CTA */}
      <div className="bg-slate-900 text-white rounded-2xl p-8 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <h3 className="text-xl font-bold">Have Questions About Admissions or Examination Schedules?</h3>
          <p className="text-xs text-slate-300 mt-1">
            Our admissions and academic counseling desk is open Monday to Saturday.
          </p>
        </div>
        <button
          onClick={() => onNavigate('contact')}
          className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs transition shrink-0"
        >
          CONTACT ADMISSIONS
        </button>
      </div>
    </div>
  );
};
