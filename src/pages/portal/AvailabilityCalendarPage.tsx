import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  AlertCircle,
  X,
} from 'lucide-react';

interface PropertyItem {
  _id: string;
  name: string;
  address: { city: string };
}

interface RoomMatrixRow {
  roomTypeId: string;
  roomTypeName: string;
  category: string;
  basePricePerNight: number;
  totalUnits: number;
  dates: Array<{
    date: string;
    totalUnits: number;
    bookedUnits: number;
    blockedUnits: number;
    availableUnits: number;
    isClosed: boolean;
    rateOverride?: number;
  }>;
}

export const AvailabilityCalendarPage: React.FC = () => {
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('');
  const [startDate, setStartDate] = useState<Date>(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });

  const [matrix, setMatrix] = useState<RoomMatrixRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cell editing modal
  const [selectedCell, setSelectedCell] = useState<{
    roomTypeId: string;
    roomTypeName: string;
    date: string;
    totalUnits: number;
    bookedUnits: number;
    blockedUnits: number;
    availableUnits: number;
    isClosed: boolean;
    rateOverride?: number;
  } | null>(null);

  const [editBlockedUnits, setEditBlockedUnits] = useState<number>(0);
  const [editRateOverride, setEditRateOverride] = useState<number | ''>('');
  const [editIsClosed, setEditIsClosed] = useState(false);
  const [savingCell, setSavingCell] = useState(false);

  // Load properties on mount
  useEffect(() => {
    const fetchProps = async () => {
      try {
        const res = await api.get('/portal/properties');
        const list = res.data.data.properties || [];
        setProperties(list);
        if (list.length > 0) {
          setSelectedPropertyId(list[0]._id);
        }
      } catch (err: any) {
        console.error('Failed to load properties', err);
      }
    };
    fetchProps();
  }, []);

  // Fetch availability calendar
  const fetchCalendar = async () => {
    if (!selectedPropertyId) return;
    setLoading(true);
    setError(null);
    try {
      const startStr = startDate.toISOString().split('T')[0];
      const endDate = new Date(startDate.getTime() + 14 * 86400000);
      const endStr = endDate.toISOString().split('T')[0];

      const res = await api.get(`/portal/availability/${selectedPropertyId}`, {
        params: { startDate: startStr, endDate: endStr },
      });

      setMatrix(res.data.data.matrix || []);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to load availability calendar');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalendar();
  }, [selectedPropertyId, startDate]);

  // Date Navigation
  const handlePrevDays = () => {
    setStartDate(new Date(startDate.getTime() - 14 * 86400000));
  };

  const handleNextDays = () => {
    setStartDate(new Date(startDate.getTime() + 14 * 86400000));
  };

  const handleToday = () => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    setStartDate(d);
  };

  // Cell Click -> Open Modal
  const handleCellClick = (room: RoomMatrixRow, d: RoomMatrixRow['dates'][0]) => {
    setSelectedCell({
      roomTypeId: room.roomTypeId,
      roomTypeName: room.roomTypeName,
      ...d,
    });
    setEditBlockedUnits(d.blockedUnits || 0);
    setEditRateOverride(d.rateOverride !== undefined ? d.rateOverride : '');
    setEditIsClosed(d.isClosed || false);
  };

  // Save Cell Updates
  const handleSaveCell = async () => {
    if (!selectedCell) return;
    setSavingCell(true);
    try {
      await api.patch(`/portal/availability/${selectedPropertyId}/${selectedCell.roomTypeId}`, {
        dates: [
          {
            date: selectedCell.date,
            blockedUnits: editBlockedUnits,
            rateOverride: typeof editRateOverride === 'number' && editRateOverride > 0 ? editRateOverride : null,
            isClosed: editIsClosed,
          },
        ],
      });

      setSelectedCell(null);
      fetchCalendar();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to update availability');
    } finally {
      setSavingCell(false);
    }
  };

  const datesHeader = matrix.length > 0 ? matrix[0].dates.map((d) => d.date) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-800 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            Inventory Tape Chart
          </span>
          <h1 className="text-2xl font-serif font-bold text-slate-900 mt-1">Room Availability & Rates</h1>
          <p className="text-xs text-slate-500">
            View live occupancy, block rooms for maintenance, or adjust date-specific rates.
          </p>
        </div>

        {/* Property Selector & Nav Buttons */}
        <div className="flex items-center space-x-2">
          <select
            value={selectedPropertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl outline-none"
          >
            {properties.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} ({p.address.city})
              </option>
            ))}
          </select>

          <button
            onClick={handleToday}
            className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            Today
          </button>

          <div className="flex items-center space-x-1 border border-slate-200 rounded-xl bg-white p-0.5">
            <button
              onClick={handlePrevDays}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 transition cursor-pointer"
              title="Previous 14 Days"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleNextDays}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 transition cursor-pointer"
              title="Next 14 Days"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Tape Chart Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-24 text-center text-xs text-slate-400">Loading availability matrix...</div>
        ) : error ? (
          <div className="p-8 text-center text-xs text-rose-600 space-y-2">
            <AlertCircle className="w-6 h-6 mx-auto text-rose-500" />
            <p>{error}</p>
          </div>
        ) : matrix.length === 0 ? (
          <div className="py-20 text-center text-xs text-slate-400">
            No active room types found for this property.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-center border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] font-mono">
                  <th className="py-3 px-4 text-left font-sans font-semibold text-slate-700 min-w-48 sticky left-0 bg-slate-50 z-10 border-r border-slate-200">
                    Room Type
                  </th>
                  {datesHeader.map((dStr) => {
                    const d = new Date(dStr);
                    const isWeekend = d.getDay() === 0 || d.getDay() === 6; // Sat, Sun
                    const isToday = new Date().toISOString().split('T')[0] === dStr;

                    return (
                      <th
                        key={dStr}
                        className={`py-2 px-2.5 min-w-16 border-r border-slate-200 ${
                          isToday
                            ? 'bg-emerald-50/80 text-emerald-900 font-bold'
                            : isWeekend
                            ? 'bg-slate-100/50 text-slate-800'
                            : 'text-slate-600'
                        }`}
                      >
                        <div className="text-[10px] uppercase">
                          {d.toLocaleDateString('en-US', { weekday: 'short' })}
                        </div>
                        <div className="text-xs font-bold font-sans">
                          {d.toLocaleDateString('en-US', { day: 'numeric', month: 'numeric' })}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {matrix.map((room) => (
                  <tr key={room.roomTypeId} className="hover:bg-slate-50/30 transition">
                    {/* Room Info Sticky Column */}
                    <td className="py-3 px-4 text-left sticky left-0 bg-white z-10 border-r border-slate-200 shadow-xs">
                      <div className="font-semibold text-slate-900 text-sm">{room.roomTypeName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {room.category} · {room.totalUnits} units · Base: PKR {room.basePricePerNight.toLocaleString()}
                      </div>
                    </td>

                    {/* Date Availability Cells */}
                    {room.dates.map((d) => {
                      const occupancyPct =
                        d.totalUnits > 0 ? Math.round((d.bookedUnits / d.totalUnits) * 100) : 0;

                      let cellBg = 'bg-white hover:bg-slate-50';
                      let badgeColor = 'text-emerald-700 bg-emerald-50 border-emerald-200';

                      if (d.isClosed) {
                        cellBg = 'bg-slate-100 text-slate-400';
                        badgeColor = 'text-slate-500 bg-slate-200 border-slate-300';
                      } else if (d.availableUnits === 0) {
                        cellBg = 'bg-rose-50/40 text-rose-800';
                        badgeColor = 'text-rose-700 bg-rose-50 border-rose-200';
                      } else if (occupancyPct >= 75) {
                        cellBg = 'bg-amber-50/30 text-amber-800';
                        badgeColor = 'text-amber-800 bg-amber-50 border-amber-200';
                      }

                      return (
                        <td
                          key={d.date}
                          onClick={() => handleCellClick(room, d)}
                          className={`py-2 px-1 border-r border-slate-200 cursor-pointer transition select-none ${cellBg}`}
                        >
                          <div className="flex flex-col items-center justify-center space-y-0.5">
                            {d.isClosed ? (
                              <span className="flex items-center space-x-0.5 text-[10px] font-mono text-slate-500">
                                <Lock className="w-2.5 h-2.5" />
                                <span>Closed</span>
                              </span>
                            ) : (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold border ${badgeColor}`}
                              >
                                {d.availableUnits} / {d.totalUnits}
                              </span>
                            )}

                            {/* Blocked indicator */}
                            {Boolean(d.blockedUnits && d.blockedUnits > 0) && (
                              <span className="text-[9px] text-amber-600 font-mono">
                                {d.blockedUnits} blk
                              </span>
                            )}

                            {/* Rate override indicator */}
                            {Boolean(d.rateOverride && d.rateOverride > 0) && (
                              <span className="text-[9px] font-mono font-semibold text-emerald-800">
                                PKR {d.rateOverride?.toLocaleString()}
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 bg-slate-50 p-4 rounded-xl border border-slate-200">
        <span className="font-semibold text-slate-700">Tape Chart Legend:</span>
        <div className="flex items-center space-x-1.5">
          <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300" />
          <span>Available Units</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-3 h-3 rounded bg-amber-100 border border-amber-300" />
          <span>High Occupancy (&gt;75%)</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-3 h-3 rounded bg-rose-100 border border-rose-300" />
          <span>Sold Out</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-3 h-3 rounded bg-slate-200 border border-slate-300" />
          <span>Closed / Blackout</span>
        </div>
        <span className="ml-auto text-slate-400">Click any date cell to block units or override prices.</span>
      </div>

      {/* Quick Edit Cell Dialog */}
      {selectedCell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{selectedCell.roomTypeName}</h3>
                <p className="text-xs text-slate-400 font-mono">
                  Date: {new Date(selectedCell.date).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
              </div>
              <button
                onClick={() => setSelectedCell(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl flex justify-between text-slate-600 font-mono">
                <span>Booked: {selectedCell.bookedUnits}</span>
                <span>Available: {selectedCell.availableUnits}</span>
                <span>Total: {selectedCell.totalUnits}</span>
              </div>

              {/* Block units */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Blocked Units (Maintenance / VIP Hold)
                </label>
                <input
                  type="number"
                  min="0"
                  max={selectedCell.totalUnits - selectedCell.bookedUnits}
                  value={editBlockedUnits}
                  onChange={(e) => setEditBlockedUnits(parseInt(e.target.value, 10) || 0)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none font-mono"
                />
              </div>

              {/* Rate Override */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Nightly Price Override (PKR)
                </label>
                <input
                  type="number"
                  placeholder="Leave empty to use base rate"
                  value={editRateOverride}
                  onChange={(e) => setEditRateOverride(e.target.value === '' ? '' : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none font-mono"
                />
              </div>

              {/* Closed Date Toggle */}
              <div className="pt-2">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editIsClosed}
                    onChange={(e) => setEditIsClosed(e.target.checked)}
                    className="rounded text-emerald-800 focus:ring-emerald-600"
                  />
                  <span className="text-xs font-medium text-slate-700">
                    Close sales for this date (Blackout)
                  </span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedCell(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingCell}
                onClick={handleSaveCell}
                className="px-5 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                {savingCell ? 'Saving...' : 'Apply Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
