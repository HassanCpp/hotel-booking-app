import React, { useState, useEffect } from 'react';
import { X, Check, Loader2, AlertCircle } from 'lucide-react';
import { api } from '../../api/client';

interface OnboardWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const STEPS = [
  'Hotel Identity',
  'Contact & Location',
  'Administrator',
  'Review'
];

const COUNTRIES = [
  'Pakistan', 'UAE', 'Saudi Arabia', 'Qatar', 'Bahrain', 'Oman', 'Kuwait', 'Turkey', 'UK', 'USA', 'Canada', 'Indonesia', 'Japan', 'Greece', 'Other'
];

const CURRENCIES = [
  'PKR', 'AED', 'SAR', 'QAR', 'BHD', 'OMR', 'KWD', 'TRY', 'GBP', 'USD', 'CAD', 'EUR'
];

const TIMEZONES = [
  'Asia/Karachi', 'Asia/Dubai', 'Asia/Riyadh', 'Asia/Qatar', 'Asia/Bahrain', 'Asia/Muscat', 'Asia/Kuwait', 'Europe/Istanbul', 'Europe/London', 'America/New_York', 'America/Toronto', 'Europe/Paris', 'Asia/Tokyo', 'Asia/Makassar', 'Europe/Athens'
];

const PROPERTY_TYPES = [
  'HOTEL', 'RESORT', 'BOUTIQUE', 'APARTMENT', 'VILLA', 'LODGE', 'GLAMPING'
];

const getSlugPreview = (name: string) => {
  return name.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-') || 'hotel-slug-preview';
};

const getPasswordStrength = (password: string) => {
  if (password.length === 0) return null;
  if (password.length < 8) return { label: 'Weak', color: 'text-rose-600' };
  if (password.length < 12) return { label: 'Good', color: 'text-amber-600' };
  return { label: 'Strong', color: 'text-emerald-600' };
};

