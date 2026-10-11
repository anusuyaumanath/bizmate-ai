import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';

const Onboarding = () => {
  const [step, setStep] = useState(1);
  const navigate = useNavigate();

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 4) {
      setStep(step + 1);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center px-4 py-12">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            {[1, 2, 3, 4].map((s) => (
              <div key={s} className={`flex items-center justify-center w-8 h-8 rounded-full font-medium text-sm transition-colors ${step >= s ? 'bg-primary text-white' : 'bg-gray-100 text-gray-400'}`}>
                {step > s ? <Check size={16} /> : s}
              </div>
            ))}
          </div>
          <div className="relative w-full h-1 bg-gray-100 rounded-full overflow-hidden">
            <div 
              className="absolute top-0 left-0 h-full bg-primary transition-all duration-300"
              style={{ width: `${((step - 1) / 3) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Step 1: Business Info */}
        {step === 1 && (
          <form onSubmit={handleNext} className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900">Tell us about your business</h2>
              <p className="text-gray-500 mt-2">Let's get your salon set up in BizMate AI.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Business Name</label>
                <input required type="text" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary outline-none" defaultValue="Glow & Style Salon" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Owner Name</label>
                <input required type="text" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                <input required type="tel" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary outline-none" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <input required type="text" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                <input required type="text" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Working Hours</label>
                <input required type="text" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary outline-none" placeholder="e.g. 10:00 AM - 8:00 PM" />
              </div>
            </div>
            <button type="submit" className="w-full py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors">Continue</button>
          </form>
        )}

        {/* Step 2: Services */}
        {step === 2 && (
          <form onSubmit={handleNext} className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900">Add your first services</h2>
              <p className="text-gray-500 mt-2">You can add more later.</p>
            </div>
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="flex space-x-4 p-4 border border-gray-100 rounded-lg bg-gray-50/50">
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-gray-500 mb-1">Service Name</label>
                    <input type="text" className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-primary focus:border-primary outline-none" placeholder="e.g. Haircut" />
                  </div>
                  <div className="w-24">
                    <label className="block text-xs font-medium text-gray-500 mb-1">Price (₹)</label>
                    <input type="number" className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-primary focus:border-primary outline-none" placeholder="300" />
                  </div>
                  <div className="w-32">
                    <label className="block text-xs font-medium text-gray-500 mb-1">Duration (min)</label>
                    <input type="number" className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-primary focus:border-primary outline-none" placeholder="30" />
                  </div>
                </div>
              ))}
            </div>
            <button type="button" className="text-sm font-medium text-primary hover:text-primary/80">+ Add another service</button>
            <div className="flex space-x-4 pt-4">
              <button type="button" onClick={() => setStep(1)} className="px-6 py-3 border border-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors">Back</button>
              <button type="submit" className="flex-1 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors">Continue</button>
            </div>
          </form>
        )}

        {/* Step 3: Staff */}
        {step === 3 && (
          <form onSubmit={handleNext} className="space-y-6">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900">Add your staff</h2>
              <p className="text-gray-500 mt-2">Who will be providing these services?</p>
            </div>
            <div className="space-y-4">
              {[1].map((i) => (
                <div key={i} className="flex space-x-4 p-4 border border-gray-100 rounded-lg bg-gray-50/50">
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-gray-500 mb-1">Staff Name</label>
                    <input type="text" className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-primary focus:border-primary outline-none" placeholder="Jane Doe" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-gray-500 mb-1">Role/Specialization</label>
                    <input type="text" className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:ring-primary focus:border-primary outline-none" placeholder="Senior Stylist" />
                  </div>
                </div>
              ))}
            </div>
            <button type="button" className="text-sm font-medium text-primary hover:text-primary/80">+ Add another staff member</button>
            <div className="flex space-x-4 pt-4">
              <button type="button" onClick={() => setStep(2)} className="px-6 py-3 border border-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors">Back</button>
              <button type="submit" className="flex-1 py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors">Continue</button>
            </div>
          </form>
        )}

        {/* Step 4: Finish */}
        {step === 4 && (
          <div className="text-center py-8">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Check size={40} className="text-green-600" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Your salon is ready!</h2>
            <p className="text-gray-500 mb-8 max-w-md mx-auto">We've set everything up. Now you can start adding customers, managing appointments, and using AI to grow your business.</p>
            <button onClick={() => navigate('/dashboard')} className="px-8 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition-colors shadow-sm">
              Go to Dashboard
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default Onboarding;
