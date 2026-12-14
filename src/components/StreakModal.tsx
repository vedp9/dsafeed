import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Flame, X, Calendar as CalendarIcon, Zap, ShieldAlert, Sparkles } from 'lucide-react';
import { REFILL_COST, daysBetween, shiftDateKey } from '../lib/progress';

interface StreakModalProps {
  isOpen: boolean;
  onClose: () => void;
  streakDays: number;
  lastActiveDate: string;
  xp: number;
  onRefillStreak: () => void;
  today: string; // learner's local YYYY-MM-DD
}

export const StreakModal: React.FC<StreakModalProps> = ({
  isOpen,
  onClose,
  streakDays,
  lastActiveDate,
  xp,
  onRefillStreak,
  today
}) => {
  if (!isOpen) return null;

  const canAffordRefill = xp >= REFILL_COST;

  // A refill restores a streak that broke by missing one or more days.
  const gapDays = lastActiveDate ? daysBetween(lastActiveDate, today) : 0;
  const isStreakBroken = gapDays > 1 && streakDays > 0;
  const canRefill = isStreakBroken && canAffordRefill;

  // 28-day calendar, computed on calendar-day keys in the learner's time zone.
  const generateCalendar = () => {
    const days = [];
    for (let i = 27; i >= 0; i--) {
      const key = shiftDateKey(today, -i);
      const [y, m, d] = key.split('-').map(Number);
      const diffFromLastActive = lastActiveDate ? daysBetween(key, lastActiveDate) : -1;
      days.push({
        date: new Date(y, m - 1, d),
        // On or before the last active day, and within the streak window
        isActive: diffFromLastActive >= 0 && diffFromLastActive < streakDays,
        isToday: i === 0,
        isBroken: isStreakBroken && i === 0
      });
    }
    return days;
  };

  const calendarDays = generateCalendar();
  const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101B3D]/60 backdrop-blur-md animate-in fade-in duration-200">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-sm bg-white border border-[#EAEAEA] rounded-[2rem] p-6 shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-black text-[#101B3D] flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-[#3478E5]" />
              Streak Calendar
            </h2>
            <button
              onClick={onClose}
              className="p-2 rounded-full text-[#8C8C8C] hover:text-[#101B3D] hover:bg-[#F5F5F0] transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Streak Status */}
          <div className="bg-[#FFF1F0] rounded-2xl p-5 flex items-center justify-between mb-6 border border-[#F26B5B]/20">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-[#F26B5B]">
                <Flame className="w-7 h-7" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#F26B5B] uppercase tracking-wider">Current Streak</p>
                <p className="text-2xl font-black text-[#101B3D] leading-none">{streakDays} Days</p>
              </div>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="mb-8">
            {/* Day Headers */}
            <div className="grid grid-cols-7 gap-2 mb-2">
              {dayNames.map((day, idx) => (
                <div key={idx} className="text-center text-[10px] font-bold text-[#8C8C8C]">
                  {day}
                </div>
              ))}
            </div>
            
            {/* Days */}
            <div className="grid grid-cols-7 gap-2">
              {/* Add empty slots for the first week to align with Sunday */}
              {Array.from({ length: calendarDays[0].date.getDay() }).map((_, idx) => (
                <div key={`empty-${idx}`} className="w-8 h-8" />
              ))}
              
              {calendarDays.map((day, idx) => (
                <div
                  key={idx}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold transition-all ${
                    day.isBroken
                      ? 'bg-[#F26B5B] text-white animate-pulse'
                      : day.isActive
                      ? 'bg-[#F5C94A] text-white shadow-sm'
                      : day.isToday
                      ? 'bg-white border-2 border-[#EAEAEA] text-[#101B3D]'
                      : 'bg-[#F5F5F0] text-[#8C8C8C]'
                  }`}
                >
                  {day.isActive ? <Flame className="w-4 h-4" /> : day.date.getDate()}
                </div>
              ))}
            </div>
          </div>

          {/* XP Refill Section */}
          <div className="border-t border-[#EAEAEA] pt-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-[#EEF4FF] rounded-lg text-[#3478E5]">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-black text-[#101B3D]">Streak Freeze</h4>
                <p className="text-xs text-[#8C8C8C] font-medium mt-0.5 leading-relaxed">
                  Missed a day? Spend {REFILL_COST} XP to restore your streak and keep the fire burning!
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                if (canRefill) onRefillStreak();
              }}
              disabled={!canRefill}
              className={`w-full py-3.5 rounded-xl text-sm font-black flex items-center justify-center gap-2 transition active:scale-95 ${
                canRefill
                  ? 'bg-[#101B3D] hover:bg-[#111111] text-white shadow-md'
                  : 'bg-[#EAEAEA] text-[#8C8C8C] cursor-not-allowed'
              }`}
            >
              <Zap className="w-4 h-4" />
              Buy Refill for {REFILL_COST} XP
            </button>
            
            {isStreakBroken && !canAffordRefill && (
              <p className="text-[10px] font-bold text-center text-[#F26B5B]">
                You need {REFILL_COST - xp} more XP to buy a refill.
              </p>
            )}
          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
};
