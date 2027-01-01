import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Upload, X, FileText, Loader2, ShieldAlert } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

const REPORT_BG = '/src/assets/images/bg_report_scam_1798683860503.jpg';

const OFFER_SOURCES = ['WhatsApp', 'Telegram', 'Email', 'Website', 'LinkedIn', 'Other'];
const PAYMENT_PURPOSES = ['Registration', 'Interview', 'Training', 'Security Deposit', 'Other'];
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const ALLOWED_EXTS = ['.jpg', '.jpeg', '.png', '.pdf'];
const MAX_FILES = 4;
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export function ReportScamPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [companyName, setCompanyName] = useState(searchParams.get('company') || '');
  const [jobRole, setJobRole] = useState('');
  const [offerSource, setOfferSource] = useState('WhatsApp');
  const [recruiterName, setRecruiterName] = useState('');
  const [recruiterContact, setRecruiterContact] = useState('');
  const [jobOfferUrl, setJobOfferUrl] = useState('');
  const [paymentRequested, setPaymentRequested] = useState<'No' | 'Yes'>('Yes');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentPurpose, setPaymentPurpose] = useState('Registration');
  const [scamDescription, setScamDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const next = [...files];
    for (const file of selected) {
      if (next.length >= MAX_FILES) {
        setError(`You can upload a maximum of ${MAX_FILES} files per report.`);
        break;
      }
      const lowerName = file.name.toLowerCase();
      const validExt = ALLOWED_EXTS.some((ext) => lowerName.endsWith(ext));
      if (!ALLOWED_TYPES.includes(file.type) || !validExt) {
        setError(`"${file.name}" is not supported. Upload JPG, JPEG, PNG, or PDF files only.`);
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setError(`"${file.name}" exceeds the 5 MB file size limit.`);
        continue;
      }
      next.push(file);
    }

    setFiles(next);
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (companyName.trim().length < 2) {
      setError('Please enter the company or consultancy name.');
      return;
    }
    if (jobRole.trim().length < 2) {
      setError('Please enter the job role mentioned in the offer.');
      return;
    }
    if (jobOfferUrl.trim()) {
      try {
        const parsed = new URL(jobOfferUrl.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setError('Job offer URL must start with http:// or https://.');
          return;
        }
      } catch {
        setError('Please enter a valid URL starting with http:// or https://.');
        return;
      }
    }
    if (paymentRequested === 'Yes' && (!paymentAmount || Number(paymentAmount) <= 0)) {
      setError('Please enter the payment amount requested.');
      return;
    }
    if (scamDescription.trim().length < 20) {
      setError('Please describe what happened in at least 20 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('companyName', companyName.trim());
      formData.append('jobRole', jobRole.trim());
      formData.append('offerSource', offerSource);
      formData.append('recruiterName', recruiterName.trim());
      formData.append('recruiterContact', recruiterContact.trim());
      formData.append('jobOfferUrl', jobOfferUrl.trim());
      formData.append('paymentRequested', paymentRequested);
      formData.append('paymentAmount', paymentRequested === 'Yes' ? paymentAmount : '0');
      formData.append('paymentPurpose', paymentRequested === 'Yes' ? paymentPurpose : '');
      formData.append('scamDescription', scamDescription.trim());
      for (const file of files) {
        formData.append('evidence', file);
      }

      const { data } = await api.post<{ message: string }>('/reports', formData);
      showToast(
        'success',
        data.message ||
          'Your report has been submitted successfully. Our admin team will review the information.'
      );
      navigate('/my-reports');
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to submit your report. Please try again.');
      setError(msg);
      showToast('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-indigo-200 bg-white/95 px-4 py-2.5 text-sm text-slate-900 focus:border-purple-500 focus:ring-2 focus:ring-cyan-400/35 focus:outline-none transition-all';

  return (
    <div className="relative flex-1 pb-20 overflow-hidden">
      {/* Purple / Navy / Dark Blue Fraud-Prevention Background */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-fixed"
        style={{ backgroundImage: `url('${REPORT_BG}')` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-[#070f2e]/90 via-[#1f1754]/84 to-[#3b125c]/88"
        aria-hidden="true"
      />

      <div className="relative max-w-4xl mx-auto px-5 sm:px-8 pt-12 space-y-7">
        <div className="text-white space-y-2.5">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Report a{' '}
            <span className="bg-gradient-to-r from-orange-300 via-pink-300 to-cyan-300 bg-clip-text text-transparent">
              Recruitment Scam
            </span>
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
            Share details of suspicious job offers, fee requests, and supporting evidence. Uploaded files are restricted to you and authorized administrators.
          </p>
        </div>

        <div className="glass-white rounded-3xl p-7 sm:p-10">
          {error && (
            <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="companyName" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Company Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="companyName"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Bright Future Consultancy"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="jobRole" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Job Role <span className="text-rose-600">*</span>
                </label>
                <input
                  id="jobRole"
                  type="text"
                  required
                  value={jobRole}
                  onChange={(e) => setJobRole(e.target.value)}
                  placeholder="e.g. Junior Data Entry Executive"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="offerSource" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Job Offer Source <span className="text-rose-600">*</span>
                </label>
                <select
                  id="offerSource"
                  value={offerSource}
                  onChange={(e) => setOfferSource(e.target.value)}
                  className={inputClass}
                >
                  {OFFER_SOURCES.map((source) => (
                    <option key={source} value={source}>
                      {source}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="jobOfferUrl" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Job Offer Website or URL
                </label>
                <input
                  id="jobOfferUrl"
                  type="url"
                  value={jobOfferUrl}
                  onChange={(e) => setJobOfferUrl(e.target.value)}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="recruiterName" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Recruiter Name
                </label>
                <input
                  id="recruiterName"
                  type="text"
                  value={recruiterName}
                  onChange={(e) => setRecruiterName(e.target.value)}
                  placeholder="Name used by the contact"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="recruiterContact" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Recruiter Contact Details
                </label>
                <input
                  id="recruiterContact"
                  type="text"
                  value={recruiterContact}
                  onChange={(e) => setRecruiterContact(e.target.value)}
                  placeholder="Email, phone, or handle (kept private)"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Payment section */}
            <div className="pt-5 border-t border-indigo-100 space-y-5">
              <div>
                <span className="block text-sm font-semibold text-slate-800 mb-2">
                  Payment Requested? <span className="text-rose-600">*</span>
                </span>
                <div className="inline-flex items-center gap-1 p-1 bg-indigo-50 rounded-xl border border-indigo-100">
                  {(['Yes', 'No'] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setPaymentRequested(option)}
                      className={`px-6 py-2 text-sm font-semibold rounded-lg transition-all ${
                        paymentRequested === option
                          ? option === 'Yes'
                            ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-sm'
                            : 'bg-gradient-to-r from-teal-500 to-blue-600 text-white shadow-sm'
                          : 'text-slate-700 hover:text-indigo-800'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              {paymentRequested === 'Yes' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="paymentAmount" className="block text-sm font-semibold text-slate-800 mb-1.5">
                      Payment Amount (INR) <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="paymentAmount"
                      type="number"
                      min="1"
                      step="1"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      placeholder="e.g. 2500"
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>

                  <div>
                    <label htmlFor="paymentPurpose" className="block text-sm font-semibold text-slate-800 mb-1.5">
                      Payment Purpose
                    </label>
                    <select
                      id="paymentPurpose"
                      value={paymentPurpose}
                      onChange={(e) => setPaymentPurpose(e.target.value)}
                      className={inputClass}
                    >
                      {PAYMENT_PURPOSES.map((purpose) => (
                        <option key={purpose} value={purpose}>
                          {purpose}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="scamDescription" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Scam Description <span className="text-rose-600">*</span>
              </label>
              <textarea
                id="scamDescription"
                rows={5}
                required
                value={scamDescription}
                onChange={(e) => setScamDescription(e.target.value)}
                placeholder="Describe how the recruiter contacted you, what was promised, and any fee or credential requests..."
                className={inputClass}
              />
            </div>

            {/* Colourful Dashed Upload Dropzone */}
            <div className="pt-5 border-t border-indigo-100">
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Supporting Evidence (Optional — up to 4 files)
              </label>
              <p className="text-xs text-slate-500 mb-3">
                Upload JPG, JPEG, PNG, or PDF files (max 5 MB each). Files are stored privately and never executed.
              </p>

              <label
                htmlFor="evidenceInput"
                className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-purple-300 bg-gradient-to-br from-blue-50/90 via-purple-50/70 to-cyan-50/80 px-6 py-8 cursor-pointer hover:border-cyan-500 hover:from-cyan-50 hover:to-purple-50 transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white shadow-md mb-3">
                  <Upload className="w-6 h-6" aria-hidden="true" />
                </div>
                <span className="text-sm font-bold text-[#0b1638]">
                  Click to choose screenshots or PDF documents
                </span>
                <span className="text-xs text-purple-700 font-medium mt-1 tabular-nums">
                  {files.length} / {MAX_FILES} selected
                </span>
                <input
                  id="evidenceInput"
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onChange={handleFileSelect}
                  disabled={files.length >= MAX_FILES}
                  className="sr-only"
                />
              </label>

              {files.length > 0 && (
                <ul className="mt-4 divide-y divide-indigo-100 border border-indigo-200 rounded-xl bg-white overflow-hidden">
                  {files.map((file, idx) => (
                    <li
                      key={`${file.name}-${idx}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-purple-600 shrink-0" aria-hidden="true" />
                        <span className="truncate font-medium text-slate-800">{file.name}</span>
                        <span className="text-xs text-slate-500 tabular-nums shrink-0">
                          {(file.size / 1024).toFixed(0)} KB
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="p-1 text-slate-400 hover:text-rose-700 transition-colors"
                        aria-label={`Remove ${file.name}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs text-slate-600">
                Your submission starts in <strong>Pending</strong> status until reviewed by an administrator.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="btn-gradient-orange inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm font-semibold text-white rounded-xl disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldAlert className="w-4 h-4" />
                )}
                Submit Report
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
