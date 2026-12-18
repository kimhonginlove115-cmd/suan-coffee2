import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { AppLang, Member, ShopSettings } from '../types';
import { LoyaltyStampCard } from './LoyaltyStampCard';

interface MemberCardModalProps {
  lang: AppLang;
  isOpen: boolean;
  member: Member | null;
  shopSettings: ShopSettings;
  botUsername?: string;
  authToken?: string | null;
  onClose: () => void;
  onOpenAuth: () => void;
  onOrderNow: () => void;
  onUpdateCardStyle?: (prefs: { cardTemplateId: string; cardCharacterId?: string }) => void;
  onToast: (msg: string) => void;
}

export const MemberCardModal: React.FC<MemberCardModalProps> = ({
  lang,
  isOpen,
  member,
  shopSettings,
  botUsername,
  authToken,
  onClose,
  onOpenAuth,
  onOrderNow,
  onUpdateCardStyle,
  onToast,
}) => {
  const isEn = lang === 'en';
  const reqPts = Math.max(1, Number(shopSettings.loyaltyRewardPoints) || 10);
  const rewardUsd = Math.max(0.25, Number(shopSettings.loyaltyRewardAmountUsd) || 2.5);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ y: 36, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-[#F8F8F6] w-full max-w-lg md:max-w-2xl rounded-t-3xl sm:rounded-3xl p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] overflow-y-auto shadow-2xl max-h-[92dvh] space-y-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display-serif font-bold text-xl sm:text-2xl text-slate-900 leading-tight">
                  {isEn ? 'Member Cup Card' : 'កាតសន្សំកែវសមាជិក'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {isEn
                    ? `Collect ${reqPts} cups · Redeem $${rewardUsd.toFixed(2)} toward your next drink`
                    : `សន្សំគ្រប់ ${reqPts} កែវ · ប្តូរកាត់ទឹកប្រាក់ $${rewardUsd.toFixed(2)} ពេលទូទាត់`}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={isEn ? 'Close' : 'បិទ'}
                className="min-h-[42px] min-w-[42px] flex items-center justify-center bg-white border border-stone-200 rounded-full hover:bg-stone-100 text-slate-700 shrink-0 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <LoyaltyStampCard
              lang={lang}
              member={member}
              shopSettings={shopSettings}
              botUsername={botUsername}
              authToken={authToken}
              onOrderNow={onOrderNow}
              onOpenAuth={onOpenAuth}
              onUpdateCardStyle={onUpdateCardStyle}
              onToast={onToast}
            />

            {/* Clean Editorial Guide (1 col mobile, 3-col strip on PC) */}
            <div className="border-t border-stone-200/90 pt-4 space-y-2.5">
              <p className="text-xs font-semibold text-slate-900">
                {isEn ? 'Membership Privileges' : 'របៀបសន្សំ និងប្រើប្រាស់កាត'}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 md:gap-4 text-xs text-slate-600">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono-num text-[11px] font-semibold text-[#0D4A3E] shrink-0">
                    01.
                  </span>
                  <p className="leading-relaxed">
                    {isEn
                      ? 'Every cup or drink ordered automatically records 1 stamp on your card.'
                      : 'រាល់ការកម្ម៉ង់ភេសជ្ជៈ ១ កែវ ប្រព័ន្ធនឹងកត់ត្រាថែម ១ កែវដោយស្វ័យប្រវត្តិ។'}
                  </p>
                </div>
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono-num text-[11px] font-semibold text-[#0D4A3E] shrink-0">
                    02.
                  </span>
                  <p className="leading-relaxed">
                    {isEn
                      ? `At ${reqPts} cups, apply your card directly inside the Cart to deduct $${rewardUsd.toFixed(2)}.`
                      : `ពេលគ្រប់ ${reqPts} កែវ អាចចុចប្រើកាតនៅក្នុងកន្ត្រកពេលទូទាត់ ដើម្បីកាត់ $${rewardUsd.toFixed(2)}។`}
                  </p>
                </div>
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono-num text-[11px] font-semibold text-[#0D4A3E] shrink-0">
                    03.
                  </span>
                  <p className="leading-relaxed">
                    {isEn
                      ? 'Send /card in our Telegram Bot anytime to view your live stamp card & QR.'
                      : 'វាយពាក្យ /card ក្នុង Telegram Bot ហាងដើម្បីមើលកាត & QR សន្សំពិន្ទុបានគ្រប់ពេល។'}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
