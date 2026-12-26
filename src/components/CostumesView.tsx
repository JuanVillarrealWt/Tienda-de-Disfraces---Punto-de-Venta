'use client';

import { useState } from 'react';
import { Pencil, Plus, Search, Shirt, X } from 'lucide-react';
import { CostumeDTO, formatMoney } from './types';

interface CostumesViewProps {
  costumes: CostumeDTO[];
  categories: string[];
  onCreated: () => void;
}

export function CostumesView({ costumes, categories, onCreated }: CostumesViewProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    category: categories[0] || 'General',
    size: 'Única',
    standardPieces: '1',
    piecesDescription: '',
    suggestedPrice: '',
    stockTotal: '1',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filtered = costumes.filter((c) => {
    const matchCat = catFilter === 'ALL' || c.category === catFilter;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  function openNewForm() {
    setEditingId(null);
    setForm({
      name: '',
      category: categories[0] || 'General',
      size: 'Única',
      standardPieces: '1',
      piecesDescription: '',
      suggestedPrice: '',
      stockTotal: '1',
    });
    setError('');
    setShowForm(true);
  }

  function startEdit(c: CostumeDTO) {
    setEditingId(c.id);
    setForm({
      name: c.name,
      category: c.category,
      size: c.size,
      standardPieces: String(c.standardPieces),
      piecesDescription: c.piecesDescription || '',
      suggestedPrice: String(c.suggestedPrice),
      stockTotal: String(c.stockTotal),
    });
    setError('');
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const url = editingId ? `/api/costumes/${editingId}` : '/api/costumes';
      const method = editingId ? 'PATCH' : 'POST';
      const payload = editingId
        ? {
            name: form.name,
            category: form.category,
            size: form.size,
            standardPieces: Number(form.standardPieces || 1),
            piecesDescription: form.piecesDescription || null,
            suggestedPrice: Number(form.suggestedPrice || 0),
            stockTotal: Number(form.stockTotal || 1),
          }
        : form;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo guardar el disfraz.');
        return;
      }
      setEditingId(null);
      setForm({
        name: '',
        category: categories[0] || 'General',
        size: 'Única',
        standardPieces: '1',
        piecesDescription: '',
        suggestedPrice: '',
        stockTotal: '1',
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
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar disfraz o código..."
            className="w-full pl-11 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl text-sm outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-2.5 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-stone-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium"
        >
          <option value="ALL">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          onClick={() => (showForm ? setShowForm(false) : openNewForm())}
          className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-xl shadow-sm flex items-center justify-center gap-2 text-sm shrink-0"
        >
          <Plus className="w-5 h-5" />
          {showForm ? 'Cerrar' : 'Agregar Disfraz'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-stone-300 p-4 space-y-3 shadow-sm"
        >
          <h3 className="font-bold text-slate-900">
            {editingId ? 'Editar Disfraz' : 'Nuevo Disfraz al Catálogo'}
          </h3>
          {error && (
            <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nombre del disfraz *
              </label>
              <input
                type="text"
                placeholder="Ej. Spiderman, Princesa Elsa..."
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Categoría
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Talla
              </label>
              <input
                type="text"
                placeholder="Ej. M, 8-10, Única"
                value={form.size}
                onChange={(e) => setForm({ ...form, size: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Número de piezas *
              </label>
              <input
                type="number"
                min={1}
                placeholder="1"
                value={form.standardPieces}
                onChange={(e) => setForm({ ...form, standardPieces: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Precio de alquiler ($)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                placeholder="Ej. 15.00"
                value={form.suggestedPrice}
                onChange={(e) => setForm({ ...form, suggestedPrice: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Piezas que incluye (opcional)
              </label>
              <input
                type="text"
                placeholder="Ej. capa, máscara, traje"
                value={form.piecesDescription}
                onChange={(e) => setForm({ ...form, piecesDescription: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cantidad en stock *
              </label>
              <input
                type="number"
                min={1}
                placeholder="1"
                value={form.stockTotal}
                onChange={(e) => setForm({ ...form, stockTotal: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-sm"
            >
              {saving ? 'Guardando...' : 'Guardar Disfraz'}
            </button>
          </div>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center">
          <Shirt className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold text-slate-700">No hay disfraces en el catálogo</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex justify-between items-start"
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono text-slate-400">{c.code}</span>
                  <span className="text-xs bg-stone-100 text-slate-700 border border-stone-200 px-2 py-0.5 rounded-full font-medium">
                    {c.category}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900">{c.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Talla: {c.size} · {c.standardPieces} piezas
                  {c.piecesDescription ? ` (${c.piecesDescription})` : ''}
                </p>
              </div>
              <div className="text-right space-y-1">
                <p className="font-bold text-teal-700">{formatMoney(c.suggestedPrice)}</p>
                <p
                  className={`text-xs font-semibold ${
                    c.stockAvailable > 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  Disp: {c.stockAvailable}/{c.stockTotal}
                </p>
                <button
                  type="button"
                  onClick={() => startEdit(c)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-lg"
                >
                  <Pencil className="w-3.5 h-3.5" /> Editar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
