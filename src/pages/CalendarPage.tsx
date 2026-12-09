import {
  BellPlus,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  Edit3,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Badge, Field, inputCls, selectCls } from '../components/FormFields';
import { Modal } from '../components/Modal';
import { useFinance } from '../context/FinanceContext';
import type { CalendarEventType, CustomReminder, ReminderCategory } from '../types/finance';
import {
  buildCalendarEvents,
  daysUntil,
  formatDate,
  formatINR,
  generateICS,
  getDueStatusMeta,
  toISODate,
} from '../utils/formatters';

type AgendaFilter = 'next30' | 'next90' | 'overdue' | 'all';

const EVENT_COLORS: Record<CalendarEventType, string> = {
  'Policy Renewal': 'bg-amber-500',
  'Policy Maturity': 'bg-emerald-600',
  'FD / Account Maturity': 'bg-teal-600',
  'Loan EMI': 'bg-indigo-500',
  'Custom Reminder': 'bg-sky-500',
};

const EMPTY_REMINDER: Omit<CustomReminder, 'id'> = {
  title: '',
  date: toISODate(new Date()),
  category: 'Renewal',
  recurring: 'None',
  completed: false,
  notes: '',
};

export const CalendarPage: React.FC = () => {
  const {
    data,
    hideSensitive,
    upsertReminder,
    toggleReminderCompleted,
    deleteReminder,
  } = useFinance();

  const [today] = useState(() => new Date());
  const [viewYear, setViewYear] = useState(() => today.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => today.getMonth()); // 0-11
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [agendaFilter, setAgendaFilter] = useState<AgendaFilter>('next30');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReminderId, setEditingReminderId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState<Omit<CustomReminder, 'id'>>(EMPTY_REMINDER);

  const allEvents = useMemo(() => buildCalendarEvents(data, 12), [data]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, typeof allEvents>();
    for (const ev of allEvents) {
      const list = map.get(ev.date) || [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [allEvents]);

  const monthGrid = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDay.getDay(); // 0=Sun
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: { dateStr: string | null; dayNum: number | null }[] = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ dateStr: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = toISODate(new Date(viewYear, viewMonth, d));
      cells.push({ dateStr, dayNum: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const agendaEvents = useMemo(() => {
    if (selectedDate) {
      return eventsByDate.get(selectedDate) || [];
    }
    return allEvents.filter((ev) => {
      const d = daysUntil(ev.date);
      if (d === null) return false;
      switch (agendaFilter) {
        case 'overdue':
          return d < 0 && !ev.completed;
        case 'next30':
          return d >= 0 && d <= 30;
        case 'next90':
          return d >= 0 && d <= 90;
        case 'all':
        default:
          return true;
      }
    });
  }, [allEvents, agendaFilter, selectedDate, eventsByDate]);

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleExportICS = () => {
    const ics = generateICS(allEvents.filter((e) => !e.completed));
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `family-financial-reminders-${toISODate(new Date())}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const todayStr = toISODate(today);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Renewal Calendar &amp; Reminders
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Unified schedule of insurance due dates, FD/policy maturities, monthly EMIs, and custom reminders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportICS}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700"
          >
            <Download className="w-4 h-4" />
            Export .ICS
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingReminderId(undefined);
              setForm({
                ...EMPTY_REMINDER,
                date: selectedDate || toISODate(new Date()),
              });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-xs"
          >
            <BellPlus className="w-4 h-4" />
            Add Reminder
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 bg-white rounded-2xl border border-slate-200/90 px-4 py-3">
        {(Object.keys(EVENT_COLORS) as CalendarEventType[]).map((type) => (
          <span key={type} className="inline-flex items-center gap-1.5 font-medium">
            <span className={`h-2.5 w-2.5 rounded-full ${EVENT_COLORS[type]}`} />
            {type}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Monthly Calendar Grid */}
        <div className="xl:col-span-7 rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-emerald-700" />
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setViewYear(today.getFullYear());
                  setViewMonth(today.getMonth());
                  setSelectedDate(null);
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Today
              </button>
              <button
                type="button"
                onClick={prevMonth}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400 uppercase mb-1.5">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {monthGrid.map((cell, idx) => {
              if (!cell.dateStr || cell.dayNum === null) {
                return <div key={`empty-${idx}`} className="h-16 sm:h-20 rounded-xl bg-slate-50/40" />;
              }
              const dayEvents = eventsByDate.get(cell.dateStr) || [];
              const isToday = cell.dateStr === todayStr;
              const isSelected = cell.dateStr === selectedDate;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() =>
                    setSelectedDate((prev) => (prev === cell.dateStr ? null : cell.dateStr))
                  }
                  className={`h-16 sm:h-20 rounded-xl border p-1.5 text-left flex flex-col justify-between transition-all ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-600/20'
                      : isToday
                        ? 'border-slate-900 bg-slate-50'
                        : 'border-slate-100 hover:border-slate-300 bg-white'
                  }`}
                >
                  <span
                    className={`text-xs font-semibold inline-flex items-center justify-center w-6 h-6 rounded-full ${
                      isToday ? 'bg-slate-900 text-white' : 'text-slate-700'
                    }`}
                  >
                    {cell.dayNum}
                  </span>

                  {dayEvents.length > 0 && (
                    <div className="space-y-0.5 overflow-hidden">
                      <div className="flex flex-wrap gap-1">
                        {dayEvents.slice(0, 4).map((ev) => (
                          <span
                            key={ev.id}
                            className={`h-2 w-2 rounded-full ${EVENT_COLORS[ev.type]}`}
                            title={ev.title}
                          />
                        ))}
                      </div>
                      <p className="hidden sm:block text-[10px] font-medium text-slate-600 truncate">
                        {dayEvents[0].title}
                      </p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Upcoming Agenda & Reminders */}
        <div className="xl:col-span-5 rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-bold text-slate-900">
              {selectedDate ? `Events on ${formatDate(selectedDate)}` : 'Upcoming Timeline'}
            </h2>
            {selectedDate && (
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                Clear date filter
              </button>
            )}
          </div>

          {!selectedDate && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3 border-b border-slate-100">
              {(
                [
                  { id: 'next30', label: 'Next 30d' },
                  { id: 'next90', label: 'Next 90d' },
                  { id: 'overdue', label: 'Overdue' },
                  { id: 'all', label: 'All' },
                ] as { id: AgendaFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setAgendaFilter(f.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                    agendaFilter === f.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex-1 overflow-y-auto max-h-[520px] space-y-2.5 pr-1">
            {agendaEvents.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-10">
                No renewals or reminders in this range.
              </p>
            ) : (
              agendaEvents.map((ev) => {
                const days = daysUntil(ev.date);
                const meta = getDueStatusMeta(days);
                const tone =
                  ev.completed
                    ? 'slate'
                    : meta.tone === 'danger'
                      ? 'rose'
                      : meta.tone === 'warning'
                        ? 'amber'
                        : 'emerald';

                return (
                  <div
                    key={ev.id}
                    className={`rounded-xl border p-3.5 flex items-start justify-between gap-3 ${
                      ev.completed
                        ? 'bg-slate-50 border-slate-100 opacity-70'
                        : 'bg-white border-slate-200/90'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {ev.type === 'Custom Reminder' ? (
                        <button
                          type="button"
                          onClick={() => toggleReminderCompleted(ev.sourceId)}
                          className="mt-0.5 text-slate-400 hover:text-emerald-700 shrink-0"
                          title="Toggle complete"
                        >
                          {ev.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                          ) : (
                            <Circle className="w-4 h-4" />
                          )}
                        </button>
                      ) : (
                        <span
                          className={`mt-1.5 h-2.5 w-2.5 rounded-full shrink-0 ${EVENT_COLORS[ev.type]}`}
                        />
                      )}

                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold text-slate-900 ${
                            ev.completed ? 'line-through' : ''
                          }`}
                        >
                          {ev.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">{ev.subtitle}</p>
                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                          <Badge tone={tone}>{ev.completed ? 'Done' : meta.label}</Badge>
                          <span className="text-[11px] text-slate-400">{formatDate(ev.date)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      {ev.amount !== undefined && (
                        <span className="text-xs font-bold text-slate-900 tabular-nums">
                          {formatINR(ev.amount, hideSensitive)}
                        </span>
                      )}
                      {ev.type === 'Custom Reminder' && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const rem = data.reminders.find((r) => r.id === ev.sourceId);
                              if (!rem) return;
                              const { id: _id, ...rest } = rem;
                              setEditingReminderId(rem.id);
                              setForm(rest);
                              setModalOpen(true);
                            }}
                            className="p-1 rounded text-slate-300 hover:text-slate-700"
                            title="Edit reminder"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteReminder(ev.sourceId)}
                            className="p-1 rounded text-slate-300 hover:text-rose-600"
                            title="Delete reminder"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Add / Edit Custom Reminder Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingReminderId ? 'Edit Financial Reminder' : 'Add Custom Financial Reminder'}
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            upsertReminder({ ...form, id: editingReminderId });
            setModalOpen(false);
          }}
          className="space-y-4"
        >
          <Field label="Reminder Title" required>
            <input
              required
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., File ITR, Renew Locker, Submit Life Certificate"
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Date" required>
              <input
                type="date"
                required
                className={inputCls}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </Field>
            <Field label="Category">
              <select
                className={selectCls}
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as ReminderCategory })
                }
              >
                <option value="Renewal">Renewal</option>
                <option value="Tax / Compliance">Tax / Compliance</option>
                <option value="Maturity">Maturity</option>
                <option value="Medical">Medical</option>
                <option value="Custom">Custom</option>
              </select>
            </Field>
          </div>
          <Field label="Recurrence">
            <select
              className={selectCls}
              value={form.recurring}
              onChange={(e) =>
                setForm({
                  ...form,
                  recurring: e.target.value as CustomReminder['recurring'],
                })
              }
            >
              <option value="None">One-time</option>
              <option value="Monthly">Monthly</option>
              <option value="Annual">Annual</option>
            </select>
          </Field>
          <Field label="Notes">
            <textarea
              rows={2}
              className={inputCls}
              value={form.notes || ''}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-700 text-white px-5 py-2 text-sm font-semibold"
            >
              Save Reminder
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
