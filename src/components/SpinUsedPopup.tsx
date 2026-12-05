import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, LoaderPinwheel, X } from "lucide-react";

interface SpinUsedPopupProps {
  isOpen: boolean;
  onClose: () => void;
  message?: string;
}

const SpinUsedPopup: React.FC<SpinUsedPopupProps> = ({
  isOpen,
  onClose,
  message,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.85, opacity: 0, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="border-2 bg-[#282828c2] dark:bg-[#0000002b] border-white/30 w-full max-w-sm rounded-[28px] p-6 shadow-2xl relative overflow-hidden text-white z-10 flex flex-col items-center text-center"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center border border-white/20 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-[#FFCA20]/15 border-2 border-[#FFCA20]/50 flex items-center justify-center mb-3">
                <LoaderPinwheel className="w-8 h-8 text-[#FFCA20] animate-spin" />
              </div>

              <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFCA20]/15 border border-[#FFCA20]/40 text-[#FFCA20] text-base font-semibold mb-2">
                Daily Spin Used
              </div>

              {/* <h3 className="text-base font-bold text-white mb-2">
                Already Done Today!
              </h3> */}

              <p className="text-sm text-white/80 leading-relaxed">
                {message ||
                  "You have already used today's Spin & Win. Come back tomorrow to win more exciting rewards!"}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full py-3 rounded-2xl bg-brand-gradient text-brand-black-100 font-semibold text-base border-2 border-white cursor-pointer active:scale-95 transition-all"
            >
              Got It
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default SpinUsedPopup;
