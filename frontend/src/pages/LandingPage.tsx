import { Link } from 'react-router-dom';

const LandingPage = () => {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Navbar */}
      <nav className="flex items-center justify-between p-6 bg-white border-b border-gray-100">
        <div className="text-2xl font-bold text-primary">BizMate AI</div>
        <div className="hidden md:flex space-x-6 items-center">
          <a href="#features" className="text-sm font-medium text-gray-600 hover:text-primary transition-colors">Features</a>
          <a href="#how-it-works" className="text-sm font-medium text-gray-600 hover:text-primary transition-colors">How it works</a>
          <a href="#pricing" className="text-sm font-medium text-gray-600 hover:text-primary transition-colors">Pricing</a>
        </div>
        <div className="flex space-x-4 items-center">
          <Link to="/login" className="text-sm font-medium text-gray-600 hover:text-primary transition-colors">Login</Link>
          <Link to="/signup" className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 transition-colors shadow-sm">Get Started</Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 py-20 bg-gradient-to-b from-blue-50/50 to-white">
        <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-gray-900 max-w-4xl">
          Run your salon smarter with <span className="text-primary">AI.</span>
        </h1>
        <p className="mt-6 text-xl text-gray-500 max-w-2xl">
          Manage customers, appointments, staff and marketing from one simple, powerful dashboard. Let BizMate AI handle the routine work so you can focus on your craft.
        </p>
        <div className="mt-10 flex space-x-4">
          <Link to="/signup" className="px-8 py-3 text-lg font-medium text-white bg-primary rounded-xl hover:bg-primary/90 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5">Start Free</Link>
          <a href="#features" className="px-8 py-3 text-lg font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all shadow-sm">See How It Works</a>
        </div>
      </main>

      {/* Features placeholder */}
      <section id="features" className="py-20 px-4 bg-white text-center">
        <h2 className="text-3xl font-bold mb-12">Everything you need to run your business</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto text-left">
          <div className="p-6 border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
            <h3 className="text-xl font-semibold mb-2">Appointment Management</h3>
            <p className="text-gray-500">Prevent double bookings and manage your daily schedule with ease.</p>
          </div>
          <div className="p-6 border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
            <h3 className="text-xl font-semibold mb-2">AI Assistant</h3>
            <p className="text-gray-500">Generate professional customer replies and promotional messages instantly.</p>
          </div>
          <div className="p-6 border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
            <h3 className="text-xl font-semibold mb-2">Automated Reminders</h3>
            <p className="text-gray-500">Reduce no-shows with automated appointment reminders.</p>
          </div>
        </div>
      </section>

      {/* Pricing placeholder */}
      <section id="pricing" className="py-20 px-4 bg-gray-50 text-center">
         <h2 className="text-3xl font-bold mb-12">Simple, transparent pricing</h2>
         {/* Pricing cards go here */}
      </section>
      
      <footer className="py-8 border-t border-gray-100 text-center text-gray-500 text-sm">
        &copy; {new Date().getFullYear()} BizMate AI. All rights reserved.
      </footer>
    </div>
  );
};

export default LandingPage;