export const OnboardWizard: React.FC<OnboardWizardProps> = ({ isOpen, onClose, onSuccess }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    name: '',
    propertyType: 'HOTEL',
    description: '',
    contactEmail: '',
    contactPhone: '',
    country: 'Pakistan',
    currency: 'PKR',
    timezone: 'Asia/Karachi',
    adminFullName: '',
    adminEmail: '',
    adminPassword: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setCurrentStep(0);
      setFormData({
        name: '',
        propertyType: 'HOTEL',
        description: '',
        contactEmail: '',
        contactPhone: '',
        country: 'Pakistan',
        currency: 'PKR',
        timezone: 'Asia/Karachi',
        adminFullName: '',
        adminEmail: '',
        adminPassword: '',
        confirmPassword: ''
      });
      setErrors({});
      setSubmitError(null);
      setSubmitSuccess(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const validateStep = (step: number) => {
    const newErrors: Record<string, string> = {};
    let isValid = true;

    if (step === 0) {
      if (!formData.name.trim() || formData.name.trim().length < 2) {
        newErrors.name = 'Hotel name must be at least 2 characters';
        isValid = false;
      }
    } else if (step === 1) {
      if (!formData.contactEmail.trim() || !validateEmail(formData.contactEmail)) {
        newErrors.contactEmail = 'A valid contact email is required';
        isValid = false;
      }
    } else if (step === 2) {
      if (!formData.adminFullName.trim()) {
        newErrors.adminFullName = 'Full name is required';
        isValid = false;
      }
      if (!formData.adminEmail.trim() || !validateEmail(formData.adminEmail)) {
        newErrors.adminEmail = 'A valid admin email is required';
        isValid = false;
      }
      if (formData.adminPassword.length < 6) {
        newErrors.adminPassword = 'Password must be at least 6 characters';
        isValid = false;
      }
      if (formData.adminPassword !== formData.confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match';
        isValid = false;
      }
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => prev - 1);
  };

  const handleSubmit = async () => {
    if (!validateStep(2)) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await api.post('/admin/hotels', {
        name: formData.name,
        contactEmail: formData.contactEmail,
        contactPhone: formData.contactPhone,
        country: formData.country,
        currency: formData.currency,
        timezone: formData.timezone,
        adminFullName: formData.adminFullName,
        adminEmail: formData.adminEmail,
        adminPassword: formData.adminPassword
      });

      setSubmitSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err: any) {
      setSubmitError(err.response?.data?.message || 'An error occurred while creating the hotel');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStepIndicator = () => {
    return (
      <div className="flex items-center justify-between w-full mb-8 relative">
        <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-full h-[2px] bg-emerald-100 -z-10"></div>
        {STEPS.map((step, index) => {
          const isActive = index === currentStep;
          const isCompleted = index < currentStep;
          return (
            <div key={step} className="flex flex-col items-center bg-white px-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold mb-2 border transition-all ${
                  isCompleted
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
                    : isActive
                    ? 'bg-emerald-800 border-emerald-800 text-white shadow-sm shadow-emerald-900/20 ring-2 ring-emerald-100'
                    : 'bg-white border-slate-200 text-slate-300'
                }`}
              >
                {isCompleted ? <Check className="w-4 h-4 stroke-[3]" /> : index + 1}
              </div>
              <span
                className={`text-[10px] font-mono uppercase tracking-wider ${
                  isActive ? 'text-emerald-800 font-bold' : isCompleted ? 'text-slate-700 font-medium' : 'text-slate-300'
                }`}
              >
                {step}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  const renderField = (label: string, field: keyof typeof formData, type: string = 'text', options?: string[], placeholder?: string) => {
    const error = errors[field];
    
    return (
      <div className="mb-5">
        <label className="block text-[10px] font-mono uppercase tracking-wider text-emerald-800 font-bold mb-2">
          {label}
        </label>
        {options ? (
          <select
            value={formData[field]}
            onChange={(e) => handleChange(field, e.target.value)}
            className={`w-full px-3.5 py-2.5 bg-white border ${error ? 'border-rose-300' : 'border-slate-200'} rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 shadow-xs transition-all cursor-pointer`}
          >
            {options.map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        ) : type === 'textarea' ? (
          <textarea
            value={formData[field]}
            onChange={(e) => handleChange(field, e.target.value)}
            rows={2}
            placeholder={placeholder}
            className={`w-full px-3.5 py-2.5 bg-white border ${error ? 'border-rose-300' : 'border-slate-200'} rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 shadow-xs transition-all`}
          />
        ) : (
          <input
            type={type}
            value={formData[field]}
            onChange={(e) => handleChange(field, e.target.value)}
            placeholder={placeholder}
            className={`w-full px-3.5 py-2.5 bg-white border ${error ? 'border-rose-300' : 'border-slate-200'} rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 shadow-xs transition-all`}
          />
        )}
        
        {field === 'name' && (
          <div className="mt-1.5 text-xs text-emerald-700 font-mono font-medium">
            Slug preview: /{getSlugPreview(formData.name)}
          </div>
        )}
        
        {field === 'adminPassword' && formData.adminPassword.length > 0 && (
          <div className={`mt-1.5 text-xs font-semibold ${getPasswordStrength(formData.adminPassword)?.color}`}>
            Strength: {getPasswordStrength(formData.adminPassword)?.label}
          </div>
        )}

        {error && (
          <div className="mt-1.5 text-xs text-rose-600 flex items-center">
            <AlertCircle className="w-3.5 h-3.5 mr-1" />
            {error}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="w-full max-w-2xl bg-white border border-emerald-100 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-emerald-100 bg-emerald-50/30">
          <div>
            <h2 className="text-xl font-serif text-slate-900 font-medium">Onboard New Hotel</h2>
            <span className="text-[10px] font-mono text-emerald-700 uppercase tracking-wider font-semibold">Tenant Setup Wizard</span>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-8">
          {renderStepIndicator()}

          {submitSuccess ? (
            <div className="py-16 flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center mb-4 text-emerald-700">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>
              <h3 className="text-2xl font-serif text-slate-900 mb-2 font-normal">Hotel Onboarded Successfully</h3>
              <p className="text-slate-500 text-xs">Redirecting to platform dashboard...</p>
            </div>
          ) : (
            <div className="max-w-md mx-auto">
              {submitError && (
                <div className="mb-6 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start">
                  <AlertCircle className="w-4 h-4 mr-2 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              {currentStep === 0 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                  <h3 className="text-lg font-serif text-slate-900 mb-6 font-normal">Hotel Identity</h3>
                  {renderField('Hotel Name *', 'name', 'text', undefined, 'Grand Plaza Hotel')}
                  {renderField('Property Type', 'propertyType', 'text', PROPERTY_TYPES)}
                  {renderField('Short Description', 'description', 'textarea', undefined, 'Briefly describe this property...')}
                </div>
              )}

              {currentStep === 1 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                  <h3 className="text-lg font-serif text-slate-900 mb-6 font-normal">Contact & Location</h3>
                  {renderField('Contact Email *', 'contactEmail', 'email', undefined, 'hello@grandplaza.com')}
                  {renderField('Contact Phone', 'contactPhone', 'text', undefined, '+92 42 31234567')}
                  <div className="grid grid-cols-2 gap-4">
                    {renderField('Country', 'country', 'text', COUNTRIES)}
                    {renderField('Currency', 'currency', 'text', CURRENCIES)}
                  </div>
                  {renderField('Timezone', 'timezone', 'text', TIMEZONES)}
                </div>
              )}

              {currentStep === 2 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                  <h3 className="text-lg font-serif text-slate-900 mb-6 font-normal">Administrator Account</h3>
                  {renderField('Admin Full Name *', 'adminFullName', 'text', undefined, 'John Doe')}
                  {renderField('Admin Email *', 'adminEmail', 'email', undefined, 'john@grandplaza.com')}
                  {renderField('Password *', 'adminPassword', 'password')}
                  {renderField('Confirm Password *', 'confirmPassword', 'password')}
                </div>
              )}

              {currentStep === 3 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                  <h3 className="text-lg font-serif text-slate-900 mb-6 font-normal">Review & Confirm</h3>
                  
                  <div className="space-y-4">
                    <div className="p-4 bg-emerald-50/20 border border-emerald-100 rounded-2xl relative">
                      <button onClick={() => setCurrentStep(0)} className="absolute top-4 right-4 text-[10px] font-mono uppercase tracking-wider text-emerald-700 hover:text-emerald-900 font-semibold underline cursor-pointer">Edit</button>
                      <h4 className="text-[10px] font-mono uppercase tracking-wider text-emerald-800 font-bold mb-2">Hotel Identity</h4>
                      <div className="space-y-1">
                        <p className="text-sm text-slate-900 font-semibold">{formData.name}</p>
                        <p className="text-xs text-emerald-700 font-mono">/{getSlugPreview(formData.name)} • {formData.propertyType}</p>
                        {formData.description && <p className="text-xs text-slate-500 mt-2">{formData.description}</p>}
                      </div>
                    </div>

                    <div className="p-4 bg-emerald-50/20 border border-emerald-100 rounded-2xl relative">
                      <button onClick={() => setCurrentStep(1)} className="absolute top-4 right-4 text-[10px] font-mono uppercase tracking-wider text-emerald-700 hover:text-emerald-900 font-semibold underline cursor-pointer">Edit</button>
                      <h4 className="text-[10px] font-mono uppercase tracking-wider text-emerald-800 font-bold mb-2">Contact & Location</h4>
                      <div className="space-y-1 text-sm text-slate-900">
                        <p className="font-medium">{formData.contactEmail} {formData.contactPhone && `• ${formData.contactPhone}`}</p>
                        <p className="text-xs text-slate-500">{formData.country} • {formData.currency} • {formData.timezone}</p>
                      </div>
                    </div>

                    <div className="p-4 bg-emerald-50/20 border border-emerald-100 rounded-2xl relative">
                      <button onClick={() => setCurrentStep(2)} className="absolute top-4 right-4 text-[10px] font-mono uppercase tracking-wider text-emerald-700 hover:text-emerald-900 font-semibold underline cursor-pointer">Edit</button>
                      <h4 className="text-[10px] font-mono uppercase tracking-wider text-emerald-800 font-bold mb-2">Administrator</h4>
                      <div className="space-y-1 text-sm text-slate-900">
                        <p className="font-semibold">{formData.adminFullName}</p>
                        <p className="text-xs text-emerald-700 font-mono">{formData.adminEmail}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {!submitSuccess && (
          <div className="px-8 py-4 border-t border-emerald-100 bg-emerald-50/30 flex items-center justify-between">
            {currentStep > 0 ? (
              <button
                onClick={handleBack}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 shadow-xs disabled:opacity-50 cursor-pointer"
              >
                Back
              </button>
            ) : (
              <div></div>
            )}
            
            {currentStep < 3 ? (
              <button
                onClick={handleNext}
                className="px-5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-sm shadow-emerald-900/10 transition-all cursor-pointer active:scale-95"
              >
                Continue
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-6 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-sm shadow-emerald-900/10 flex items-center transition-all disabled:opacity-70 cursor-pointer active:scale-95"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Onboarding...
                  </>
                ) : (
                  'Onboard Hotel'
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
