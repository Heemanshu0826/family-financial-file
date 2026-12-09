import {
  Edit3,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Badge, EmptyState, Field, inputCls, selectCls } from '../components/FormFields';
import { Modal } from '../components/Modal';
import { useFinance } from '../context/FinanceContext';
import type { ContactRole, EmergencyContact } from '../types/finance';

const ROLES: ('All' | ContactRole)[] = [
  'All',
  'Family Member',
  'Chartered Accountant (CA)',
  'Financial Advisor',
  'Lawyer',
  'Insurance Agent',
  'Bank RM',
  'Employer HR',
];

const EMPTY_CONTACT: Omit<EmergencyContact, 'id'> = {
  name: '',
  role: 'Family Member',
  organizationOrRelation: '',
  phone: '',
  email: '',
  city: '',
  priority: 'Primary',
  notes: '',
};

export const ContactsPage: React.FC = () => {
  const { data, upsertContact, deleteContact } = useFinance();
  const [roleFilter, setRoleFilter] = useState<'All' | ContactRole>('All');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState<Omit<EmergencyContact, 'id'>>(EMPTY_CONTACT);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.contacts
      .filter((c) => (roleFilter === 'All' ? true : c.role === roleFilter))
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.role.toLowerCase().includes(q) ||
          c.organizationOrRelation.toLowerCase().includes(q) ||
          c.notes?.toLowerCase().includes(q)
      )
      .sort((a, b) => (a.priority === b.priority ? 0 : a.priority === 'Primary' ? -1 : 1));
  }, [data.contacts, roleFilter, query]);

  const openAdd = () => {
    setEditingId(undefined);
    setForm({
      ...EMPTY_CONTACT,
      role: roleFilter === 'All' ? 'Family Member' : roleFilter,
    });
    setModalOpen(true);
  };

  const openEdit = (contact: EmergencyContact) => {
    setEditingId(contact.id);
    const { id: _id, ...rest } = contact;
    setForm(rest);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    upsertContact({ ...form, id: editingId });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Trusted Contacts Directory
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Financial advisor, CA, lawyer, insurance agents, employer HR, and family members.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-sm font-semibold shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Contact
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {ROLES.map((r) => {
            const count =
              r === 'All' ? data.contacts.length : data.contacts.filter((c) => c.role === r).length;
            const active = roleFilter === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {r} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, firm, role..."
            className={`${inputCls} pl-9`}
          />
        </div>
      </div>

      {/* Contacts Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<PhoneCall className="w-6 h-6" />}
          title="No contacts found"
          description="Add your Chartered Accountant, Financial Advisor, Lawyer, and trusted family members so your family knows exactly whom to call first."
          action={
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 text-white px-4 py-2 text-xs font-semibold"
            >
              <Plus className="w-4 h-4" /> Add Contact
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((contact) => (
            <div
              key={contact.id}
              className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge
                      tone={
                        contact.role === 'Family Member'
                          ? 'emerald'
                          : contact.role === 'Chartered Accountant (CA)' ||
                              contact.role === 'Financial Advisor'
                            ? 'indigo'
                            : contact.role === 'Lawyer'
                              ? 'amber'
                              : 'slate'
                      }
                    >
                      {contact.role}
                    </Badge>
                    {contact.priority === 'Primary' && (
                      <Badge tone="rose">
                        <Star className="w-3 h-3 fill-rose-600 text-rose-600" /> First-Call
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(contact)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                      title="Edit contact"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Remove "${contact.name}" from contacts?`)) {
                          deleteContact(contact.id);
                        }
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Delete contact"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3 className="text-base font-bold text-slate-900 mt-3">{contact.name}</h3>
                <p className="text-xs font-medium text-slate-600">
                  {contact.organizationOrRelation}
                </p>

                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-2 font-mono-code text-slate-800">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {contact.phone}
                  </p>
                  {contact.email && (
                    <p className="flex items-center gap-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{contact.email}</span>
                    </p>
                  )}
                  {contact.city && (
                    <p className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {contact.city}
                    </p>
                  )}
                </div>

                {contact.notes && (
                  <div className="mt-3 rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-xs text-slate-600 leading-relaxed">
                    {contact.notes}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                <a
                  href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 py-2 text-xs font-semibold text-emerald-800 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call Now
                </a>
                {contact.email && (
                  <a
                    href={`mailto:${contact.email}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 py-2 text-xs font-semibold text-slate-700 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Email
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Contact' : 'Add Trusted Contact'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full Name" required>
              <input
                required
                className={inputCls}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
            <Field label="Role" required>
              <select
                className={selectCls}
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as ContactRole })}
              >
                {ROLES.filter((r) => r !== 'All').map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Firm / Relationship" required className="sm:col-span-2">
              <input
                required
                className={inputCls}
                value={form.organizationOrRelation}
                onChange={(e) =>
                  setForm({ ...form, organizationOrRelation: e.target.value })
                }
                placeholder="e.g., Spouse, Mehta & Associates CA, SEBI RIA"
              />
            </Field>
            <Field label="Phone Number" required>
              <input
                required
                className={inputCls}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98..."
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                className={inputCls}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
            <Field label="City / Branch">
              <input
                className={inputCls}
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </Field>
            <Field label="Emergency Priority">
              <select
                className={selectCls}
                value={form.priority}
                onChange={(e) =>
                  setForm({ ...form, priority: e.target.value as 'Primary' | 'Secondary' })
                }
              >
                <option value="Primary">Primary (First-Call)</option>
                <option value="Secondary">Secondary</option>
              </select>
            </Field>
            <Field label="How They Can Help / Context" className="sm:col-span-2">
              <textarea
                rows={2}
                className={inputCls}
                value={form.notes || ''}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="e.g., Knows ITR history, holds spare locker key, handles claims..."
              />
            </Field>
          </div>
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
              {editingId ? 'Save Contact' : 'Add Contact'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
