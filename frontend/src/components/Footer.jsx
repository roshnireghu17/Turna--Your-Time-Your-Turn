import React from 'react';
import { Clock, ShieldCheck, HeartPulse, Activity } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-400 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-brand-500 flex items-center justify-center text-white">
                <Clock className="w-5 h-5" />
              </div>
              <span className="font-bold text-xl text-white tracking-tight">Turna</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Your Time. Your Turn. Real-time hospital scheduling, zero queue anxiety, and guaranteed appointments.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Core Features</h4>
            <ul className="space-y-2 text-xs">
              <li className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-brand-400" /> Clash-Free Row Locks</li>
              <li className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-brand-400" /> 30-Day Auto Slot Generation</li>
              <li className="flex items-center gap-1.5"><HeartPulse className="w-3.5 h-3.5 text-brand-400" /> 30-Min Automated Reminders</li>
              <li className="flex items-center gap-1.5"><Activity className="w-3.5 h-3.5 text-brand-400" /> OpenShift High Availability</li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Enterprise Cloud</h4>
            <ul className="space-y-2 text-xs">
              <li>Red Hat OpenShift 4.x</li>
              <li>Kubernetes HPA & PDB</li>
              <li>MySQL 8.0 InnoDB StatefulSet</li>
              <li>Knative Serverless Triggers</li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Support & Legal</h4>
            <p className="text-xs text-slate-400">
              Inquiries: <span className="text-brand-400">turnayourtimeyourturn@gmail.com</span>
            </p>
            <p className="text-xs text-slate-500 mt-2">
              24/7 Patient Concierge: +91 1800-TURNA-CARE
            </p>
          </div>

        </div>

        <div className="mt-8 pt-8 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Turna Healthcare System. All rights reserved.</p>
          <div className="flex gap-4">
            <span>Privacy Shield</span>
            <span>•</span>
            <span>HIPAA Compliant Security</span>
            <span>•</span>
            <span>OpenShift Verified</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
