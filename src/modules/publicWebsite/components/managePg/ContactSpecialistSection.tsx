import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";

export const ContactSpecialistSection: React.FC = () => {
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [pgName, setPgName] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || mobile.trim().length !== 10) return;
    setSubmitted(true);
  };

  return (
    <section id="contact" className="scroll-mt-20 py-12 sm:py-20 bg-[#F5F1E8] border-b border-[#D9DED7]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-xl mx-auto mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-4xl font-black text-[#17251D] tracking-tight font-display">
            Talk to Our Team
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Have questions about Residoz or need help getting started? We're here to help.
          </p>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 items-start">
          
          {/* Left: Direct Channels */}
          <div className="space-y-3.5 sm:space-y-4">
            {/* WhatsApp */}
            <a
              href="https://wa.me/919876543210?text=Hi%20Residoz,%20I%20have%20questions%20about%20PG%20management%20software"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3.5 sm:gap-4 p-3.5 sm:p-4 rounded-2xl bg-white border border-[#D9DED7] hover:border-[#28513D]/40 transition-colors group"
            >
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#25D366] text-white flex items-center justify-center shrink-0">
                <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.414-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#17251D]">WhatsApp</div>
                <div className="text-xs text-slate-500 mt-0.5 truncate">Chat with our team directly</div>
              </div>
            </a>

            {/* Phone */}
            <a
              href="tel:+919876543210"
              className="flex items-center gap-3.5 sm:gap-4 p-3.5 sm:p-4 rounded-2xl bg-white border border-[#D9DED7] hover:border-[#28513D]/40 transition-colors group"
            >
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-[#0284C7] to-[#0369A1] text-white flex items-center justify-center shrink-0">
                <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                  <path d="M6.62 10.79a15.053 15.053 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.24 1.02l-2.21 2.2z" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#17251D]">+91 98765 43210</div>
                <div className="text-xs text-slate-500 mt-0.5 truncate">Mon – Sat, 9:00 AM – 8:00 PM</div>
              </div>
            </a>

            {/* Email */}
            <a
              href="mailto:support@residoz.com"
              className="flex items-center gap-3.5 sm:gap-4 p-3.5 sm:p-4 rounded-2xl bg-white border border-[#D9DED7] hover:border-[#28513D]/40 transition-colors group"
            >
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                <svg className="w-6 h-6 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M2 19.5h4.5v-9L2 7v12.5z" />
                  <path fill="#34A853" d="M17.5 19.5H22V7l-4.5 3.5v9z" />
                  <path fill="#EA4335" d="M17.5 10.5 12 6.5l-5.5 4V4.5l5.5-3 5.5 3v6z" />
                  <path fill="#FBBC05" d="M2 7l10 7.5L22 7l-2-1.5L12 11 4 5.5 2 7z" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#17251D] truncate">support@residoz.com</div>
                <div className="text-xs text-slate-500 mt-0.5 truncate">Send us an email anytime</div>
              </div>
            </a>
          </div>

          {/* Right: Clean Callback Form */}
          <div className="bg-white rounded-3xl p-5 sm:p-7 border border-[#D9DED7] shadow-sm">
            {!submitted ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="text-lg font-bold text-[#17251D] font-display">
                  Request a Callback
                </h3>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] bg-[#F5F1E8]/40 text-base sm:text-sm text-[#17251D] focus:bg-white focus:border-[#28513D] focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-xs font-bold text-slate-500">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
                      placeholder="10-digit number"
                      className="w-full pl-11 pr-3.5 py-2.5 rounded-xl border border-[#D9DED7] bg-[#F5F1E8]/40 text-base sm:text-sm text-[#17251D] focus:bg-white focus:border-[#28513D] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    PG Name & City
                  </label>
                  <input
                    type="text"
                    value={pgName}
                    onChange={(e) => setPgName(e.target.value)}
                    placeholder="e.g. Balaji PG, Pune"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] bg-[#F5F1E8]/40 text-base sm:text-sm text-[#17251D] focus:bg-white focus:border-[#28513D] focus:outline-none transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 min-h-[46px] px-5 rounded-full text-xs sm:text-sm font-bold text-white bg-[#28513D] hover:bg-[#19382A] transition-colors cursor-pointer mt-2"
                >
                  Request Callback
                </button>
              </form>
            ) : (
              <div className="py-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#EAF3EE] text-[#28513D] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h4 className="text-lg font-bold text-[#17251D]">
                  Thank you, {fullName}!
                </h4>
                <p className="text-xs text-slate-600 max-w-xs mx-auto">
                  We have received your details and will call you back on +91 {mobile} shortly.
                </p>
              </div>
            )}
          </div>

        </div>

      </div>
    </section>
  );
};

export default ContactSpecialistSection;
