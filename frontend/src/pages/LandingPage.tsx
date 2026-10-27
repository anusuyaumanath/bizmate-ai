import { Link } from 'react-router-dom';
import { 
  Sparkles, 
  Calendar, 
  Bot, 
  Clock, 
  ArrowRight, 
  Zap
} from 'lucide-react';

const LandingPage = () => {
  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900 selection:bg-indigo-500 selection:text-white">
      {/* Background Ambient Glows */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-500/15 rounded-full blur-3xl"></div>
        <div className="absolute top-1/4 -right-40 w-96 h-96 bg-fuchsia-500/15 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 left-1/3 w-[32rem] h-[32rem] bg-cyan-500/15 rounded-full blur-3xl"></div>
      </div>

      {/* Navbar */}
      <nav className="sticky top-0 z-50 backdrop-blur-xl bg-white/75 border-b border-slate-200/80 transition-all">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-pink-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <Sparkles size={22} className="animate-spin" style={{ animationDuration: '10s' }} />
            </div>
            <div>
              <span className="text-2xl font-black tracking-tight bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 bg-clip-text text-transparent">
                BizMate AI
              </span>
              <span className="hidden sm:inline-block ml-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200/60 rounded-full">
                Salon OS
              </span>
            </div>
          </div>

          <div className="hidden md:flex space-x-8 items-center text-sm font-semibold text-slate-600">
            <a href="#features" className="hover:text-indigo-600 transition-colors">Features</a>
            <a href="#benefits" className="hover:text-indigo-600 transition-colors">Why BizMate</a>
            <a href="#pricing" className="hover:text-indigo-600 transition-colors">Pricing</a>
          </div>

          <div className="flex items-center space-x-4">
            <Link 
              to="/login" 
              className="text-sm font-semibold text-slate-700 hover:text-indigo-600 px-4 py-2 rounded-xl hover:bg-slate-100/80 transition-all"
            >
              Log in
            </Link>
            <Link 
              to="/signup" 
              className="px-5 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 rounded-xl hover:shadow-lg hover:shadow-indigo-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 pt-16 pb-24 max-w-6xl mx-auto">
        {/* Announcement Badge */}
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 mb-8 rounded-full bg-indigo-50/80 border border-indigo-200/80 shadow-xs hover:border-indigo-300 transition-all">
          <span className="flex h-2 w-2 rounded-full bg-indigo-600 animate-pulse"></span>
          <span className="text-xs font-bold text-indigo-900 tracking-wide">
            Next-Gen AI Salon & Spa Automation Platform
          </span>
          <ArrowRight size={14} className="text-indigo-600" />
        </div>

        <h1 className="text-5xl md:text-7xl font-black tracking-tight text-slate-900 max-w-4xl leading-[1.12]">
          Run your salon smarter with <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 bg-clip-text text-transparent">AI Intelligence.</span>
        </h1>
        
        <p className="mt-6 text-lg md:text-xl text-slate-600 max-w-2xl font-normal leading-relaxed">
          Effortlessly handle online bookings, staff allocation, retention reminders, and customer loyalty — all synchronized in one high-velocity, automated dashboard.
        </p>

        {/* Action Buttons */}
        <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
          <Link 
            to="/signup" 
            className="w-full sm:w-auto flex items-center justify-center space-x-2 px-8 py-4 text-base font-bold text-white bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 rounded-2xl shadow-xl shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all"
          >
            <Zap size={18} />
            <span>Start Free 14-Day Trial</span>
          </Link>
          <Link 
            to="/login" 
            className="w-full sm:w-auto flex items-center justify-center space-x-2 px-8 py-4 text-base font-semibold text-slate-700 bg-white/90 border border-slate-200/90 rounded-2xl shadow-sm hover:bg-slate-50 hover:border-slate-300 transition-all"
          >
            <span>Live System Demo</span>
            <ArrowRight size={18} />
          </Link>
        </div>

        {/* Social Proof Stats */}
        <div className="mt-16 pt-12 border-t border-slate-200/80 w-full grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="space-y-1">
            <div className="text-3xl font-black text-indigo-600">500+</div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Salons</div>
          </div>
          <div className="space-y-1">
            <div className="text-3xl font-black text-violet-600">98.4%</div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Client Retention</div>
          </div>
          <div className="space-y-1">
            <div className="text-3xl font-black text-pink-600">35k+</div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Bookings Monthly</div>
          </div>
          <div className="space-y-1">
            <div className="text-3xl font-black text-emerald-600">4.9 ★</div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">App Rating</div>
          </div>
        </div>
      </main>

      {/* Features Grid */}
      <section id="features" className="py-24 px-6 bg-white/80 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
            <h2 className="text-xs font-bold tracking-widest text-indigo-600 uppercase">Engineered for Perfection</h2>
            <h3 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tight">Everything your salon needs to dominate.</h3>
            <p className="text-base text-slate-600">From intelligent booking conflict prevention to automated AI retention campaigns.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="p-8 rounded-3xl bg-slate-50 border border-slate-100 hover:border-indigo-200/80 hover:bg-white hover:shadow-xl hover:shadow-indigo-500/10 hover:-translate-y-1 transition-all duration-300 group">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25 mb-6 group-hover:scale-110 transition-transform">
                <Calendar size={26} />
              </div>
              <h4 className="text-xl font-bold text-slate-900 mb-2">Smart Scheduling</h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                Prevents double-bookings with instant slot validation across all salon staff members and real working hours.
              </p>
            </div>

            {/* Card 2 */}
            <div className="p-8 rounded-3xl bg-slate-50 border border-slate-100 hover:border-violet-200/80 hover:bg-white hover:shadow-xl hover:shadow-violet-500/10 hover:-translate-y-1 transition-all duration-300 group">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-500 to-pink-500 text-white flex items-center justify-center shadow-lg shadow-violet-500/25 mb-6 group-hover:scale-110 transition-transform">
                <Bot size={26} />
              </div>
              <h4 className="text-xl font-bold text-slate-900 mb-2">AI Retention Engine</h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                Detects lapsed clients at 30, 60, and 90 days and crafts tailored promotional campaigns to recover lost salon bookings.
              </p>
            </div>

            {/* Card 3 */}
            <div className="p-8 rounded-3xl bg-slate-50 border border-slate-100 hover:border-pink-200/80 hover:bg-white hover:shadow-xl hover:shadow-pink-500/10 hover:-translate-y-1 transition-all duration-300 group">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-600 text-white flex items-center justify-center shadow-lg shadow-pink-500/25 mb-6 group-hover:scale-110 transition-transform">
                <Clock size={26} />
              </div>
              <h4 className="text-xl font-bold text-slate-900 mb-2">Automated Notifications</h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                Slashes no-shows by up to 70% with intelligent reminders, confirmation links, and WhatsApp/SMS templates.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6 text-sm text-slate-500 font-medium">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-slate-800">BizMate AI</span>
            <span>— The Operating System for Modern Salons</span>
          </div>
          <div>
            &copy; {new Date().getFullYear()} BizMate AI. Built for high-growth businesses.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
