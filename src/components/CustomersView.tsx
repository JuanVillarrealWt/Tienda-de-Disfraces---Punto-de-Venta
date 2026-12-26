'use client';

import { useState } from 'react';
import { MapPin, Pencil, Phone, Plus, Search, User, X } from 'lucide-react';
import { CustomerDTO } from './types';

interface CustomersViewProps {
  customers: CustomerDTO[];
  search: string;
  onSearchChange: (val: string) => void;
  onCreated: () => void;
}

export function CustomersView({
  customers,
  search,
  onSearchChange,
  onCreated,
}: CustomersViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showExtraFields, setShowExtraFields] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    documentId: '',
    phone: '',
    secondaryPhone: '',
    address: '',
    addressReference: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function openNewForm() {
    setEditingId(null);
    setForm({
      fullName: '',
      documentId: '',
      phone: '',
      secondaryPhone: '',
      address: '',
      addressReference: '',
      notes: '',
    });
    setShowExtraFields(false);
    setError('');
    setShowForm(true);
  }

  function startEdit(c: CustomerDTO) {
    setEditingId(c.id);
    setForm({
      fullName: c.fullName,
      documentId: c.documentId || '',
      phone: c.phone,
      secondaryPhone: c.secondaryPhone || '',
      address: c.address,
      addressReference: c.addressReference || '',
      notes: c.notes || '',
    });
    setShowExtraFields(
      Boolean(c.documentId || c.secondaryPhone || c.addressReference || c.notes)
    );
    setError('');
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const url = editingId ? `/api/customers/${editingId}` : '/api/customers';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo guardar el cliente.');
        return;
      }
      setEditingId(null);
      setForm({
        fullName: '',
        documentId: '',
        phone: '',
        secondaryPhone: '',
        address: '',
        addressReference: '',
        notes: '',
      });
      setShowForm(false);
      onCreated();
    } catch {
      setError('Error de conexión.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar cliente por nombre, teléfono, cédula o dirección..."
            className="w-full pl-11 pr-10 py-2.5 bg-white border border-stone-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-600"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-2.5 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-stone-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          onClick={() => (showForm ? setShowForm(false) : openNewForm())}
          className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-xl shadow-sm flex items-center justify-center gap-2 text-sm shrink-0"
        >
          <Plus className="w-5 h-5" />
          {showForm ? 'Cerrar' : 'Nuevo Cliente'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-stone-300 p-4 space-y-3 shadow-sm"
        >
          <h3 className="font-bold text-slate-900">
            {editingId ? 'Editar Cliente' : 'Registrar Cliente'}
          </h3>
          {error && (
            <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nombre completo *
              </label>
              <input
                type="text"
                placeholder="Ej. María López"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3.5 py-3 border border-stone-300 rounded-xl text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Teléfono / WhatsApp *
              </label>
              <input
                type="tel"
                placeholder="Ej. 0991234567"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-3 border border-stone-300 rounded-xl text-sm"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dirección exacta *
              </label>
              <input
                type="text"
                placeholder="Ej. Av. Cevallos y Montalvo"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3.5 py-3 border border-stone-300 rounded-xl text-sm"
                required
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowExtraFields(!showExtraFields)}
            className="text-xs font-semibold text-teal-700 hover:underline"
          >
            {showExtraFields
              ? '− Ocultar datos adicionales'
              : '+ Agregar cédula, referencia o notas (opcional)'}
          </button>

          {showExtraFields && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cédula / DNI (opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ej. 1801234567"
                  value={form.documentId}
                  onChange={(e) => setForm({ ...form, documentId: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Teléfono secundario (opcional)
                </label>
                <input
                  type="tel"
                  placeholder="Ej. 0987654321"
                  value={form.secondaryPhone}
                  onChange={(e) => setForm({ ...form, secondaryPhone: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Referencia de casa (opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ej. Casa blanca frente al parque"
                  value={form.addressReference}
                  onChange={(e) => setForm({ ...form, addressReference: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Notas adicionales (opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ej. Cliente frecuente"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
                />
              </div>
            </div>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-sm"
            >
              {saving ? 'Guardando...' : 'Guardar Cliente'}
            </button>
          </div>
        </form>
      )}

      {customers.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center">
          <User className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold text-slate-700">No hay clientes registrados</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {customers.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold text-slate-900">{c.fullName}</h3>
                <div className="flex items-center gap-2">
                  {c.documentId && (
                    <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">
                      CI: {c.documentId}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => startEdit(c)}
                    className="text-xs font-semibold text-teal-700 hover:text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-lg flex items-center gap-1"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Editar
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-teal-700 font-medium">
                <Phone className="w-4 h-4" />
                <a href={`tel:${c.phone}`} className="underline">
                  {c.phone}
                </a>
                {c.secondaryPhone && (
                  <span className="text-slate-400 text-xs">/ {c.secondaryPhone}</span>
                )}
              </div>
              <div className="flex items-start gap-2 text-xs text-slate-600">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  {c.address}
                  {c.addressReference ? ` — Ref: ${c.addressReference}` : ''}
                </span>
              </div>
              {c.notes && <p className="text-xs text-slate-500 italic">{c.notes}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
