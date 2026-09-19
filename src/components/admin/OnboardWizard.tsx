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
  'Pakistan', 'UAE', 'Saudi Arabia', 'Qatar', 'Bahrain', 'Oman', 'Kuwait', 'Turkey', 'UK', 'USA', 'Canada', 'Other'
];

const CURRENCIES = [
  'PKR', 'AED', 'SAR', 'QAR', 'BHD', 'OMR', 'KWD', 'TRY', 'GBP', 'USD', 'CAD', 'EUR'
];

const TIMEZONES = [
  'Asia/Karachi', 'Asia/Dubai', 'Asia/Riyadh', 'Asia/Qatar', 'Asia/Bahrain', 'Asia/Muscat', 'Asia/Kuwait', 'Europe/Istanbul', 'Europe/London', 'America/New_York', 'America/Toronto', 'Europe/Paris'
];

const PROPERTY_TYPES = [
  'HOTEL', 'RESORT', 'BOUTIQUE', 'APARTMENT'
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
        <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-full h-[1px] bg-stone-200 -z-10"></div>
        {STEPS.map((step, index) => {
          const isActive = index === currentStep;
          const isCompleted = index < currentStep;
          return (
            <div key={step} className="flex flex-col items-center bg-white px-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm mb-2 border ${
                  isCompleted
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-600'
                    : isActive
                    ? 'bg-stone-900 border-stone-900 text-white'
                    : 'bg-white border-stone-300 text-stone-300'
                }`}
              >
                {isCompleted ? <Check className="w-4 h-4" /> : index + 1}
              </div>
              <span
                className={`text-[10px] font-mono uppercase tracking-wider ${
                  isActive ? 'text-stone-900 font-medium' : isCompleted ? 'text-stone-600' : 'text-stone-300'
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
        <label className="block text-[10px] font-mono uppercase tracking-wider text-stone-500 mb-2">
          {label}
        </label>
        {options ? (
          <select
            value={formData[field]}
            onChange={(e) => handleChange(field, e.target.value)}
            className={`w-full px-3 py-2 bg-white border ${error ? 'border-rose-300' : 'border-stone-200'} rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900 shadow-xs`}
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
            className={`w-full px-3 py-2 bg-white border ${error ? 'border-rose-300' : 'border-stone-200'} rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900 shadow-xs`}
          />
        ) : (
          <input
            type={type}
            value={formData[field]}
            onChange={(e) => handleChange(field, e.target.value)}
            placeholder={placeholder}
            className={`w-full px-3 py-2 bg-white border ${error ? 'border-rose-300' : 'border-stone-200'} rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900 shadow-xs`}
          />
        )}
        
        {field === 'name' && (
          <div className="mt-1.5 text-xs text-stone-500 font-mono">
            /{getSlugPreview(formData.name)}
          </div>
        )}
        
        {field === 'adminPassword' && formData.adminPassword.length > 0 && (
          <div className={`mt-1.5 text-xs ${getPasswordStrength(formData.adminPassword)?.color}`}>
            Strength: {getPasswordStrength(formData.adminPassword)?.label}
          </div>
        )}

        {error && (
          <div className="mt-1.5 text-xs text-rose-600 flex items-center">
            <AlertCircle className="w-3 h-3 mr-1" />
            {error}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/30 backdrop-blur-[1px]">
      <div className="w-full max-w-2xl bg-white border border-stone-200 rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-[#FAFAF9]">
          <h2 className="text-xl font-serif text-stone-900">Onboard New Hotel</h2>
          <button onClick={onClose} className="p-2 text-stone-400 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-8">
          {renderStepIndicator()}

          {submitSuccess ? (
            <div className="py-16 flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-4">
                <Check className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-2xl font-serif text-stone-900 mb-2">Hotel Onboarded Successfully</h3>
              <p className="text-stone-500">Redirecting to dashboard...</p>
            </div>
          ) : (
            <div className="max-w-md mx-auto">
              {submitError && (
                <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800 flex items-start">
                  <AlertCircle className="w-5 h-5 mr-2 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              {currentStep === 0 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                  <h3 className="text-lg font-serif text-stone-900 mb-6">Hotel Identity</h3>
                  {renderField('Hotel Name *', 'name', 'text', undefined, 'Grand Plaza Hotel')}
                  {renderField('Property Type', 'propertyType', 'text', PROPERTY_TYPES)}
                  {renderField('Short Description', 'description', 'textarea', undefined, 'Briefly describe this property...')}
                </div>
              )}

              {currentStep === 1 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                  <h3 className="text-lg font-serif text-stone-900 mb-6">Contact & Location</h3>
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
                  <h3 className="text-lg font-serif text-stone-900 mb-6">Administrator Account</h3>
                  {renderField('Admin Full Name *', 'adminFullName', 'text', undefined, 'John Doe')}
                  {renderField('Admin Email *', 'adminEmail', 'email', undefined, 'john@grandplaza.com')}
                  {renderField('Password *', 'adminPassword', 'password')}
                  {renderField('Confirm Password *', 'confirmPassword', 'password')}
                </div>
              )}

              {currentStep === 3 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                  <h3 className="text-lg font-serif text-stone-900 mb-6">Review & Confirm</h3>
                  
                  <div className="space-y-6">
                    <div className="p-4 bg-[#FAFAF9] border border-stone-200 rounded-xl relative">
                      <button onClick={() => setCurrentStep(0)} className="absolute top-4 right-4 text-[10px] font-mono uppercase tracking-wider text-stone-500 hover:text-stone-900 underline">Edit</button>
                      <h4 className="text-[10px] font-mono uppercase tracking-wider text-stone-500 mb-3">Hotel Identity</h4>
                      <div className="space-y-1">
                        <p className="text-sm text-stone-900 font-medium">{formData.name}</p>
                        <p className="text-xs text-stone-500">/{getSlugPreview(formData.name)} • {formData.propertyType}</p>
                        {formData.description && <p className="text-xs text-stone-500 mt-2">{formData.description}</p>}
                      </div>
                    </div>

                    <div className="p-4 bg-[#FAFAF9] border border-stone-200 rounded-xl relative">
                      <button onClick={() => setCurrentStep(1)} className="absolute top-4 right-4 text-[10px] font-mono uppercase tracking-wider text-stone-500 hover:text-stone-900 underline">Edit</button>
                      <h4 className="text-[10px] font-mono uppercase tracking-wider text-stone-500 mb-3">Contact & Location</h4>
                      <div className="space-y-1 text-sm text-stone-900">
                        <p>{formData.contactEmail} {formData.contactPhone && `• ${formData.contactPhone}`}</p>
                        <p className="text-xs text-stone-500">{formData.country} • {formData.currency} • {formData.timezone}</p>
                      </div>
                    </div>

                    <div className="p-4 bg-[#FAFAF9] border border-stone-200 rounded-xl relative">
                      <button onClick={() => setCurrentStep(2)} className="absolute top-4 right-4 text-[10px] font-mono uppercase tracking-wider text-stone-500 hover:text-stone-900 underline">Edit</button>
                      <h4 className="text-[10px] font-mono uppercase tracking-wider text-stone-500 mb-3">Administrator</h4>
                      <div className="space-y-1 text-sm text-stone-900">
                        <p className="font-medium">{formData.adminFullName}</p>
                        <p className="text-xs text-stone-500">{formData.adminEmail}</p>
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
          <div className="px-8 py-5 border-t border-stone-100 bg-[#FAFAF9] flex items-center justify-between">
            {currentStep > 0 ? (
              <button
                onClick={handleBack}
                disabled={isSubmitting}
                className="px-5 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 focus:outline-none focus:ring-2 focus:ring-stone-200 shadow-xs disabled:opacity-50"
              >
                Back
              </button>
            ) : (
              <div></div> // Placeholder to keep alignment
            )}
            
            {currentStep < 3 ? (
              <button
                onClick={handleNext}
                className="px-5 py-2 text-sm font-medium text-white bg-stone-900 rounded-lg hover:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:ring-offset-2 shadow-xs transition-colors"
              >
                Continue
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-6 py-2 text-sm font-medium text-white bg-stone-900 rounded-lg hover:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:ring-offset-2 shadow-xs flex items-center transition-colors disabled:opacity-70"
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
