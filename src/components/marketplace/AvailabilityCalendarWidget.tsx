import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { ChevronLeft, ChevronRight, AlertCircle, Calendar as CalendarIcon } from 'lucide-react';

interface AvailabilityCalendarWidgetProps {
  slug: string;
  roomTypeId: string;
  roomName?: string;
  checkIn: string;
  checkOut: string;
  onSelectDates: (checkIn: string, checkOut: string) => void;
}

export const AvailabilityCalendarWidget: React.FC<AvailabilityCalendarWidgetProps> = ({
  slug,
  roomTypeId,
  roomName,
  checkIn,
  checkOut,
  onSelectDates,
}) => {
  const [currentMonthDate, setCurrentMonthDate] = useState<Date>(() => {
    const initial = checkIn ? new Date(checkIn) : new Date();
    return new Date(initial.getFullYear(), initial.getMonth(), 1);
  });
  const [unavailableDates, setUnavailableDates] = useState<Set<string>>(new Set());
  const [bookedRanges, setBookedRanges] = useState<Array<{ checkIn: string; checkOut: string; status?: string }>>([]);
  const [totalUnits, setTotalUnits] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectionWarning, setSelectionWarning] = useState<string | null>(null);

  // In-progress date selection click (first click = checkIn, second click = checkOut)
  const [selectingCheckIn, setSelectingCheckIn] = useState<string | null>(null);
  const [hoverDate, setHoverDate] = useState<string | null>(null);

  useEffect(() => {
    if (!slug || !roomTypeId) return;

    let isMounted = true;
    setIsLoading(true);

    const fetchAvailability = async () => {
      try {
        const res = await api.get(`/marketplace/properties/${slug}/availability`, {
          params: { roomTypeId, days: 120 },
        });

        if (isMounted) {
          const data = res.data?.data;
          const unavail = new Set<string>(data?.unavailableDates || []);
          setUnavailableDates(unavail);
          setBookedRanges(data?.bookedRanges || []);
          if (data?.totalUnits) setTotalUnits(data.totalUnits);
        }
      } catch (err) {
        console.warn('Failed to fetch availability calendar:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchAvailability();

    return () => {
      isMounted = false;
    };
  }, [slug, roomTypeId]);

  const handlePrevMonth = () => {
    setCurrentMonthDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonthDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleDateClick = (dateStr: string) => {
    setSelectionWarning(null);

    // If date is completely booked / unavailable
    if (unavailableDates.has(dateStr)) {
      setSelectionWarning(`Date ${dateStr} is already fully booked. Please choose another date.`);
      return;
    }

    // If starting a new range
    if (!selectingCheckIn || (selectingCheckIn && dateStr <= selectingCheckIn)) {
      setSelectingCheckIn(dateStr);
    } else {
      // Completing the range: selectingCheckIn -> dateStr
      // Check if ANY date in [selectingCheckIn, dateStr) is unavailable
      const startDate = new Date(selectingCheckIn);
      const endDate = new Date(dateStr);
      let hasBookedNight = false;
      let blockedNightStr = '';

      const testDate = new Date(startDate);
      while (testDate < endDate) {
        const testStr = testDate.toISOString().split('T')[0];
        if (unavailableDates.has(testStr)) {
          hasBookedNight = true;
          blockedNightStr = testStr;
          break;
        }
        testDate.setDate(testDate.getDate() + 1);
      }

      if (hasBookedNight) {
        setSelectionWarning(
          `Your selected range includes ${blockedNightStr}, which is already booked by another guest. Please adjust your dates.`
        );
        return;
      }

      onSelectDates(selectingCheckIn, dateStr);
      setSelectingCheckIn(null);
      setHoverDate(null);
    }
  };

  // Helper to build a calendar month view
  const renderMonth = (monthOffset: number) => {
    const monthObj = new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() + monthOffset, 1);
    const year = monthObj.getFullYear();
    const month = monthObj.getMonth();

    const monthName = monthObj.toLocaleString('default', { month: 'long', year: 'numeric' });

    // Days calculation
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const todayStr = new Date().toISOString().split('T')[0];

    const days = [];
    // Padding before 1st day of month
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(<div key={`pad-${i}`} className="h-9 w-9" />);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      // Format as YYYY-MM-DD in local time
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

      const isPast = dateStr < todayStr;
      const isUnavailable = unavailableDates.has(dateStr);

      const activeStart = selectingCheckIn || checkIn;
      const activeEnd = selectingCheckIn ? (hoverDate && hoverDate > selectingCheckIn ? hoverDate : selectingCheckIn) : checkOut;

      const isSelectedStart = dateStr === checkIn;
      const isSelectedEnd = dateStr === checkOut;
      const isInRange = activeStart && activeEnd && dateStr > activeStart && dateStr < activeEnd;
      const isTempStart = dateStr === selectingCheckIn;

      let cellStyle = 'hover:bg-emerald-50 text-slate-800 cursor-pointer';

      if (isPast) {
        cellStyle = 'text-slate-300 cursor-not-allowed';
      } else if (isUnavailable) {
        cellStyle = 'bg-rose-50 text-rose-400 font-semibold line-through decoration-rose-500 cursor-not-allowed hover:bg-rose-100/70';
      } else if (isSelectedStart || isSelectedEnd || isTempStart) {
        cellStyle = 'bg-emerald-800 text-white font-bold shadow-xs';
      } else if (isInRange) {
        cellStyle = 'bg-emerald-100/70 text-emerald-950 font-medium';
      }

      days.push(
        <button
          key={dateStr}
          type="button"
          disabled={isPast}
          onClick={() => handleDateClick(dateStr)}
          onMouseEnter={() => {
            if (selectingCheckIn && dateStr > selectingCheckIn && !isUnavailable) {
              setHoverDate(dateStr);
            }
          }}
          title={isUnavailable ? `Booked / Sold Out (${dateStr})` : isPast ? 'Past date' : `Available (${dateStr})`}
          className={`h-9 w-9 rounded-xl text-xs flex flex-col items-center justify-center transition-all duration-150 relative ${cellStyle}`}
        >
          <span>{d}</span>
          {isUnavailable && (
            <span className="w-1 h-1 rounded-full bg-rose-500 absolute bottom-1" />
          )}
        </button>
      );
    }

    return (
      <div className="space-y-3">
        <h4 className="text-center font-serif text-sm font-semibold text-slate-900">{monthName}</h4>
        <div className="grid grid-cols-7 gap-1 text-center">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
            <span key={day} className="text-[10px] font-mono font-medium text-slate-400 h-6 flex items-center justify-center">
              {day}
            </span>
          ))}
          {days}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-3xl border border-emerald-100/90 p-5 sm:p-6 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-emerald-800" />
            <h3 className="font-serif text-base font-semibold text-slate-900">
              Live Room Availability & Booked Dates
            </h3>
            {isLoading && (
              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-mono animate-pulse">
                Updating...
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Viewing real-time availability for <span className="font-semibold text-slate-800">{roomName || 'selected room'}</span> ({totalUnits} total unit{totalUnits > 1 ? 's' : ''})
          </p>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-1.5 rounded-full border border-slate-200 hover:border-emerald-300 text-slate-600 hover:text-emerald-900 transition-colors cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            className="p-1.5 rounded-full border border-slate-200 hover:border-emerald-300 text-slate-600 hover:text-emerald-900 transition-colors cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Booked Ranges Banner if any */}
      {bookedRanges.length > 0 && (
        <div className="bg-rose-50/80 border border-rose-200/80 rounded-2xl p-3.5 space-y-1 text-xs">
          <div className="flex items-center gap-2 text-rose-800 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Currently Reserved Dates:</span>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {bookedRanges.map((range, idx) => (
              <span
                key={idx}
                className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-mono text-[11px] font-medium"
              >
                🔒 {range.checkIn} → {range.checkOut}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Selection Warning Alert */}
      {selectionWarning && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-900 animate-in fade-in duration-150">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{selectionWarning}</span>
        </div>
      )}

      {/* 2-Month Calendar Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {renderMonth(0)}
        <div className="hidden md:block">{renderMonth(1)}</div>
      </div>

      {/* Calendar Legend & Selection Instructions */}
      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-4 text-slate-600 flex-wrap">
          <div className="flex items-center gap-1.5">
            <div className="w-3.5 h-3.5 rounded bg-emerald-800 text-white font-bold flex items-center justify-center text-[8px]" />
            <span>Selected</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3.5 h-3.5 rounded bg-rose-100 border border-rose-200 line-through text-[8px] text-rose-500 flex items-center justify-center">
              15
            </div>
            <span className="font-semibold text-rose-700">Booked / Sold Out</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3.5 h-3.5 rounded bg-slate-100 border border-slate-200" />
            <span>Available</span>
          </div>
        </div>

        <div className="text-[11px] text-slate-500 font-medium">
          {selectingCheckIn ? (
            <span className="text-emerald-800 font-semibold animate-pulse">
              Click checkout date to complete your selection
            </span>
          ) : (
            <span>Click any available date to set check-in</span>
          )}
        </div>
      </div>
    </div>
  );
};
