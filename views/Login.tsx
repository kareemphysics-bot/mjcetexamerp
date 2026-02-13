
import React, { useState } from 'react';
import { GraduationCap, Lock, User, ShieldCheck, AlertCircle, Loader2, Building2 } from 'lucide-react';

interface LoginProps {
  onLogin: (status: boolean) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    // Mock authentication logic
    setTimeout(() => {
      if (username === 'admin' && password === 'password') {
        onLogin(true);
      } else {
        setError('Invalid administrative credentials. Please verify your identity.');
        setIsLoading(false);
      }
    }, 1200);
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden font-sans bg-slate-950">
      {/* Professional Gradient Accents - Blank Style */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/10 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[120px]"></div>
      </div>

      <div className="w-full max-w-lg p-6 relative z-10 animate-in fade-in zoom-in duration-1000">
        <div className="bg-white/5 backdrop-blur-3xl border border-white/10 p-12 rounded-[4rem] shadow-[0_40px_80px_-12px_rgba(0,0,0,0.6)]">
          <div className="flex flex-col items-center mb-12 text-center">
            <div className="relative group">
              <div className="absolute -inset-4 bg-blue-600 rounded-[2.5rem] blur-2xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
              <div className="relative w-28 h-28 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[2.2rem] flex items-center justify-center text-white shadow-2xl mb-8 -rotate-3 group-hover:rotate-0 transition-all duration-700">
                <GraduationCap size={56} />
              </div>
            </div>
            <h1 className="text-5xl font-black text-white tracking-tighter mb-3 uppercase leading-none drop-shadow-2xl">
              MJCET <span className="text-blue-500">ERP</span>
            </h1>
            <div className="flex items-center gap-3 px-4 py-1.5 bg-white/5 border border-white/10 rounded-full">
               <Building2 size={14} className="text-blue-400" />
               <p className="text-blue-200 font-bold tracking-[0.2em] text-[10px] uppercase">Examination Branch Security</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] ml-2">Administrative Identity</label>
              <div className="relative group">
                <User className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors" size={22} />
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-16 pr-8 py-6 bg-white/5 border border-white/10 rounded-[2rem] text-white font-bold outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500/40 transition-all placeholder:text-slate-700 text-xl"
                  placeholder="Admin Username"
                  required
                />
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] ml-2">Secure Access Key</label>
              <div className="relative group">
                <Lock className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors" size={22} />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-16 pr-8 py-6 bg-white/5 border border-white/10 rounded-[2rem] text-white font-bold outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500/40 transition-all placeholder:text-slate-700 text-xl"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="p-5 bg-rose-500/10 border border-rose-500/20 rounded-3xl flex items-center gap-5 text-rose-400 animate-in slide-in-from-top-2">
                <div className="p-2 bg-rose-500/20 rounded-xl">
                   <AlertCircle size={20} className="shrink-0" />
                </div>
                <p className="text-xs font-black uppercase tracking-widest leading-relaxed">{error}</p>
              </div>
            )}

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full py-6 bg-blue-600 hover:bg-blue-500 text-white rounded-[2rem] font-black text-sm uppercase tracking-[0.25em] shadow-[0_20px_40px_-10px_rgba(37,99,235,0.4)] transition-all active:scale-[0.97] disabled:opacity-50 flex items-center justify-center gap-5 group overflow-hidden relative"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
              {isLoading ? (
                <>
                  <Loader2 size={26} className="animate-spin" />
                  <span>Establishing Session...</span>
                </>
              ) : (
                <>
                  <ShieldCheck size={26} />
                  <span>Verify and Enter</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-16 pt-10 border-t border-white/5 flex flex-col items-center text-center gap-6">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] leading-loose max-w-[320px] opacity-80">
              Muffakham Jah College of Engineering & Technology<br/>
              Internal Audit & Exam Governance
            </p>
            <div className="flex gap-6 text-slate-600 text-[9px] font-black uppercase tracking-[0.3em]">
              <span className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
                v4.2.0 Stable
              </span>
              <span className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                AES-256 Cloud
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
